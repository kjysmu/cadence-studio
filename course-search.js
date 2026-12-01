'use strict';
(() => {
  const T = window.Cadence;
  function normalize(value) {
    return String(value)
      .replace(
        /\b([A-Ga-g])(bb|b|##|#)(?=\b|\d|$|[^a-zA-Z])/g,
        (_, letter, sign) =>
          letter + ' ' + { bb: 'double flat', b: 'flat', '##': 'double sharp', '#': 'sharp' }[sign] + ' ',
      )
      .replace(/𝄪/gu, ' double sharp ')
      .replace(/𝄫/gu, ' double flat ')
      .replace(/♯/gu, ' sharp ')
      .replace(/♭/gu, ' flat ')
      .replace(/♮/gu, ' natural ')
      .normalize('NFKD')
      .replace(/\p{M}/gu, '')
      .replace(/['’]/g, '')
      .toLowerCase()
      .replace(/[^\p{L}\p{N}]+/gu, ' ')
      .replace(
        /\b([a-g])\s+(double\s+)?(sharp|flat|natural)\b/g,
        (_, letter, doubled, sign) => letter + (doubled ? 'double' : '') + sign + ' ' + sign,
      )
      .trim();
  }
  const documents = [];
  function add(lesson, heading, text, anchor) {
    documents.push({
      lesson,
      heading,
      text,
      anchor,
      title: normalize(lesson.title),
      label: normalize(heading),
      body: normalize(text),
      words: normalize([lesson.title, heading, text].join(' ')).split(' '),
    });
  }
  for (const lesson of T.course.lessons) {
    add(lesson, '', lesson.intro, 'overview');
    for (const [index, part] of lesson.parts.entries()) {
      const anchor = 'section-' + (index + 1);
      const paragraphs = [
        ...(part.text || []),
        ...(part.steps || []),
        ...(part.caption ? [part.caption] : []),
        ...(part.check ? [part.check.question, part.check.answer] : []),
      ];
      add(lesson, part.heading, paragraphs[0] || lesson.intro, anchor);
      for (const paragraph of paragraphs.slice(1)) add(lesson, part.heading, paragraph, anchor);
      for (const [rowIndex, row] of (part.table || []).slice(1).entries())
        add(lesson, row[0], row.slice(1).join(' · '), anchor + '-row-' + (rowIndex + 1));
    }
  }
  function preview(text, terms) {
    const words = text.split(/\s+/);
    if (words.length <= 36) return text;
    const hit = words.findIndex((word) =>
      normalize(word)
        .split(' ')
        .some((w) => terms.some((t) => w.startsWith(t))),
    );
    const start = Math.max(0, hit - 8),
      end = Math.min(words.length, start + 36);
    return (start ? '… ' : '') + words.slice(start, end).join(' ') + (end < words.length ? ' …' : '');
  }
  function search(query) {
    const normalized = normalize(query);
    if (!normalized) return [];
    const terms = [...new Set(normalized.split(' '))],
      byLesson = new Map();
    for (const doc of documents) {
      const matches = terms.every((term, i) =>
        doc.words.some((word) => (i === terms.length - 1 ? word.startsWith(term) : word === term)),
      );
      if (!matches) continue;
      let score = 0;
      if (doc.title === normalized) score += 100;
      if (doc.label === normalized) score += 80;
      if (doc.title.includes(normalized)) score += 30;
      if (doc.label.includes(normalized)) score += 20;
      if (doc.body.includes(normalized)) score += 10;
      for (const term of terms)
        score += (doc.title.includes(term) ? 5 : 0) + (doc.label.includes(term) ? 3 : 0);
      const current = byLesson.get(doc.lesson.id);
      if (!current || score > current.score) byLesson.set(doc.lesson.id, { doc, score });
    }
    return [...byLesson.values()]
      .sort((a, b) => b.score - a.score)
      .map(({ doc }) => ({
        id: doc.lesson.id,
        title: doc.lesson.title,
        chapter: doc.lesson.chapter,
        heading: doc.heading,
        anchor: doc.anchor,
        preview: preview(doc.text, terms),
      }));
  }
  T.courseSearch = { search };
})();
