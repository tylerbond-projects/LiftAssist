/* UI: routing, screens, logging and guided mode. */
(function () {
  'use strict';

  const EX = window.EXERCISE_BY_ID;
  const P = window.Progression;
  const G = window.Generator;
  const BM = window.BodyMap;
  const Store = window.Store;
  const KG = P.KG;

  const app = document.getElementById('app');
  const tabbar = document.getElementById('tabbar');
  const toastEl = document.getElementById('toast');
  const importInput = document.getElementById('import-file');

  const GOALS = {
    muscle: { label: 'Build muscle', desc: 'Moderate weight, 8–12 reps' },
    strength: { label: 'Get stronger', desc: 'Heavier weight, fewer reps' },
    fatloss: { label: 'Lose fat', desc: 'Lighter weight, short rests' },
    general: { label: 'General fitness', desc: 'A balanced mix of everything' }
  };
  const LEVELS = {
    beginner: { label: 'Beginner', desc: 'New to lifting, or coming back after a long break' },
    intermediate: { label: 'Intermediate', desc: 'Training consistently for 6+ months' },
    advanced: { label: 'Advanced', desc: 'Training seriously for years' }
  };
  const EQUIP = { dumbbells: 'Dumbbells', barbell: 'Barbell', machines: 'Machines & cables', bands: 'Bands', pullupbar: 'Pull-up bar' };
  const TIMES = [15, 30, 45, 60];
  const PRESETS = {
    Push: ['chest', 'shoulders', 'triceps'],
    Pull: ['lats', 'traps', 'biceps'],
    Legs: ['quads', 'hamstrings', 'glutes', 'calves'],
    Core: ['abs', 'lowerback'],
    Arms: ['biceps', 'triceps', 'forearms']
  };
  const FEEL = {
    light: { label: 'Too light', hint: 'Go heavier next time' },
    right: { label: 'Just right', hint: 'Keep progressing' },
    heavy: { label: 'Too heavy', hint: 'Back off a little' }
  };

  const S = { route: null, selected: new Set(), howto: new Set(), draft: null, tick: null, wake: null, wEdit: false, wPick: null, focusEx: null, lastSec: null };

  /* ---------------- Icons ---------------- */
  const svg = (body, fill) => `<svg viewBox="0 0 24 24" fill="${fill ? 'currentColor' : 'none'}" stroke="${fill ? 'none' : 'currentColor'}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
  const I = {
    spark: svg('<path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z"/><path d="M19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8z"/>'),
    body: svg('<circle cx="12" cy="4.5" r="2"/><path d="M5 9l7 1 7-1"/><path d="M12 10v5"/><path d="M9 21l3-6 3 6"/>'),
    dumbbell: svg('<path d="M6.5 6.5v11"/><path d="M17.5 6.5v11"/><path d="M3.5 9.5v5"/><path d="M20.5 9.5v5"/><path d="M6.5 12h11"/>'),
    user: svg('<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-6.5 8-6.5s8 2.5 8 6.5"/>'),
    swap: svg('<path d="M7 4L3 8l4 4"/><path d="M3 8h13a4 4 0 0 1 4 4"/><path d="M17 20l4-4-4-4"/><path d="M21 16H8a4 4 0 0 1-4-4"/>'),
    play: svg('<path d="M7 4.5v15a1 1 0 0 0 1.5.86l12-7.5a1 1 0 0 0 0-1.72l-12-7.5A1 1 0 0 0 7 4.5z"/>', true),
    check: svg('<path d="M5 12.5l4.5 4.5L19 7.5"/>'),
    x: svg('<path d="M6 6l12 12"/><path d="M18 6L6 18"/>'),
    plus: svg('<path d="M12 5v14"/><path d="M5 12h14"/>'),
    minus: svg('<path d="M5 12h14"/>'),
    up: svg('<path d="M12 19V5"/><path d="M5 12l7-7 7 7"/>'),
    down: svg('<path d="M12 5v14"/><path d="M19 12l-7 7-7-7"/>'),
    same: svg('<path d="M5 12h14"/><path d="M13 6l6 6-6 6"/>'),
    info: svg('<circle cx="12" cy="12" r="9"/><path d="M12 11v5"/><path d="M12 7.5v.5"/>'),
    chev: svg('<path d="M9 6l6 6-6 6"/>'),
    refresh: svg('<path d="M20 12a8 8 0 1 1-2.34-5.66"/><path d="M20 4v5h-5"/>'),
    bolt: svg('<path d="M13 2L4.5 13.5H11L10 22l8.5-11.5H12z"/>'),
    clock: svg('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'),
    list: svg('<path d="M9 6h11"/><path d="M9 12h11"/><path d="M9 18h11"/><circle cx="4.5" cy="6" r="1"/><circle cx="4.5" cy="12" r="1"/><circle cx="4.5" cy="18" r="1"/>'),
    layers: svg('<path d="M12 3l9 5-9 5-9-5z"/><path d="M3 13l9 5 9-5"/>'),
    flame: svg('<path d="M12 22c4 0 7-2.7 7-7 0-3.5-2.5-6.5-4-8-.3 2-1.3 3.5-3 4.5C12 8 10.5 5 8 3c0 4-3 6.5-3 11 0 4.3 3 8 7 8z"/>'),
    trophy: svg('<path d="M8 21h8"/><path d="M12 17v4"/><path d="M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M17 5h3v2a3 3 0 0 1-3 3"/><path d="M7 5H4v2a3 3 0 0 0 3 3"/>'),
    download: svg('<path d="M12 4v11"/><path d="M7 10l5 5 5-5"/><path d="M5 20h14"/>'),
    upload: svg('<path d="M12 15V4"/><path d="M7 9l5-5 5 5"/><path d="M5 20h14"/>'),
    home: svg('<path d="M4 10.5L12 4l8 6.5V19a1 1 0 0 1-1 1h-4.5v-5.5h-5V20H5a1 1 0 0 1-1-1z"/>'),
    calendar: svg('<rect x="3.5" y="5" width="17" height="15" rx="3"/><path d="M3.5 10h17"/><path d="M8 3v4"/><path d="M16 3v4"/>'),
    chart: svg('<path d="M4 20V10"/><path d="M10 20V4"/><path d="M16 20v-7"/><path d="M22 20H2"/>'),
    trash: svg('<path d="M4 7h16"/><path d="M9 7V4.5h6V7"/><path d="M6.5 7l1 13h9l1-13"/>'),
    bookmark: svg('<path d="M6 4h12v17l-6-4-6 4z"/>'),
    back: svg('<path d="M15 6l-6 6 6 6"/>'),
    skip: svg('<path d="M5 5l9 7-9 7z"/><path d="M19 5v14"/>'),
    search: svg('<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.2-4.2"/>'),
    pencil: svg('<path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>'),
    heart: svg('<path d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.2a4.3 4.3 0 0 1 7.5 2.6C19.5 15.4 12 20 12 20z"/>'),
    heartFill: svg('<path d="M12 20.5s-8-4.9-8-10.7A4.6 4.6 0 0 1 12 6.9a4.6 4.6 0 0 1 8 2.9c0 5.8-8 10.7-8 10.7z"/>', true),
    timer: svg('<circle cx="12" cy="13.5" r="7.5"/><path d="M12 9.5v4l2.5 1.5"/><path d="M9.5 2.5h5"/>'),
    bell: svg('<path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 2h-15z"/><path d="M10 21h4"/>')
  };

  /* ---------------- Helpers ---------------- */
  const data = () => Store.get();
  const save = () => Store.save();
  const units = () => (data().profile && data().profile.units) || 'lb';
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmt = n => {
    if (n == null || !isFinite(n)) return '';
    const r = Math.round(n * 10) / 10;
    return r % 1 === 0 ? String(r) : r.toFixed(1);
  };
  const toDisp = lb => (lb == null ? null : units() === 'kg' ? Math.round(lb / KG * 2) / 2 : Math.round(lb * 2) / 2);
  const fromDisp = v => {
    const n = parseFloat(v);
    if (!isFinite(n) || n < 0) return null;
    return units() === 'kg' ? n * KG : n;
  };
  const wtxt = lb => `${fmt(toDisp(lb))} ${units()}`;
  const unitWord = ex => (ex.unit === 'sec' ? 'seconds' : 'reps');
  const go = hash => { if (location.hash === hash) render(); else location.hash = hash; };

  function counts(w) {
    let done = 0, total = 0;
    w.exercises.forEach(en => { total += en.logs.length; done += en.logs.filter(l => l.done).length; });
    return { done, total, pct: total ? Math.round(done / total * 100) : 0 };
  }

  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toast.t);
    toast.t = setTimeout(() => toastEl.classList.remove('show'), 2400);
  }

  const radio = (name, value, label, checked) =>
    `<label class="chip"><input type="radio" name="${name}" value="${value}"${checked ? ' checked' : ''}><span>${label}</span></label>`;
  const checkbox = (name, value, label, checked) =>
    `<label class="chip"><input type="checkbox" name="${name}" value="${value}"${checked ? ' checked' : ''}><span>${label}</span></label>`;
  const option = (name, value, title, desc, checked) =>
    `<label class="opt"><input type="radio" name="${name}" value="${value}"${checked ? ' checked' : ''}><span class="opt-body"><b>${title}</b><small>${desc}</small></span></label>`;

  const tags = ex => ex.muscles.map((m, i) => `<span class="tag${i === 0 ? ' primary' : ''}">${BM.LABELS[m].short}</span>`).join('');

  function equipSummary(st) {
    const eq = st.equipment || [];
    if (!eq.length) return 'Bodyweight only';
    if (eq.length <= 2) return eq.map(e => EQUIP[e]).join(', ');
    return `${EQUIP[eq[0]]} + ${eq.length - 1} more`;
  }

  /* ---------------- Router ---------------- */
  function currentRoute() {
    return location.hash.replace(/^#\/?/, '').split('/')[0] || 'home';
  }
  function routeParam() {
    return location.hash.replace(/^#\/?/, '').split('/')[1] || '';
  }

  function lastSummary() {
    const d = data();
    return d.lastSummary ? d.history.find(w => w.id === d.lastSummary) : null;
  }

  function render() {
    const d = data();
    let r = currentRoute();
    const hasAccess = window.Account.session() || window.Account.isGuest();
    if (!hasAccess) r = 'auth';
    else if (!d.profile) r = 'welcome';
    else if (r === 'welcome' || r === 'auth') r = 'home';
    if (r === 'guided' && !d.current) r = 'workout';
    if (r === 'summary' && !lastSummary()) r = 'home';
    if (r === 'history' && !findWorkout(routeParam())) r = 'progress';
    if (!VIEWS[r]) r = 'home';

    const key = r + '/' + routeParam();
    const changed = key !== S.routeKey;
    S.routeKey = key;
    if (r !== 'plan') { S.planEdit = null; S.planDraft = null; }
    if (r === 'build') {
      if (!S.build || S.build.key !== routeParam()) S.build = initBuild(routeParam());
    } else if (r !== 'exercise') { S.build = null; S.exReturn = null; S.exPrefill = null; }
    if (r !== 'exercise' || changed) S.exDraft = null;
    if (r !== 'profile' && changed) S.accountPanel = null;
    if (S.route === 'guided' && r !== 'guided') leaveGuided();
    if (r !== 'workout' && r !== 'exercise') { S.wEdit = false; S.wPick = null; }
    S.route = r;

    app.innerHTML = VIEWS[r]();
    const search = app.querySelector('[data-search-input]');
    if (search && search.value) filterList(search);
    document.body.classList.toggle('immersive', r === 'guided' || r === 'welcome' || r === 'auth');
    renderTabs(r);
    if (changed) {
      window.scrollTo(0, 0);
      const first = app.firstElementChild;
      if (first) first.classList.add('enter');
    }
    if (r === 'workout') {
      if (S.focusEx != null) {
        const card = document.getElementById('ex-' + S.focusEx);
        S.focusEx = null;
        if (card) {
          card.scrollIntoView({ block: 'start' });
          card.classList.add('flash');
        }
      }
      watchFab();
    }
    if (r === 'guided') enterGuided();
    ensureTicker();
  }

  /* The start/resume button floats at the bottom once the big one scrolls away. */
  function watchFab() {
    const row = app.querySelector('.action-row'), fab = app.querySelector('.fab-resume');
    if (!row || !fab) return;
    const show = row.getBoundingClientRect().bottom < 0;
    fab.classList.toggle('show', show);
    fab.tabIndex = show ? 0 : -1;
    fab.setAttribute('aria-hidden', String(!show));
  }
  let fabFrame = 0;
  window.addEventListener('scroll', () => {
    if (S.route !== 'workout' || fabFrame) return;
    fabFrame = requestAnimationFrame(() => { fabFrame = 0; watchFab(); });
  }, { passive: true });

  function renderTabs(r) {
    const hasWorkout = !!data().current;
    const tabs = [['home', 'Today', I.home], ['plan', 'Plan', I.calendar], ['workout', 'Workout', I.dumbbell], ['progress', 'Progress', I.chart], ['profile', 'Profile', I.user]];
    r = { muscles: 'home', history: 'progress', summary: 'progress', build: 'plan', exercises: 'plan', exercise: 'plan' }[r] || r;
    tabbar.innerHTML = `<div class="inner">${tabs.map(([id, label, icon]) =>
      `<a class="tab${r === id ? ' active' : ''}" href="#/${id}"${r === id ? ' aria-current="page"' : ''}>${icon}${id === 'workout' && hasWorkout && r !== 'workout' ? '<span class="dot" aria-label="Workout in progress"></span>' : ''}<span>${label}</span></a>`
    ).join('')}</div>`;
  }

  const VIEWS = {};

  /* ---------------- Profile form (welcome + profile) ---------------- */
  function profileValues() {
    const d = data();
    if (S.draft) return S.draft;
    const p = d.profile || {};
    return {
      name: p.name || '', units: p.units || 'lb', heightIn: p.heightIn || null, bodyLb: p.bodyLb || null,
      sex: p.sex || 'unspecified', experience: p.experience || 'beginner',
      goal: d.settings.goal, equipment: d.settings.equipment || []
    };
  }

  function readProfileForm(form) {
    const f = new FormData(form);
    const u = f.get('units') || 'lb';
    // Fields on screen are in the units they were rendered with, which may
    // differ from the radio's new value right after the user toggles it.
    const shown = f.get('shownUnits') || u;
    let heightIn = null;
    if (shown === 'kg') {
      const cm = parseFloat(f.get('cm'));
      if (cm > 0) heightIn = cm / 2.54;
    } else {
      const ft = parseFloat(f.get('ft')) || 0, inch = parseFloat(f.get('in')) || 0;
      if (ft || inch) heightIn = ft * 12 + inch;
    }
    const bw = parseFloat(f.get('bodyweight'));
    return {
      name: String(f.get('name') || '').trim().slice(0, 40),
      units: u, heightIn,
      bodyLb: bw > 0 ? (shown === 'kg' ? bw * KG : bw) : null,
      sex: f.get('sex') || 'unspecified',
      experience: f.get('experience') || 'beginner',
      goal: f.get('goal') || 'muscle',
      equipment: f.getAll('equipment')
    };
  }

  function profileForm(isNew) {
    const v = profileValues();
    const kg = v.units === 'kg';
    let heightFields;
    if (kg) {
      const cm = v.heightIn ? Math.round(v.heightIn * 2.54) : '';
      heightFields = `<div class="input-wrap"><input class="input" name="cm" type="number" inputmode="numeric" min="100" max="250" value="${cm}" placeholder="175" required aria-label="Height in centimeters"><span class="suffix">cm</span></div>`;
    } else {
      let ft = '', inch = '';
      if (v.heightIn) { ft = Math.floor(v.heightIn / 12); inch = Math.round(v.heightIn - ft * 12); if (inch === 12) { ft++; inch = 0; } }
      heightFields = `<div class="fields-row">
        <div class="input-wrap"><input class="input" name="ft" type="number" inputmode="numeric" min="3" max="8" value="${ft}" placeholder="5" required aria-label="Height feet"><span class="suffix">ft</span></div>
        <div class="input-wrap"><input class="input" name="in" type="number" inputmode="numeric" min="0" max="11" value="${inch}" placeholder="10" aria-label="Height inches"><span class="suffix">in</span></div>
      </div>`;
    }
    const bw = v.bodyLb ? Math.round(kg ? v.bodyLb / KG : v.bodyLb) : '';

    return `<form id="profile-form" autocomplete="off"><input type="hidden" name="shownUnits" value="${v.units}">
      <div class="card">
        <div class="card-title"><h2 class="h2">About you</h2></div>
        <label class="field"><span class="label">Name <span style="text-transform:none;letter-spacing:0;font-weight:600">(optional)</span></span>
          <input class="input" name="name" type="text" maxlength="40" value="${esc(v.name)}" placeholder="What should we call you?"></label>
        <div class="field"><span class="label">Units</span>
          <div class="seg">${radio('units', 'lb', 'Pounds (lb)', !kg)}${radio('units', 'kg', 'Kilograms (kg)', kg)}</div></div>
        <div class="field"><span class="label">Height</span>${heightFields}</div>
        <div class="field">
          <div><span class="label">Body weight</span><div class="input-wrap"><input class="input" name="bodyweight" type="number" inputmode="decimal" min="${kg ? 30 : 70}" max="${kg ? 250 : 550}" value="${bw}" placeholder="${kg ? 75 : 165}" required aria-label="Body weight"><span class="suffix">${v.units}</span></div></div>
        </div>
        <div class="field"><span class="label">Sex</span>
          <div class="chips">${radio('sex', 'male', 'Male', v.sex === 'male')}${radio('sex', 'female', 'Female', v.sex === 'female')}${radio('sex', 'unspecified', 'Prefer not to say', v.sex === 'unspecified')}</div>
          <p class="fine" style="margin-top:8px">Only used to estimate your starting weights.</p></div>
      </div>

      <div class="card">
        <div class="card-title"><h2 class="h2">Experience</h2></div>
        <div class="opts">${Object.entries(LEVELS).map(([k, l]) => option('experience', k, l.label, l.desc, v.experience === k)).join('')}</div>
      </div>

      <div class="card">
        <div class="card-title"><h2 class="h2">Main goal</h2></div>
        <div class="opts two">${Object.entries(GOALS).map(([k, g]) => option('goal', k, g.label, g.desc, v.goal === k)).join('')}</div>
      </div>

      <div class="card">
        <div class="card-title"><h2 class="h2">Equipment you have</h2></div>
        <div class="chips">
          <label class="chip"><input type="checkbox" checked disabled><span>${I.check}Bodyweight</span></label>
          ${Object.entries(EQUIP).map(([k, l]) => checkbox('equipment', k, l, v.equipment.includes(k))).join('')}
        </div>
        <p class="fine" style="margin-top:10px">You can change this any time before generating a workout.</p>
      </div>

      <button class="btn btn-primary btn-lg btn-block" type="submit" style="margin-top:20px">${isNew ? `Let’s go ${I.chev}` : `${I.check} Save profile`}</button>
    </form>`;
  }

  const DISCLAIMER = '<p class="fine" style="margin-top:18px;text-align:center">Not medical advice. Check with a doctor before starting a new exercise program, and stop if anything hurts.</p>';

  VIEWS.welcome = () => `<section class="screen">
    <div class="brand"><img class="brand-logo" src="favicon.svg" alt="" width="36" height="36">LiftAssist</div>
    <div class="hero">
      <h1 class="h1">Workouts built for you that grow with you.</h1>
      <p class="sub">Tell us a bit about yourself. We’ll plan every set, suggest your weights, and raise them as you get stronger.</p>
    </div>
    ${profileForm(true)}
    ${DISCLAIMER}
  </section>`;

  VIEWS.profile = () => `<section class="screen">
    <header class="page-head"><p class="eyebrow">Settings</p><h1 class="h1">Your profile</h1>
      <p class="sub">Used to pick exercises and estimate your starting weights.</p></header>
    ${accountCard()}
    ${alertsCard()}
    <div class="section">${profileForm(false)}</div>
    <div class="card section">
      <div class="card-title"><h2 class="h2">Your data</h2></div>
      <p class="fine">${window.Account.session() ? 'Your data syncs to your account. You can also export a copy as a file.' : 'Everything is saved on this device only. Export a backup to keep it safe or move it to another device.'}</p>
      <div class="data-actions" style="margin-top:14px">
        <button class="btn" data-action="export">${I.download}Export</button>
        <button class="btn" data-action="import">${I.upload}Import</button>
      </div>
      <button class="btn btn-danger btn-block danger-zone" data-action="reset">Reset all data</button>
    </div>
    ${DISCLAIMER}
    <p class="fine" style="text-align:center;margin-top:8px"><a href="privacy.html">Privacy policy</a></p>
  </section>`;

  function alertsCard() {
    const st = window.Alerts.status(), nat = window.Alerts.native();
    const text = {
      on: `On. When a rest or timed set ends while you’re in another app, your phone gets a notification.${nat ? ' The countdown also shows on your Lock Screen and in the Dynamic Island.' : ''}`,
      off: `Get a notification when rest is over, even if you’ve switched to another app.${nat ? ' The countdown also shows on your Lock Screen and in the Dynamic Island.' : ''}`,
      denied: 'Notifications are blocked for LiftAssist. Turn them on in your phone’s (or browser’s) settings, then come back here.',
      install: 'On iPhone, first add LiftAssist to your Home Screen: tap Share, then Add to Home Screen. Open it from there and turn alerts on here.',
      unsupported: 'This browser can’t show notifications. You’ll still hear a chime while the app is open.'
    }[st];
    const btn = st === 'on'
      ? `<button class="btn btn-block" style="margin-top:14px" data-action="alerts-off">Turn off</button>`
      : st === 'off' ? `<button class="btn btn-primary btn-block" style="margin-top:14px" data-action="alerts-on">${I.bell}Turn on timer alerts</button>` : '';
    return `<div class="card section">
      <div class="card-title"><h2 class="h2">Timer alerts</h2>${st === 'on' ? '<span class="pill on">On</span>' : ''}</div>
      <p class="fine">${text}</p>${btn}
    </div>`;
  }

  /* ---------------- Home ---------------- */
  VIEWS.home = () => {
    const d = data(), p = d.profile, st = d.settings, w = d.current;
    const n = d.history.length;
    let resume = '';
    if (w) {
      const c = counts(w);
      resume = `<a class="resume" href="#/workout">
        <span class="grow"><span class="eyebrow">Workout in progress</span><b>${esc(w.title)}</b>
        <span class="mini-bar"><i style="width:${c.pct}%"></i></span></span>
        <span class="go">${I.play}</span></a>`;
    }
    return `<section class="screen">
      <header class="home-head">
        <div><p class="eyebrow">${p.name ? `Hey, ${esc(p.name)}` : 'Welcome back'}</p>
        <h1 class="h1" style="margin-top:4px">What are we training today?</h1></div>
        ${weekStreak() ? `<span class="streak">${I.flame}${weekStreak()} wk streak</span>` : n ? `<span class="streak">${I.flame}${n} done</span>` : ''}
      </header>
      ${resume}
      ${todayCard()}
      <p class="group-label" style="margin-top:22px">Or generate a workout</p>
      <form id="gen-form" class="card" onsubmit="return false">
        <div class="field"><span class="label">Goal</span>
          <div class="chips">${Object.entries(GOALS).map(([k, g]) => radio('goal', k, g.label, st.goal === k)).join('')}</div></div>
        <div class="field"><span class="label">Time</span>
          <div class="seg">${TIMES.map(t => radio('minutes', t, `${t} min`, Number(st.minutes) === t)).join('')}</div></div>
        <div class="field"><span class="label">Equipment</span>
          <div class="chips"><label class="chip"><input type="checkbox" checked disabled><span>${I.check}Bodyweight</span></label>
          ${Object.entries(EQUIP).map(([k, l]) => checkbox('equipment', k, l, (st.equipment || []).includes(k))).join('')}</div></div>
        <button type="button" class="btn btn-primary btn-lg btn-block" data-action="gen-full" style="margin-top:22px">${I.spark}Generate full-body workout</button>
      </form>
      <a class="card muscle-link" href="#/muscles">
        <span class="thumb">${BM.figure('front', new Set(['chest', 'abs', 'quads']), false)}</span>
        <span class="grow"><b style="display:block;font-size:17px;letter-spacing:-0.01em">Target specific muscles</b>
        <span class="sub" style="font-size:14px;display:block;margin-top:2px">Tap the muscles you want to train and get a workout for just those.</span></span>
        <span class="chev">${I.chev}</span>
      </a>
      <a class="card muscle-link" href="#/build">
        <span class="thumb build-thumb">${I.list}</span>
        <span class="grow"><b style="display:block;font-size:17px;letter-spacing:-0.01em">Build your own workout</b>
        <span class="sub" style="font-size:14px;display:block;margin-top:2px">Choose every exercise, or create your own with the muscles it works.</span></span>
        <span class="chev">${I.chev}</span>
      </a>
    </section>`;
  };

  /* ---------------- Muscle map ---------------- */
  VIEWS.muscles = () => {
    const st = data().settings, sel = S.selected;
    const chips = sel.size
      ? [...sel].map(m => `<button type="button" class="chip chip-x" data-action="toggle-muscle" data-muscle="${m}" aria-label="Remove ${BM.LABELS[m].name}"><span>${BM.LABELS[m].name}${I.x}</span></button>`).join('')
        + `<button type="button" class="link-btn" data-action="clear-muscles">Clear all</button>`
      : '<p class="empty-hint">Nothing selected yet. Tap a muscle above or pick a preset.</p>';
    return `<section class="screen">
      <a class="back" href="#/home">${I.back}Today</a>
      <header class="page-head"><p class="eyebrow">Muscle map</p><h1 class="h1">Pick your targets</h1>
        <p class="sub">Tap one or more muscles and we’ll build a workout around them.</p></header>
      <div class="settings-line"><span>${GOALS[st.goal].label}</span><span class="dot"></span><span>${st.minutes} min</span><span class="dot"></span><span>${equipSummary(st)}</span><a href="#/home">Change</a></div>
      <div class="chips" style="margin-top:14px">${Object.keys(PRESETS).map(k => `<button type="button" class="chip" data-action="preset" data-preset="${k}"><span>${k}</span></button>`).join('')}</div>
      <div class="card" style="margin-top:14px;padding:14px 8px 8px">
        <div class="figures">
          <div class="figure-col"><p class="eyebrow">Front</p>${BM.figure('front', sel, true)}</div>
          <div class="figure-col"><p class="eyebrow">Back</p>${BM.figure('back', sel, true)}</div>
        </div>
      </div>
      <div class="chips selected-row" style="margin-top:14px">${chips}</div>
      <div class="sticky-cta"><button class="btn btn-primary btn-lg btn-block" data-action="gen-muscles"${sel.size ? '' : ' disabled'}>${I.spark}${sel.size ? `Generate workout · ${sel.size} muscle${sel.size > 1 ? 's' : ''}` : 'Select muscles to start'}</button></div>
    </section>`;
  };

  /* ---------------- Workout list ---------------- */
  function noteFor(en) {
    const ex = EX[en.exId], s = en.suggested;
    if (en.levelFrom) return { cls: 'level', icon: I.bolt, text: `Level up! You’ve outgrown ${EX[en.levelFrom].name}.` };
    if (s.custom) return null;
    if (ex.load === 'weighted') {
      if (s.isEstimate && ex.custom) return { cls: '', icon: I.info, text: ex.startLb ? `Your starting weight. Hit ${en.repMax} ${unitWord(ex)} on every set and it goes up.` : 'No starting weight set, so this is a light guess. Change it on set 1 if needed.' };
      if (s.isEstimate) return { cls: '', icon: I.info, text: `Starting estimate from your profile. If set 1 feels off, change the weight. Hit ${en.repMax} ${unitWord(ex)} on every set and the weight goes up.` };
      if (s.trend === 'up') return { cls: 'up', icon: I.up, text: `Up from ${wtxt(s.lastWeight)} last time. Nice work.` };
      if (s.trend === 'down') return { cls: 'down', icon: I.down, text: `Down from ${wtxt(s.lastWeight)}, since last time felt too heavy.` };
      if (s.trend === 'reps') return { cls: 'up', icon: I.up, text: `Same weight, more reps: aim for ${s.reps} this time.` };
      return { cls: '', icon: I.info, text: `Same as last time. Hit ${en.repMax} ${unitWord(ex)} on every set to move up.` };
    }
    if (ex.load === 'band') {
      if (s.heavierBand) return { cls: 'up', icon: I.up, text: 'Use a heavier band than last time.' };
      if (s.isEstimate) return { cls: '', icon: I.info, text: 'Start with a medium band. Choose one where the last few reps feel hard.' };
    }
    if (s.trend === 'reps') return { cls: 'up', icon: I.up, text: `Up from ${s.lastReps} ${unitWord(ex)} last time.` };
    if (s.trend === 'down') return { cls: 'down', icon: I.down, text: `Scaled back from ${s.lastReps} ${unitWord(ex)} last time.` };
    return null;
  }

  function howtoBlock(ex, key) {
    if (!ex.steps.length && !ex.tip) return '';
    const open = S.howto.has(key);
    return `<button class="howto-toggle" data-action="howto" data-key="${key}" aria-expanded="${open}">${I.chev}How to do it</button>
      ${open ? `<div class="howto"><ol>${ex.steps.map(s => `<li>${esc(s)}</li>`).join('')}</ol>${ex.tip ? `<p class="tip"><b>Tip:</b> ${esc(ex.tip)}</p>` : ''}</div>` : ''}`;
  }

  function exerciseCard(en, i) {
    const ex = EX[en.exId];
    const s = en.suggested;
    const allDone = en.logs.every(l => l.done);
    const isCur = !allDone && i === curIndex(data().current);
    const fav = isFav(ex.id);
    const weighted = ex.load === 'weighted';
    const perHand = ex.equipment === 'dumbbells' && !ex.single;
    const note = noteFor(en);

    const wVal = weighted ? `${fmt(toDisp(s.weight))}<small> ${units()}</small>` : ex.load === 'band' ? 'Band' : 'Body';
    const repsVal = `${s.reps}${ex.unit === 'sec' ? '<small>s</small>' : ''}`;

    const rows = en.logs.map((l, si) => {
      const wCell = weighted
        ? `<input class="set-input" type="number" inputmode="decimal" min="0" step="any" data-i="${i}" data-s="${si}" data-f="weight" value="${l.weight != null ? fmt(toDisp(l.weight)) : ''}" placeholder="${fmt(toDisp(s.weight))}" aria-label="Set ${si + 1} weight in ${units()}">`
        : `<span class="set-static">${ex.load === 'band' ? (s.heavierBand ? 'Heavier band' : 'Band') : 'Bodyweight'}</span>`;
      return `<div class="set-grid set-row${l.done ? ' done' : ''}">
        <span class="set-n">${si + 1}</span>${wCell}
        <input class="set-input" type="number" inputmode="numeric" min="0" step="1" data-i="${i}" data-s="${si}" data-f="reps" value="${l.reps != null ? l.reps : ''}" placeholder="${s.reps}" aria-label="Set ${si + 1} ${unitWord(ex)}">
        <button type="button" class="check" data-action="check" data-i="${i}" data-s="${si}" aria-pressed="${l.done}" aria-label="Mark set ${si + 1} done">${I.check}</button>
      </div>`;
    }).join('');

    let unknown = '';
    if (weighted) {
      if (en.unknown) unknown = '<p class="hint" style="margin-top:10px">Using the suggested weight. Change it if it feels too light or too heavy.</p>';
      else if (en.logs.some(l => l.weight == null)) unknown = `<div class="unknown-row"><span class="hint">Not sure what to lift?</span><button type="button" class="link-btn" data-action="unknown" data-i="${i}">I don’t know, use ${wtxt(s.weight)}</button></div>`;
    }

    const timerBtn = ex.unit === 'sec' && !allDone
      ? `<button type="button" class="btn timer-btn" data-action="time-set" data-i="${i}">${I.timer}Start ${en.logs.find(l => !l.done).reps || s.reps}s timer</button>` : '';

    return `<article class="ex-card${allDone ? ' is-done' : ''}${isCur ? ' is-current' : ''}" id="ex-${i}">
      ${isCur ? `<p class="here">${I.play}You’re on this one</p>` : ''}
      <header class="ex-head">
        <span class="ex-num">${allDone ? I.check : i + 1}</span>
        <div class="grow"><h3>${esc(ex.name)}</h3><div class="tags">${tags(ex)}</div></div>
        <button type="button" class="icon-btn fav-btn${fav ? ' on' : ''}" data-action="fav" data-id="${ex.id}" aria-pressed="${fav}" aria-label="${fav ? 'Remove' : 'Add'} ${esc(ex.name)} ${fav ? 'from' : 'to'} favorites" title="Favorite">${fav ? I.heartFill : I.heart}</button>
        <button type="button" class="icon-btn" data-action="swap" data-i="${i}" aria-label="Swap ${esc(ex.name)} for a similar exercise" title="Swap exercise">${I.swap}</button>
      </header>
      <div class="targets">
        <div class="target"><span class="k">Sets</span><span class="v">${en.sets}</span></div>
        <div class="target"><span class="k">${ex.unit === 'sec' ? 'Time' : 'Reps'}</span><span class="v">${repsVal}</span></div>
        <div class="target"><span class="k">${perHand && weighted ? 'Per hand' : 'Weight'}</span><span class="v">${wVal}</span></div>
        <div class="target"><span class="k">Rest</span><span class="v">${en.rest}<small>s</small></span></div>
      </div>
      ${note ? `<p class="note ${note.cls}">${note.icon}<span>${note.text}</span></p>` : ''}
      ${timerBtn}
      ${howtoBlock(ex, 'l' + i)}
      <div class="sets">
        <div class="set-grid set-head"><span>Set</span><span>${weighted ? `Weight (${units()})` : ''}</span><span>${ex.unit === 'sec' ? 'Seconds' : 'Reps'}</span><span>Done</span></div>
        ${rows}
        ${unknown}
      </div>
      <div class="feel"><span class="label">How did it feel?</span>
        <div class="feel-opts">${Object.entries(FEEL).map(([k, f]) => `<button type="button" class="feel-btn ${k}" data-action="feel" data-i="${i}" data-value="${k}" aria-pressed="${en.feel === k}"><i></i>${f.label}</button>`).join('')}</div>
      </div>
    </article>`;
  }

  VIEWS.workout = () => {
    const w = data().current;
    if (!w) {
      return `<section class="screen"><div class="empty">
        <div class="icon-circle">${I.dumbbell}</div>
        <h1 class="h2">No workout yet</h1>
        <p class="sub">Generate a full-body session, or pick the muscles you want to train.</p>
        <a class="btn btn-primary btn-lg btn-block" href="#/home">${I.spark}Generate a workout</a>
        <a class="btn btn-ghost btn-lg btn-block" href="#/muscles">${I.body}Pick muscles</a>
      </div></section>`;
    }
    if (S.wEdit) return editWorkoutView(w);
    const c = counts(w);
    const t = timerState();
    const fabText = t
      ? `Resume · <b data-fab-time>${mmss(secsLeft(t))}</b> ${t.g.phase === 'rest' ? 'rest' : 'left'}`
      : c.done ? 'Resume guided mode' : 'Start guided mode';
    return `<section class="screen has-fab">
      <header class="page-head" style="margin-bottom:0">
        <p class="eyebrow">${GOALS[w.goal].label} · ${w.minutes} min</p>
        <h1 class="h1">${esc(w.title)}</h1>
        <div class="meta">
          <span class="pill">${I.list}${w.exercises.length} exercises</span>
          <span class="pill">${I.clock}~${w.estMin} min</span>
          <span class="pill">${I.layers}${c.total} sets</span>
        </div>
      </header>
      <div class="progress-row"><div class="progress"><i style="width:${c.pct}%"></i></div><span class="num">${c.done}/${c.total} sets</span></div>
      <div class="action-row">
        <button type="button" class="btn btn-primary btn-lg" data-action="start-guided">${I.play}${c.done ? 'Resume guided mode' : 'Start guided mode'}</button>
        <button type="button" class="btn btn-ghost btn-lg" data-action="w-edit" aria-label="Edit this workout" title="Edit workout">${I.pencil}</button>
        <button type="button" class="btn btn-ghost btn-lg" data-action="regenerate" aria-label="Generate a different workout" title="New workout">${I.refresh}</button>
      </div>
      <div class="callout">${I.flame}<span>Warm up for 3–5 minutes first: a brisk walk or light cardio, then one light set of your first exercise.</span></div>
      <div class="ex-list">${w.exercises.map(exerciseCard).join('')}</div>
      <div class="finish-wrap">
        <button type="button" class="btn btn-primary btn-lg btn-block" data-action="finish">${I.check}Finish workout</button>
        <button type="button" class="btn btn-ghost btn-block" data-action="discard">Discard workout</button>
      </div>
      <button type="button" class="fab-resume" data-action="start-guided" tabindex="-1" aria-hidden="true">${I.play}<span>${fabText}</span></button>
    </section>`;
  };

  /* ----- Editing the workout in progress ----- */
  function wStep(i, f, val, label) {
    return `<div class="mini-step"><span class="k">${label}</span>
      <div class="mini-ctl">
        <button type="button" data-action="w-step" data-i="${i}" data-f="${f}" data-d="-1" aria-label="Less ${label.toLowerCase()}">${I.minus}</button>
        <span class="num">${val}</span>
        <button type="button" data-action="w-step" data-i="${i}" data-f="${f}" data-d="1" aria-label="More ${label.toLowerCase()}">${I.plus}</button>
      </div></div>`;
  }

  function editCard(en, i, n) {
    const ex = EX[en.exId], sec = ex.unit === 'sec', weighted = ex.load === 'weighted';
    const logged = en.logs.filter(l => l.done).length;
    return `<article class="b-item">
      <header class="b-head">
        <span class="ex-num">${i + 1}</span>
        <div class="grow"><h3>${esc(ex.name)}</h3><div class="tags">${tags(ex)}${logged ? `<span class="tag">${logged} logged</span>` : ''}</div></div>
        <div class="b-tools">
          <button type="button" class="icon-btn sm" data-action="w-move" data-i="${i}" data-d="-1" aria-label="Move ${esc(ex.name)} up"${i === 0 ? ' disabled' : ''}>${I.up}</button>
          <button type="button" class="icon-btn sm" data-action="w-move" data-i="${i}" data-d="1" aria-label="Move ${esc(ex.name)} down"${i === n - 1 ? ' disabled' : ''}>${I.down}</button>
          <button type="button" class="icon-btn sm" data-action="w-remove" data-i="${i}" aria-label="Remove ${esc(ex.name)}">${I.x}</button>
        </div>
      </header>
      <div class="mini-steps">
        ${wStep(i, 'sets', en.sets, 'Sets')}
        ${wStep(i, 'reps', `${en.suggested.reps}${sec ? 's' : ''}`, sec ? 'Seconds' : 'Reps')}
        ${weighted ? wStep(i, 'weight', fmt(toDisp(en.suggested.weight)), units()) : ''}
        ${wStep(i, 'rest', `${en.rest}s`, 'Rest')}
      </div>
    </article>`;
  }

  function editWorkoutView(w) {
    const n = w.exercises.length;
    const p = S.wPick || (S.wPick = { picking: false, muscle: null, q: '' });
    return `<section class="screen">
      <header class="page-head"><p class="eyebrow">Editing</p><h1 class="h1">Edit this workout</h1>
        <p class="sub">Change sets, ${'reps'}, weight and rest, reorder, or add and remove exercises. Sets you’ve logged stay logged.</p></header>
      <form class="card" onsubmit="return false">
        <label class="field"><span class="label">Workout name</span>
          <input class="input" name="wtitle" maxlength="40" value="${esc(w.title)}" autocomplete="off"></label>
      </form>
      <p class="group-label">Exercises<span>${n ? `${n} · ~${G.estMinutes(w.exercises)} min` : 'None yet'}</span></p>
      <div class="b-list">${w.exercises.map((en, i) => editCard(en, i, n)).join('')}</div>
      ${p.picking ? picker({ items: w.exercises, muscle: p.muscle, q: p.q }, 'w') : `<button type="button" class="btn btn-ghost btn-lg btn-block" data-action="w-pick" style="margin-top:${n ? 12 : 0}px">${I.plus}Add exercises</button>`}
      <div class="finish-wrap">
        <button type="button" class="btn btn-primary btn-lg btn-block" data-action="w-edit">${I.check}Done editing</button>
      </div>
    </section>`;
  }

  /* ---------------- Guided mode ---------------- */
  function nextOpen(w, start, skipIndex) {
    const n = w.exercises.length;
    for (let k = 0; k < n; k++) {
      const i = (start + k) % n;
      if (i === skipIndex) continue;
      const s = w.exercises[i].logs.findIndex(l => !l.done);
      if (s >= 0) return { i, s };
    }
    return null;
  }

  /* Which exercise you're on (or resting before). */
  function curIndex(w) {
    if (!w) return null;
    const g = w.guided;
    if (!g) { const p = nextOpen(w, 0); return p ? p.i : null; }
    if (g.phase === 'rest') return g.ni;
    if (g.phase === 'done') return null;
    if (g.phase === 'feel') { const p = nextOpen(w, g.i + 1); return p ? p.i : g.i; }
    return g.i;
  }

  /* The countdown that's running, if any: a rest, or a timed set. */
  function timerState() {
    const w = data().current, g = w && w.guided;
    if (!g) return null;
    if (g.phase === 'rest') return { g, end: g.restEnd, total: g.restTotal };
    if (g.phase === 'timing') return { g, end: g.timeEnd, total: g.timeTotal };
    return null;
  }
  const secsLeft = t => Math.max(0, Math.ceil((t.end - Date.now()) / 1000));

  function resetGuided(w) {
    if (timerState()) window.Alerts.cancel();
    delete w.guided;
    stopTick();
  }

  function ensureGuided(w) {
    if (!w.guided) {
      const pos = nextOpen(w, 0);
      w.guided = pos ? { i: pos.i, s: pos.s, phase: 'work' } : { phase: 'done' };
      save();
    }
    return w.guided;
  }

  function stepper(field, value, label) {
    return `<div class="stepper">
      <button type="button" data-action="step" data-f="${field}" data-d="-1" aria-label="Decrease ${label}">${I.minus}</button>
      <div class="val"><input type="number" inputmode="decimal" min="0" step="any" data-g="${field}" value="${value}" aria-label="${label}"><small>${label}</small></div>
      <button type="button" data-action="step" data-f="${field}" data-d="1" aria-label="Increase ${label}">${I.plus}</button>
    </div>`;
  }

  const RING_R = 96, RING_C = 2 * Math.PI * RING_R;
  const mmss = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

  VIEWS.guided = () => {
    const w = data().current;
    const g = ensureGuided(w);
    const c = counts(w);
    const n = w.exercises.length;
    let body = '', actions = '';

    if (g.phase === 'work') {
      const en = w.exercises[g.i], ex = EX[en.exId], l = en.logs[g.s];
      const weighted = ex.load === 'weighted', timed = ex.unit === 'sec';
      const curW = l.weight != null ? l.weight : en.suggested.weight;
      const curR = l.reps != null ? l.reps : en.suggested.reps;
      const perHand = ex.equipment === 'dumbbells' && !ex.single;
      const note = noteFor(en);
      body = `<div class="g-ex">
          <p class="eyebrow">Exercise ${g.i + 1} of ${n}</p>
          <h1 class="h1">${esc(ex.name)}</h1>
          <div class="tags">${tags(ex)}</div>
        </div>
        <div class="set-dots" aria-hidden="true">${en.logs.map((x, si) => `<i class="${x.done ? 'done' : si === g.s ? 'now' : ''}"></i>`).join('')}</div>
        <div class="big-target"><span class="n" data-timer-n>${timed ? curR : en.suggested.reps}</span><span class="u">${unitWord(ex)}${weighted ? ` at ${wtxt(en.suggested.weight)}` : ''} · set ${g.s + 1} of ${en.sets}</span></div>
        <div class="steppers">
          ${weighted ? stepper('weight', fmt(toDisp(curW)), `${units()}${perHand ? ' per hand' : ''} used`) : ''}
          ${stepper('reps', curR, timed ? 'seconds on the timer' : `${unitWord(ex)} done`)}
        </div>
        ${note && (note.cls || en.suggested.isEstimate) ? `<p class="note ${note.cls}">${note.icon}<span>${note.text}</span></p>` : ''}
        ${howtoBlock(ex, 'g' + g.i)}`;
      actions = timed
        ? `<button type="button" class="btn btn-primary btn-lg btn-block" data-action="start-timer">${I.timer}<span>Start <span data-timer-label>${curR}</span>s timer</span></button>
        <div class="row"><button type="button" class="btn btn-ghost" data-action="complete-set">${I.check}Log without timer</button>
          <button type="button" class="btn btn-ghost" data-action="skip-ex">${I.skip}Skip</button></div>`
        : `<button type="button" class="btn btn-primary btn-lg btn-block" data-action="complete-set">${I.check}Complete set</button>
        <button type="button" class="btn btn-ghost btn-block" data-action="skip-ex">${I.skip}Skip exercise</button>`;
    } else if (g.phase === 'timing') {
      const en = w.exercises[g.i], ex = EX[en.exId];
      body = `<div class="rest timing">
          <p class="eyebrow">Set ${g.s + 1} of ${en.sets}</p>
          <h1 class="h2" style="margin-top:4px">${esc(ex.name)}</h1>
          ${ring(secsLeft(timerState()), g.timeTotal, 'keep going')}
          <p class="sub" style="margin-top:18px">You’ll hear a chime at zero.</p>
        </div>`;
      actions = `<div class="row"><button type="button" class="btn btn-ghost btn-lg" data-action="timer-cancel">${I.x}Cancel</button>
        <button type="button" class="btn btn-ghost btn-lg" data-action="add-rest">${I.plus}15s</button></div>
        <button type="button" class="btn btn-primary btn-lg btn-block" data-action="timer-done">${I.check}Done early</button>`;
    } else if (g.phase === 'rest') {
      const nen = w.exercises[g.ni], nex = EX[nen.exId];
      const nl = nen.logs[g.ns];
      const nW = nl.weight != null ? nl.weight : nen.suggested.weight;
      const nR = nex.unit === 'sec' && nl.reps != null ? nl.reps : nen.suggested.reps;
      body = `<div class="rest">
          <p class="eyebrow">Rest</p>
          ${ring(secsLeft(timerState()), g.restTotal, 'remaining')}
          <div class="up-next"><span class="eyebrow">Up next</span><b>${esc(nex.name)}</b>
            <span class="sub">Set ${g.ns + 1} of ${nen.sets} · ${nR} ${unitWord(nex)}${nex.load === 'weighted' ? ` at ${wtxt(nW)}` : ''}</span></div>
          ${alertPrompt()}
        </div>`;
      actions = `<div class="row"><button type="button" class="btn btn-ghost btn-lg" data-action="add-rest">${I.plus}15s</button>
        <button type="button" class="btn btn-primary btn-lg" data-action="skip-rest">Skip rest ${I.chev}</button></div>`;
    } else if (g.phase === 'feel') {
      const ex = EX[w.exercises[g.i].exId];
      body = `<div class="g-ex"><p class="eyebrow">Exercise ${g.i + 1} done</p>
          <h1 class="h1">How did ${esc(ex.name)} feel?</h1>
          <p class="sub" style="margin-top:8px">This tunes your weights and reps for next time.</p></div>
        <div class="feel-big">${Object.entries(FEEL).map(([k, f]) => `<button type="button" class="feel-btn ${k}" data-action="g-feel" data-value="${k}"><i></i>${f.label}<small>${f.hint}</small></button>`).join('')}</div>`;
    } else {
      body = `<div class="celebrate"><div class="badge">${I.check}</div>
          <h1 class="h1">All sets done!</h1>
          <p class="sub" style="margin-top:8px">Save the workout to lock in your progress and see next time’s targets.</p></div>`;
      actions = `<button type="button" class="btn btn-primary btn-lg btn-block" data-action="finish">${I.trophy}Finish & save</button>
        <button type="button" class="btn btn-ghost btn-block" data-action="exit-guided">Back to list</button>`;
    }

    return `<section class="screen guided">
      <div class="g-top">
        <button type="button" class="icon-btn" data-action="exit-guided" aria-label="Exit guided mode">${I.x}</button>
        <div class="progress"><i style="width:${c.pct}%"></i></div>
        <span class="g-count">${c.done}/${c.total}</span>
      </div>
      <div class="g-body">${body}</div>
      <div class="g-actions">${actions}</div>
    </section>`;
  };

  function ring(remaining, total, label) {
    const frac = total ? remaining / total : 0;
    return `<div class="ring">
      <svg viewBox="0 0 220 220" aria-hidden="true"><circle class="track" cx="110" cy="110" r="${RING_R}"/><circle class="bar" id="ring-bar" cx="110" cy="110" r="${RING_R}" stroke-dasharray="${RING_C}" stroke-dashoffset="${RING_C * (1 - frac)}"/></svg>
      <div class="time"><b id="ring-time" role="timer" aria-live="off">${mmss(remaining)}</b><span>${label}</span></div>
    </div>`;
  }

  const ASKED_KEY = 'liftassist.alertsAsked';
  function alertPrompt() {
    const st = window.Alerts.status();
    let asked = false;
    try { asked = !!localStorage.getItem(ASKED_KEY); } catch (e) { /* ignore */ }
    if (asked || (st !== 'off' && st !== 'install')) return '';
    if (st === 'install') {
      return `<p class="alert-cta static">${I.bell}<span>To get a notification when rest ends, add LiftAssist to your Home Screen (Share, then Add to Home Screen).</span>
        <button type="button" class="link-btn" data-action="alerts-dismiss" aria-label="Dismiss">${I.x}</button></p>`;
    }
    return `<p class="alert-cta">${I.bell}<button type="button" class="link-btn grow" data-action="alerts-on">Notify me when rest ends, even in other apps</button>
      <button type="button" class="link-btn" data-action="alerts-dismiss" aria-label="Dismiss">${I.x}</button></p>`;
  }

  /* One ticker for rests and timed sets. It keeps running on the workout
   * list too, so the floating button shows the countdown. */
  function tick() {
    const t = timerState();
    if (!t) { stopTick(); return; }
    const remaining = secsLeft(t);
    if (remaining !== S.lastSec) {
      if (remaining > 0 && remaining <= 3 && S.lastSec != null && S.lastSec > remaining && document.visibilityState === 'visible') window.Alerts.sound('tick');
      S.lastSec = remaining;
    }
    if (remaining <= 0) { stopTick(); timerDone(t); return; }
    const el = document.getElementById('ring-time');
    const bar = document.getElementById('ring-bar');
    if (el) el.textContent = mmss(remaining);
    if (bar) bar.setAttribute('stroke-dashoffset', RING_C * (1 - remaining / t.total));
    const fab = document.querySelector('[data-fab-time]');
    if (fab) fab.textContent = mmss(remaining);
  }
  function stopTick() { if (S.tick) { clearInterval(S.tick); S.tick = null; } }
  function ensureTicker() {
    if (timerState()) { if (!S.tick) { S.lastSec = null; S.tick = setInterval(tick, 250); tick(); } }
    else stopTick();
  }

  /* A rest or timed set reached zero. */
  function timerDone(t) {
    const g = t.g, w = data().current;
    const late = Date.now() - t.end > 5000;   // you were away; the phone already told you
    window.Alerts.cancel();
    if (!late) window.Alerts.sound('end');
    if (g.phase === 'rest') {
      Object.assign(g, { phase: 'work', i: g.ni, s: g.ns });
      if (!late && S.route !== 'guided') toast(`Rest’s over. Next: ${EX[w.exercises[g.i].exId].name}`);
    } else {
      finishTimedSet(g, g.timeTotal);
      if (!late && S.route !== 'guided') toast('Time’s up. Set logged.');
    }
    save();
    if (S.route === 'guided' || S.route === 'workout') render();
  }

  function enterGuided() {
    if ('wakeLock' in navigator && !S.wake) {
      navigator.wakeLock.request('screen').then(l => { S.wake = l; l.addEventListener('release', () => { S.wake = null; }); }).catch(() => {});
    }
  }
  function leaveGuided() {
    if (S.wake) { S.wake.release().catch(() => {}); S.wake = null; }
  }

  function startRest(ni, ns, secs) {
    const w = data().current, g = w.guided;
    Object.assign(g, { phase: 'rest', ni, ns, restEnd: Date.now() + secs * 1000, restTotal: secs });
    alertFor(g);
    save();
  }

  /* Tell the phone about the countdown: notification, Live Activity, push. */
  function alertFor(g) {
    const w = data().current;
    if (g.phase === 'rest') {
      const nen = w.exercises[g.ni], nex = EX[nen.exId];
      window.Alerts.start({
        at: g.restEnd, kind: 'rest', label: 'Rest', next: nex.name,
        title: 'Rest is over',
        body: `Up next: ${nex.name}, set ${g.ns + 1} of ${nen.sets}`
      });
    } else if (g.phase === 'timing') {
      const en = w.exercises[g.i], ex = EX[en.exId];
      window.Alerts.start({
        at: g.timeEnd, kind: 'set', label: ex.name, next: `Set ${g.s + 1} of ${en.sets}`,
        title: 'Time’s up',
        body: `${ex.name}: set ${g.s + 1} of ${en.sets} is done`
      });
    }
  }

  /* After a set is logged: rest before the next set, or rate the exercise. */
  function afterSet(g, en) {
    const nextS = en.logs.findIndex(l => !l.done);
    if (nextS >= 0) startRest(g.i, nextS, en.rest);
    else { g.phase = 'feel'; save(); }
  }

  function finishTimedSet(g, secs) {
    const w = data().current, en = w.exercises[g.i], l = en.logs[g.s];
    l.reps = Math.max(1, Math.round(secs));
    markDone(en, l);
    delete g.timeEnd; delete g.timeTotal;
    g.phase = 'work';
    afterSet(g, en);
  }

  /* ---------------- Dates & plan helpers ---------------- */
  const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  const DAYS_SHORT = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const pad = n => String(n).padStart(2, '0');
  const isoDay = t => { const x = new Date(t); return `${x.getFullYear()}-${pad(x.getMonth() + 1)}-${pad(x.getDate())}`; };
  const weekdayIdx = t => (new Date(t).getDay() + 6) % 7;
  const weekStart = t => { const x = new Date(t); x.setHours(0, 0, 0, 0); x.setDate(x.getDate() - weekdayIdx(x)); return x; };
  const addDays = (t, n) => { const x = new Date(t); x.setDate(x.getDate() + n); return x; };
  const shortDate = t => new Date(t).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  const UPPER = ['chest', 'lats', 'shoulders', 'biceps', 'triceps'];
  const LOWER = ['quads', 'hamstrings', 'glutes', 'calves', 'abs'];
  const PLAN_PRESETS = {
    full3: { label: 'Full body × 3', days: { 0: { kind: 'full' }, 2: { kind: 'full' }, 4: { kind: 'full' } } },
    ppl: { label: 'Push / Pull / Legs', days: { 0: { kind: 'muscles', muscles: PRESETS.Push }, 2: { kind: 'muscles', muscles: PRESETS.Pull }, 4: { kind: 'muscles', muscles: PRESETS.Legs } } },
    ul: { label: 'Upper / Lower', days: { 0: { kind: 'muscles', muscles: UPPER }, 1: { kind: 'muscles', muscles: LOWER }, 3: { kind: 'muscles', muscles: UPPER }, 4: { kind: 'muscles', muscles: LOWER } } }
  };

  function planFor(t) {
    const e = data().plan.days[weekdayIdx(t)];
    if (!e) return null;
    if (!e.repeat && e.weekOf !== isoDay(weekStart(t))) return null;
    return e;
  }
  function planLabel(e) {
    if (e.kind === 'rest') return 'Rest day';
    if (e.kind === 'full') return 'Full body';
    if (e.kind === 'muscles') {
      const m = e.muscles || [];
      if (sameSet(m, PRESETS.Push)) return 'Push day';
      if (sameSet(m, PRESETS.Pull)) return 'Pull day';
      if (sameSet(m, PRESETS.Legs)) return 'Leg day';
      if (sameSet(m, UPPER)) return 'Upper body';
      if (sameSet(m, LOWER)) return 'Lower body';
      return m.length <= 3 ? m.map(x => BM.LABELS[x].short).join(' + ') : `${m.length}-muscle mix`;
    }
    const t = data().templates.find(x => x.id === e.templateId);
    return t ? t.name : 'Saved workout (deleted)';
  }
  const sameSet = (a, b) => a.length === b.length && a.every(x => b.includes(x));
  const doneOn = iso => data().history.some(h => isoDay(h.completedAt) === iso);
  const findWorkout = id => data().history.find(w => w.id === id);
  const durationMin = w => Math.max(1, Math.round((w.completedAt - (w.startedAt || w.createdAt)) / 60000));

  function weekStreak() {
    const weeks = new Set(data().history.map(h => isoDay(weekStart(h.completedAt))));
    let t = weekStart(Date.now());
    if (!weeks.has(isoDay(t))) t = addDays(t, -7);
    let n = 0;
    while (weeks.has(isoDay(t))) { n++; t = addDays(t, -7); }
    return n;
  }

  function weekStrip() {
    const ws = weekStart(Date.now()), today = weekdayIdx(Date.now());
    return `<div class="week-strip">${DAYS_SHORT.map((d, i) => {
      const date = addDays(ws, i), e = planFor(date), done = doneOn(isoDay(date));
      const cls = done ? 'done' : e && e.kind !== 'rest' ? 'planned' : e ? 'rest' : '';
      return `<a class="wd ${cls}${i === today ? ' today' : ''}${i < today && !done ? ' past' : ''}" href="#/plan" aria-label="${DAYS[i]}: ${done ? 'done' : e ? esc(planLabel(e)) : 'nothing planned'}">
        <small>${d[0]}</small><span>${done ? I.check : date.getDate()}</span></a>`;
    }).join('')}</div>`;
  }

  function todayCard() {
    const d = data(), now = Date.now(), iso = isoDay(now), e = planFor(now);
    let main;
    if (d.current && d.current.planDate === iso) {
      main = `<p class="eyebrow">Today</p><p class="today-title">${esc(d.current.title)}</p>
        <a class="btn btn-primary btn-block" href="#/workout" style="margin-top:12px">${I.play}Continue today’s workout</a>`;
    } else if (doneOn(iso)) {
      main = `<p class="eyebrow">Today</p><p class="today-title done">${I.check}Done for today</p><p class="sub">Nice work. Recovery is part of getting stronger.</p>`;
    } else if (!e) {
      main = `<p class="eyebrow">Today</p><p class="today-title">Nothing planned</p>
        <a class="link-btn" href="#/plan">Plan your week ${I.chev}</a>`;
    } else if (e.kind === 'rest') {
      main = `<p class="eyebrow">Today</p><p class="today-title">Rest day</p><p class="sub">Let your muscles recover. Feel like moving anyway? Generate something below.</p>`;
    } else {
      main = `<p class="eyebrow">Today · ${DAYS[weekdayIdx(now)]}</p><p class="today-title">${esc(planLabel(e))}</p>
        <button type="button" class="btn btn-primary btn-block" data-action="start-plan" style="margin-top:12px">${I.play}Start today’s workout</button>`;
    }
    return `<div class="card today-card">${weekStrip()}<div class="today-main">${main}</div></div>`;
  }

  /* ---------------- Weekly plan ---------------- */
  function planEditor(i, e) {
    const d = data();
    const v = S.planDraft || { kind: e ? e.kind : 'full', muscles: e && e.muscles ? e.muscles : [], templateId: e ? e.templateId : null, repeat: e ? e.repeat : true };
    let extra = '';
    if (v.kind === 'muscles') {
      extra = `<div class="field"><span class="label">Muscles</span><div class="chips">${Object.keys(BM.LABELS).map(m => checkbox('muscles', m, BM.LABELS[m].name, v.muscles.includes(m))).join('')}</div></div>`;
    } else if (v.kind === 'template') {
      extra = d.templates.length
        ? `<div class="field"><span class="label">Saved workout</span><div class="opts">${d.templates.map(t => option('templateId', t.id, esc(t.name), `${t.exerciseIds.length} exercises · ${GOALS[t.goal] ? GOALS[t.goal].label : ''}`, v.templateId === t.id)).join('')}</div></div>`
        : '<p class="hint" style="margin-top:14px">No saved workouts yet. Finish a workout, then tap “Save workout” on its summary to reuse it here.</p>';
    } else if (v.kind === 'full') {
      extra = '<p class="hint" style="margin-top:14px">A fresh full-body workout using your goal, time and equipment from the Today tab.</p>';
    }
    return `<form class="plan-editor" id="plan-form" data-day="${i}" onsubmit="return false">
      <div class="field"><span class="label">${DAYS[i]}</span>
        <div class="seg seg-4">${radio('kind', 'full', 'Full body', v.kind === 'full')}${radio('kind', 'muscles', 'Muscles', v.kind === 'muscles')}${radio('kind', 'template', 'Saved', v.kind === 'template')}${radio('kind', 'rest', 'Rest', v.kind === 'rest')}</div></div>
      ${extra}
      <div class="field"><span class="label">Repeat</span>
        <div class="seg">${radio('repeat', 'yes', 'Every week', v.repeat)}${radio('repeat', 'no', 'This week only', !v.repeat)}</div></div>
      <div class="row" style="margin-top:16px">
        ${e ? '<button type="button" class="btn btn-ghost" data-action="plan-clear">Clear</button>' : ''}
        <button type="button" class="btn btn-primary grow" data-action="plan-save">${I.check}Save ${DAYS[i]}</button>
      </div>
    </form>`;
  }

  function readPlanForm(form) {
    const f = new FormData(form);
    return { kind: f.get('kind') || 'full', muscles: f.getAll('muscles'), templateId: f.get('templateId'), repeat: f.get('repeat') !== 'no' };
  }

  VIEWS.plan = () => {
    const d = data(), ws = weekStart(Date.now()), today = weekdayIdx(Date.now());
    const hasPlan = Object.keys(d.plan.days).length > 0;
    const rows = DAYS.map((name, i) => {
      const date = addDays(ws, i), e = planFor(date), done = doneOn(isoDay(date)), open = S.planEdit === i;
      const sub = e ? (e.repeat ? 'Every week' : 'This week only') : 'Tap to plan';
      return `<div class="day-row${i === today ? ' today' : ''}${open ? ' open' : ''}">
        <button type="button" class="day-main" data-action="plan-edit" data-day="${i}" aria-expanded="${open}">
          <span class="day-badge"><small>${DAYS_SHORT[i]}</small><b>${date.getDate()}</b></span>
          <span class="grow"><span class="day-title${e ? '' : ' muted'}">${e ? esc(planLabel(e)) : 'Nothing planned'}</span><span class="day-sub">${e && e.repeat ? I.refresh : ''}${sub}</span></span>
          ${done ? `<span class="done-chip">${I.check}Done</span>` : ''}
          <span class="chev">${I.chev}</span>
        </button>
        ${open ? planEditor(i, e) : ''}
      </div>`;
    }).join('');

    const tpls = d.templates.map(t => `<div class="tpl-row">
        <span class="grow"><b>${esc(t.name)}</b><span class="sub">${t.exerciseIds.length} exercises · ${t.exerciseIds.slice(0, 3).map(id => EX[id] ? EX[id].name : '').join(', ')}${t.exerciseIds.length > 3 ? '…' : ''}</span></span>
        <a class="icon-btn" href="#/build/${t.id}" aria-label="Edit ${esc(t.name)}" title="Edit">${I.pencil}</a>
        <button type="button" class="icon-btn" data-action="tpl-start" data-id="${t.id}" aria-label="Start ${esc(t.name)} now" title="Start now">${I.play}</button>
        <button type="button" class="icon-btn" data-action="tpl-delete" data-id="${t.id}" aria-label="Delete ${esc(t.name)}" title="Delete">${I.trash}</button>
      </div>`).join('');

    return `<section class="screen">
      <header class="page-head"><p class="eyebrow">Week of ${shortDate(ws)}</p><h1 class="h1">Weekly plan</h1>
        <p class="sub">Choose what you’ll train each day. Repeating days come back every week.</p></header>
      <div class="chips"><span class="label" style="margin:0 4px 0 0;align-self:center">Quick setup</span>${Object.entries(PLAN_PRESETS).map(([k, p]) => `<button type="button" class="chip" data-action="plan-preset" data-preset="${k}"><span>${p.label}</span></button>`).join('')}</div>
      <div class="day-list">${rows}</div>
      ${hasPlan ? '<button type="button" class="link-btn" data-action="plan-reset" style="margin-top:10px;color:var(--muted)">Clear whole plan</button>' : ''}
      <div class="card section">
        <div class="card-title"><h2 class="h2">Your workouts</h2><span class="eyebrow">${d.templates.length}</span></div>
        ${tpls || '<p class="hint">Build your own workout below, or finish a generated one and tap “Save workout” to repeat it. Weights still progress each time.</p>'}
        <div class="tpl-actions">
          <a class="btn btn-primary btn-block" href="#/build">${I.plus}Build your own workout</a>
          <a class="btn btn-block" href="#/exercises">${I.list}Manage exercises</a>
        </div>
      </div>
    </section>`;
  };

  /* ---------------- Workout report (summary + history detail) ---------------- */
  function setsText(en) {
    const ex = EX[en.exId];
    const done = en.logs.filter(l => l.done);
    if (!done.length) return 'Skipped';
    const unit = ex.unit === 'sec' ? 's' : '';
    if (ex.load === 'weighted') {
      const same = done.every(l => Math.abs((l.weight || 0) - (done[0].weight || 0)) < 0.01);
      if (same) return `${wtxt(done[0].weight)} × ${done.map(l => l.reps + unit).join(', ')}`;
      return done.map(l => `${fmt(toDisp(l.weight))}×${l.reps}${unit}`).join(', ');
    }
    return `${done.map(l => l.reps + unit).join(', ')} ${ex.unit === 'sec' ? '' : 'reps'}`;
  }

  function prText(p) {
    const ex = EX[p.exId];
    if (p.type === 'weight') return `Heaviest ever: ${wtxt(p.weight)} × ${p.reps} (was ${wtxt(p.prev)})`;
    if (p.type === 'reps') return `More reps at ${wtxt(p.weight)}: ${p.reps}`;
    return `Most ${ex && ex.unit === 'sec' ? 'seconds' : 'reps'} in a set: ${p.reps} (was ${p.prev})`;
  }

  function report(w, fresh) {
    const c = counts(w);
    let volLb = 0;
    w.exercises.forEach(en => {
      const ex = EX[en.exId];
      if (ex && ex.load === 'weighted' && ex.unit !== 'sec') {
        en.logs.forEach(l => { if (l.done && l.weight && l.reps) volLb += l.weight * l.reps * (ex.equipment === 'dumbbells' && !ex.single ? 2 : 1); });
      }
    });
    const vol = Math.round(toDisp(volLb));
    const date = new Date(w.completedAt).toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' });
    const prs = w.prs || [];
    const saved = data().templates.some(t => t.fromWorkout === w.id);
    const items = (w.changes || []).map(ch => {
      const ex = EX[ch.exId];
      let change;
      if (ch.load === 'weighted') change = `<s>${wtxt(ch.before.weight)} × ${ch.before.reps}</s> → ${wtxt(ch.after.weight)} × ${ch.after.reps}${ch.unit === 'sec' ? 's' : ''}`;
      else change = `<s>${ch.before.reps}</s> → ${ch.after.reps} ${ex ? unitWord(ex) : 'reps'}`;
      const icon = ch.trend === 'up' ? I.up : ch.trend === 'down' ? I.down : I.same;
      return `<div class="next-item"><span class="trend ${ch.trend}">${icon}</span>
        <div><b>${esc(ch.name)}</b><div class="change">${change}</div><p>${esc(ch.msg)}</p></div></div>`;
    }).join('');
    const did = w.exercises.map(en => `<div class="did-row"><b>${esc(EX[en.exId] ? EX[en.exId].name : en.exId)}</b><span class="num">${setsText(en)}</span>${en.feel ? `<i class="feel-dot ${en.feel}" title="${FEEL[en.feel].label}"></i>` : ''}</div>`).join('');

    const head = fresh
      ? `<div class="celebrate"><div class="badge">${I.trophy}</div><h1 class="h1">Workout complete</h1><p class="sub" style="margin-top:6px">${esc(w.title)} · ${date}</p></div>`
      : `<a class="back" href="#/progress">${I.back}History</a><header class="page-head"><p class="eyebrow">${date}</p><h1 class="h1">${esc(w.title)}</h1></header>`;

    return `<section class="screen">
      ${head}
      <div class="stats">
        <div class="stat"><b>${durationMin(w)}</b><span>Minutes</span></div>
        <div class="stat"><b>${c.done}</b><span>Sets</span></div>
        <div class="stat"><b>${vol.toLocaleString()}</b><span>${units()} lifted</span></div>
      </div>
      ${prs.length ? `<div class="card pr-card section"><div class="card-title"><h2 class="h2">${I.trophy}New personal record${prs.length > 1 ? 's' : ''}</h2></div>
        ${prs.map(p => `<div class="pr-item"><b>${esc(EX[p.exId] ? EX[p.exId].name : p.exId)}</b><span>${prText(p)}</span></div>`).join('')}</div>` : ''}
      <div class="card section"><div class="card-title"><h2 class="h2">What you did</h2></div>${did}</div>
      <div class="card section">
        <div class="card-title"><h2 class="h2">Next time</h2><span class="eyebrow">Auto-adjusted</span></div>
        <div class="next-list">${items || '<p class="hint">No sets were logged.</p>'}</div>
      </div>
      <div class="finish-wrap">
        ${saved ? `<p class="hint" style="text-align:center">${I.check} Saved to your workouts</p>` : `<button type="button" class="btn btn-block" data-action="save-template" data-id="${w.id}">${I.bookmark}Save workout to repeat it</button>`}
        ${fresh ? '<a class="btn btn-primary btn-lg btn-block" href="#/home">Done</a>' : `<button type="button" class="btn btn-danger btn-block" data-action="delete-history" data-id="${w.id}">${I.trash}Delete from history</button>`}
      </div>
    </section>`;
  }

  VIEWS.summary = () => report(lastSummary(), true);
  VIEWS.history = () => report(findWorkout(routeParam()), false);

  /* ---------------- Progress: history + records ---------------- */
  function historyList() {
    const d = data();
    if (!d.history.length) {
      return `<div class="empty"><div class="icon-circle">${I.chart}</div><h2 class="h2">No workouts yet</h2>
        <p class="sub">Finished workouts show up here, along with your personal records.</p>
        <a class="btn btn-primary btn-lg btn-block" href="#/home">${I.spark}Start a workout</a></div>`;
    }
    const thisWeek = isoDay(weekStart(Date.now())), lastWeek = isoDay(addDays(weekStart(Date.now()), -7));
    const groups = [];
    d.history.forEach(w => {
      const k = isoDay(weekStart(w.completedAt));
      let g = groups.find(x => x.k === k);
      if (!g) { g = { k, ws: weekStart(w.completedAt), items: [] }; groups.push(g); }
      g.items.push(w);
    });
    return groups.map(g => {
      const label = g.k === thisWeek ? 'This week' : g.k === lastWeek ? 'Last week' : `${shortDate(g.ws)} – ${shortDate(addDays(g.ws, 6))}`;
      return `<p class="group-label">${label}<span>${g.items.length} workout${g.items.length > 1 ? 's' : ''}</span></p>
        <div class="card list-card">${g.items.map(w => {
          const c = counts(w), dt = new Date(w.completedAt), prs = (w.prs || []).length;
          return `<a class="hist-row" href="#/history/${w.id}">
            <span class="hist-date"><small>${DAYS_SHORT[weekdayIdx(dt)]}</small><b>${dt.getDate()}</b></span>
            <span class="grow"><b>${esc(w.title)}</b><span class="sub">${c.done} sets · ${durationMin(w)} min${prs ? ` · <em class="pr-tag">${prs} PR${prs > 1 ? 's' : ''}</em>` : ''}</span></span>
            <span class="chev">${I.chev}</span></a>`;
        }).join('')}</div>`;
    }).join('');
  }

  function recordsList() {
    const rec = window.Records.compute(data().history);
    const list = Object.values(rec).filter(r => EX[r.exId]).sort((a, b) => b.last - a.last);
    if (!list.length) {
      return `<div class="empty"><div class="icon-circle">${I.trophy}</div><h2 class="h2">No records yet</h2>
        <p class="sub">Your best lifts, most reps and longest holds are tracked automatically as you log sets.</p></div>`;
    }
    return `<div class="card list-card">${list.map(r => {
      const ex = EX[r.exId];
      let main, sub;
      if (r.heaviest) {
        main = `${wtxt(r.heaviest.weight)} <small>× ${r.heaviest.reps}${ex.unit === 'sec' ? 's' : ''}</small>`;
        sub = r.e1rm ? `Est. one-rep max ${wtxt(Math.round(toDisp(r.e1rm.value)) * (units() === 'kg' ? KG : 1))}` : 'Heaviest';
      } else if (r.most) {
        main = `${r.most.reps} <small>${ex.unit === 'sec' ? 'sec' : 'reps'}</small>`;
        sub = ex.unit === 'sec' ? 'Longest hold' : 'Most reps in a set';
      } else return '';
      return `<div class="rec-row"><span class="grow"><b>${esc(ex.name)}</b><span class="sub">${sub} · ${r.sessions} session${r.sessions > 1 ? 's' : ''}</span></span>
        <span class="rec-val"><span class="num">${main}</span><small>${shortDate(r.last)}</small></span></div>`;
    }).join('')}</div>`;
  }

  VIEWS.progress = () => {
    const d = data(), tab = S.progTab || 'history';
    const thisWeek = d.history.filter(h => isoDay(weekStart(h.completedAt)) === isoDay(weekStart(Date.now()))).length;
    return `<section class="screen">
      <header class="page-head"><p class="eyebrow">Progress</p><h1 class="h1">Your progress</h1></header>
      <div class="stats" style="margin-top:0">
        <div class="stat"><b>${d.history.length}</b><span>Workouts</span></div>
        <div class="stat"><b>${thisWeek}</b><span>This week</span></div>
        <div class="stat"><b>${weekStreak()}</b><span>Week streak</span></div>
      </div>
      <div class="seg-btns" role="tablist">
        <button type="button" role="tab" aria-selected="${tab === 'history'}" data-action="prog-tab" data-tab="history">History</button>
        <button type="button" role="tab" aria-selected="${tab === 'records'}" data-action="prog-tab" data-tab="records">Personal records</button>
      </div>
      <div class="prog-body">${tab === 'history' ? historyList() : recordsList()}</div>
    </section>`;
  };

  /* ---------------- Custom exercises + workout builder ---------------- */
  const MUSCLE_KEYS = Object.keys(BM.LABELS);
  const ALL_EQUIP = { bodyweight: 'Bodyweight', ...EQUIP };
  const LOADS = {
    weighted: { label: 'Weight', desc: 'Log weight and reps' },
    bodyweight: { label: 'Bodyweight', desc: 'Log reps only' },
    band: { label: 'Band', desc: 'Log reps with a band' }
  };

  const muscleSort = (a, b) => MUSCLE_KEYS.indexOf(a.muscles[0]) - MUSCLE_KEYS.indexOf(b.muscles[0]) || a.name.localeCompare(b.name);
  const searchText = ex => esc(`${ex.name} ${ex.muscles.map(m => BM.LABELS[m].name).join(' ')} ${ALL_EQUIP[ex.equipment] || ''}`.toLowerCase());
  const badge = ex => (isFav(ex.id) ? `<span class="tag fav">${I.heartFill}Favorite</span>` : '') +
    (ex.custom ? '<span class="tag mine">Yours</span>' : ex.edited ? '<span class="tag mine">Edited</span>' : '');

  function exRow(ex, attrs) {
    return `<${attrs.tag} class="ex-row" data-search="${searchText(ex)}" ${attrs.extra}>
      <span class="grow"><b>${esc(ex.name)}</b><span class="tags">${badge(ex)}${tags(ex)}</span></span>
      <span class="ex-row-end">${attrs.end}</span></${attrs.tag}>`;
  }

  function searchBox(placeholder, value) {
    return `<div class="search">${I.search}<input class="input" type="search" data-search-input placeholder="${placeholder}" value="${esc(value || '')}" autocomplete="off" aria-label="${placeholder}"></div>`;
  }

  /* ----- Exercise library ----- */
  VIEWS.exercises = () => {
    const mine = window.EXERCISES.filter(e => e.custom).sort(muscleSort);
    const built = window.EXERCISES.filter(e => !e.custom).sort(muscleSort);
    const row = ex => exRow(ex, { tag: 'a', extra: `href="#/exercise/${ex.id}"`, end: I.chev });
    let last = null;
    const builtRows = built.map(ex => {
      const m = ex.muscles[0];
      const head = m !== last ? `<p class="lib-group" data-group>${BM.LABELS[m].name}</p>` : '';
      last = m;
      return head + row(ex);
    }).join('');
    return `<section class="screen">
      <a class="back" href="#/plan">${I.back}Plan</a>
      <header class="page-head"><p class="eyebrow">Library</p><h1 class="h1">Exercises</h1>
        <p class="sub">Add your own exercises, or rename any exercise and change which muscles it works.</p></header>
      <a class="btn btn-primary btn-lg btn-block" href="#/exercise/new">${I.plus}New exercise</a>
      <div class="section">${searchBox('Search exercises or muscles')}</div>
      <div class="lib" data-search-scope>
        <p class="group-label">Your exercises<span>${mine.length}</span></p>
        <div class="card list-card">${mine.map(row).join('') || '<p class="hint lib-empty">Exercises you create show up here. They work everywhere: generated workouts, the muscle map and your own workouts.</p>'}</div>
        <p class="group-label">Built-in<span>${built.length}</span></p>
        <div class="card list-card">${builtRows}</div>
        <p class="hint no-results" hidden>No exercises match.</p>
      </div>
    </section>`;
  };

  /* ----- Exercise editor ----- */
  VIEWS.exercise = () => {
    const id = routeParam();
    const isNew = id === 'new';
    const ex = isNew ? null : EX[id];
    if (!isNew && (!ex || ex.archived)) return `<section class="screen"><a class="back" href="#/exercises">${I.back}Exercises</a><div class="empty"><h1 class="h2">Exercise not found</h1></div></section>`;
    const custom = isNew || ex.custom;
    const v = S.exDraft || (ex
      ? { name: ex.name, primary: ex.muscles[0], secondary: ex.muscles.slice(1), equipment: ex.equipment, load: ex.load, unit: ex.unit, start: ex.startLb ? fmt(toDisp(ex.startLb)) : '', notes: (ex.steps || []).join('\n') }
      : { name: '', primary: S.exPrefill || null, secondary: [], equipment: 'dumbbells', load: 'weighted', unit: 'reps', start: '', notes: '' });
    const fromBuild = S.exReturn === 'build' && S.build;
    const backHref = fromBuild ? `#/build/${S.build.id || ''}` : S.exReturn === 'workout' ? '#/workout' : '#/exercises';
    const original = !custom && window.Library.builtin(ex.id);

    const customFields = custom ? `
        <div class="field"><span class="label">Equipment</span>
          <div class="chips">${Object.entries(ALL_EQUIP).map(([k, l]) => radio('equipment', k, l, v.equipment === k)).join('')}</div></div>
        <div class="field"><span class="label">How you track it</span>
          <div class="opts three">${Object.entries(LOADS).map(([k, l]) => option('load', k, l.label, l.desc, v.load === k)).join('')}</div></div>
        <div class="field"><span class="label">Measured in</span>
          <div class="seg">${radio('unit', 'reps', 'Reps', v.unit !== 'sec')}${radio('unit', 'sec', 'Seconds', v.unit === 'sec')}</div></div>
        <label class="field start-field"><span class="label">Starting weight <em class="opt-tag">optional</em></span>
          <span class="input-wrap"><input class="input" name="start" type="number" inputmode="decimal" min="0" step="any" value="${esc(v.start)}" placeholder="We’ll start light"><span class="suffix">${units()}</span></span>
          <small class="hint field-hint">Per dumbbell for dumbbell moves. After your first session, LiftAssist raises it for you.</small></label>
        <label class="field"><span class="label">How to do it <em class="opt-tag">optional</em></span>
          <textarea class="input textarea" name="notes" rows="4" maxlength="600" placeholder="One step per line">${esc(v.notes)}</textarea></label>` : '';

    return `<section class="screen">
      <a class="back" href="${backHref}">${I.back}${fromBuild || S.exReturn === 'workout' ? 'Your workout' : 'Exercises'}</a>
      <header class="page-head"><p class="eyebrow">${isNew ? 'New exercise' : custom ? 'Your exercise' : 'Built-in exercise'}</p>
        <h1 class="h1">${isNew ? 'Create an exercise' : esc(ex.name)}</h1>
        ${!custom ? '<p class="sub">Rename it or change which muscles it works. Your history and progress stay attached.</p>' : ''}</header>
      <form id="ex-form" class="card exform" data-id="${isNew ? '' : ex.id}" onsubmit="return false">
        <label class="field"><span class="label">Name</span>
          <input class="input" name="name" required maxlength="40" value="${esc(v.name)}" placeholder="e.g. Landmine Press" autocomplete="off"></label>
        <div class="field"><span class="label">Main muscle</span>
          <div class="chips">${MUSCLE_KEYS.map(m => radio('primary', m, BM.LABELS[m].name, v.primary === m)).join('')}</div></div>
        <div class="field"><span class="label">Also works <em class="opt-tag">optional</em></span>
          <div class="chips">${MUSCLE_KEYS.map(m => checkbox('secondary', m, BM.LABELS[m].name, v.secondary.includes(m) && m !== v.primary).replace('<input', m === v.primary ? '<input disabled' : '<input')).join('')}</div></div>
        ${customFields}
      </form>
      <div class="finish-wrap">
        <button type="button" class="btn btn-primary btn-lg btn-block" data-action="ex-save">${I.check}${isNew ? (fromBuild ? 'Create and add to workout' : 'Create exercise') : 'Save changes'}</button>
        ${!isNew && custom ? `<button type="button" class="btn btn-danger btn-block" data-action="ex-delete">${I.trash}Delete exercise</button>` : ''}
        ${original && ex.edited ? `<button type="button" class="btn btn-ghost btn-block" data-action="ex-restore">Restore original (${esc(original.name)})</button>` : ''}
      </div>
    </section>`;
  };

  function readExForm(form) {
    const f = new FormData(form);
    const primary = f.get('primary');
    return {
      name: String(f.get('name') || '').trim().slice(0, 40),
      primary,
      secondary: f.getAll('secondary').filter(m => m !== primary),
      equipment: f.get('equipment') || 'bodyweight',
      load: f.get('load') || 'weighted',
      unit: f.get('unit') === 'sec' ? 'sec' : 'reps',
      start: String(f.get('start') || ''),
      notes: String(f.get('notes') || '')
    };
  }

  /* ----- Workout builder ----- */
  function newItem(ex, goal) {
    return { exId: ex.id, ...G.defaultScheme(ex, goal, data().profile.experience) };
  }

  function initBuild(tplId) {
    const d = data();
    const t = tplId && d.templates.find(x => x.id === tplId);
    if (t) {
      const goal = t.goal || d.settings.goal;
      const items = t.items
        ? t.items.filter(it => EX[it.exId]).map(it => ({ ...it }))
        : t.exerciseIds.filter(id => EX[id]).map(id => newItem(EX[id], goal));
      return { key: tplId, id: t.id, name: t.name, goal, items, picking: !items.length, q: '', muscle: null };
    }
    return { key: '', id: null, name: '', goal: d.settings.goal, items: [], picking: true, q: '', muscle: null };
  }

  function bStep(i, f, val, label, suffix) {
    return `<div class="mini-step"><span class="k">${label}</span>
      <div class="mini-ctl">
        <button type="button" data-action="b-step" data-i="${i}" data-f="${f}" data-d="-1" aria-label="Less ${label.toLowerCase()}">${I.minus}</button>
        <span class="num">${val}${suffix || ''}</span>
        <button type="button" data-action="b-step" data-i="${i}" data-f="${f}" data-d="1" aria-label="More ${label.toLowerCase()}">${I.plus}</button>
      </div></div>`;
  }

  function buildItem(it, i, n) {
    const ex = EX[it.exId];
    const sec = ex.unit === 'sec';
    return `<article class="b-item">
      <header class="b-head">
        <span class="ex-num">${i + 1}</span>
        <div class="grow"><h3>${esc(ex.name)}</h3><div class="tags">${badge(ex)}${tags(ex)}</div></div>
        <div class="b-tools">
          <button type="button" class="icon-btn sm" data-action="b-move" data-i="${i}" data-d="-1" aria-label="Move ${esc(ex.name)} up"${i === 0 ? ' disabled' : ''}>${I.up}</button>
          <button type="button" class="icon-btn sm" data-action="b-move" data-i="${i}" data-d="1" aria-label="Move ${esc(ex.name)} down"${i === n - 1 ? ' disabled' : ''}>${I.down}</button>
          <button type="button" class="icon-btn sm" data-action="b-remove" data-i="${i}" aria-label="Remove ${esc(ex.name)}">${I.x}</button>
        </div>
      </header>
      <div class="mini-steps">
        ${bStep(i, 'sets', it.sets, 'Sets')}
        ${bStep(i, 'repMin', it.repMin, sec ? 'Min sec' : 'Min reps')}
        ${bStep(i, 'repMax', it.repMax, sec ? 'Max sec' : 'Max reps')}
        ${bStep(i, 'rest', it.rest, 'Rest', 's')}
      </div>
    </article>`;
  }

  function picker(b, p = 'b') {
    const inWorkout = new Set(b.items.map(it => it.exId));
    const list = window.EXERCISES
      .filter(ex => !b.muscle || ex.muscles.includes(b.muscle))
      .sort((a, c) => (c.custom ? 1 : 0) - (a.custom ? 1 : 0) || muscleSort(a, c));
    const rows = list.map(ex => exRow(ex, {
      tag: 'button',
      extra: `type="button" data-action="${p}-add" data-id="${ex.id}"`,
      end: inWorkout.has(ex.id) ? `<span class="added">${I.check}Added</span>` : `<span class="add">${I.plus}</span>`
    })).join('');
    return `<div class="card picker" id="picker">
      <div class="card-title"><h2 class="h2">Add exercises</h2>${b.items.length ? `<button type="button" class="link-btn" data-action="${p}-pick-close">Done</button>` : ''}</div>
      ${searchBox('Search by name or muscle', b.q)}
      <div class="chips scroller" style="margin-top:12px">
        <button type="button" class="chip" data-action="${p}-filter" data-muscle=""><span${!b.muscle ? ' class="on"' : ''}>All</span></button>
        ${MUSCLE_KEYS.map(m => `<button type="button" class="chip" data-action="${p}-filter" data-muscle="${m}"><span${b.muscle === m ? ' class="on"' : ''}>${BM.LABELS[m].short}</span></button>`).join('')}
      </div>
      <button type="button" class="ex-row create-row" data-action="${p}-create">${I.plus}<span class="grow"><b>Create a new exercise</b><span class="sub">Name it and choose the muscles it works</span></span></button>
      <div class="pick-list" data-search-scope>${rows}<p class="hint no-results" hidden>No exercises match. Create your own above.</p></div>
    </div>`;
  }

  VIEWS.build = () => {
    const b = S.build;
    const n = b.items.length;
    const est = n ? G.estMinutes(b.items.map(it => ({ exId: it.exId, sets: it.sets, rest: it.rest, suggested: { reps: Math.round((it.repMin + it.repMax) / 2) } }))) : 0;
    return `<section class="screen">
      <a class="back" href="#/plan">${I.back}Plan</a>
      <header class="page-head"><p class="eyebrow">${b.id ? 'Edit workout' : 'New workout'}</p><h1 class="h1">${b.id ? 'Edit your workout' : 'Build your own workout'}</h1>
        <p class="sub">Pick the exercises and set your sets, reps and rest. Weights still go up as you get stronger.</p></header>
      <form id="build-form" class="card" onsubmit="return false">
        <label class="field"><span class="label">Workout name</span>
          <input class="input" name="name" maxlength="40" value="${esc(b.name)}" placeholder="e.g. Monday Upper Body" autocomplete="off"></label>
        <div class="field"><span class="label">Goal</span>
          <div class="chips">${Object.entries(GOALS).map(([k, g]) => radio('goal', k, g.label, b.goal === k)).join('')}</div>
          <small class="hint field-hint">Sets the starting sets and reps for exercises you add.</small></div>
      </form>
      <p class="group-label">Exercises<span>${n ? `${n} · ~${est} min` : 'None yet'}</span></p>
      <div class="b-list">${b.items.map((it, i) => buildItem(it, i, n)).join('')}</div>
      ${b.picking ? picker(b) : `<button type="button" class="btn btn-ghost btn-lg btn-block" data-action="b-pick" style="margin-top:${n ? 12 : 0}px">${I.plus}Add exercises</button>`}
      <div class="finish-wrap">
        <button type="button" class="btn btn-primary btn-lg btn-block" data-action="b-save" data-start="1"${n ? '' : ' disabled'}>${I.play}Save and start now</button>
        <button type="button" class="btn btn-block" data-action="b-save"${n ? '' : ' disabled'}>${I.bookmark}Save workout</button>
        ${b.id ? `<button type="button" class="btn btn-danger btn-block" data-action="tpl-delete" data-id="${b.id}">${I.trash}Delete workout</button>` : ''}
      </div>
    </section>`;
  };

  /* ---------------- Accounts ---------------- */
  const Account = window.Account;

  VIEWS.auth = () => {
    const signup = S.authMode !== 'login';
    const hasLocal = !Store.isEmpty();
    return `<section class="screen auth">
      <div class="brand"><img class="brand-logo" src="favicon.svg" alt="" width="36" height="36">LiftAssist</div>
      <div class="hero">
        <h1 class="h1">${signup ? 'Create your account' : 'Welcome back'}</h1>
        <p class="sub">${signup ? 'Your workouts, progress and plan are saved to your account so they’re safe and on all your devices.' : 'Log in to pick up where you left off.'}</p>
      </div>
      <div class="seg-btns" role="tablist">
        <button type="button" role="tab" aria-selected="${signup}" data-action="auth-mode" data-mode="signup">Create account</button>
        <button type="button" role="tab" aria-selected="${!signup}" data-action="auth-mode" data-mode="login">Log in</button>
      </div>
      <form id="auth-form" class="card" data-mode="${signup ? 'signup' : 'login'}" novalidate>
        <label class="field"><span class="label">Username</span>
          <input class="input" name="username" autocomplete="username" autocapitalize="none" autocorrect="off" spellcheck="false" maxlength="24" required value="${esc(S.authUser || '')}" placeholder="e.g. alex_lifts">
          ${signup ? '<small class="hint field-hint">3–24 characters: letters, numbers, dots and underscores.</small>' : ''}</label>
        <label class="field"><span class="label">Password</span>
          <span class="input-wrap"><input class="input" name="password" type="password" autocomplete="${signup ? 'new-password' : 'current-password'}" minlength="${signup ? 8 : 1}" maxlength="128" required placeholder="${signup ? 'At least 8 characters' : 'Your password'}">
          <button type="button" class="reveal" data-action="reveal" aria-label="Show password">Show</button></span></label>
        <p class="form-error" role="alert" hidden></p>
        <button class="btn btn-primary btn-lg btn-block" type="submit" style="margin-top:20px">${signup ? 'Create account' : 'Log in'}</button>
        ${signup && hasLocal ? '<p class="fine" style="margin-top:12px">The workouts already on this device will be saved to your new account.</p>' : ''}
        ${!signup && hasLocal ? '<p class="fine" style="margin-top:12px">If your account already has data, it replaces what’s on this device.</p>' : ''}
        ${!signup ? '<p class="fine" style="margin-top:12px">Forgot your password? There’s no email on your account, so it can’t be reset. Log in on a device where you’re still signed in to change it.</p>' : ''}
      </form>
      <div class="guest">
        <button type="button" class="link-btn" data-action="guest">Continue without an account</button>
        <p class="fine">Your data stays on this device only. You can create an account later in Profile.</p>
        <p class="fine"><a href="privacy.html">Privacy policy</a></p>
      </div>
    </section>`;
  };

  const SYNC_TEXT = {
    idle: 'All changes saved',
    pending: 'Saving…',
    saving: 'Saving…',
    offline: 'Offline. Changes will save when you reconnect.',
    error: 'Couldn’t save. Will retry.'
  };

  function accountCard() {
    const s = Account.session();
    if (!s) {
      return `<div class="card section">
        <div class="card-title"><h2 class="h2">Account</h2></div>
        <p class="fine">You’re using LiftAssist without an account, so your data is only on this device. Create one to back it up and use it on your other devices.</p>
        <button class="btn btn-primary btn-block" style="margin-top:14px" data-action="to-signup">${I.user}Create account or log in</button>
      </div>`;
    }
    const panel = S.accountPanel;
    let form = '';
    if (panel === 'password') {
      form = `<form id="password-form" class="acct-form" novalidate>
        <input type="text" name="username" value="${esc(s.username)}" autocomplete="username" hidden>
        <label class="field"><span class="label">Current password</span><input class="input" name="current" type="password" autocomplete="current-password" required maxlength="128"></label>
        <label class="field"><span class="label">New password</span><input class="input" name="next" type="password" autocomplete="new-password" required minlength="8" maxlength="128" placeholder="At least 8 characters"></label>
        <p class="form-error" role="alert" hidden></p>
        <div class="data-actions" style="margin-top:14px"><button type="button" class="btn" data-action="acct-panel" data-panel="">Cancel</button><button class="btn btn-primary" type="submit">Update</button></div>
        <p class="fine" style="margin-top:10px">You’ll stay signed in here and be signed out everywhere else.</p>
      </form>`;
    } else if (panel === 'delete') {
      form = `<form id="delete-form" class="acct-form" novalidate>
        <p class="fine danger-text">This permanently deletes your account, workouts, history and records from our servers and this device. It can’t be undone.</p>
        <input type="text" name="username" value="${esc(s.username)}" autocomplete="username" hidden>
        <label class="field" style="margin-top:12px"><span class="label">Enter your password to confirm</span><input class="input" name="password" type="password" autocomplete="current-password" required maxlength="128"></label>
        <p class="form-error" role="alert" hidden></p>
        <div class="data-actions" style="margin-top:14px"><button type="button" class="btn" data-action="acct-panel" data-panel="">Cancel</button><button class="btn btn-danger" type="submit">Delete forever</button></div>
      </form>`;
    }
    return `<div class="card section">
      <div class="card-title"><h2 class="h2">Account</h2></div>
      <div class="acct-row"><span class="acct-avatar">${esc(s.username[0].toUpperCase())}</span>
        <span class="grow"><b>@${esc(s.username)}</b><span class="sub sync-line" data-sync-status>${SYNC_TEXT[Account.status()] || ''}</span></span></div>
      ${form || `<div class="data-actions" style="margin-top:14px">
        <button class="btn" data-action="acct-panel" data-panel="password">Change password</button>
        <button class="btn" data-action="logout">Log out</button>
      </div>
      <button class="btn btn-danger btn-block danger-zone" data-action="acct-panel" data-panel="delete">Delete account</button>`}
    </div>`;
  }

  function formError(form, msg) {
    const el = form.querySelector('.form-error');
    el.textContent = msg; el.hidden = !msg;
  }

  async function busy(form, fn) {
    const btn = form.querySelector('[type=submit]');
    const label = btn.innerHTML;
    btn.disabled = true; btn.textContent = 'One moment…';
    formError(form, '');
    try { await fn(); }
    catch (e) { formError(form, e.message); btn.disabled = false; btn.innerHTML = label; }
  }

  async function submitAuth(form) {
    const f = new FormData(form);
    const username = String(f.get('username') || '').trim().toLowerCase();
    const password = String(f.get('password') || '');
    const signup = form.dataset.mode === 'signup';
    S.authUser = username;
    if (!username || !password) return formError(form, 'Enter a username and password.');
    if (signup && !/^[a-z0-9_.]{3,24}$/.test(username)) return formError(form, 'Usernames are 3–24 characters: letters, numbers, dots and underscores.');
    if (signup && password.length < 8) return formError(form, 'Password must be at least 8 characters.');
    await busy(form, async () => {
      if (signup) await Account.signup(username, password);
      else await Account.login(username, password);
      S.selected = new Set(data().settings.lastMuscles || []);
      S.authUser = '';
      toast(signup ? `Welcome, @${username}` : `Logged in as @${username}`);
      go(data().profile ? '#/home' : '#/welcome');
    });
  }

  Account.on('status', () => {
    const el = document.querySelector('[data-sync-status]');
    if (el) el.textContent = SYNC_TEXT[Account.status()] || '';
  });
  Account.on('remote', () => {
    S.selected = new Set(data().settings.lastMuscles || []);
    if (S.route !== 'guided' && S.route !== 'build' && S.route !== 'exercise') render();
  });
  Account.on('signedOut', () => { toast('Please log in again'); S.authMode = 'login'; go('#/auth'); });

  /* ---------------- Actions ---------------- */
  function ctx() {
    const d = data();
    return { profile: d.profile, settings: d.settings, progress: d.progress, prefs: d.prefs };
  }

  function setCurrent(w) {
    const d = data();
    if (d.current && counts(d.current).done > 0 &&
      !confirm('Replace your workout in progress? Sets you\u2019ve logged in it will be lost.')) return false;
    if (!w.exercises.length) { toast('No exercises match. Try adding equipment.'); return false; }
    d.current = w;
    S.howto.clear();
    save();
    go('#/workout');
    return true;
  }

  function generate(muscles) {
    setCurrent(G.generate({ ...ctx(), muscles }));
  }

  function markDone(en, l) {
    const ex = EX[en.exId];
    if (ex.load === 'weighted' && l.weight == null) l.weight = en.suggested.weight;
    if (l.reps == null) l.reps = en.suggested.reps;
    l.done = true;
    const w = data().current;
    if (!w.startedAt) w.startedAt = Date.now();
  }

  function finish() {
    const d = data(), w = d.current;
    if (!w) return;
    const c = counts(w);
    if (!c.done) {
      if (confirm('No sets are checked off yet. Discard this workout?')) { d.current = null; save(); go('#/home'); }
      return;
    }
    if (c.done < c.total && !confirm(`${c.total - c.done} set${c.total - c.done > 1 ? 's aren’t' : ' isn’t'} checked off. Finish anyway?`)) return;
    w.changes = P.apply(w, d.progress, d.profile);
    w.completedAt = Date.now();
    w.prs = window.Records.newPRs(w, d.history);
    delete w.guided;
    d.history.unshift(w);
    d.current = null;
    d.lastSummary = w.id;
    save();
    go('#/summary');
  }

  function bumpPref(id, key) {
    const d = data();
    const p = d.prefs[id] || (d.prefs[id] = {});
    p[key] = (p[key] || 0) + 1;
  }
  const isFav = id => G.isFavorite(id, data().progress, data().prefs);

  function addToWorkout(w, id) {
    w.exercises.push(G.entryFor(EX[id], w, ctx()));
    bumpPref(id, 'added');
    if (w.guided && w.guided.phase === 'done') delete w.guided;
    w.estMin = G.estMinutes(w.exercises);
    save();
  }

  function removeFromWorkout(w, i) {
    const en = w.exercises[i];
    if (en.logs.some(l => l.done) && !confirm(`You’ve logged sets for ${EX[en.exId].name}. Remove it anyway?`)) return false;
    w.exercises.splice(i, 1);
    bumpPref(en.exId, 'removed');
    resetGuided(w);
    w.estMin = G.estMinutes(w.exercises);
    save();
    return true;
  }

  function startTimer(g) {
    const w = data().current, en = w.exercises[g.i], l = en.logs[g.s];
    const secs = Math.max(1, l.reps != null ? l.reps : en.suggested.reps);
    Object.assign(g, { phase: 'timing', timeEnd: Date.now() + secs * 1000, timeTotal: secs });
    alertFor(g);
    save();
  }

  async function turnOnAlerts() {
    try {
      const st = await window.Alerts.enable();
      const msg = {
        on: 'Alerts on. You’ll get a notification when a timer ends.',
        denied: 'Notifications are blocked. Turn them on for LiftAssist in your phone’s Settings.',
        install: 'Add LiftAssist to your Home Screen first, then turn alerts on.',
        unsupported: 'This browser can’t show notifications.',
        off: 'Alerts stay off.'
      }[st];
      toast(msg);
      if (st === 'on' && timerState()) alertFor(timerState().g);
    } catch (e) {
      toast(e.message || 'Could not turn on alerts');
    }
    render();
  }

  const ACTIONS = {
    'gen-full': () => generate(null),
    'gen-muscles': () => { if (S.selected.size) generate([...S.selected]); },
    'toggle-muscle': el => {
      const m = el.dataset.muscle;
      if (S.selected.has(m)) S.selected.delete(m); else S.selected.add(m);
      data().settings.lastMuscles = [...S.selected]; save(); render();
    },
    preset: el => {
      S.selected = new Set(PRESETS[el.dataset.preset]);
      data().settings.lastMuscles = [...S.selected]; save(); render();
    },
    'clear-muscles': () => { S.selected.clear(); data().settings.lastMuscles = []; save(); render(); },
    howto: el => {
      const k = el.dataset.key;
      if (S.howto.has(k)) S.howto.delete(k); else S.howto.add(k);
      render();
    },
    swap: el => {
      const w = data().current, i = +el.dataset.i;
      if (w.exercises[i].logs.some(l => l.done) && !confirm('You’ve logged sets for this exercise. Swap it anyway?')) return;
      const oldId = w.exercises[i].exId;
      if (G.swap(w, i, ctx())) {
        bumpPref(oldId, 'swappedOut');
        if (w.guided && (w.guided.i === i || w.guided.ni === i)) resetGuided(w);
        S.howto.delete('l' + i);
        save(); render();
        toast(`Swapped in ${EX[w.exercises[i].exId].name}`);
      } else {
        toast('No other options for this muscle with your equipment');
      }
    },
    check: el => {
      const w = data().current, en = w.exercises[+el.dataset.i], l = en.logs[+el.dataset.s];
      if (l.done) l.done = false; else markDone(en, l);
      save(); render();
    },
    unknown: el => {
      const en = data().current.exercises[+el.dataset.i];
      en.unknown = true;
      en.logs.forEach(l => { if (l.weight == null) l.weight = en.suggested.weight; });
      save(); render();
    },
    feel: el => {
      const en = data().current.exercises[+el.dataset.i];
      en.feel = en.feel === el.dataset.value ? null : el.dataset.value;
      save(); render();
    },
    regenerate: () => {
      const w = data().current;
      const keep = w && w.planDate;
      const t = w && w.source === 'template' && data().templates.find(x => x.id === w.templateId);
      const nw = t ? G.fromTemplate(t, ctx()) : G.generate({ ...ctx(), muscles: w && w.muscles });
      if (keep) nw.planDate = keep;
      setCurrent(nw);
    },
    'start-plan': () => {
      const e = planFor(Date.now());
      if (!e || e.kind === 'rest') return;
      let w;
      if (e.kind === 'template') {
        const t = data().templates.find(x => x.id === e.templateId);
        if (!t) { toast('That saved workout was deleted. Pick another in Plan.'); return; }
        w = G.fromTemplate(t, ctx());
      } else {
        w = G.generate({ ...ctx(), muscles: e.kind === 'muscles' ? e.muscles : null });
        w.title = planLabel(e);
      }
      w.planDate = isoDay(Date.now());
      setCurrent(w);
    },
    'plan-edit': el => {
      const i = +el.dataset.day;
      S.planEdit = S.planEdit === i ? null : i;
      S.planDraft = null;
      render();
    },
    'plan-save': () => {
      const form = document.getElementById('plan-form');
      const v = readPlanForm(form), i = +form.dataset.day;
      if (v.kind === 'muscles' && !v.muscles.length) { toast('Pick at least one muscle'); return; }
      if (v.kind === 'template' && !v.templateId) { toast('Pick a saved workout'); return; }
      data().plan.days[i] = {
        kind: v.kind,
        muscles: v.kind === 'muscles' ? v.muscles : null,
        templateId: v.kind === 'template' ? v.templateId : null,
        repeat: v.repeat,
        weekOf: isoDay(weekStart(Date.now()))
      };
      S.planEdit = null; S.planDraft = null;
      save(); render();
      toast(`${DAYS[i]} saved`);
    },
    'plan-clear': () => {
      const i = +document.getElementById('plan-form').dataset.day;
      delete data().plan.days[i];
      S.planEdit = null; S.planDraft = null;
      save(); render();
    },
    'plan-preset': el => {
      const p = PLAN_PRESETS[el.dataset.preset];
      if (Object.keys(data().plan.days).length && !confirm(`Replace your current plan with ${p.label}?`)) return;
      const wk = isoDay(weekStart(Date.now()));
      const days = {};
      for (let i = 0; i < 7; i++) {
        const e = p.days[i] || { kind: 'rest' };
        days[i] = { kind: e.kind, muscles: e.muscles ? [...e.muscles] : null, templateId: null, repeat: true, weekOf: wk };
      }
      data().plan.days = days;
      S.planEdit = null;
      save(); render();
      toast(`${p.label} plan set. It repeats every week.`);
    },
    'plan-reset': () => {
      if (!confirm('Clear every day in your weekly plan?')) return;
      data().plan.days = {};
      save(); render();
    },
    'tpl-start': el => {
      const t = data().templates.find(x => x.id === el.dataset.id);
      if (t) setCurrent(G.fromTemplate(t, ctx()));
    },
    'tpl-delete': el => {
      const d = data(), t = d.templates.find(x => x.id === el.dataset.id);
      if (!t || !confirm(`Delete \u201c${t.name}\u201d? Plan days that use it will need a new workout.`)) return;
      d.templates = d.templates.filter(x => x.id !== t.id);
      save();
      if (S.route === 'build') { S.build = null; go('#/plan'); toast('Workout deleted'); } else render();
    },
    'save-template': el => {
      const d = data(), w = findWorkout(el.dataset.id);
      if (!w) return;
      const name = prompt('Name this workout', w.title);
      if (name === null) return;
      d.templates.unshift({
        id: 't' + Date.now().toString(36),
        name: name.trim().slice(0, 40) || w.title,
        exerciseIds: w.exercises.map(en => en.exId),
        goal: w.goal, minutes: w.minutes, muscles: w.muscles || null,
        fromWorkout: w.id, createdAt: Date.now()
      });
      save(); render();
      toast('Saved. Add it to any day in your plan.');
    },
    'delete-history': el => {
      const d = data();
      if (!confirm('Delete this workout from your history? Your next suggested weights won\u2019t change.')) return;
      d.history = d.history.filter(w => w.id !== el.dataset.id);
      if (d.lastSummary === el.dataset.id) d.lastSummary = null;
      save(); go('#/progress');
      toast('Workout deleted');
    },
    'prog-tab': el => { S.progTab = el.dataset.tab; render(); },
    'auth-mode': el => {
      const u = document.querySelector('#auth-form [name=username]');
      if (u) S.authUser = u.value;
      S.authMode = el.dataset.mode; render();
    },
    reveal: el => {
      const input = el.parentElement.querySelector('input');
      const show = input.type === 'password';
      input.type = show ? 'text' : 'password';
      el.textContent = show ? 'Hide' : 'Show';
      el.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
    },
    guest: () => { window.Account.useAsGuest(); go(data().profile ? '#/home' : '#/welcome'); },
    'to-signup': () => { window.Account.leaveGuest(); S.authMode = 'signup'; go('#/auth'); },
    'acct-panel': el => {
      S.accountPanel = el.dataset.panel || null; render();
      const first = document.querySelector('.acct-form input:not([hidden])');
      if (first) first.focus();
    },
    logout: async () => {
      const st = window.Account.status();
      if ((st === 'offline' || st === 'error') && !confirm('Some changes haven’t saved to your account yet and will be lost. Log out anyway?')) return;
      await window.Account.logout();
      S.selected.clear(); S.howto.clear(); S.authMode = 'login';
      go('#/auth');
      toast('Logged out');
    },
    'ex-save': () => {
      const form = document.getElementById('ex-form');
      const v = readExForm(form);
      if (!v.name) { toast('Give your exercise a name'); form.elements.name.focus(); return; }
      if (!v.primary) { toast('Pick the main muscle it works'); return; }
      const d = data(), id = form.dataset.id;
      const target = id ? EX[id] : null;
      const clash = window.EXERCISES.find(e => e.id !== id && e.name.toLowerCase() === v.name.toLowerCase());
      if (clash) { toast(`There’s already an exercise called ${clash.name}`); return; }
      const muscles = [v.primary, ...v.secondary];
      let savedId = id;
      if (!target || target.custom) {
        const startLb = v.load === 'weighted' && v.start !== '' ? fromDisp(v.start) : null;
        const rec = {
          name: v.name, muscles, equipment: v.equipment, load: v.load, unit: v.unit,
          type: muscles.length > 1 ? 'compound' : 'isolation',
          startLb: startLb || null,
          steps: v.notes.split('\n').map(x => x.trim()).filter(Boolean).slice(0, 10)
        };
        if (target) Object.assign(d.customExercises.find(c => c.id === id), rec);
        else { savedId = 'c' + Date.now().toString(36); d.customExercises.push({ id: savedId, createdAt: Date.now(), ...rec }); }
      } else {
        const orig = window.Library.builtin(id);
        if (orig.name === v.name && orig.muscles.join() === muscles.join()) delete d.exerciseEdits[id];
        else d.exerciseEdits[id] = { name: v.name, muscles };
      }
      window.Library.sync(d);
      save();
      S.exDraft = null;
      if (S.exReturn === 'workout' && data().current) {
        if (!id) addToWorkout(data().current, savedId);
        S.exReturn = null;
        S.wEdit = true;
        if (S.wPick) S.wPick.picking = false;
        go('#/workout');
        toast(id ? 'Exercise saved' : `${v.name} added to your workout`);
      } else if (S.exReturn === 'build' && S.build) {
        if (!id) { S.build.items.push(newItem(EX[savedId], S.build.goal)); S.build.picking = false; }
        go(`#/build/${S.build.id || ''}`);
        toast(id ? 'Exercise saved' : `${v.name} added to your workout`);
      } else {
        go('#/exercises');
        toast(id ? 'Exercise saved' : `${v.name} created`);
      }
    },
    'ex-delete': () => {
      const d = data(), id = document.getElementById('ex-form').dataset.id;
      const c = d.customExercises.find(x => x.id === id);
      if (!c || !confirm(`Delete \u201c${c.name}\u201d? It will be removed from your saved workouts. Past workouts in your history keep it.`)) return;
      c.archived = true;
      d.templates.forEach(t => {
        if (t.items) t.items = t.items.filter(it => it.exId !== id);
        t.exerciseIds = t.exerciseIds.filter(x => x !== id);
      });
      if (S.build) S.build.items = S.build.items.filter(it => it.exId !== id);
      window.Library.sync(d);
      save();
      go(S.exReturn === 'build' && S.build ? `#/build/${S.build.id || ''}` : '#/exercises');
      toast('Exercise deleted');
    },
    'ex-restore': () => {
      const d = data(), id = document.getElementById('ex-form').dataset.id;
      delete d.exerciseEdits[id];
      window.Library.sync(d);
      save(); S.exDraft = null; render();
      toast(`Restored ${EX[id].name}`);
    },
    'b-pick': () => {
      S.build.picking = true; render();
      const p = document.getElementById('picker');
      if (p) p.scrollIntoView({ behavior: 'smooth', block: 'start' });
    },
    'b-pick-close': () => { S.build.picking = false; render(); },
    'b-filter': el => { S.build.muscle = el.dataset.muscle || null; render(); },
    'b-add': el => {
      const b = S.build, id = el.dataset.id;
      const at = b.items.findIndex(it => it.exId === id);
      if (at >= 0) { b.items.splice(at, 1); toast(`Removed ${EX[id].name}`); }
      else { b.items.push(newItem(EX[id], b.goal)); toast(`Added ${EX[id].name}`); }
      render();
    },
    'b-create': () => {
      S.exReturn = 'build';
      S.exPrefill = S.build.muscle;
      go('#/exercise/new');
    },
    'b-remove': el => { S.build.items.splice(+el.dataset.i, 1); render(); },
    'b-move': el => {
      const items = S.build.items, i = +el.dataset.i, j = i + +el.dataset.d;
      if (j < 0 || j >= items.length) return;
      [items[i], items[j]] = [items[j], items[i]];
      render();
    },
    'b-step': el => {
      const it = S.build.items[+el.dataset.i], f = el.dataset.f, dir = +el.dataset.d;
      const sec = EX[it.exId].unit === 'sec';
      const step = { sets: 1, rest: 15 }[f] || (sec ? 5 : 1);
      const lim = { sets: [1, 10], repMin: [1, it.repMax], repMax: [it.repMin, sec ? 300 : 100], rest: [0, 600] }[f];
      it[f] = Math.min(lim[1], Math.max(lim[0], it[f] + dir * step));
      render();
    },
    'b-save': el => {
      const d = data(), b = S.build;
      if (!b.items.length) { toast('Add at least one exercise'); return; }
      const items = b.items.map(it => ({ exId: it.exId, sets: it.sets, repMin: it.repMin, repMax: it.repMax, rest: it.rest }));
      const est = G.estMinutes(items.map(it => ({ ...it, suggested: { reps: Math.round((it.repMin + it.repMax) / 2) } })));
      const old = b.id && d.templates.find(t => t.id === b.id);
      const tpl = {
        ...(old || {}),
        id: b.id || 't' + Date.now().toString(36),
        name: b.name.trim().slice(0, 40) || 'My Workout',
        items,
        exerciseIds: items.map(it => it.exId),
        goal: b.goal,
        minutes: est,
        muscles: [...new Set(items.map(it => EX[it.exId].muscles[0]))],
        custom: true,
        createdAt: old ? old.createdAt : Date.now()
      };
      if (old) d.templates[d.templates.indexOf(old)] = tpl; else d.templates.unshift(tpl);
      save();
      S.build = null;
      if (el.dataset.start) {
        if (!setCurrent(G.fromTemplate(tpl, ctx()))) go('#/plan');
      } else {
        go('#/plan');
        toast(old ? 'Workout updated' : 'Saved. Add it to any day in your plan.');
      }
    },
    finish,
    discard: () => {
      if (!confirm('Discard this workout? Nothing from it will be saved.')) return;
      data().current = null; save(); go('#/home');
    },
    'start-guided': () => {
      window.Alerts.unlock();
      const w = data().current;
      if (!w.exercises.length) { toast('Add an exercise first'); return; }
      if (!w.startedAt) w.startedAt = Date.now();
      ensureGuided(w);
      if (w.guided.phase === 'done' && nextOpen(w, 0)) { delete w.guided; ensureGuided(w); }
      save(); go('#/guided');
    },
    'exit-guided': () => {
      S.focusEx = curIndex(data().current);
      go('#/workout');
    },
    'time-set': el => {
      window.Alerts.unlock();
      const w = data().current, i = +el.dataset.i, en = w.exercises[i];
      const s = en.logs.findIndex(l => !l.done);
      if (s < 0) return;
      if (timerState()) window.Alerts.cancel();
      if (!w.startedAt) w.startedAt = Date.now();
      w.guided = { phase: 'work', i, s };
      startTimer(w.guided);
      go('#/guided');
    },
    'start-timer': () => {
      window.Alerts.unlock();
      startTimer(data().current.guided);
      render();
    },
    'timer-done': () => {
      const t = timerState();
      if (!t || t.g.phase !== 'timing') return;
      window.Alerts.cancel();
      finishTimedSet(t.g, t.total - secsLeft(t));
      save(); render();
    },
    'timer-cancel': () => {
      const g = data().current.guided;
      window.Alerts.cancel();
      delete g.timeEnd; delete g.timeTotal;
      g.phase = 'work';
      save(); render();
    },
    'alerts-on': async () => {
      try { localStorage.setItem(ASKED_KEY, '1'); } catch (e) { /* ignore */ }
      await turnOnAlerts();
    },
    'alerts-off': async () => { await window.Alerts.disable(); render(); toast('Timer alerts are off'); },
    'alerts-dismiss': () => {
      try { localStorage.setItem(ASKED_KEY, '1'); } catch (e) { /* ignore */ }
      const el = document.querySelector('.alert-cta');
      if (el) el.remove();
    },
    fav: el => {
      const d = data(), id = el.dataset.id;
      const now = isFav(id);
      (d.prefs[id] = d.prefs[id] || {}).fav = !now;
      save(); render();
      toast(now ? `Removed ${EX[id].name} from favorites` : `${EX[id].name} is a favorite. You’ll see it more often.`);
    },
    'w-edit': () => {
      S.wEdit = !S.wEdit;
      S.wPick = null;
      if (!S.wEdit) {
        const w = data().current;
        w.estMin = G.estMinutes(w.exercises);
        save();
        if (!w.exercises.length) toast('Add at least one exercise');
      }
      window.scrollTo(0, 0);
      render();
    },
    'w-step': el => {
      const w = data().current, i = +el.dataset.i, en = w.exercises[i], ex = EX[en.exId];
      const f = el.dataset.f, dir = +el.dataset.d, sec = ex.unit === 'sec';
      if (f === 'sets') {
        if (dir > 0) {
          if (en.sets >= 10) return;
          const last = en.logs[en.logs.length - 1];
          const prefill = ex.load === 'weighted' && !en.suggested.isEstimate ? en.suggested.weight : null;
          en.logs.push({ weight: last && last.weight != null ? last.weight : prefill, reps: null, done: false });
          en.sets++;
        } else {
          if (en.sets <= 1) return;
          if (en.logs[en.logs.length - 1].done) { toast('That set is already logged'); return; }
          en.logs.pop(); en.sets--;
          const g = w.guided;
          if (g && ((g.i === i && g.s >= en.sets) || (g.phase === 'rest' && g.ni === i && g.ns >= en.sets))) resetGuided(w);
        }
      } else if (f === 'reps') {
        const t = Math.min(sec ? 600 : 100, Math.max(sec ? 5 : 1, en.suggested.reps + dir * (sec ? 5 : 1)));
        en.suggested.reps = t;
        en.repMin = Math.min(en.repMin, t);
        en.repMax = Math.max(en.repMax, t);
        if (sec) en.logs.forEach(l => { if (!l.done) l.reps = null; });
      } else if (f === 'weight') {
        const cur = toDisp(en.suggested.weight) || 0;
        const step = units() === 'kg' ? (ex.equipment === 'dumbbells' ? 1 : 2.5) : (ex.equipment === 'dumbbells' && cur < 25 ? 2.5 : 5);
        const next = Math.max(0, Math.round((cur + dir * step) / step) * step);
        en.suggested.weight = fromDisp(next);
        en.suggested.custom = true;
        en.logs.forEach(l => { if (!l.done) l.weight = en.suggested.weight; });
      } else if (f === 'rest') {
        en.rest = Math.min(600, Math.max(0, en.rest + dir * 15));
      }
      w.estMin = G.estMinutes(w.exercises);
      save(); render();
    },
    'w-move': el => {
      const w = data().current, i = +el.dataset.i, j = i + +el.dataset.d;
      if (j < 0 || j >= w.exercises.length) return;
      [w.exercises[i], w.exercises[j]] = [w.exercises[j], w.exercises[i]];
      resetGuided(w);
      save(); render();
    },
    'w-remove': el => {
      const w = data().current, i = +el.dataset.i, en = w.exercises[i];
      if (!removeFromWorkout(w, i)) return;
      toast(`Removed ${EX[en.exId].name}`);
      render();
    },
    'w-pick': () => {
      S.wPick = { ...(S.wPick || {}), picking: true }; render();
      const p = document.getElementById('picker');
      if (p) p.scrollIntoView({ behavior: 'smooth', block: 'start' });
    },
    'w-pick-close': () => { S.wPick.picking = false; render(); },
    'w-filter': el => { S.wPick.muscle = el.dataset.muscle || null; render(); },
    'w-add': el => {
      const w = data().current, id = el.dataset.id;
      const at = w.exercises.findIndex(en => en.exId === id);
      if (at >= 0) { if (removeFromWorkout(w, at)) toast(`Removed ${EX[id].name}`); }
      else { addToWorkout(w, id); toast(`Added ${EX[id].name}`); }
      render();
    },
    'w-create': () => {
      S.exReturn = 'workout';
      S.exPrefill = S.wPick && S.wPick.muscle;
      go('#/exercise/new');
    },
    step: el => {
      const w = data().current, g = w.guided, en = w.exercises[g.i], ex = EX[en.exId], l = en.logs[g.s];
      if (g.phase !== 'work') return;
      const dir = +el.dataset.d;
      if (el.dataset.f === 'weight') {
        const cur = toDisp(l.weight != null ? l.weight : en.suggested.weight) || 0;
        const step = units() === 'kg' ? (ex.equipment === 'dumbbells' ? 1 : 2.5) : (ex.equipment === 'dumbbells' && cur < 25 ? 2.5 : 5);
        const next = Math.max(0, Math.round((cur + dir * step) / step) * step);
        l.weight = fromDisp(next);
        // carry the change to the remaining sets
        en.logs.forEach((o, k) => { if (k > g.s && !o.done) o.weight = l.weight; });
      } else {
        const cur = l.reps != null ? l.reps : en.suggested.reps;
        l.reps = Math.max(0, cur + dir * (ex.unit === 'sec' ? 5 : 1));
      }
      save(); render();
    },
    'complete-set': () => {
      window.Alerts.unlock();
      const w = data().current, g = w.guided, en = w.exercises[g.i];
      markDone(en, en.logs[g.s]);
      afterSet(g, en);
      render();
    },
    'g-feel': el => {
      const w = data().current, g = w.guided, en = w.exercises[g.i];
      en.feel = el.dataset.value;
      const next = nextOpen(w, g.i + 1);
      if (next) startRest(next.i, next.s, en.rest);
      else { g.phase = 'done'; save(); }
      render();
    },
    'skip-ex': () => {
      const w = data().current, g = w.guided;
      const next = nextOpen(w, g.i + 1, g.i);
      if (next) Object.assign(g, { phase: 'work', i: next.i, s: next.s });
      else g.phase = 'done';
      save(); render();
    },
    'add-rest': () => {
      const g = data().current.guided;
      if (g.phase === 'rest') { g.restEnd += 15000; g.restTotal += 15; }
      else if (g.phase === 'timing') { g.timeEnd += 15000; g.timeTotal += 15; }
      else return;
      alertFor(g);
      save(); tick();
    },
    'skip-rest': () => {
      const g = data().current.guided;
      if (g.phase !== 'rest') return;
      stopTick();
      window.Alerts.cancel();
      Object.assign(g, { phase: 'work', i: g.ni, s: g.ns });
      save(); render();
    },
    export: () => {
      const blob = new Blob([Store.exportJSON()], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `liftassist-backup-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
      toast('Backup downloaded');
    },
    import: () => { importInput.value = ''; importInput.click(); },
    reset: () => {
      const synced = !!window.Account.session();
      if (!confirm(synced
        ? 'Erase your profile, progress and workouts? This also erases them from your account on every device. It can’t be undone.'
        : 'Delete your profile, progress and workouts from this device? This can’t be undone.')) return;
      Store.reset(); S.selected.clear(); S.howto.clear(); S.draft = null;
      if (synced) Store.save();
      go('#/welcome');
    }
  };

  /* ---------------- Events ---------------- */
  document.addEventListener('click', e => {
    const el = e.target.closest('[data-action]');
    if (!el || !ACTIONS[el.dataset.action]) return;
    e.preventDefault();
    ACTIONS[el.dataset.action](el, e);
  });

  // SVG muscles act as buttons for keyboard users.
  document.addEventListener('keydown', e => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    const el = e.target.closest && e.target.closest('g[role="button"][data-action]');
    if (!el) return;
    e.preventDefault();
    ACTIONS[el.dataset.action](el, e);
    const again = document.querySelector(`.figure g[data-muscle="${el.dataset.muscle}"]`);
    if (again) again.focus();
  });

  function filterList(input) {
    const scope = input.closest('.screen').querySelector('[data-search-scope]');
    if (!scope) return;
    const words = input.value.toLowerCase().trim().split(/\s+/).filter(Boolean);
    let shown = 0;
    scope.querySelectorAll('.ex-row[data-search]').forEach(row => {
      const hit = words.every(wd => row.dataset.search.includes(wd));
      row.hidden = !hit;
      if (hit) shown++;
    });
    scope.querySelectorAll('[data-group]').forEach(g => { g.hidden = words.length > 0; });
    const none = scope.querySelector('.no-results');
    if (none) none.hidden = shown > 0;
  }

  document.addEventListener('input', e => {
    const t = e.target;
    if (t.matches('[data-search-input]')) {
      filterList(t);
      if (S.route === 'build' && S.build) S.build.q = t.value;
      if (S.route === 'workout' && S.wPick) S.wPick.q = t.value;
      return;
    }
    if (t.name === 'wtitle' && data().current) { data().current.title = t.value.slice(0, 40) || data().current.title; save(); return; }
    if (t.form && t.form.id === 'build-form' && t.name === 'name') { S.build.name = t.value; return; }
    const w = data().current;
    if (t.dataset.f && w) {
      const en = w.exercises[+t.dataset.i], l = en.logs[+t.dataset.s];
      if (t.dataset.f === 'weight') l.weight = t.value === '' ? null : fromDisp(t.value);
      else l.reps = t.value === '' ? null : Math.max(0, Math.round(+t.value));
      save();
    } else if (t.dataset.g && w && w.guided) {
      const en = w.exercises[w.guided.i], l = en.logs[w.guided.s];
      if (t.dataset.g === 'weight') l.weight = t.value === '' ? null : fromDisp(t.value);
      else {
        l.reps = t.value === '' ? null : Math.max(0, Math.round(+t.value));
        const secs = l.reps || en.suggested.reps;
        document.querySelectorAll('[data-timer-label],[data-timer-n]').forEach(x => { x.textContent = secs; });
      }
      save();
    }
  });

  document.addEventListener('change', e => {
    const t = e.target;
    const form = t.form;
    if (form && form.id === 'gen-form') {
      const f = new FormData(form);
      const st = data().settings;
      st.goal = f.get('goal') || st.goal;
      st.minutes = Number(f.get('minutes')) || st.minutes;
      st.equipment = f.getAll('equipment');
      save();
      return;
    }
    if (form && form.id === 'build-form' && t.name === 'goal') { S.build.goal = t.value; return; }
    if (form && form.id === 'ex-form' && t.name === 'primary') {
      // The main muscle can't also be a secondary one.
      form.querySelectorAll('input[name="secondary"]').forEach(c => {
        c.disabled = c.value === t.value;
        if (c.disabled) c.checked = false;
      });
      return;
    }
    if (form && form.id === 'plan-form' && t.name === 'kind') {
      S.planDraft = readPlanForm(form);
      render();
      return;
    }
    if (form && form.id === 'profile-form' && t.name === 'units') {
      S.draft = readProfileForm(form);
      render();
      return;
    }
    // Editing a set's weight carries it to the later, unfinished sets.
    if (t.dataset.f === 'weight' && data().current) {
      const en = data().current.exercises[+t.dataset.i], s = +t.dataset.s;
      const val = en.logs[s].weight;
      if (val != null) {
        en.logs.forEach((l, k) => { if (k > s && !l.done) l.weight = val; });
        save();
        en.logs.forEach((l, k) => {
          if (k > s && !l.done) {
            const inp = document.querySelector(`[data-i="${t.dataset.i}"][data-s="${k}"][data-f="weight"]`);
            if (inp) inp.value = fmt(toDisp(val));
          }
        });
      }
    }
  });

  document.addEventListener('submit', e => {
    const form = e.target;
    if (form.id === 'auth-form') { e.preventDefault(); submitAuth(form); return; }
    if (form.id === 'password-form') {
      e.preventDefault();
      const f = new FormData(form);
      if (String(f.get('next')).length < 8) { formError(form, 'New password must be at least 8 characters.'); return; }
      busy(form, async () => {
        await window.Account.changePassword(String(f.get('current')), String(f.get('next')));
        S.accountPanel = null; render(); toast('Password updated');
      });
      return;
    }
    if (form.id === 'delete-form') {
      e.preventDefault();
      if (!confirm('Delete your account and all its data forever?')) return;
      busy(form, async () => {
        await window.Account.deleteAccount(String(new FormData(form).get('password')));
        S.selected.clear(); S.howto.clear(); S.accountPanel = null; S.authMode = 'signup';
        go('#/auth'); toast('Your account was deleted');
      });
      return;
    }
    if (e.target.id !== 'profile-form') return;
    e.preventDefault();
    if (!form.reportValidity()) return;
    const v = readProfileForm(form);
    if (!v.bodyLb || !v.heightIn) { toast('Please add your height and weight'); return; }
    const d = data();
    const isNew = !d.profile;
    d.profile = { name: v.name, units: v.units, heightIn: v.heightIn, bodyLb: v.bodyLb, sex: v.sex, experience: v.experience };
    d.settings.goal = v.goal;
    d.settings.equipment = v.equipment;
    S.draft = null;
    save();
    toast(isNew ? 'You’re all set' : 'Profile saved');
    go('#/home');
  });

  importInput.addEventListener('change', () => {
    const file = importInput.files && importInput.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        Store.importJSON(String(reader.result));
        S.selected = new Set(data().settings.lastMuscles || []);
        S.draft = null;
        toast('Backup restored');
        render();
      } catch (err) {
        toast(err.message || 'Could not read that file');
      }
    };
    reader.readAsText(file);
  });

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible') return;
    if (S.route === 'guided') { S.wake = null; enterGuided(); }
    ensureTicker();
    tick();
  });

  window.addEventListener('hashchange', () => { S.draft = null; render(); });

  S.selected = new Set(data().settings.lastMuscles || []);
  render();
  window.Account.pull();
})();
