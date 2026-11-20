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
      plan: obj.plan && typeof obj.plan === 'object' && obj.plan.days ? obj.plan : { days: {} }
    };
  }

  let data;
  try {
    data = normalize(JSON.parse(localStorage.getItem(KEY)));
  } catch (e) {
    data = defaults();
  }

  window.Store = {
    get: () => data,
    save() {
      try { localStorage.setItem(KEY, JSON.stringify(data)); return true; }
      catch (e) { return false; }
    },
    exportJSON: () => JSON.stringify(data, null, 2),
    importJSON(text) {
      const obj = JSON.parse(text);
      if (!obj || typeof obj !== 'object' || !('progress' in obj) || !('settings' in obj)) {
        throw new Error('This file is not a LiftAssist backup.');
      }
      data = normalize(obj);
      this.save();
    },
    reset() {
      data = defaults();
      try { localStorage.removeItem(KEY); } catch (e) { /* ignore */ }
    }
  };
})();
