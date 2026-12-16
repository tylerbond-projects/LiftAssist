/* LiftAssist API (Cloudflare Worker + D1).
 *
 * Everything under /api/* runs here; every other path is served from public/.
 *
 * Security model
 * - Passwords: PBKDF2-SHA256, 100,000 iterations, random 16-byte salt per user.
 *   Compared in constant time. Plain passwords are never stored or logged.
 * - Sessions: random 256-bit bearer token, returned once. The database keeps only
 *   its SHA-256 hash, so a database leak can't be replayed. Tokens expire after 60 days.
 * - Brute force: failed sign-ins are limited per username and per IP; sign-ups per IP.
 * - Bearer tokens (not cookies) mean no CSRF, and they work the same in the
 *   website and in the iOS app (Capacitor).
 * - All SQL uses bound parameters.
 */

import { PushTimer, validSubscription, vapidPublicKey, b64url as pushB64 } from './push.js';
export { PushTimer };

const PBKDF2_ITER = 100000;              // the maximum Workers allows
const SESSION_DAYS = 60;
const MAX_DATA_BYTES = 2 * 1024 * 1024;  // 2 MB of workout data per user
const LOGIN_LIMIT = { perUser: 8, perIp: 30, windowMs: 15 * 60 * 1000 };
const SIGNUP_LIMIT = { perIp: 10, windowMs: 60 * 60 * 1000 };
const PUSH_LIMIT = { perIp: 240, windowMs: 60 * 60 * 1000 };
const PUSH_MAX_DELAY = 20 * 60 * 1000;   // timers are rests and timed sets, never longer
const USERNAME_RE = /^[a-z0-9_.]{3,24}$/;

// Origins allowed to call the API from another origin: the native app shells.
// Also the copy of the site on GitHub Pages.
const APP_ORIGINS = new Set(['capacitor://localhost', 'ionic://localhost', 'https://localhost', 'http://localhost',
  'https://tylerbond-projects.github.io']);

const enc = new TextEncoder();

/* ---------- helpers ---------- */
function b64url(bytes) {
  let s = '';
  for (const b of new Uint8Array(bytes)) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function fromB64url(str) {
  const s = atob(str.replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(s, c => c.charCodeAt(0));
}
const randomBytes = n => crypto.getRandomValues(new Uint8Array(n));

async function sha256(text) {
  return b64url(await crypto.subtle.digest('SHA-256', enc.encode(text)));
}

async function pbkdf2(password, salt, iterations) {
  const key = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations }, key, 256);
  return new Uint8Array(bits);
}

function sameBytes(a, b) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}

async function hashPassword(password) {
  const salt = randomBytes(16);
  const hash = await pbkdf2(password, salt, PBKDF2_ITER);
  return { pw_hash: b64url(hash), pw_salt: b64url(salt), pw_iter: PBKDF2_ITER };
}

async function checkPassword(password, user) {
  const hash = await pbkdf2(password, fromB64url(user.pw_salt), user.pw_iter);
  return sameBytes(hash, fromB64url(user.pw_hash));
}

// Used when the username doesn't exist, so a wrong username takes as long as a wrong password.
const DUMMY = { pw_salt: 'AAAAAAAAAAAAAAAAAAAAAA', pw_hash: 'AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA', pw_iter: PBKDF2_ITER };

function validUsername(u) { return typeof u === 'string' && USERNAME_RE.test(u); }
function passwordProblem(p) {
  if (typeof p !== 'string' || p.length < 8) return 'Password must be at least 8 characters.';
  if (p.length > 128) return 'Password must be 128 characters or fewer.';
  return null;
}

class HttpError extends Error {
  constructor(status, message, extra) { super(message); this.status = status; this.extra = extra; }
}

function corsHeaders(request) {
  const origin = request.headers.get('Origin');
  if (!origin || !APP_ORIGINS.has(origin)) return {};
  return {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Authorization, Content-Type',
    'Access-Control-Max-Age': '86400',
    'Vary': 'Origin'
  };
}

function json(request, body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'no-referrer',
      ...corsHeaders(request)
    }
  });
}

