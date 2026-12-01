/* Builds workouts from the exercise library. */
(function () {
  const LEVEL = { beginner: 1, intermediate: 2, advanced: 3 };
  const FULL_BODY = ['quads', 'chest', 'lats', 'hamstrings', 'shoulders', 'abs', 'glutes', 'biceps', 'triceps', 'calves', 'traps', 'lowerback', 'forearms'];
  const MAX_EXERCISES = 9;

  function available(settings) {
    return new Set(['bodyweight', ...(settings.equipment || [])]);
  }

  function pool(profile, settings) {
    const eq = available(settings);
    const lvl = LEVEL[profile.experience] || 1;
    return window.EXERCISES.filter(e => eq.has(e.equipment) && e.level <= lvl + 1);
  }

  /* Exercises that are progressions of each other shouldn't appear together. */
  function related(id) {
    const ex = window.EXERCISE_BY_ID[id];
    const out = new Set([id]);
    if (ex.harder) out.add(ex.harder);
    window.EXERCISES.forEach(e => { if (e.harder === id) out.add(e.id); });
    return out;
  }

  /* How much you like an exercise, learned from what you do:
   * finishing it often and rating it "just right" raise it; swapping it out
   * or removing it lowers it; a starred favorite counts most. 1 = neutral. */
  function affinity(id, progress, prefs) {
    const p = (progress && progress[id]) || {};
    const f = (prefs && prefs[id]) || {};
    let a = 1 + Math.min(p.sessions || 0, 12) * 0.12;
    if (p.lastFeel === 'right') a *= 1.15;
    a *= 1 + Math.min(f.added || 0, 5) * 0.2;
    a *= Math.pow(0.7, Math.min((f.swappedOut || 0) + (f.removed || 0), 4));
    if (f.fav) a *= 3;
    return a;
  }

  /* A lift counts as a favorite when you starred it, or you keep doing it
   * (3+ sessions) and rarely swap it away. */
  function isFavorite(id, progress, prefs) {
    const f = (prefs && prefs[id]) || {};
    if (f.fav != null) return f.fav;
    const n = ((progress && progress[id]) || {}).sessions || 0;
    return n >= 3 && (f.swappedOut || 0) + (f.removed || 0) <= n / 3;
  }

  function weightedPick(cands, profile, settings, progress, prefs) {
    if (!cands.length) return null;
    const lvl = LEVEL[profile.experience] || 1;
    const hasGear = (settings.equipment || []).length > 0;
    const weights = cands.map(e => {
      let w = e.level <= lvl ? 3 : 1;
      if (hasGear && e.equipment === 'bodyweight') w *= 0.5;
      return w * affinity(e.id, progress, prefs);
    });
    let r = Math.random() * weights.reduce((a, b) => a + b, 0);
    for (let i = 0; i < cands.length; i++) { r -= weights[i]; if (r <= 0) return cands[i]; }
    return cands[cands.length - 1];
  }

  /* Sets, reps and rest for one exercise, tuned to its type. */
  function adjust(ex, sch, goal) {
    let { sets, repMin, repMax, rest } = sch;
    if (ex.type === 'isolation') {
      rest = Math.max(30, Math.round(rest * 0.66 / 15) * 15);
      if (goal === 'strength') { sets = 3; repMin = 8; repMax = 12; }
    }
    if (ex.load !== 'weighted' && ex.unit !== 'sec') {
      repMin = Math.max(repMin, 6);
      repMax = Math.max(repMax, 12);
    }
    if (ex.unit === 'sec') {
      repMin = ex.load === 'weighted' ? 30 : 20;
      repMax = ex.load === 'weighted' ? 45 : 60;
    }
    return { sets, repMin, repMax, rest };
  }

  function defaultScheme(ex, goal, experience) {
    return adjust(ex, window.Progression.scheme(goal, experience), goal);
  }

  /* `fixed` = a workout the user built themselves: keep their sets, reps and rest as is. */
  function buildEntry(ex, sch, profile, settings, progress, levelFrom, fixed) {
    const { sets, repMin, repMax, rest } = fixed ? sch : adjust(ex, sch, settings.goal);
    const suggested = window.Progression.suggest(ex, { repMin, repMax }, profile, settings.goal, progress);
    const prefill = ex.load === 'weighted' && !suggested.isEstimate ? suggested.weight : null;
    return {
      exId: ex.id, sets, repMin, repMax, rest, suggested, levelFrom: levelFrom || null,
      logs: Array.from({ length: sets }, () => ({ weight: prefill, reps: null, done: false })),
      feel: null, unknown: false
    };
  }

  function entrySeconds(en) {
    const ex = window.EXERCISE_BY_ID[en.exId];
    const work = ex.unit === 'sec' ? en.suggested.reps : 35;
    return en.sets * (work + en.rest) + 30;
  }

  function estMinutes(entries) {
    return Math.max(5, Math.round(entries.reduce((t, en) => t + entrySeconds(en), 0) / 60));
  }

  /* Apply a pending "level up" (e.g. Push-Up -> Decline Push-Up). */
  function maybeLevelUp(ex, eq, used, progress) {
    const p = progress[ex.id];
    if (!p || !p.levelUp) return { ex, from: null };
    const h = window.EXERCISE_BY_ID[p.levelUp];
    if (h && eq.has(h.equipment) && !used.has(h.id)) return { ex: h, from: ex.id };
    return { ex, from: null };
  }

  function generate({ profile, settings, muscles, progress, prefs }) {
    const sch = window.Progression.scheme(settings.goal, profile.experience);
    const eq = available(settings);
    const all = pool(profile, settings);
    const targets = muscles && muscles.length ? muscles : FULL_BODY;
    const budget = (settings.minutes || 30) * 60;
    const chosen = [];
    const used = new Set();
    let total = 0, round = 0, stop = false;

    function candidatesFor(m) {
      const free = all.filter(e => !used.has(e.id));
      let c = free.filter(e => e.muscles[0] === m);
      if (round === 0) {
        const compound = c.filter(e => e.type === 'compound');
        if (compound.length) c = compound;
      }
      if (!c.length && round === 0) c = free.filter(e => e.muscles.includes(m));
      return c;
    }

    while (!stop && chosen.length < MAX_EXERCISES) {
      let added = false;
      for (const m of targets) {
        if (chosen.length >= MAX_EXERCISES) break;
        const pick = weightedPick(candidatesFor(m), profile, settings, progress, prefs);
        if (!pick) continue;
        const { ex, from } = maybeLevelUp(pick, eq, used, progress);
        const en = buildEntry(ex, sch, profile, settings, progress, from);
        const t = entrySeconds(en);
        if (chosen.length >= 2 && total + t > budget + 90) { stop = true; break; }
        chosen.push(en);
        related(ex.id).forEach(id => used.add(id));
        related(pick.id).forEach(id => used.add(id));
        total += t;
        added = true;
      }
      if (!added) break;
      round++;
    }

    // Big compound lifts first, isolation next, core work last.
    const rank = en => {
      const ex = window.EXERCISE_BY_ID[en.exId];
      if (ex.muscles[0] === 'abs') return 2;
      return ex.type === 'compound' ? 0 : 1;
    };
    chosen.sort((a, b) => rank(a) - rank(b));

    const labels = window.BodyMap.LABELS;
    let title = 'Full Body';
    if (muscles && muscles.length) {
      title = muscles.length <= 3 ? muscles.map(m => labels[m].short).join(' + ') : `${muscles.length}-Muscle Mix`;
    }

    return {
      id: 'w' + Date.now().toString(36),
      createdAt: Date.now(),
      startedAt: null,
      title,
      source: muscles && muscles.length ? 'muscles' : 'full',
      muscles: muscles && muscles.length ? [...muscles] : null,
      goal: settings.goal,
      minutes: settings.minutes,
      estMin: estMinutes(chosen),
      exercises: chosen
    };
  }

  function swap(workout, index, { profile, settings, progress, prefs }) {
    const cur = window.EXERCISE_BY_ID[workout.exercises[index].exId];
    const inWorkout = new Set();
    workout.exercises.forEach(en => related(en.exId).forEach(id => inWorkout.add(id)));
    const all = pool(profile, settings).filter(e => !inWorkout.has(e.id));
    let cands = all.filter(e => e.muscles[0] === cur.muscles[0]);
    if (!cands.length) cands = all.filter(e => e.muscles.includes(cur.muscles[0]));
    const pick = weightedPick(cands, profile, settings, progress, prefs);
    if (!pick) return false;
    const sch = window.Progression.scheme(workout.goal, profile.experience);
    workout.exercises[index] = buildEntry(pick, sch, profile, { ...settings, goal: workout.goal }, progress);
    workout.estMin = estMinutes(workout.exercises);
    return true;
  }

  /* Rebuild a saved workout with today's progressed weights. */
  function fromTemplate(tpl, { profile, settings, progress }) {
    const goal = tpl.goal || settings.goal;
    const sch = window.Progression.scheme(goal, profile.experience);
    const eq = new Set(['bodyweight', ...window.EXERCISES.map(e => e.equipment)]);
    const used = new Set();
    const entries = [];
    const items = tpl.items || tpl.exerciseIds.map(id => ({ exId: id }));
    items.forEach(it => {
      const base = window.EXERCISE_BY_ID[it.exId];
      if (!base) return;
      const { ex, from } = maybeLevelUp(base, eq, used, progress);
      used.add(ex.id);
      const fixed = it.sets ? { sets: it.sets, repMin: it.repMin, repMax: it.repMax, rest: it.rest } : null;
      entries.push(buildEntry(ex, fixed || sch, profile, { ...settings, goal }, progress, from, !!fixed));
    });
    return {
      id: 'w' + Date.now().toString(36),
      createdAt: Date.now(),
      startedAt: null,
      title: tpl.name,
      source: 'template',
      templateId: tpl.id,
      muscles: tpl.muscles || null,
      goal,
      minutes: tpl.minutes || settings.minutes,
      estMin: estMinutes(entries),
      exercises: entries
    };
  }

  /* A new entry for an exercise added to a workout in progress. */
  function entryFor(ex, workout, { profile, settings, progress }) {
    const sch = window.Progression.scheme(workout.goal, profile.experience);
    return buildEntry(ex, sch, profile, { ...settings, goal: workout.goal }, progress);
  }

  window.Generator = { generate, swap, estMinutes, fromTemplate, defaultScheme, entryFor, affinity, isFavorite };
})();
