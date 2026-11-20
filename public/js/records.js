/* Personal records, computed from workout history (so deleting a workout
 * keeps records consistent). Weights are in pounds. */
(function () {
  const e1rm = (w, r) => (r <= 1 ? w : w * (1 + r / 30)); // Epley estimate

  function compute(history) {
    const rec = {};
    [...history].sort((a, b) => a.completedAt - b.completedAt).forEach(w => {
      w.exercises.forEach(en => {
        const ex = window.EXERCISE_BY_ID[en.exId];
        if (!ex) return;
        const done = en.logs.filter(l => l.done && l.reps);
        if (!done.length) return;
        const r = rec[ex.id] || (rec[ex.id] = { exId: ex.id, sessions: 0, last: 0 });
        r.sessions++;
        done.forEach(l => {
          const at = { date: w.completedAt, wid: w.id };
          if (ex.load === 'weighted' && l.weight) {
            const h = r.heaviest;
            if (!h || l.weight > h.weight + 0.01 || (Math.abs(l.weight - h.weight) <= 0.01 && l.reps > h.reps)) {
              r.heaviest = { weight: l.weight, reps: l.reps, ...at };
              r.last = Math.max(r.last, w.completedAt);
            }
            if (ex.unit !== 'sec') {
              const v = e1rm(l.weight, l.reps);
              if (!r.e1rm || v > r.e1rm.value + 0.01) {
                r.e1rm = { value: v, weight: l.weight, reps: l.reps, ...at };
                r.last = Math.max(r.last, w.completedAt);
              }
            }
          } else if (!r.most || l.reps > r.most.reps) {
            r.most = { reps: l.reps, ...at };
            r.last = Math.max(r.last, w.completedAt);
          }
        });
      });
    });
    return rec;
  }

  /* Records this workout beats. Only counts once there's a previous record
   * to beat, so your very first session isn't all "PRs". */
  function newPRs(workout, history) {
    const before = compute(history);
    const after = compute([...history, workout]);
    const out = [];
    const seen = new Set();
    workout.exercises.forEach(en => {
      const id = en.exId;
      if (seen.has(id)) return;
      seen.add(id);
      const b = before[id], a = after[id];
      if (!b || !a) return;
      if (a.heaviest && a.heaviest.wid === workout.id && b.heaviest && a.heaviest.weight > b.heaviest.weight + 0.01) {
        out.push({ exId: id, type: 'weight', weight: a.heaviest.weight, reps: a.heaviest.reps, prev: b.heaviest.weight });
      } else if (a.e1rm && a.e1rm.wid === workout.id && b.e1rm && a.e1rm.value > b.e1rm.value + 0.01) {
        out.push({ exId: id, type: 'reps', weight: a.e1rm.weight, reps: a.e1rm.reps });
      } else if (a.heaviest && a.heaviest.wid === workout.id && b.heaviest && a.heaviest.reps > b.heaviest.reps && Math.abs(a.heaviest.weight - b.heaviest.weight) <= 0.01) {
        out.push({ exId: id, type: 'reps', weight: a.heaviest.weight, reps: a.heaviest.reps });
      }
      if (a.most && a.most.wid === workout.id && b.most && a.most.reps > b.most.reps) {
        out.push({ exId: id, type: 'most', reps: a.most.reps, prev: b.most.reps });
      }
    });
    return out;
  }

  window.Records = { compute, newPRs, e1rm };
})();
