/* Rep schemes, starting-weight estimates and progressive overload.
 * Weights are in pounds internally; rounding happens in the user's unit so
 * suggestions land on real plate/dumbbell sizes.
 */
(function () {
  const KG = 2.20462;
  const LOWER = ['quads', 'hamstrings', 'glutes', 'calves'];
  const byId = () => window.EXERCISE_BY_ID;

  const isLower = ex => LOWER.includes(ex.muscles[0]);

  function scheme(goal, exp) {
    const s = {
      strength: { sets: 4, repMin: 4, repMax: 6, rest: 150 },
      muscle:   { sets: 3, repMin: 8, repMax: 12, rest: 90 },
      fatloss:  { sets: 3, repMin: 12, repMax: 15, rest: 45 },
      general:  { sets: 3, repMin: 10, repMax: 12, rest: 60 }
    }[goal] || { sets: 3, repMin: 8, repMax: 12, rest: 90 };
    const out = { ...s };
    if (exp === 'beginner' && goal === 'strength') Object.assign(out, { sets: 3, repMin: 6, repMax: 8, rest: 120 });
    if (exp === 'advanced' && goal === 'muscle') out.sets = 4;
    return out;
  }

  /* Smallest jump we add when progressing, in lb. */
  function incrementLb(ex, units) {
    if (units === 'kg') {
      const kg = ex.equipment === 'dumbbells' ? 2 : (isLower(ex) ? 5 : 2.5);
      return kg * KG;
    }
    if (ex.equipment === 'dumbbells') return 5;
    return isLower(ex) ? 10 : 5;
  }

  function minLb(ex, units) {
    const kg = units === 'kg';
    if (ex.equipment === 'barbell') return ex.min != null ? ex.min : (kg ? 20 * KG : 45);
    if (ex.equipment === 'dumbbells') return kg ? 2 * KG : 5;
    return kg ? 5 * KG : 10;
  }

  /* Round to a weight that actually exists in a gym. */
  function roundLb(ex, lb, units) {
    let out;
    if (units === 'kg') {
      const step = ex.equipment === 'dumbbells' ? 1 : 2.5;
      out = Math.round(lb / KG / step) * step * KG;
    } else {
      const step = ex.equipment === 'dumbbells' && lb < 25 ? 2.5 : 5;
      out = Math.round(lb / step) * step;
    }
    return Math.max(out, minLb(ex, units));
  }

  /* Body weight adjusted for height so heavier, shorter users don't get
   * unrealistic starting loads (caps the effect of BMI above ~27). */
  function effectiveBodyLb(profile) {
    const bw = profile.bodyLb || 160;
    const h = profile.heightIn;
    if (!h) return bw;
    const bmi = 703 * bw / (h * h);
    if (bmi <= 27) return bw;
    const ref = 27 * h * h / 703;
    return ref + 0.35 * (bw - ref);
  }

  function estimate(ex, profile, goal) {
    if (ex.startLb) return roundLb(ex, ex.startLb, profile.units);
    const lower = isLower(ex);
    const sexF = {
      male: 1,
      female: lower ? 0.75 : 0.6,
      unspecified: lower ? 0.88 : 0.8
    }[profile.sex || 'unspecified'];
    const expF = { beginner: 1, intermediate: 1.4, advanced: 1.8 }[profile.experience] || 1;
    const goalF = { strength: 1.1, muscle: 1, fatloss: 0.85, general: 0.9 }[goal] || 1;
    const lb = effectiveBodyLb(profile) * ex.ratio * sexF * expF * goalF;
    return roundLb(ex, lb, profile.units);
  }

  function initialReps(ex, range, exp) {
    if (ex.unit === 'sec') {
      if (ex.load === 'weighted') return range.repMin;
      return { beginner: 20, intermediate: 30, advanced: 45 }[exp] || 20;
    }
    if (exp === 'advanced') return range.repMax;
    if (exp === 'intermediate') return Math.round((range.repMin + range.repMax) / 2);
    return range.repMin;
  }

  const clamp = (n, a, b) => Math.min(b, Math.max(a, n));

  /* What to do next time for one exercise.
   * Returns { weight (lb|null), reps, isEstimate, trend, lastWeight, lastReps, heavierBand } */
  function suggest(ex, range, profile, goal, progress) {
    const p = progress[ex.id];
    if (ex.load === 'weighted') {
      if (p && p.weight) {
        const weight = roundLb(ex, p.weight, profile.units);
        const reps = clamp(p.reps || range.repMin, range.repMin, range.repMax);
        let trend = 'same';
        if (p.lastWeight != null && weight > p.lastWeight + 0.1) trend = 'up';
        else if (p.lastWeight != null && weight < p.lastWeight - 0.1) trend = 'down';
        else if (p.lastReps != null && reps > p.lastReps) trend = 'reps';
        return { weight, reps, isEstimate: false, trend, lastWeight: p.lastWeight, lastReps: p.lastReps };
      }
      return { weight: estimate(ex, profile, goal), reps: range.repMin, isEstimate: true, trend: null };
    }
    const reps = p && p.reps ? p.reps : initialReps(ex, range, profile.experience);
    let trend = null;
    if (p && p.lastReps != null) trend = reps > p.lastReps ? 'reps' : reps < p.lastReps ? 'down' : 'same';
    return { weight: null, reps, isEstimate: !p, trend, lastReps: p ? p.lastReps : null, heavierBand: !!(p && p.heavierBand) };
  }

  /* After a workout: update progress for every exercise that had sets done.
   * Uses double progression: add reps inside the range, then add weight and
   * drop back to the bottom of the range. Feel ratings speed this up or back off. */
  function apply(workout, progress, profile) {
    const units = profile.units;
    const changes = [];
    for (const en of workout.exercises) {
      const ex = byId()[en.exId];
      if (!ex) continue;
      const done = en.logs.filter(l => l.done);
      if (!done.length) continue;
      const feel = en.feel || 'right';
      const target = en.suggested.reps || en.repMin;
      const repsDone = done.map(l => (l.reps != null ? l.reps : target));
      const minReps = Math.min(...repsDone);
      const allSets = done.length >= en.sets;
      const p = progress[ex.id] || (progress[ex.id] = {});
      const lastDone = done[done.length - 1];
      const used = ex.load === 'weighted' ? (lastDone.weight != null ? lastDone.weight : en.suggested.weight) : null;
      // "before" is what was actually done this session.
      const before = { weight: used, reps: minReps };
      let weight = null, reps, msg;

      if (ex.load === 'weighted') {
        const inc = incrementLb(ex, units);
        weight = used;
        if (ex.unit === 'sec') {
          // Timed carries: add time, then weight.
          if (feel === 'heavy') { weight = used * 0.9; reps = en.repMin; msg = 'Felt heavy, so it’s a bit lighter next time.'; }
          else if (feel === 'light' || minReps >= en.repMax) { weight = used + inc; reps = en.repMin; msg = 'Heavier weight next time.'; }
          else { reps = clamp(minReps + 5, en.repMin, en.repMax); msg = `Same weight, go for ${reps} seconds.`; }
        } else if (feel === 'heavy') {
          weight = used * 0.9; reps = en.repMin;
          msg = 'Felt too heavy, so it’s about 10% lighter next time.';
        } else if (feel === 'light') {
          weight = used + inc * (minReps >= en.repMax ? 2 : 1); reps = en.repMin;
          msg = 'Felt too light, so the weight goes up.';
        } else if (allSets && minReps >= en.repMax) {
          weight = used + inc; reps = en.repMin;
          msg = 'You hit the top of the rep range. Weight goes up!';
        } else if (minReps >= target) {
          reps = clamp(minReps + 1, en.repMin, en.repMax);
          msg = `Same weight. Aim for ${reps} reps.`;
        } else {
          reps = clamp(target, en.repMin, en.repMax);
          msg = 'Same weight. Try to hit every rep next time.';
        }
        weight = roundLb(ex, weight, units);
      } else {
        const isSec = ex.unit === 'sec';
        const bump = isSec ? 5 : 1;
        if (feel === 'heavy') { reps = Math.max(isSec ? 10 : 3, minReps - bump * 2); msg = 'Felt hard, so a little less next time.'; }
        else if (feel === 'light') { reps = minReps + bump * 3; msg = 'Felt easy, so you’ll do more next time.'; }
        else if (allSets && minReps >= target) { reps = minReps + bump; msg = `Nice. Go for ${reps}${isSec ? ' seconds' : ' reps'} next time.`; }
        else { reps = target; msg = 'Same target. Try to hit every set next time.'; }

        const ceiling = isSec ? 75 : en.repMax + 8;
        p.heavierBand = false;
        if (reps > ceiling) {
          const harder = ex.harder && byId()[ex.harder];
          if (harder) {
            p.levelUp = harder.id;
            msg = `Level up! Next time you’ll move on to ${harder.name}.`;
            reps = ceiling;
          } else if (ex.load === 'band') {
            p.heavierBand = true; reps = en.repMin;
            msg = 'Time for a heavier band.';
          } else {
            reps = ceiling;
          }
        }
      }

      p.lastWeight = before.weight;
      p.lastReps = before.reps;
      p.weight = weight;
      p.reps = reps;
      p.lastFeel = feel;
      p.sessions = (p.sessions || 0) + 1;
      p.updated = Date.now();

      let trend = 'same';
      if (weight != null) {
        if (weight > before.weight + 0.1) trend = 'up';
        else if (weight < before.weight - 0.1) trend = 'down';
        else if (reps > before.reps && minReps >= target) trend = 'up';
      } else if (reps < before.reps) trend = 'down';
      else if (reps > before.reps || p.levelUp) trend = 'up';

      changes.push({ exId: ex.id, name: ex.name, unit: ex.unit, load: ex.load, before, after: { weight, reps }, trend, msg });
    }
    return changes;
  }

  window.Progression = { scheme, suggest, apply, estimate, roundLb, incrementLb, isLower, KG };
})();
