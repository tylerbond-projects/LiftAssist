/* Web Push (RFC 8030 / 8291 / 8292) with WebCrypto only, no libraries.
 *
 * The VAPID private key is a P-256 JWK kept in the VAPID_PRIVATE_JWK secret;
 * its public half is derived from the JWK's x and y. */

const enc = new TextEncoder();

export function b64url(bytes) {
  let s = '';
  for (const b of new Uint8Array(bytes)) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
export function fromB64url(str) {
  const s = atob(str.replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(s, c => c.charCodeAt(0));
}
function concat(...parts) {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let o = 0;
  for (const p of parts) { out.set(p, o); o += p.length; }
  return out;
}

export function vapidPublicKey(jwk) {
  return concat([4], fromB64url(jwk.x), fromB64url(jwk.y));
}

async function hkdf(salt, ikm, info, bytes) {
  const key = await crypto.subtle.importKey('raw', ikm, 'HKDF', false, ['deriveBits']);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info }, key, bytes * 8));
}

/* aes128gcm content encoding for one push message (RFC 8291). */
export async function encrypt(keys, plaintext) {
  const uaPub = fromB64url(keys.p256dh);
  const auth = fromB64url(keys.auth);
  const local = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']);
  const asPub = new Uint8Array(await crypto.subtle.exportKey('raw', local.publicKey));
  const uaKey = await crypto.subtle.importKey('raw', uaPub, { name: 'ECDH', namedCurve: 'P-256' }, false, []);
  const shared = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: uaKey }, local.privateKey, 256));

  const ikm = await hkdf(auth, shared, concat(enc.encode('WebPush: info\0'), uaPub, asPub), 32);
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const cek = await hkdf(salt, ikm, enc.encode('Content-Encoding: aes128gcm\0'), 16);
  const nonce = await hkdf(salt, ikm, enc.encode('Content-Encoding: nonce\0'), 12);
  const key = await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['encrypt']);
  const body = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: nonce }, key, concat(plaintext, [2])));

  const header = new Uint8Array(21 + asPub.length);
  header.set(salt, 0);
  new DataView(header.buffer).setUint32(16, 4096);
  header[20] = asPub.length;
  header.set(asPub, 21);
  return concat(header, body);
}

/* Signed VAPID token for the push service's origin (RFC 8292). */
export async function vapidAuth(jwk, endpoint, subject) {
  const key = await crypto.subtle.importKey('jwk', { kty: 'EC', crv: 'P-256', x: jwk.x, y: jwk.y, d: jwk.d },
    { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  const head = b64url(enc.encode(JSON.stringify({ typ: 'JWT', alg: 'ES256' })));
  const claims = b64url(enc.encode(JSON.stringify({
    aud: new URL(endpoint).origin,
    exp: Math.floor(Date.now() / 1000) + 12 * 3600,
    sub: subject
  })));
  const sig = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, enc.encode(`${head}.${claims}`));
  return `vapid t=${head}.${claims}.${b64url(sig)}, k=${b64url(vapidPublicKey(jwk))}`;
}

export async function sendPush(jwk, subject, sub, message) {
  const body = await encrypt(sub.keys, enc.encode(JSON.stringify(message)));
  const res = await fetch(sub.endpoint, {
    method: 'POST',
    headers: {
      'Authorization': await vapidAuth(jwk, sub.endpoint, subject),
      'Content-Encoding': 'aes128gcm',
      'Content-Type': 'application/octet-stream',
      'TTL': '300',
      'Urgency': 'high'
    },
    body
  });
  return res.status;
}

/* Only real browser push services, so this can't be used to make requests elsewhere. */
const PUSH_HOSTS = [/^web\.push\.apple\.com$/, /^fcm\.googleapis\.com$/, /^updates\.push\.services\.mozilla\.com$/,
  /^[a-z0-9-]+\.push\.services\.mozilla\.com$/, /^[a-z0-9-]+\.notify\.windows\.com$/];

export function validSubscription(sub) {
  if (!sub || typeof sub !== 'object' || typeof sub.endpoint !== 'string' || sub.endpoint.length > 1024) return false;
  let u;
  try { u = new URL(sub.endpoint); } catch { return false; }
  if (u.protocol !== 'https:' || !PUSH_HOSTS.some(re => re.test(u.hostname))) return false;
  const k = sub.keys || {};
  return typeof k.p256dh === 'string' && /^[A-Za-z0-9_-]{80,100}$/.test(k.p256dh) &&
         typeof k.auth === 'string' && /^[A-Za-z0-9_-]{16,32}$/.test(k.auth);
}

/* One Durable Object per phone: holds the next timer alert and fires it with an alarm. */
export class PushTimer {
  constructor(state, env) { this.state = state; this.env = env; }

  async fetch(request) {
    const { op, job } = await request.json();
    if (op === 'cancel') {
      await this.state.storage.deleteAlarm();
      await this.state.storage.delete('job');
    } else {
      await this.state.storage.put('job', job);
      await this.state.storage.setAlarm(job.at);
    }
    return new Response('ok');
  }

  async alarm() {
    const job = await this.state.storage.get('job');
    await this.state.storage.delete('job');
    if (!job || !this.env.VAPID_PRIVATE_JWK) return;
    const jwk = JSON.parse(this.env.VAPID_PRIVATE_JWK);
    const status = await sendPush(jwk, this.env.VAPID_SUBJECT, job.sub, { title: job.title, body: job.body, tag: job.tag });
    if (status >= 400) console.warn('push failed', status);
  }
}
