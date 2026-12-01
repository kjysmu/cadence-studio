'use strict';
(() => {
  const T = window.Cadence;
  const recentLimit = 10;
  function fromHistory(stored, recent, stats) {
    const rows = [],
      byQuestion = new Map();
    for (const [topic, families] of T.skills)
      for (const [family, questions] of families) {
        const row = {
          topic,
          family,
          questions: 0,
          recent: 0,
          right: 0,
          unanswered: 0,
          latest: null,
          example: null,
        };
        rows.push(row);
        for (const q of questions) byQuestion.set(q.id, row);
      }
    const byAttempt = new Map(recent.map((a) => [a.id, a]));
    for (const a of stored) byAttempt.set(a.id, a);
    const attempts = [...byAttempt.values()].filter(
      (a) =>
        typeof a.id === 'string' &&
        Number.isFinite(a.ended) &&
        ['exam', 'practice'].includes(a.mode) &&
        Array.isArray(a.ids) &&
        a.answers,
    );
    attempts.sort((a, b) => b.ended - a.ended || (a.id < b.id ? 1 : a.id > b.id ? -1 : 0));
    const seen = new Set();
    for (const a of attempts)
      for (const [index, id] of a.ids.entries()) {
        const row = byQuestion.get(id);
        if (!row || seen.has(id)) continue;
        seen.add(id);
        row.questions++;
        row.latest ??= a.ended;
        if (row.recent === recentLimit) continue;
        row.recent++;
        const status = T.outcome(T.byId.get(id), a.answers[id]);
        if (status === 'correct') row.right++;
        else {
          if (status === 'unanswered') row.unanswered++;
          row.example ??= { id: a.id, index, status };
        }
      }
    // Earlier versions retained lifetime marks after some answer sheets were discarded.
    for (const [id, stat] of Object.entries(stats)) {
      if (stat.seen > 0 && !seen.has(id) && byQuestion.has(id)) byQuestion.get(id).questions++;
    }
    return rows;
  }
  T.skillProgress = { fromHistory };
})();
