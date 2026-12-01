'use strict';
(() => {
  const T = window.Cadence;
  const limit = 1_000_000_000_000;
  const anchorSize = 100;
  const subjects = T.topics.filter((t) => t.id !== 'context').map((t) => t.id);
  const edition = T.bank.filter((q) => (q.catalogueEdition ?? 1) === 1);
  const byFamily = new Map(),
    anchors = new Map(),
    remainder = new Map();
  function orderById(a, b) {
    return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
  }
  // Reserve one identifiable question in each of six sections. Balance the
  // 100 candidates across skills and leave examples of each skill for the rest of the paper.
  for (const subject of subjects) {
    const families = new Map();
    for (const q of edition.filter((q) => q.topic === subject).sort(orderById)) {
      if (!families.has(q.family)) families.set(q.family, []);
      families.get(q.family).push(q);
    }
    const sortedNames = [...families.keys()].sort();
    const queues = sortedNames.map((f) => {
      const group = families.get(f);
      return T.shuffle(group, T.seeded(T.hash('edition1/' + subject + '/' + f))).slice(
        0,
        Math.floor(group.length / 2),
      );
    });
    const chosen = [];
    for (let offset = 0; chosen.length < anchorSize; offset++) {
      const row = queues.map((q) => q[offset]).filter(Boolean);
      if (!row.length) throw Error('Too few questions to number ' + subject + ' sets');
      chosen.push(...row.slice(0, anchorSize - chosen.length));
    }
    const reserved = new Set(chosen.map((q) => q.id));
    anchors.set(subject, chosen);
    byFamily.set(
      subject,
      new Map(sortedNames.map((f) => [f, families.get(f).filter((q) => !reserved.has(q.id))])),
    );
    remainder.set(subject, sortedNames);
  }
  const passageGroups = [...T.passages.entries()]
    .filter(([, ids]) => ids.every((id) => (T.byId.get(id).catalogueEdition ?? 1) === 1))
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    .map(([, ids]) => ids);
  function parseNumber(raw) {
    const text = String(raw ?? '').trim();
    if (!/^(?:\d+|[1-9]\d{0,2}(?:,\d{3})+)$/.test(text)) return null;
    const n = Number(text.replaceAll(',', ''));
    return Number.isSafeInteger(n) && n >= 1 && n <= limit ? n : null;
  }
  function anchorQuestions(mode, number) {
    // Both multipliers are coprime to 10^12. The six base-100 digits therefore
    // enumerate every combination once, and consecutive numbers spread over the pools.
    const n = BigInt(number - 1);
    let rank =
      (mode === 'exam' ? n * 738560931571n + 19349663137n : n * 499796871831n + 83492791573n) % BigInt(limit);
    return subjects.map((subject) => {
      const q = anchors.get(subject)[Number(rank % 100n)];
      rank /= 100n;
      return q;
    });
  }
  const alternatives = {
    Rests: ['Rests', 'Ties across bar lines'],
    'Reading clefs': ['Reading clefs', 'Accidentals in a bar'],
    'Signature contents': ['Signature contents', 'Transposing a key'],
    'Scale degrees': ['Scale degrees', 'Degrees in a melody'],
    'Simple intervals': ['Simple intervals', 'Descending intervals'],
    'Compound intervals': ['Compound intervals', 'Harmonic intervals'],
    'Chord labels': ['Chord labels', 'Chords on two staves'],
    'Performance directions': ['Performance directions', 'Combined directions'],
    'Instrument pairs': ['Instrument pairs', 'Orchestral line-ups'],
  };
  function questionIds(mode, input) {
    const number = parseNumber(input);
    if (!number || !['mixed', 'exam'].includes(mode)) throw RangeError('Invalid numbered set');
    const rng = T.seeded(T.hash('edition1/' + mode + '/' + number)),
      pick = (a) => a[Math.floor(rng() * a.length)];
    const selected = anchorQuestions(mode, number),
      result = [],
      used = new Set();
    function take(q) {
      used.add(q.id);
      result.push(q.id);
    }
    function extra(subject, family) {
      const choices = byFamily
        .get(subject)
        .get(family)
        .filter((q) => !used.has(q.id));
      if (!choices.length) throw Error('No remaining ' + family + ' question');
      take(pick(choices));
    }
    const passage = pick(passageGroups).map((id) => T.byId.get(id));
    if (mode === 'mixed') {
      selected.forEach(take);
      take(pick(passage));
      for (const subject of T.shuffle(subjects, rng).slice(0, 3)) {
        const first = selected.find((q) => q.topic === subject);
        extra(subject, pick(remainder.get(subject).filter((f) => f !== first.family)));
      }
      return T.shuffle(result, rng);
    }
    for (const anchor of selected) {
      const slots = T.blueprint[anchor.topic].map((f) => alternatives[f] || [f]);
      let slot = slots.findIndex((names) => names.includes(anchor.family));
      if (slot < 0) slot = slots.length - 1;
      slots.forEach((families, i) => {
        if (i === slot) take(anchor);
        else extra(anchor.topic, pick(families));
      });
    }
    const required = passage.filter((q) => ['Cadence in context', 'Reading an interval'].includes(q.family));
    const chosen = new Set([
      ...required,
      ...T.shuffle(
        passage.filter((q) => !required.includes(q)),
        rng,
      ).slice(0, 10 - required.length),
    ]);
    passage.filter((q) => chosen.has(q)).forEach(take);
    return result;
  }
  function nextSet(state, type) {
    const first = state.startedSets?.[type]?.[0];
    return first?.[0] === 1 ? (first[1] === limit ? null : first[1] + 1) : 1;
  }
  function recordStart(state, type, n) {
    addRanges(state, type, [[n, n]]);
  }
  function addRanges(state, type, added) {
    state.startedSets ??= {};
    const ranges = [...(state.startedSets[type] || []), ...added].sort((a, b) => a[0] - b[0]);
    const merged = [];
    for (const [from, to] of ranges) {
      const last = merged[merged.length - 1];
      if (last && from <= last[1] + 1) last[1] = Math.max(to, last[1]);
      else merged.push([from, to]);
    }
    state.startedSets[type] = merged;
  }
  T.numbered = { limit, parseNumber, questionIds, nextSet, recordStart, addRanges };
})();
