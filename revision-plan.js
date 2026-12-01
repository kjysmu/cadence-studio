'use strict';
(() => {
  const T = window.Cadence;
  function plan(skills, studies, schedule, today = T.daily.localDay()) {
    const reading = T.study.view(studies),
      tried = skills.filter((row) => row.questions > 0).length,
      misses = skills.filter((row) => row.recent > row.right);
    // Keep syllabus order when the number of misses and the miss rate tie.
    misses.sort(
      (a, b) => b.recent - b.right - (a.recent - a.right) || a.right / a.recent - b.right / b.recent,
    );
    const row = misses[0] || (tried ? skills.find((row) => row.questions === 0) : null),
      focus = row ? { ...row, reason: misses.length ? 'misses' : 'untried' } : null,
      related = focus && T.course.lessonFor(focus.topic, focus.family),
      unfinished = reading.studied.has(reading.next.id)
        ? T.course.lessons.find((lesson) => !reading.studied.has(lesson.id))
        : reading.next,
      lesson = related || unfinished || null;
    return {
      review: T.daily.plan(schedule, today),
      focus,
      lesson,
      revisit: !!lesson && reading.studied.has(lesson.id),
      studied: reading.studied.size,
      lessons: T.course.lessons.length,
      tried,
      skills: skills.length,
    };
  }
  T.revision = { plan };
})();
