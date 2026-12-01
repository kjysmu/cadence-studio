'use strict';
(() => {
  const T = window.Cadence;
  const dayMs = 86400000,
    intervals = [1, 3, 7, 14],
    batchSize = 10;
  // A day number represents a civil date. Adding one always means the next date, even across DST.
  function localDay(time = Date.now()) {
    const date = new Date(time);
    return Math.floor((time - date.getTimezoneOffset() * 60000) / dayMs);
  }
  function completionDay(attempt) {
    if (Number.isInteger(attempt.studyDay)) return attempt.studyDay;
    // Earlier Cadence results recorded an instant only. Use the studio's Seoul time for those results.
    return Math.floor((attempt.ended + 9 * 3600000) / dayMs);
  }
  const dateFormat = new Intl.DateTimeFormat('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
  const dateText = (day) => dateFormat.format(day * dayMs);
  const compare = (a, b) => (a < b ? -1 : a > b ? 1 : 0);

  function fromHistory(stored, recent, stats) {
    const attempts = new Map(recent.map((s) => [s.id, s]));
    for (const s of stored) attempts.set(s.id, s);
    const ordered = [...attempts.values()].sort((a, b) => a.ended - b.ended || compare(a.id, b.id));
    // The earliest versions kept some lifetime marks after dropping the corresponding answer sheets.
    // Seed only misses absent from the preserved attempts, then replay the dated evidence in order.
    const olderMisses = new Map();
    for (const [id, stat] of Object.entries(stats)) {
      if (stat.seen > stat.right && T.byId.has(id)) olderMisses.set(id, stat.seen - stat.right);
    }
    for (const s of ordered)
      for (const id of s.ids) {
        if (olderMisses.has(id) && !T.correct(T.byId.get(id), s.answers[id])) {
          const remaining = olderMisses.get(id) - 1;
          if (remaining) olderMisses.set(id, remaining);
          else olderMisses.delete(id);
        }
      }
    const schedule = new Map([...olderMisses.keys()].map((id) => [id, { due: null, step: 0 }]));
    for (const s of ordered) {
      const day = completionDay(s);
      for (const id of s.ids) {
        const q = T.byId.get(id);
        if (!q) continue;
        const item = schedule.get(id);
        if (!T.correct(q, s.answers[id])) {
          schedule.set(id, { due: day + intervals[0], step: 0 });
        } else if (item && (item.due === null || day >= item.due)) {
          const step = item.step + 1;
          if (step === intervals.length) schedule.delete(id);
          else schedule.set(id, { due: day + intervals[step], step });
        }
      }
    }
    return schedule;
  }

  function plan(schedule, today = localDay()) {
    const ready = [],
      futureCounts = new Map(),
      ranks = new Map();
    for (const [id, { due }] of schedule) {
      if (due !== null && due > today) futureCounts.set(due, (futureCounts.get(due) || 0) + 1);
      else ready.push({ id, due: due ?? -Infinity, topic: T.byId.get(id).topic });
    }
    // Interleave topics when several items share a due date. Sorting IDs keeps ties stable across devices.
    ready.sort((a, b) => compare(a.id, b.id));
    for (const item of ready) {
      const key = item.due + '/' + item.topic;
      item.rank = ranks.get(key) || 0;
      ranks.set(key, item.rank + 1);
    }
    ready.sort((a, b) => compare(a.due, b.due) || a.rank - b.rank || compare(a.id, b.id));
    return {
      dueCount: ready.length,
      batch: ready.slice(0, batchSize).map((item) => item.id),
      upcoming: [...futureCounts].sort(([a], [b]) => a - b),
    };
  }
  T.daily = { localDay, dateText, fromHistory, plan };
})();