async function readJson(request, maxBytes = 16 * 1024) {
  const len = Number(request.headers.get('Content-Length') || 0);
  if (len > maxBytes) throw new HttpError(413, 'That’s too much data.');
  const text = await request.text();
  if (text.length > maxBytes) throw new HttpError(413, 'That’s too much data.');
  try { return JSON.parse(text || '{}'); } catch { throw new HttpError(400, 'Invalid request.'); }
}

const clientIp = request => request.headers.get('CF-Connecting-IP') || 'unknown';

/* ---------- rate limiting ---------- */
async function tooMany(db, key, limit, windowMs) {
  const row = await db.prepare('SELECT COUNT(*) AS n FROM auth_attempts WHERE key = ? AND ts > ?')
    .bind(key, Date.now() - windowMs).first();
  return row.n >= limit;
}
async function recordAttempt(db, ...keys) {
  const now = Date.now();
  await db.batch([
    ...keys.map(k => db.prepare('INSERT INTO auth_attempts (key, ts) VALUES (?, ?)').bind(k, now)),
    // keep the table small
    db.prepare('DELETE FROM auth_attempts WHERE ts < ?').bind(now - 24 * 60 * 60 * 1000)
  ]);
}

/* ---------- sessions ---------- */
async function createSession(db, userId) {
  const token = b64url(randomBytes(32));
  const now = Date.now();
  await db.prepare('INSERT INTO sessions (token_hash, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)')
    .bind(await sha256(token), userId, now, now + SESSION_DAYS * 86400000).run();
  return token;
}

async function requireUser(request, db) {
  const m = /^Bearer ([A-Za-z0-9_-]{20,})$/.exec(request.headers.get('Authorization') || '');
  if (!m) throw new HttpError(401, 'Please log in.');
  const tokenHash = await sha256(m[1]);
  const row = await db.prepare(
    'SELECT u.id, u.username, s.expires_at FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = ?'
  ).bind(tokenHash).first();
  if (!row || row.expires_at < Date.now()) {
    if (row) await db.prepare('DELETE FROM sessions WHERE token_hash = ?').bind(tokenHash).run();
    throw new HttpError(401, 'Your session expired. Please log in again.');
  }
  return { id: row.id, username: row.username, tokenHash };
}

async function loadData(db, userId) {
  const row = await db.prepare('SELECT data, rev, updated_at FROM user_data WHERE user_id = ?').bind(userId).first();
  return row ? { data: JSON.parse(row.data), rev: row.rev, updatedAt: row.updated_at } : { data: null, rev: 0, updatedAt: null };
}

function checkData(data) {
  if (data === null) return null;
  if (typeof data !== 'object' || Array.isArray(data)) throw new HttpError(400, 'Invalid data.');
  const text = JSON.stringify(data);
  if (text.length > MAX_DATA_BYTES) throw new HttpError(413, 'Your data is too large to sync.');
  return text;
}

async function timerFor(env, endpoint) {
  return env.PUSH_TIMER.get(env.PUSH_TIMER.idFromName(await sha256(endpoint)));
}

