'use strict';
(() => {
  const T = window.Cadence,
    windowSize = 5;
  function report(attempts) {
    const sections = new Map(
      T.topics.map((t) => [t.id, { id: t.id, possible: 0, missed: 0, unanswered: 0, example: null }]),
    );
    const papers = [];
    for (const { attempt, retake } of attempts.slice(-windowSize)) {
      let score = 0,
        unanswered = 0;
      for (const [index, id] of attempt.ids.entries()) {
        const question = T.byId.get(id),
          section = sections.get(question.topic);
        const outcome = T.outcome(question, attempt.answers[id]);
        section.possible++;
        if (outcome === 'correct') {
          score++;
          continue;
        }
        section.missed++;
        if (outcome === 'unanswered') {
          section.unanswered++;
          unanswered++;
        }
        // Link to a miss on the newest paper with one in this section, preferring an attempted answer.
        if (
          section.example?.id !== attempt.id ||
          (section.example.filter === 'unanswered' && outcome === 'incorrect')
        )
          section.example = { id: attempt.id, index, filter: outcome };
      }
      papers.push({
        id: attempt.id,
        ended: attempt.ended,
        setNumber: attempt.setNumber,
        retake,
        score,
        unanswered,
      });
    }
    const rows = [...sections.values()];
    const mostMissed = Math.max(...rows.map((s) => s.missed));
    const tied = mostMissed ? rows.filter((s) => s.missed === mostMissed) : [];
    return {
      total: attempts.length,
      papers,
      sections: rows,
      focus: tied[0] || null,
      tied: tied.length > 1,
      average: papers.length ? papers.reduce((sum, p) => sum + p.score, 0) / papers.length : null,
      passed: papers.filter((p) => p.score >= T.examBands[0].mark).length,
      change: papers.length > 1 ? papers.at(-1).score - papers.at(-2).score : null,
    };
  }
  function fromHistory(stored, recent) {
    const byAttempt = new Map();
    // The archive holds the canonical copy when a record is also present in the quick cache.
    for (const list of [recent, stored])
      for (const a of list) {
        if (a.mode === 'exam') byAttempt.set(a.id, a);
        else byAttempt.delete(a.id);
      }
    const complete = [...byAttempt.values()].filter(
      (a) =>
        typeof a.id === 'string' &&
        Number.isFinite(a.ended) &&
        a.answers &&
        Array.isArray(a.ids) &&
        a.ids.length === 75 &&
        new Set(a.ids).size === 75 &&
        a.ids.every((id) => T.byId.has(id)),
    );
    complete.sort((a, b) => a.ended - b.ended || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
    const seen = new Set();
    const attempts = complete.map((attempt) => {
      // Older papers have no set number. The actual questions also match imports and reordered copies.
      const key = attempt.ids.slice().sort().join('|');
      const retake = seen.has(key);
      seen.add(key);
      return { attempt, retake };
    });
    return { first: report(attempts.filter((a) => !a.retake)), all: report(attempts) };
  }
  T.mockProgress = { fromHistory };
})();
