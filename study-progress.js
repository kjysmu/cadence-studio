'use strict';
(() => {
  const T = window.Cadence;
  const order = (a, b) => a.ended - b.ended || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
  const readingActions = ['open', 'complete', 'reopen'];
  const bookmarkActions = ['bookmark', 'unbookmark'];
  const validAnchor = (anchor) => anchor === 'overview' || /^section-[1-9]\d{0,2}$/.test(anchor);
  const recallIntervals = [0, 1, 3, 7, 14, 30];
  function validRecall(record) {
    return (
      typeof record.card === 'string' &&
      /^(check|section-[1-9]\d{0,2}-(check|row-[1-9]\d{0,2}-field-[1-9]\d?))$/.test(record.card) &&
      Number.isInteger(record.step) &&
      record.step >= 0 &&
      record.step < recallIntervals.length &&
      Number.isSafeInteger(record.studyDay) &&
      Number.isSafeInteger(record.due) &&
      Math.abs(record.studyDay - Math.floor(record.ended / 86400000)) <= 1 &&
      (record.rating === 'again'
        ? record.step === 0 && record.due === record.studyDay
        : record.rating === 'remembered' &&
          record.step > 0 &&
          record.due > record.studyDay &&
          record.due <= record.studyDay + recallIntervals[record.step] + 2)
    );
  }
  function compact(...lists) {
    const records = new Map();
    for (const list of lists)
      for (const record of Array.isArray(list) ? list : []) {
        if (
          record?.kind === 'study' &&
          typeof record.id === 'string' &&
          typeof record.lesson === 'string' &&
          Number.isSafeInteger(record.ended) &&
          (readingActions.includes(record.action) ||
            (bookmarkActions.includes(record.action) && validAnchor(record.anchor ?? 'overview')) ||
            (record.action === 'recall' && validRecall(record)))
        )
          records.set(record.id, record);
      }
    const ordered = [...records.values()].sort(order),
      latest = new Map(),
      bookmarks = new Map(),
      recalls = new Map();
    for (const record of ordered) {
      if (record.action === 'complete' || record.action === 'reopen') latest.set(record.lesson, record);
      if (bookmarkActions.includes(record.action))
        bookmarks.set(record.lesson + '/' + (record.anchor ?? 'overview'), record);
      if (record.action === 'recall') recalls.set(record.lesson + '/' + record.card, record);
    }
    const last = ordered.findLast((record) => readingActions.includes(record.action));
    const kept = [...latest.values(), ...bookmarks.values(), ...recalls.values(), ...(last ? [last] : [])];
    return [...new Map(kept.map((record) => [record.id, record])).values()].sort(order);
  }
  function event(records, lesson, action, now = Date.now(), anchor = 'overview') {
    const ended = Math.max(now, ...records.map((record) => record.ended + 1));
    return {
      id: crypto.randomUUID(),
      kind: 'study',
      lesson,
      action,
      ended,
      ...(bookmarkActions.includes(action) ? { anchor } : {}),
    };
  }
  function view(records) {
    const current = compact(records),
      known = new Set(T.course.lessons.map((l) => l.id)),
      studied = new Set();
    for (const record of current) {
      if (record.action === 'complete' && known.has(record.lesson)) studied.add(record.lesson);
      if (record.action === 'reopen') studied.delete(record.lesson);
    }
    const bookmarks = current
      .filter((record) => record.action === 'bookmark' && known.has(record.lesson))
      .map((record) => {
        const lesson = T.course.lessons.find((l) => l.id === record.lesson),
          anchor = record.anchor ?? 'overview',
          part = anchor === 'overview' ? null : lesson.parts[Number(anchor.slice(8)) - 1];
        if (anchor !== 'overview' && !part) return null;
        return {
          lesson: lesson.id,
          anchor,
          title: part?.heading || lesson.title,
          lessonTitle: lesson.title,
          chapter: lesson.chapter,
          ended: record.ended,
        };
      })
      .filter(Boolean)
      .reverse();
    const last = current.findLast(
      (record) => readingActions.includes(record.action) && known.has(record.lesson),
    );
    let index = last ? T.course.lessons.findIndex((l) => l.id === last.lesson) : 0;
    if (last?.action === 'complete') {
      const next = T.course.lessons.findIndex((l, i) => i > index && !studied.has(l.id));
      index =
        next >= 0
          ? next
          : Math.max(
              0,
              T.course.lessons.findIndex((l) => !studied.has(l.id)),
            );
    }
    return { studied, last, next: T.course.lessons[index], bookmarks };
  }
  T.study = { compact, event, view, recallIntervals, validRecall };
})();