/* ---------- routes ---------- */
const routes = {
  async 'POST /api/signup'(request, env) {
    const db = env.DB, ip = clientIp(request);
    const body = await readJson(request, MAX_DATA_BYTES + 4096);
    const username = String(body.username || '').trim().toLowerCase();
    if (!validUsername(username)) throw new HttpError(400, 'Usernames are 3–24 characters: letters, numbers, dots and underscores.');
    const problem = passwordProblem(body.password);
    if (problem) throw new HttpError(400, problem);
    if (await tooMany(db, 'signup:' + ip, SIGNUP_LIMIT.perIp, SIGNUP_LIMIT.windowMs)) {
      throw new HttpError(429, 'Too many new accounts from this network. Try again later.');
    }
    const exists = await db.prepare('SELECT 1 FROM users WHERE username = ?').bind(username).first();
    if (exists) throw new HttpError(409, 'That username is taken. Try another one.');

    const dataText = checkData(body.data == null ? null : body.data);
    const id = crypto.randomUUID();
    const now = Date.now();
    const pw = await hashPassword(body.password);
    const stmts = [
      db.prepare('INSERT INTO users (id, username, pw_hash, pw_salt, pw_iter, created_at) VALUES (?, ?, ?, ?, ?, ?)')
        .bind(id, username, pw.pw_hash, pw.pw_salt, pw.pw_iter, now)
    ];
    if (dataText) stmts.push(db.prepare('INSERT INTO user_data (user_id, data, rev, updated_at) VALUES (?, ?, 1, ?)').bind(id, dataText, now));
    try {
      await db.batch(stmts);
    } catch (e) {
      if (String(e.message).includes('UNIQUE')) throw new HttpError(409, 'That username is taken. Try another one.');
      throw e;
    }
    await recordAttempt(db, 'signup:' + ip);
    const token = await createSession(db, id);
    return json(request, { token, user: { username }, rev: dataText ? 1 : 0 }, 201);
  },

  async 'POST /api/login'(request, env) {
    const db = env.DB, ip = clientIp(request);
    const body = await readJson(request);
    const username = String(body.username || '').trim().toLowerCase();
    const password = typeof body.password === 'string' ? body.password : '';
    if (!username || !password) throw new HttpError(400, 'Enter your username and password.');
    if (await tooMany(db, 'login:' + username, LOGIN_LIMIT.perUser, LOGIN_LIMIT.windowMs) ||
        await tooMany(db, 'loginip:' + ip, LOGIN_LIMIT.perIp, LOGIN_LIMIT.windowMs)) {
      throw new HttpError(429, 'Too many tries. Wait 15 minutes and try again.');
    }
    const user = validUsername(username)
      ? await db.prepare('SELECT * FROM users WHERE username = ?').bind(username).first()
      : null;
    const ok = await checkPassword(password.slice(0, 128), user || DUMMY);
    if (!user || !ok) {
      await recordAttempt(db, 'login:' + username, 'loginip:' + ip);
      throw new HttpError(401, 'Wrong username or password.');
    }
    const token = await createSession(db, user.id);
    const saved = await loadData(db, user.id);
    return json(request, { token, user: { username: user.username }, ...saved });
  },

  async 'POST /api/logout'(request, env) {
    const me = await requireUser(request, env.DB);
    await env.DB.prepare('DELETE FROM sessions WHERE token_hash = ?').bind(me.tokenHash).run();
    return json(request, { ok: true });
  },

  async 'GET /api/me'(request, env) {
    const me = await requireUser(request, env.DB);
    return json(request, { user: { username: me.username } });
  },

  async 'GET /api/data'(request, env) {
    const me = await requireUser(request, env.DB);
    return json(request, await loadData(env.DB, me.id));
  },

  /* Save. The client sends the rev it last saw; if another device saved since,
   * nothing is overwritten and the newer copy comes back with a 409. */
  async 'PUT /api/data'(request, env) {
    const db = env.DB;
    const me = await requireUser(request, db);
    const body = await readJson(request, MAX_DATA_BYTES + 4096);
    const text = checkData(body.data);
    if (!text) throw new HttpError(400, 'Invalid data.');
    const baseRev = Number.isInteger(body.rev) ? body.rev : -1;
    const now = Date.now();
    let res;
    if (baseRev === 0) {
      res = await db.prepare('INSERT INTO user_data (user_id, data, rev, updated_at) VALUES (?, ?, 1, ?) ON CONFLICT(user_id) DO NOTHING')
        .bind(me.id, text, now).run();
    } else {
      res = await db.prepare('UPDATE user_data SET data = ?, rev = rev + 1, updated_at = ? WHERE user_id = ? AND rev = ?')
        .bind(text, now, me.id, baseRev).run();
    }
    if (!res.meta.changes) {
      throw new HttpError(409, 'Your data changed on another device.', await loadData(db, me.id));
    }
    return json(request, { rev: baseRev === 0 ? 1 : baseRev + 1, updatedAt: now });
  },

  async 'POST /api/password'(request, env) {
    const db = env.DB;
    const me = await requireUser(request, db);
    const body = await readJson(request);
    const user = await db.prepare('SELECT * FROM users WHERE id = ?').bind(me.id).first();
    if (!(await checkPassword(String(body.current || '').slice(0, 128), user))) throw new HttpError(401, 'Your current password is wrong.');
    const problem = passwordProblem(body.next);
    if (problem) throw new HttpError(400, problem);
    const pw = await hashPassword(body.next);
    await db.batch([
      db.prepare('UPDATE users SET pw_hash = ?, pw_salt = ?, pw_iter = ? WHERE id = ?').bind(pw.pw_hash, pw.pw_salt, pw.pw_iter, me.id),
      // sign out every other device
      db.prepare('DELETE FROM sessions WHERE user_id = ? AND token_hash != ?').bind(me.id, me.tokenHash)
    ]);
    return json(request, { ok: true });
  },

  /* ---- Timer alerts for the website on a phone's Home Screen (Web Push) ---- */
  async 'GET /api/push/key'(request, env) {
    if (!env.VAPID_PRIVATE_JWK) throw new HttpError(503, 'Alerts aren’t set up yet.');
    return json(request, { key: pushB64(vapidPublicKey(JSON.parse(env.VAPID_PRIVATE_JWK))) });
  },

  /* Send one notification at `at` (ms). A new one replaces the phone's previous one. */
  async 'POST /api/push/schedule'(request, env) {
    const body = await readJson(request, 4096);
    const sub = body.sub, at = Number(body.at), now = Date.now();
    if (!validSubscription(sub)) throw new HttpError(400, 'Invalid subscription.');
    if (!Number.isFinite(at) || at < now || at > now + PUSH_MAX_DELAY) throw new HttpError(400, 'Invalid time.');
    const ip = clientIp(request);
    if (await tooMany(env.DB, 'push:' + ip, PUSH_LIMIT.perIp, PUSH_LIMIT.windowMs)) throw new HttpError(429, 'Too many alerts. Try again later.');
    await recordAttempt(env.DB, 'push:' + ip);
    const job = {
      at,
      sub: { endpoint: sub.endpoint, keys: { p256dh: sub.keys.p256dh, auth: sub.keys.auth } },
      title: String(body.title || 'LiftAssist').slice(0, 60),
      body: String(body.body || '').slice(0, 140),
      tag: 'liftassist-timer'
    };
    await (await timerFor(env, sub.endpoint)).fetch('https://timer/', { method: 'POST', body: JSON.stringify({ op: 'set', job }) });
    return json(request, { ok: true });
  },

  async 'POST /api/push/cancel'(request, env) {
    const body = await readJson(request, 2048);
    if (typeof body.endpoint !== 'string' || body.endpoint.length > 1024) throw new HttpError(400, 'Invalid request.');
    await (await timerFor(env, body.endpoint)).fetch('https://timer/', { method: 'POST', body: JSON.stringify({ op: 'cancel' }) });
    return json(request, { ok: true });
  },

  /* Permanently deletes the account and all its data (required by the App Store). */
  async 'DELETE /api/account'(request, env) {
    const db = env.DB;
    const me = await requireUser(request, db);
    const body = await readJson(request);
    const user = await db.prepare('SELECT * FROM users WHERE id = ?').bind(me.id).first();
    if (!(await checkPassword(String(body.password || '').slice(0, 128), user))) throw new HttpError(401, 'That password is wrong.');
    await db.batch([
      db.prepare('DELETE FROM sessions WHERE user_id = ?').bind(me.id),
      db.prepare('DELETE FROM user_data WHERE user_id = ?').bind(me.id),
      db.prepare('DELETE FROM users WHERE id = ?').bind(me.id)
    ]);
    return json(request, { ok: true });
  }
};

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (!url.pathname.startsWith('/api/')) return env.ASSETS.fetch(request);

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: corsHeaders(request) });
    }
    // Browsers on other websites may not call the API (the native app's origins are allowed).
    const origin = request.headers.get('Origin');
    if (origin && origin !== url.origin && !APP_ORIGINS.has(origin)) {
      return json(request, { error: 'Not allowed.' }, 403);
    }

    const handler = routes[`${request.method} ${url.pathname}`];
    if (!handler) return json(request, { error: 'Not found.' }, 404);
    try {
      return await handler(request, env);
    } catch (e) {
      if (e instanceof HttpError) return json(request, { error: e.message, ...(e.extra || {}) }, e.status);
      console.error('API error', request.method, url.pathname, e && e.stack);
      return json(request, { error: 'Something went wrong. Please try again.' }, 500);
    }
  }
};
