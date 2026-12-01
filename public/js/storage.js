/* Persistent app state in localStorage. All weights are stored in pounds. */
(function () {
  const KEY = 'workout-generator.v1';

  function defaults() {
    return {
      version: 1,
      profile: null,
      settings: { goal: 'muscle', minutes: 30, equipment: ['dumbbells'] },
      progress: {},   // exerciseId -> { weight, reps, lastWeight, lastReps, lastFeel, sessions, levelUp, heavierBand }
      current: null,  // workout in progress
      history: [],    // completed workouts, newest first
      templates: [],  // saved workouts: { id, name, exerciseIds, goal, minutes, muscles, createdAt }
      customExercises: [], // { id, name, muscles, equipment, load, unit, startLb, steps, archived }
      exerciseEdits: {},   // built-in exercise id -> { name, muscles }
      prefs: {},           // exercise id -> { fav, swappedOut, removed, added } (learns favorites)
      plan: { days: {} }, // weekday 0 (Mon)..6 (Sun) -> { kind, muscles, templateId, repeat, weekOf }
      lastSummary: null
    };
  }

  function normalize(obj) {
    const d = defaults();
    if (!obj || typeof obj !== 'object') return d;
    return {
      ...d,
      ...obj,
      settings: { ...d.settings, ...(obj.settings || {}) },
      progress: obj.progress && typeof obj.progress === 'object' ? obj.progress : {},
      history: Array.isArray(obj.history) ? obj.history : [],
      templates: Array.isArray(obj.templates) ? obj.templates : [],
      customExercises: Array.isArray(obj.customExercises) ? obj.customExercises : [],
      exerciseEdits: obj.exerciseEdits && typeof obj.exerciseEdits === 'object' ? obj.exerciseEdits : {},
      prefs: obj.prefs && typeof obj.prefs === 'object' ? obj.prefs : {},
      plan: obj.plan && typeof obj.plan === 'object' && obj.plan.days ? obj.plan : { days: {} }
    };
  }

  let data;
  try {
    data = normalize(JSON.parse(localStorage.getItem(KEY)));
  } catch (e) {
    data = defaults();
  }
  window.Library.sync(data);

  function write() {
    try { localStorage.setItem(KEY, JSON.stringify(data)); return true; }
    catch (e) { return false; }
  }

  window.Store = {
    get: () => data,
    save() {
      if (window.Account) window.Account.markDirty();
      return write();
    },
    /* Swap in data from the server (no sync back). */
    replace(obj) {
      data = normalize(obj);
      window.Library.sync(data);
      write();
    },
    exportJSON: () => JSON.stringify(data, null, 2),
    importJSON(text) {
      const obj = JSON.parse(text);
      if (!obj || typeof obj !== 'object' || !('progress' in obj) || !('settings' in obj)) {
        throw new Error('This file is not a LiftAssist backup.');
      }
      data = normalize(obj);
      window.Library.sync(data);
      this.save();
    },
    reset() {
      data = defaults();
      window.Library.sync(data);
      try { localStorage.removeItem(KEY); } catch (e) { /* ignore */ }
    },
    isEmpty: () => !data.profile && !data.history.length && !data.templates.length && !data.customExercises.length
  };
})();
