/* Timer alerts: sounds while the app is open, and a notification on the
 * phone when a rest or a timed set ends while you're in another app.
 *
 * - iPhone app (Capacitor): a native local notification, plus a Live Activity
 *   that counts down on the Lock Screen and in the Dynamic Island.
 * - Website added to the Home Screen: Web Push, scheduled on the server and
 *   sent only if you leave the app while the timer runs.
 */
(function () {
  'use strict';

  const SUB_KEY = 'liftassist.push';
  const native = () => !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());
  const plugin = () => {
    const C = window.Capacitor;
    if (!C) return null;
    return (C.Plugins && C.Plugins.RestTimer) || (C.registerPlugin ? C.registerPlugin('RestTimer') : null);
  };
  const api = path => (window.Account && window.Account.base ? window.Account.base() : '') + path;

  let audio = null;
  let job = null;        // the timer that's running: { at, title, body, kind, label, next, startedAt }
  let pushed = false;    // a server push is scheduled for `job`

  /* ---------- sound ---------- */
  function unlock() {
    try {
      if (!audio) audio = new (window.AudioContext || window.webkitAudioContext)();
      if (audio.state === 'suspended') audio.resume();
      // iOS only starts audio after a silent sound plays inside a tap.
      if (!unlock.done) {
        const b = audio.createBuffer(1, 1, 22050), s = audio.createBufferSource();
        s.buffer = b; s.connect(audio.destination); s.start(0);
        unlock.done = true;
      }
    } catch (e) { /* no audio */ }
  }

  function tone(freq, at, len, vol) {
    const o = audio.createOscillator(), g = audio.createGain();
    o.type = 'triangle';
    o.frequency.value = freq;
    o.connect(g); g.connect(audio.destination);
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(vol, at + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, at + len);
    o.start(at); o.stop(at + len + 0.02);
  }

  /* 'tick' = short countdown blip; 'end' = a bright three-note chime. */
  function sound(kind) {
    try {
      if (!audio) return;
      if (audio.state === 'suspended') audio.resume();
      const t = audio.currentTime + 0.02;
      if (kind === 'tick') tone(880, t, 0.09, 0.25);
      else {
        tone(784, t, 0.18, 0.5);
        tone(988, t + 0.16, 0.18, 0.5);
        tone(1319, t + 0.32, 0.42, 0.55);
      }
    } catch (e) { /* ignore */ }
    if (kind !== 'tick' && navigator.vibrate) navigator.vibrate([220, 90, 220, 90, 320]);
  }

  /* ---------- permission ---------- */
  const webPushSupported = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window && window.isSecureContext;
  const standalone = () => window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const savedSub = () => { try { return JSON.parse(localStorage.getItem(SUB_KEY)); } catch (e) { return null; } };

  /* 'on' | 'off' | 'denied' | 'install' (iPhone Safari: add to Home Screen first) | 'unsupported' */
  function status() {
    if (native()) return localStorage.getItem(SUB_KEY) === 'native' ? 'on' : 'off';
    if (!webPushSupported()) return /iPhone|iPad/.test(navigator.userAgent) && !standalone() ? 'install' : 'unsupported';
    if (Notification.permission === 'denied') return 'denied';
    return Notification.permission === 'granted' && savedSub() ? 'on' : 'off';
  }

  async function enable() {
    if (native()) {
      const p = plugin();
      const r = p ? await p.requestPermission() : { granted: false };
      if (!r.granted) return 'denied';
      localStorage.setItem(SUB_KEY, 'native');
      return 'on';
    }
    if (!webPushSupported()) return status();
    const perm = await Notification.requestPermission();
    if (perm !== 'granted') return perm === 'denied' ? 'denied' : 'off';
    const res = await fetch(api('/api/push/key'));
    if (!res.ok) throw new Error('Could not turn on alerts. Try again.');
    const { key } = await res.json();
    const reg = await navigator.serviceWorker.ready;
    let sub = await reg.pushManager.getSubscription();
    if (!sub) {
      const raw = Uint8Array.from(atob(key.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
      sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: raw });
    }
    localStorage.setItem(SUB_KEY, JSON.stringify(sub.toJSON()));
    return 'on';
  }

  async function disable() {
    cancel();
    if (!native() && webPushSupported()) {
      try {
        const reg = await navigator.serviceWorker.ready;
        const sub = await reg.pushManager.getSubscription();
        if (sub) await sub.unsubscribe();
      } catch (e) { /* ignore */ }
    }
    localStorage.removeItem(SUB_KEY);
    return 'off';
  }

  /* ---------- web push scheduling ---------- */
  function post(path, body) {
    return fetch(api(path), {
      method: 'POST', keepalive: true,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    }).catch(() => {});
  }

  function pushNow() {
    const sub = savedSub();
    if (!job || pushed || !sub || status() !== 'on' || job.at - Date.now() < 1500) return;
    pushed = true;
    post('/api/push/schedule', { sub, at: job.at, title: job.title, body: job.body, tag: 'liftassist-timer' });
  }

  function unpush() {
    if (!pushed) return;
    pushed = false;
    const sub = savedSub();
    if (sub) post('/api/push/cancel', { endpoint: sub.endpoint });
  }

  /* ---------- timers ---------- */
  /* Start (or replace) the running timer's alerts. */
  function start(t) {
    job = { ...t, startedAt: Date.now() };
    pushed = false;
    if (native() && status() === 'on') {
      const p = plugin();
      if (p) p.start({ endsAt: t.at, startedAt: job.startedAt, title: t.title, body: t.body, kind: t.kind, label: t.label, next: t.next || '' }).catch(() => {});
    } else if (document.visibilityState === 'hidden') {
      pushNow();
    }
  }

  /* The timer ended in the app, or was skipped. */
  function cancel() {
    if (native()) { const p = plugin(); if (p) p.cancel().catch(() => {}); }
    unpush();
    job = null;
  }

  // Leaving the app mid-timer schedules the push; coming back cancels it,
  // since the app plays its own sound when you're looking at it.
  document.addEventListener('visibilitychange', () => {
    if (native() || !job) return;
    if (document.visibilityState === 'hidden') pushNow();
    else unpush();
  });
  window.addEventListener('pagehide', () => { if (!native() && job) pushNow(); });

  window.Alerts = { unlock, sound, status, enable, disable, start, cancel, native };
})();
