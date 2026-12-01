'use strict';
(() => {
  const T = window.Cadence,
    { bank, byId, passages, topics, shuffle } = T;
  const byTopic = Object.fromEntries(topics.map((t) => [t.id, bank.filter((q) => q.topic === t.id)]));
  const skills = new Map(topics.map((t) => [t.id, new Map()]));
  for (const q of bank) {
    const families = skills.get(q.topic);
    if (!families.has(q.family)) families.set(q.family, []);
    families.get(q.family).push(q);
  }
  const drillSize = 3;
  const examBands = [
    { name: 'Pass', mark: 50 },
    { name: 'Merit', mark: 60 },
    { name: 'Distinction', mark: 65 },
  ];
  function band(score) {
    for (let i = examBands.length - 1; i >= 0; i--) if (score >= examBands[i].mark) return examBands[i].name;
    return 'Below pass';
  }
  // Each piano study appears in several keys. Use a different study for each example.
  const study = (q) => q?.passage && (q.caption || q.passage);
  function skillPool(state, skill, source) {
    const family = skills.get(skill?.topic)?.get(skill?.family);
    if (!family || (source && (!source.ids.includes(skill.id) || !family.includes(byId.get(skill.id)))))
      return [];
    const blocked = new Set([source, state.practice, state.exam, state.skill].flatMap((s) => s?.ids || []));
    const studies = new Set([...blocked].map((id) => study(byId.get(id))).filter(Boolean));
    return family.filter((q) => !blocked.has(q.id) && !studies.has(study(q)));
  }
  function drillCount(pool) {
    return Math.min(drillSize, new Set(pool.map((q) => study(q) || q.id)).size);
  }
  const blueprint = {
    rhythm: [
      'Missing metre',
      'Irregular crotchet metre',
      'Rewriting metre',
      'Beat grouping',
      'Beaming',
      'Rests',
      'Tuplets',
      'Tuplet values',
      'Duration',
      'Beat unit',
    ],
    pitch: [
      'Reading clefs',
      'Enharmonics',
      'Octave transposition',
      'Melody between clefs',
      'Transposing a phrase',
      'Transposing instruments',
      'Reading clefs',
      'Melody between clefs',
      'Transposing instruments',
      'Octave transposition',
    ],
    keys: [
      'Written signatures',
      'Key signatures',
      'Relative keys',
      'Minor scale forms',
      'Scale degrees',
      'Degree recognition',
      'Scale membership',
      'Chromatic scale',
      'Written signatures',
      'Reading a scale',
      'Completing a scale',
      'Signature contents',
      'Degree recognition',
      'Reading a scale',
      'Minor scale forms',
    ],
    intervals: [
      'Simple intervals',
      'Intervals in a key',
      'Compound intervals',
      'Building intervals',
      'Simple intervals',
      'Compound names',
      'Building intervals',
      'Intervals in a key',
      'Compound intervals',
      'Building intervals',
    ],
    chords: [
      'Choosing harmony',
      'Cadence recognition',
      'Inversions',
      'Chord labels',
      'Triad notes',
      'Inversions',
      'Cadence recognition',
      'Chord labels',
      'Choosing harmony',
      'Chord labels',
    ],
    terms: [
      'Performance directions',
      'Written-out ornaments',
      'Instrument families',
      'Sound production',
      'Piano markings',
      'Printed signs',
      'Voice types',
      'Performance directions',
      'Instrument pairs',
      'Clefs and registers',
    ],
  };
  function fresh() {
    return {
      version: 1,
      practice: null,
      exam: null,
      skill: null,
      cards: null,
      history: [],
      stats: {},
      study: [],
      papers: [],
      totalSessions: 0,
    };
  }
  const nameOf = (id) =>
    topics.find((t) => t.id === id)?.name ||
    {
      mixed: 'Mixed practice',
      missed: 'Missed questions',
      corrections: 'Mistake retry',
      daily: 'Daily review',
      skill: 'Skill drill',
      exam: 'Mock exam',
    }[id] ||
    'Practice';
  function correct(q, response) {
    if (response === null || response === undefined || response === '') return false;
    if (q.kind === 'multi')
      return (
        Array.isArray(response) &&
        response.length === q.answer.length &&
        q.answer.every((x) => response.includes(x))
      );
    if (q.kind === 'number')
      return (
        typeof response === 'string' && /^\d+$/.test(response.trim()) && Number(response) === Number(q.answer)
      );
    return response === q.answer;
  }
  function answered(q, value) {
    if (value === null || value === undefined || value === '') return false;
    if (q.kind === 'multi') return Array.isArray(value) && value.length === q.answer.length;
    if (q.kind === 'number') return /^\d+$/.test(String(value).trim());
    return true;
  }
  function outcome(q, value) {
    if (!answered(q, value)) return 'unanswered';
    return correct(q, value) ? 'correct' : 'incorrect';
  }
  function reviewIndices(session, filter = 'all', topic = 'all') {
    return session.ids.flatMap((id, i) => {
      const q = byId.get(id);
      if (topic !== 'all' && q.topic !== topic) return [];
      const status = outcome(q, session.answers[id]);
      const include =
        filter === 'all' ||
        filter === status ||
        (filter === 'missed' && status !== 'correct') ||
        (filter === 'flagged' && session.flags?.[id]);
      return include ? [i] : [];
    });
  }
  function makeSession(state, mode, target = 'mixed', selection = {}) {
    const ids = [],
      picks = new Set(),
      avoid = new Map();
    for (const a of [state.practice, state.exam, state.skill])
      if (a) for (const id of a.ids) avoid.set(id, 1);
    const uses = (id) => (state.stats[id]?.seen || 0) + (avoid.get(id) || 0);
    function least(pool) {
      let best = Infinity,
        chosen = null,
        ties = 0;
      for (const q of pool) {
        if (picks.has(q.id)) continue;
        const n = uses(q.id);
        if (n < best) {
          best = n;
          chosen = q;
          ties = 1;
        } else if (n === best && Math.random() < 1 / ++ties) chosen = q;
      }
      return chosen;
    }
    function take(q) {
      if (q && !picks.has(q.id)) {
        picks.add(q.id);
        ids.push(q.id);
      }
    }
    function sampleTopic(topic, count) {
      const pool = byTopic[topic],
        families = shuffle([...new Set(pool.map((q) => q.family))]);
      for (let i = 0; i < count; i++)
        take(least(pool.filter((q) => q.family === families[i % families.length])) || least(pool));
    }
    function excerpt(count, expanded = false) {
      const groups = shuffle(
        [...passages.values()].filter(
          (ids) => !expanded || ids.every((id) => byId.get(id).catalogueEdition === 2),
        ),
      );
      const total = (g) => g.reduce((sum, id) => sum + uses(id), 0);
      groups.sort((a, b) => total(a) - total(b));
      const qs = groups[0].map((id) => byId.get(id));
      // Keep the passage in sight and include its final cadence question on every paper.
      const anchors = [
        qs.find((q) => q.family === 'Cadence in context'),
        qs.find((q) => q.family === 'Reading an interval'),
      ];
      const selected = shuffle(qs.filter((q) => !anchors.includes(q)))
        .sort((a, b) => uses(a.id) - uses(b.id))
        .slice(0, count - 2)
        .concat(anchors);
      qs.filter((q) => selected.includes(q)).forEach(take);
    }
    if (selection.setNumber !== undefined) {
      ids.push(...T.numbered.questionIds(mode === 'exam' ? 'exam' : 'mixed', selection.setNumber));
    } else if (target === 'corrections' && selection.source) {
      for (const index of reviewIndices(selection.source, 'missed')) ids.push(selection.source.ids[index]);
    } else if (mode === 'exam') {
      const expanded = new Set();
      for (const t of topics) {
        if (t.id === 'context') {
          excerpt(t.marks, true);
          continue;
        }
        for (const family of blueprint[t.id]) {
          const pool = byTopic[t.id].filter((q) => q.family === family),
            newMaterial = pool.filter((q) => q.catalogueEdition === 2);
          const focused = !expanded.has(family) && newMaterial.length ? newMaterial : pool;
          take(least(focused) || least(pool) || least(byTopic[t.id]));
          expanded.add(family);
        }
      }
    } else if (target === 'skill') {
      let pool = skillPool(state, selection.skill, selection.source);
      while (ids.length < drillSize && pool.length) {
        const q = least(pool);
        take(q);
        const work = study(q);
        pool = pool.filter((other) => other.id !== q.id && (!work || study(other) !== work));
      }
    } else if (target === 'daily') {
      for (const id of T.daily.plan(selection.schedule || new Map()).batch) take(byId.get(id));
    } else if (target === 'missed') {
      const missed = Object.keys(state.stats).filter((id) => state.stats[id].missed && byId.has(id));
      shuffle(missed)
        .slice(0, 10)
        .forEach((id) => take(byId.get(id)));
    } else if (target === 'mixed') {
      const extra = shuffle(topics)
        .slice(0, 3)
        .map((t) => t.id);
      for (const t of shuffle(topics)) sampleTopic(t.id, extra.includes(t.id) ? 2 : 1);
      const mixed = shuffle(ids);
      ids.splice(0, ids.length, ...mixed);
    } else if (target === 'context') excerpt(10);
    else sampleTopic(target, 10);
    const now = Date.now();
    return {
      id: now.toString(36) + '-' + Math.random().toString(36).slice(2, 9),
      mode,
      target: mode === 'exam' ? 'exam' : target,
      ...(selection.setNumber !== undefined ? { setNumber: selection.setNumber, edition: 1 } : {}),
      ...(selection.source ? { sourceId: selection.source.id } : {}),
      ...(target === 'skill' && selection.source ? { sourceQuestionId: selection.skill?.id } : {}),
      ids,
      index: 0,
      answers: {},
      checked: {},
      flags: {},
      started: now,
      deadline: mode === 'exam' ? now + 7200000 : null,
    };
  }
  function mark(s, stats) {
    let score = 0;
    for (const id of s.ids) {
      const ok = correct(byId.get(id), s.answers[id]);
      score += Number(ok);
      if (stats) {
        const stat = stats[id] || { seen: 0, right: 0, missed: false };
        stats[id] = { seen: stat.seen + 1, right: stat.right + Number(ok), missed: !ok };
      }
    }
    return score;
  }
  function finish(state, mode, now = Date.now()) {
    const s = state[mode];
    if (!s) return null;
    const ended = mode === 'exam' ? Math.min(now, s.deadline) : now;
    const result = {
      ...s,
      ended,
      studyDay: T.daily.localDay(ended),
      score: mark(s, state.stats),
    };
    state.totalSessions += 1;
    state.history.unshift(result);
    state[mode] = null;
    return result;
  }
  Object.assign(T, {
    byTopic,
    skills,
    skillPool,
    drillCount,
    blueprint,
    fresh,
    nameOf,
    correct,
    answered,
    outcome,
    reviewIndices,
    makeSession,
    mark,
    finish,
    examBands,
    band,
  });
})();
