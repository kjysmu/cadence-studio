'use strict';
(() => {
  const T = window.Cadence;
  const idPattern = /^[a-zA-Z0-9_-]{1,90}$/;
  const integer = (n, min, max) => Number.isSafeInteger(n) && n >= min && n <= max;
  const today = (now = new Date()) =>
    [
      now.getFullYear(),
      String(now.getMonth() + 1).padStart(2, '0'),
      String(now.getDate()).padStart(2, '0'),
    ].join('-');
  function validDate(value) {
    return (
      typeof value === 'string' &&
      /^20\d\d-\d\d-\d\d$/.test(value) &&
      Number.isFinite(Date.parse(value)) &&
      new Date(value).toISOString().slice(0, 10) === value
    );
  }
  // Keep the record contract aligned with the server validator in db/progress.mjs.
  function valid(record) {
    if (
      !record ||
      record.kind !== 'paper' ||
      !['save', 'remove'].includes(record.action) ||
      typeof record.id !== 'string' ||
      !idPattern.test(record.id) ||
      record.id.startsWith('legacy-') ||
      typeof record.entryId !== 'string' ||
      !idPattern.test(record.entryId) ||
      !integer(record.ended, 0, 8.64e15)
    )
      return false;
    if (record.action === 'remove') return true;
    return (
      typeof record.paper === 'string' &&
      paperKey(record.paper).length > 0 &&
      record.paper.length <= 120 &&
      validDate(record.date) &&
      integer(record.score, 0, 75) &&
      (record.minutes === null || integer(record.minutes, 1, 600)) &&
      typeof record.unseen === 'boolean' &&
      typeof record.unaided === 'boolean' &&
      typeof record.notes === 'string' &&
      record.notes.length <= 1200 &&
      Array.isArray(record.topics) &&
      record.topics.length <= T.topics.length &&
      new Set(record.topics).size === record.topics.length &&
      record.topics.every((id) => T.topics.some((t) => t.id === id))
    );
  }
  function order(a, b) {
    return (
      a.ended - b.ended ||
      Number(a.action === 'remove') - Number(b.action === 'remove') ||
      (a.id < b.id ? -1 : a.id > b.id ? 1 : 0)
    );
  }
  function compact(...lists) {
    const latest = new Map();
    for (const list of lists)
      for (const record of Array.isArray(list) ? list : []) {
        if (!valid(record)) continue;
        const prior = latest.get(record.entryId);
        if (!prior || order(record, prior) > 0) latest.set(record.entryId, record);
      }
    return [...latest.values()].sort(order);
  }
  function event(records, values, entryId = crypto.randomUUID(), now = Date.now()) {
    const record = {
      ...values,
      id: crypto.randomUUID(),
      entryId,
      kind: 'paper',
      ended: Math.max(now, ...compact(records).map((r) => r.ended + 1)),
    };
    if (!valid(record)) throw new TypeError('Check the paper name, date, score and practice conditions.');
    return record;
  }
  function paperKey(name) {
    return name
      .normalize('NFKC')
      .toLowerCase()
      .replace(/[^\p{L}\p{N}]+/gu, ' ')
      .trim();
  }
  function report(records, date = today()) {
    const entries = compact(records)
      .filter((r) => r.action === 'save')
      .sort((a, b) => a.date.localeCompare(b.date) || a.ended - b.ended || (a.entryId < b.entryId ? -1 : 1));
    const seen = new Set();
    const rows = entries.map((r) => {
      const key = paperKey(r.paper),
        repeat = seen.has(key);
      seen.add(key);
      return {
        ...r,
        repeat,
        eligible:
          !repeat && r.unseen && r.unaided && r.minutes !== null && r.minutes <= 120 && r.date <= date,
      };
    });
    const eligible = rows.filter((r) => r.eligible),
      latest = eligible.slice(-3),
      reached = latest.filter((r) => r.score >= 60).length;
    return {
      rows: rows.toReversed(),
      eligible: eligible.length,
      latest: latest.toReversed(),
      reached,
      targetMet: latest.length === 3 && reached === 3,
    };
  }
  T.official = { today, validDate, valid, compact, event, paperKey, report };
})();
