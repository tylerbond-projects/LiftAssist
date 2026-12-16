/* Accounts and cloud sync.
 * The session token lives in this device's storage; the server only keeps a hash of it.
 * App data is saved locally first (so the app works offline) and then synced. */
(function () {
  const SESSION_KEY = 'liftassist.session';  // { token, username }
  const SYNC_KEY = 'liftassist.sync';        // { rev, dirty }
  const MODE_KEY = 'liftassist.mode';        // 'guest' when using the app without an account
  const REMOTE = 'https://liftassist.tyler-vinutechnologies.workers.dev';

  // The website talks to its own server; the iOS/Android app (or a file:// copy) talks to the live one.
  const native = !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());
  // Same-origin on the Cloudflare site (and local dev); everywhere else
  // (the iOS app, GitHub Pages, a file) calls the Cloudflare API directly.
  const sameOrigin = /^https?:$/.test(location.protocol) &&
    (location.origin === REMOTE || /^(localhost|127\.0\.0\.1)$/.test(location.hostname));
  const BASE = !native && sameOrigin ? '' : REMOTE;

  const read = (k, fallback) => { try { return JSON.parse(localStorage.getItem(k)) || fallback; } catch (e) { return fallback; } };
  const write = (k, v) => { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* ignore */ } };

  let session = read(SESSION_KEY, null);
  let sync = read(SYNC_KEY, { rev: 0, dirty: false });
  let status = 'idle';         // idle | saving | offline | error
  let timer = null, pushing = null, edits = 0;
  const listeners = { status: [], remote: [], signedOut: [] };
  const emit = (type, arg) => listeners[type].forEach(fn => { try { fn(arg); } catch (e) { console.error(e); } });

  function setStatus(s) { status = s; emit('status', s); }
  function saveSync() { write(SYNC_KEY, sync); }

  async function api(method, path, body) {
    const headers = { 'Content-Type': 'application/json' };
    if (session) headers.Authorization = 'Bearer ' + session.token;
    let res;
    try {
      res = await fetch(BASE + path, { method, headers, body: body === undefined ? undefined : JSON.stringify(body), cache: 'no-store' });
    } catch (e) {
      const err = new Error('You’re offline. Check your connection and try again.');
      err.offline = true;
      throw err;
    }
    let out = {};
    try { out = await res.json(); } catch (e) { /* empty body */ }
    if (!res.ok) {
      const err = new Error(out.error || 'Something went wrong. Please try again.');
      err.status = res.status; err.body = out;
      if (res.status === 401 && session && !path.startsWith('/api/login') && method !== 'DELETE' && path !== '/api/password') endSession(true);
      throw err;
    }
    return out;
  }

  function startSession(token, username, rev) {
    session = { token, username };
    write(SESSION_KEY, session);
    write(MODE_KEY, null);
    sync = { rev: rev || 0, dirty: false };
    saveSync();
  }

  function endSession(expired) {
    session = null;
    write(SESSION_KEY, null);
    sync = { rev: 0, dirty: false };
    saveSync();
    clearTimeout(timer);
    window.Store.reset();
    if (expired) emit('signedOut', 'expired');
  }

  /* ---------- sync ---------- */
  function adoptServer(saved) {
    if (saved && saved.data) window.Store.replace(saved.data);
    sync = { rev: saved ? saved.rev : 0, dirty: false };
    saveSync();
    emit('remote');
  }

  async function push() {
    if (!session || !sync.dirty) return;
    if (pushing) return pushing;
    const mark = edits;
    setStatus('saving');
    pushing = (async () => {
      try {
        const res = await api('PUT', '/api/data', { data: window.Store.get(), rev: sync.rev });
        sync.rev = res.rev;
        if (edits === mark) sync.dirty = false;
        saveSync();
        setStatus('idle');
      } catch (e) {
        if (e.status === 409 && e.body) { adoptServer(e.body); setStatus('idle'); }
        else setStatus(e.offline ? 'offline' : session ? 'error' : 'idle');
      } finally {
        pushing = null;
      }
      if (session && sync.dirty && status === 'idle') schedule(400);
    })();
    return pushing;
  }

  function schedule(ms) {
    clearTimeout(timer);
    timer = setTimeout(push, ms);
  }

  /* On launch: get anything newer from the server, or send what changed here. */
  async function pull() {
    if (!session) return;
    try {
      const saved = await api('GET', '/api/data');
      if (saved.rev > sync.rev) adoptServer(saved);          // another device saved; the newest copy wins
      else if (sync.dirty || (saved.rev === 0 && !window.Store.isEmpty())) { sync.dirty = true; push(); }
      setStatus(status === 'offline' ? 'idle' : status);
    } catch (e) {
      if (e.offline) setStatus('offline');
    }
  }

  window.addEventListener('online', () => { if (session) { if (sync.dirty) push(); else pull(); } });
  document.addEventListener('visibilitychange', () => {
    if (!session) return;
    if (document.visibilityState === 'hidden' && sync.dirty) push();
    else if (document.visibilityState === 'visible' && !sync.dirty) pull();
  });

  window.Account = {
    base: () => BASE,
    session: () => session,
    isGuest: () => !session && read(MODE_KEY, null) === 'guest',
    useAsGuest() { write(MODE_KEY, 'guest'); },
    leaveGuest() { write(MODE_KEY, null); },
    status: () => (session && sync.dirty && status === 'idle' ? 'pending' : status),
    on(type, fn) { listeners[type].push(fn); },

    markDirty() {
      if (!session) return;
      edits++;
      sync.dirty = true;
      saveSync();
      schedule(1200);
    },
    pull,
    flush: push,

    async signup(username, password) {
      const local = window.Store.get();
      const res = await api('POST', '/api/signup', { username, password, data: window.Store.isEmpty() ? null : local });
      startSession(res.token, res.user.username, res.rev);
    },

    async login(username, password) {
      const res = await api('POST', '/api/login', { username, password });
      const keepLocal = !res.data && !window.Store.isEmpty();
      startSession(res.token, res.user.username, res.rev);
      if (res.data) window.Store.replace(res.data);
      else if (keepLocal) { sync.dirty = true; saveSync(); push(); }   // empty account: upload what's here
      else window.Store.reset();
    },

    async logout() {
      if (sync.dirty) { try { await push(); } catch (e) { /* ignore */ } }
      try { await api('POST', '/api/logout'); } catch (e) { /* signing out locally anyway */ }
      endSession(false);
    },

    async changePassword(current, next) {
      await api('POST', '/api/password', { current, next });
    },

    async deleteAccount(password) {
      await api('DELETE', '/api/account', { password });
      endSession(false);
    }
  };
})();
