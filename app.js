'use strict';
(async () => {
  const T = window.Cadence,
    { topics, byTopic, byId, icon, nameOf, correct, answered } = T;
  const profile = await T.accounts.identify(),
    accountScope = T.accounts.scope(profile);
  let authBusy = false;
  T.archive = T.archiveFor(accountScope);
  const main = document.getElementById('main'),
    dialog = document.getElementById('dialog'),
    storageKey = T.accounts.stateKey(accountScope);
  const books = ['Discovering Music Theory', 'First Steps in Music Theory', 'Music Theory in Practice'];
  const spec =
    'https://www.abrsm.org/sites/default/files/2023-09/Music%20Theory%20Qual%20Spec%20April%202023%20%5B2023%20rebrand%5D.pdf';
  const officialPractice = 'https://www.abrsm.org/en-gb/practice-resources';
  const esc = (value) =>
    String(value ?? '').replace(
      /[&<>"']/g,
      (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
    );
  const count = (n) => n.toLocaleString('en-GB');
  const drillQuestion = (s) => byId.get(s?.ids?.[0] || s?.firstQuestionId);
  const sessionName = (s) => {
    if (s.target === 'skill' && drillQuestion(s)) return 'Skill drill · ' + drillQuestion(s).family;
    return nameOf(s.target) + (s.setNumber ? ' · Set ' + count(s.setNumber) : '');
  };
  const sessionSlots = ['practice', 'exam', 'skill'];
  const selectedSkills = new Map();
  const pct = (a, b) => (b ? Math.round((100 * a) / b) + '%' : '—');
  const fraction = (value, max) => value + ' <small>/ ' + max + '</small>';
  const date = (n) =>
    new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }).format(n);
  const topicOf = (id) => topics.find((t) => t.id === id);
  const topicIcon = (t) => '<span class="topic-icon tone-' + t.id + '">' + icon(t.icon, 27) + '</span>';
  const tag = (i, s) => '<span class="meta-item">' + icon(i, 16) + esc(s) + '</span>';
  const action = (label, act, cls = 'btn', extra = '') =>
    '<button type="button" class="' + cls + '" data-act="' + act + '" ' + extra + '>' + label + '</button>';
  const title = (heading, desc) =>
    '<div class="page-heading"><h1>' + heading + '</h1>' + (desc ? '<p>' + desc + '</p>' : '') + '</div>';
  const mockProgressLink =
    '<a class="btn outline" href="#mock-progress">' + icon('chart', 17) + 'Mock exam progress</a>';
  const officialPapersLink =
    '<a class="btn outline" href="#papers">' + icon('page', 17) + 'Official paper log</a>';
  const skillProgressLink =
    '<a class="btn outline" href="#skills">' + icon('layers', 17) + 'Skill progress</a>';
  const bookmarksLink =
    '<a class="btn outline" href="#bookmarks">' + icon('bookmark', 17) + 'My bookmarks</a>';
  const revisionLink = '<a class="btn outline" href="#plan">' + icon('list', 17) + 'Revision plan</a>';
  const flashcardsLink = '<a class="btn outline" href="#flashcards">' + icon('layers', 17) + 'Flashcards</a>';
  const linkedHeading = (heading, desc, link) =>
    '<div class="report-heading">' + title(heading, desc) + link + '</div>';
  const route = () => (location.hash.slice(1) || 'practice').split('/').map(decodeURIComponent);
  const jump = (target) => {
    if (location.hash === '#' + target) render();
    else location.hash = target;
  };
  const announce = (m) => {
    document.getElementById('notice').textContent = m;
  };
  let state = T.fresh(),
    storageAvailable = true,
    layout = 'cards',
    confirmAction = null,
    lastRoute = '',
    focusAfter = null;
  let labModel = null,
    labNotes = [],
    labMessage = 'Ready to listen.';
  const labPlayer = T.labAudio.create({
    onState(playing, reason) {
      labMessage = playing
        ? 'Playing. You can stop or restart the example.'
        : reason === 'ended'
          ? 'Playback finished.'
          : 'Playback stopped.';
      paintLab();
    },
    onNotes(notes) {
      labNotes = notes;
      paintLab();
    },
  });
  function reload() {
    if (!storageAvailable) return;
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed.version === 1 && Array.isArray(parsed.history) && parsed.stats) state = parsed;
      }
    } catch {
      storageAvailable = false;
    }
  }
  function save() {
    try {
      localStorage.setItem(storageKey, JSON.stringify(state));
      storageAvailable = true;
    } catch {
      storageAvailable = false;
      announce('Browser storage is unavailable. Keep this tab open to continue your session.');
    }
  }
  reload();
  const summaries = new Map(),
    archivedLocally = new Set();
  let archiveBusy = false,
    archiveWritable = true,
    summariesState = 'new',
    detailRequest = '',
    archiveDetail = null,
    detailMissing = false;
  let dailySchedule = null,
    mockHistory = null,
    skillHistory = null,
    archiveUnavailable = false,
    historyGeneration = 0,
    dailyDay = T.daily.localDay(),
    dailyStarting = false;
  function installHistory(records, partial = false, studies = []) {
    historyGeneration++;
    archiveUnavailable = partial;
    dailySchedule = T.daily.fromHistory(records, state.history, state.stats);
    mockHistory = T.mockProgress.fromHistory(records, state.history);
    skillHistory = T.skillProgress.fromHistory(records, state.history, state.stats);
    const reading = T.study.compact(state.study, studies);
    const papers = T.official.compact(state.papers, studies);
    if (
      JSON.stringify(reading) !== JSON.stringify(state.study) ||
      JSON.stringify(papers) !== JSON.stringify(state.papers)
    ) {
      state.study = reading;
      state.papers = papers;
      save();
    }
  }
  async function refreshHistory() {
    const generation = ++historyGeneration;
    const [records, studies] = await Promise.all([
      T.archive.attempts().catch(() => null),
      T.archive.studies().catch(() => []),
    ]);
    if (generation !== historyGeneration) return;
    reload();
    installHistory(records || [], records === null, studies);
    paintDaily();
    if (['mock-progress', 'skills', 'plan', 'flashcards'].includes(route()[0]) && !dialog.open) render();
    paintStudy();
    paintPapers();
  }
  const cloud = T.accounts.connect(profile, T.archive, {
    current() {
      reload();
      return state;
    },
    deviceCanSave() {
      return storageAvailable || T.archive.persistent;
    },
    reconcile(attempts, baselines, legacy, after, studies = []) {
      reload();
      if (legacy) {
        const done = new Set(attempts.map((a) => a.id));
        for (const mode of sessionSlots) {
          if (!state[mode] && legacy[mode] && !done.has(legacy[mode].id)) state[mode] = legacy[mode];
        }
        if (
          (!state.cards || state.cards.index >= state.cards.ids.length) &&
          legacy.cards &&
          legacy.cards.index < legacy.cards.ids.length
        )
          state.cards = legacy.cards;
        for (const type of ['mixed', 'exam'])
          T.numbered.addRanges(state, type, legacy.startedSets?.[type] || []);
      }
      T.accounts.rebuild(state, attempts, baselines, T.archive.persistent, studies);
      installHistory(attempts);
      if (after !== undefined) {
        state.accountCursor = after;
        state.paperCursor = after;
      }
      for (const a of attempts) {
        summaries.set(a.id, T.archive.summary(a));
        archivedLocally.add(a.id);
      }
      for (const study of studies) archivedLocally.add(study.id);
      if (detailMissing && summaries.has(detailRequest)) {
        detailMissing = false;
        detailRequest = '';
      }
      save();
      if (
        !['run', 'exam-check', 'guide', 'learn', 'search', 'bookmarks', 'cards', 'lab', 'note-reading', 'papers'].includes(
          route()[0],
        ) &&
        !dialog.open
      )
        render();
      paintStudy();
      paintPapers();
    },
    notify() {
      const el = document.getElementById('account-card');
      if (el) el.outerHTML = accountCard();
      const hint = document.getElementById('import-hint');
      if (hint) hint.innerHTML = importHint();
      const planNotice = document.getElementById('revision-notice');
      if (planNotice) planNotice.innerHTML = revisionNotice();
      paintDaily();
      if (
        (document.getElementById('mock-history-loading') ||
          document.getElementById('skill-history-loading') ||
          document.getElementById('revision-history-loading') ||
          document.getElementById('flashcard-history-loading')) &&
        mockHistory &&
        cloud.view.phase !== 'syncing' &&
        !dialog.open
      )
        render();
      if (detailMissing && ['review', 'results'].includes(route()[0]) && !dialog.open) render();
      paintPapers();
    },
  });
  function archiveLocalHistory() {
    if (archiveBusy || !archiveWritable) return;
    const pending = [...state.history, ...(state.study || []), ...(state.papers || [])].filter(
      (a) => !archivedLocally.has(a.id),
    );
    if (!pending.length) return;
    archiveBusy = true;
    T.archive
      .put(pending)
      .then(() => {
        for (const attempt of pending) {
          archivedLocally.add(attempt.id);
          if (!['study', 'paper'].includes(attempt.kind))
            summaries.set(attempt.id, T.archive.summary(attempt));
        }
        reload();
        // Only remove older records from the quick cache after IndexedDB has committed them.
        const kept = T.archive.persistent
          ? state.history.filter((a, i) => i < 40 || !archivedLocally.has(a.id))
          : state.history;
        if (kept.length < state.history.length) {
          state.history = kept;
          save();
        }
        if (pending.some((r) => r.kind === 'paper')) refreshHistory();
      })
      .catch(() => {
        archiveWritable = false;
      })
      .finally(() => {
        archiveBusy = false;
        if (archiveWritable) archiveLocalHistory();
      });
  }
  function readSummaries() {
    if (summariesState !== 'new') return;
    summariesState = 'loading';
    T.archive
      .summaries()
      .then((rows) => {
        for (const s of rows) summaries.set(s.id, s);
        summariesState = 'ready';
      })
      .catch(() => {
        summariesState = 'unavailable';
      })
      .finally(() => {
        const [page, id] = route();
        if (
          !dialog.open &&
          (page === 'progress' || (page === 'results' && lookupAttempt(id)?.target === 'skill'))
        )
          render();
      });
  }
  function lookupAttempt(id) {
    return state.history.find((a) => a.id === id) || (archiveDetail?.id === id ? archiveDetail : null);
  }
  function fetchDetail(id) {
    if (detailRequest === id) return;
    detailRequest = id;
    detailMissing = false;
    T.archive
      .get(id)
      .then((row) => {
        if (detailRequest === id) {
          archiveDetail = row || null;
          detailMissing = !row;
        }
      })
      .catch(() => {
        if (detailRequest === id) detailMissing = true;
      })
      .finally(() => {
        if (route()[1] === id) render();
      });
  }
  function finishSession(mode) {
    const result = T.finish(state, mode);
    if (result) {
      save();
      archiveLocalHistory();
      refreshHistory();
      cloud.sync();
    }
    return result;
  }
  queueMicrotask(archiveLocalHistory);
  try {
    layout = localStorage.getItem('cadence.topic-layout') === 'list' ? 'list' : 'cards';
  } catch {}
  function totals(topic) {
    const qs = topic ? byTopic[topic] : T.bank;
    return qs.reduce(
      (a, q) => {
        const s = state.stats[q.id];
        if (s) {
          a.total += s.seen;
          a.right += s.right;
          if (s.missed) a.missed++;
        }
        return a;
      },
      { total: 0, right: 0, missed: 0 },
    );
  }
  const questionCount = (n) => count(n) + (n === 1 ? ' question' : ' questions');
  function dailyContent(full) {
    const running = state.practice?.target === 'daily';
    const plan = dailySchedule && T.daily.plan(dailySchedule);
    const waiting = !plan || (!state.totalSessions && profile.user && cloud.view.phase === 'syncing');
    const due = plan?.dueCount || 0,
      upcoming = plan?.upcoming || [];
    let heading = 'Your review queue is empty',
      summary = 'Missed questions from completed quizzes and mock exams appear here.',
      description =
        'Finish a quiz or mock exam. Any question you miss or skip will be ready to try again the following day.',
      button = action('Start mixed practice', 'start', 'btn outline', 'data-target="mixed"');
    if (running) {
      heading = 'Review in progress';
      summary =
        count(Object.keys(state.practice.checked).length) +
        ' of ' +
        questionCount(state.practice.ids.length) +
        ' checked.';
      description = summary + ' Continue where you left off.';
      button = action('Resume daily review', 'start', 'btn primary', 'data-target="daily"');
    } else if (waiting) {
      heading = 'Opening your review';
      description = summary = 'Reading your saved results…';
      button = '';
    } else if (due) {
      heading = questionCount(due) + ' due today';
      summary = heading + '.';
      description =
        due > plan.batch.length
          ? 'Start with the oldest ' +
            questionCount(plan.batch.length) +
            '. You can take another batch afterwards.'
          : 'Try again from memory, then check each explanation.';
      button = action(
        'Review ' + questionCount(plan.batch.length),
        'start',
        'btn primary',
        'data-target="daily"',
      );
    } else if (upcoming.length) {
      heading = 'You’re up to date';
      description = summary = 'Next review on ' + T.daily.dateText(upcoming[0][0]) + '.';
    } else if (state.totalSessions) {
      heading = 'You’re up to date';
      description = summary = 'You have no questions waiting for another review.';
    }
    if (!full)
      return (
        '<div class="daily-teaser">' +
        icon('repeat', 23) +
        '<div><strong>Daily review</strong><span>' +
        summary +
        '</span></div><a class="text-link" href="#daily">Open daily review</a></div>'
      );
    const dates = upcoming.length
      ? '<ul class="daily-dates">' +
        upcoming
          .map(
            ([day, n]) =>
              '<li><span>' + T.daily.dateText(day) + '</span><strong>' + questionCount(n) + '</strong></li>',
          )
          .join('') +
        '</ul>'
      : '<p>' +
        (waiting
          ? 'Reading upcoming dates…'
          : 'Future review dates will appear here as you work through questions.') +
        '</p>';
    return (
      '<div class="two-col daily-panels"><section class="panel daily-ready"><span class="daily-icon">' +
      icon('repeat', 27) +
      '</span><h2>' +
      heading +
      '</h2><p>' +
      description +
      '</p>' +
      button +
      '</section><section class="panel"><h2>Coming up</h2>' +
      dates +
      '</section></div>'
    );
  }
  function dailyArea(full = false) {
    return '<div id="daily-area">' + dailyContent(full) + '</div>';
  }
  function paintDaily() {
    const area = document.getElementById('daily-area');
    if (!area) return;
    const previous = area.querySelector(':focus');
    const probe = document.createElement('div');
    probe.id = 'daily-area';
    probe.innerHTML = dailyContent(route()[0] === 'daily');
    if (area.isEqualNode(probe)) return;
    area.replaceChildren(...probe.childNodes);
    if (previous) area.querySelector('button, a')?.focus({ preventScroll: true });
  }
  function dailyPage() {
    return (
      title('Daily review', 'Revisit questions you missed in earlier quizzes and mock exams.') +
      dailyArea(true) +
      '<details class="daily-rules"><summary>How reviews are scheduled</summary><p>A missed or skipped question returns the next day. Answer it correctly when it’s due and the next gaps are 3 days, 7 days and 14 days. After four successful reviews it leaves the queue. An early correct answer keeps its scheduled date. A new miss starts the sequence again.</p><p>Answers from any completed quiz or mock exam count. Each daily review has up to 10 questions, with the oldest due first.</p></details>'
    );
  }
  function resumeStrip(slot) {
    const s = state[slot];
    if (!s) return '';
    const kind = slot === 'skill' ? 'Skill drill' : 'Quiz';
    return (
      '<div class="resume-strip">' +
      icon('pencil') +
      '<div><strong>' +
      kind +
      ' in progress</strong><span>' +
      esc(slot === 'skill' ? drillQuestion(s).family : sessionName(s)) +
      ' · ' +
      Object.keys(s.checked).length +
      ' of ' +
      s.ids.length +
      ' checked</span></div><a class="btn light small" href="#run/' +
      slot +
      '">Resume ' +
      kind.toLowerCase() +
      '</a></div>'
    );
  }
  function home() {
    const current = state.practice;
    const cards = topics
      .map((t) => {
        const stats = totals(t.id);
        const detail =
          current?.target === t.id
            ? 'Resume quiz · ' + Object.keys(current.checked).length + ' checked'
            : stats.total
              ? pct(stats.right, stats.total) + ' accuracy'
              : count(byTopic[t.id].length) + ' questions';
        return (
          '<button class="topic-card" data-act="start" data-target="' +
          t.id +
          '">' +
          topicIcon(t) +
          '<span class="topic-copy"><span class="topic-name">' +
          t.name +
          '</span><span class="topic-desc">' +
          t.summary +
          '</span><span class="topic-meta">' +
          detail +
          '</span></span></button>'
        );
      })
      .join('');
    return (
      linkedHeading(
        'Practice room',
        'Prepare for Grade 5 with ' +
          count(T.bank.length) +
          ' original question variants across seven topics.',
        '<div class="course-tools">' +
          revisionLink +
          flashcardsLink +
          action(
            icon('pitch', 17) + 'Write intervals',
            'progress-drill',
            'btn outline',
            'data-topic="intervals" data-family="Building intervals"',
          ) +
          '</div>',
      ) +
      '<div id="import-hint">' +
      importHint() +
      '</div>' +
      resumeStrip('practice') +
      resumeStrip('skill') +
      '<div class="features"><section class="mixed-feature"><div class="hero-copy"><div class="hero-kicker">' +
      icon('shuffle', 17) +
      ' <span>Quick session</span></div><h2>Mixed practice</h2><p>A fresh set of questions from across the syllabus, with feedback as you go.</p><div class="hero-meta">' +
      tag('layers', '10 questions') +
      tag('clock', 'Untimed') +
      '</div>' +
      action(
        icon('play', 15) + (current?.target === 'mixed' ? 'Resume mixed quiz' : 'Start mixed quiz'),
        'start',
        'btn cream',
        'data-target="mixed"',
      ) +
      '</div></section>' +
      '<section class="mock-feature"><span class="mock-icon">' +
      icon('timer', 27) +
      '</span><h2>Mock exam</h2><p>Work through a full paper under exam conditions.</p><div class="mock-meta">' +
      tag('clock', '2 hours') +
      tag('page', '75 marks') +
      '</div><a class="btn outline" href="#mock">' +
      (state.exam ? 'Resume mock exam' : 'Open mock exam') +
      '</a></section></div>' +
      dailyArea() +
      '<div class="catalogue-strip">' +
      icon('layers', 21) +
      '<div><strong>Numbered sets</strong><span>1 trillion mixed quizzes and 1 trillion mock papers</span></div><a class="text-link" href="#sets/mixed">Browse sets</a></div>' +
      '<section class="topics-section"><div class="section-heading"><div><h2>Practise by topic</h2><p>Choose a section for a 10-question quiz or <a href="#skills">practise one skill</a>.</p></div><div class="layout-switch" role="group" aria-label="Topic layout">' +
      action(
        icon('grid', 17),
        'layout',
        'layout-btn',
        'data-target="cards" aria-label="Card view" aria-pressed="' + (layout === 'cards') + '"',
      ) +
      action(
        icon('list', 18),
        'layout',
        'layout-btn',
        'data-target="list" aria-label="List view" aria-pressed="' + (layout === 'list') + '"',
      ) +
      '</div></div><div class="topic-grid ' +
      (layout === 'list' ? 'list-layout' : '') +
      '">' +
      cards +
      '</div></section>'
    );
  }
  function sectionTable() {
    return (
      '<div class="section-table">' +
      topics
        .map(
          (t) =>
            '<div>' +
            topicIcon(t) +
            '<span>' +
            t.name +
            '</span><strong>' +
            t.marks +
            ' marks</strong></div>',
        )
        .join('') +
      '</div>'
    );
  }
  function setsPage(type, requested) {
    const exam = type === 'exam',
      active = exam ? state.exam : state.practice;
    const next = T.numbered.nextSet(state, type) || 1,
      n = T.numbered.parseNumber(requested) || next;
    const heading = exam ? 'Numbered mock papers' : 'Numbered mixed quizzes';
    const range = '1 to ' + count(T.numbered.limit);
    return (
      title('Numbered sets', 'Use a set number to revisit the same questions on another day.') +
      '<nav class="set-tabs" aria-label="Set type"><a href="#sets/mixed" ' +
      (!exam ? 'aria-current="page"' : '') +
      '>Mixed quizzes</a><a href="#sets/exam" ' +
      (exam ? 'aria-current="page"' : '') +
      '>Mock papers</a></nav>' +
      '<div class="two-col"><section class="panel set-picker"><div class="mock-icon">' +
      icon(exam ? 'timer' : 'shuffle', 25) +
      '</div><h2>' +
      heading +
      '</h2>' +
      '<div class="meta-line">' +
      tag('layers', exam ? '75 questions' : '10 questions') +
      tag('clock', exam ? '2 hours' : 'Untimed') +
      '</div>' +
      '<form id="set-form" data-type="' +
      type +
      '"><label class="field-label" for="set-number">Set number</label><input id="set-number" type="text" inputmode="numeric" value="' +
      n +
      '" required aria-describedby="set-range set-error" autocomplete="off"><small id="set-range">Enter a number from ' +
      range +
      '.</small><p id="set-error" role="alert"></p>' +
      '<button class="btn primary" type="submit">' +
      (exam ? 'Start mock paper' : 'Start mixed quiz') +
      '</button></form>' +
      (active && (exam || active.target === 'mixed')
        ? '<p class="set-resume"><a class="text-link" href="#run/' +
          (exam ? 'exam' : 'practice') +
          '">Resume ' +
          esc(sessionName(active)) +
          '</a></p>'
        : '') +
      '</section><section class="panel set-about"><h2>What changes between sets?</h2><p>The library has one trillion numbered sets of each type. Every set number gives you a different combination of questions. Individual questions can appear again.</p>' +
      '<p>' +
      (exam
        ? 'Each paper follows the seven-section mark allocation and ends with ten questions on one piano score. Answers and explanations appear after submission.'
        : 'Each mixed quiz covers all seven topics. Check answers as you go, then open the answer sheet to review your whole attempt.') +
      '</p>' +
      '<p>Your next unused ' +
      (exam ? 'paper' : 'quiz') +
      ' is <strong>Set ' +
      count(next) +
      '</strong>.</p></section></div>'
    );
  }
  function mockSetup() {
    const s = state.exam;
    return (
      linkedHeading(
        'Mock exam',
        'Sit a complete Grade 5 practice paper and review your answers afterwards.',
        '<div class="course-tools">' + mockProgressLink + officialPapersLink + '</div>',
      ) +
      '<div class="two-col"><section class="panel mock-setup"><span class="mock-icon">' +
      icon('timer', 30) +
      '</span><h2>' +
      (s ? esc(sessionName(s)) + ' in progress' : 'Grade 5 mock exam') +
      '</h2><div class="meta-line">' +
      tag('clock', s ? timeText(s.deadline - Date.now()) + ' left' : '2 hours') +
      tag('page', '75 marks') +
      tag('layers', '7 sections') +
      '</div><p>' +
      (s
        ? 'Your answers and flags are saved in this browser. The timer continues while you are away.'
        : 'A fresh paper includes the expanded rhythm, transposition, cadence and terminology questions, and ten questions on a six-bar duet. It favours questions you have practised less. Each of its 75 items is worth one mark; the two-hour timer starts when you begin.') +
      '</p><p>Practice bands start at 50 for a pass, 60 for merit and 65 for distinction.</p>' +
      (s
        ? '<a class="btn primary" href="#run/exam">Resume mock exam</a>'
        : action(icon('play', 15) + 'Start fresh mock', 'begin-exam', 'btn primary')) +
      ' <a class="text-link adjacent-link" href="#sets/exam">Choose a numbered paper</a>' +
      '</section><section class="panel"><h2>Sections and marks</h2>' +
      sectionTable() +
      '</section></div><section class="panel mock-format"><h2>Prepare for the official format</h2><p>Cadence follows the seven-section, 75-mark allocation. Its one-mark items and note-name controls differ from ABRSM’s grouped questions, matching lists and drag-and-drop note placement. Numbered papers retain the original bank and four-bar piano extracts.</p><p>Use the <a class="text-link" href="https://www.abrsm.org/en-gb/practice-resources" target="_blank" rel="noopener noreferrer">official ABRSM practice resources</a> to rehearse the exam controls and try unfamiliar official material. Cadence’s difficulty has not been calibrated against official exam scores.</p><a class="text-link" href="#learn/counting-and-exam-method">Read the exam checking method</a></section>'
    );
  }
  function importHint() {
    return cloud.view.legacy
      ? '<p class="import-hint">You have earlier practice on this browser. <a href="#progress">Bring it into your account</a></p>'
      : '';
  }
  function accountCard() {
    const v = cloud.view;
    const heading = profile.user ? 'Signed in as ' + esc(profile.user.name) : 'Progress on this device';
    const desc = profile.user
      ? 'Completed quizzes, mock results, answer reviews, study progress and paper logs sync across your devices. An unfinished test stays on this device.'
      : profile.local
        ? 'Your practice, answer reviews and paper logs are saved in this browser.'
        : profile.puter
          ? 'Log in or create a Puter account to see your finished quizzes and study progress on another device.'
          : 'Sign in with ChatGPT to see your results on another device.';
    const status =
      v.phase === 'syncing'
        ? 'Syncing progress…'
        : v.phase === 'synced'
          ? 'Synced at ' +
            new Date(v.last).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
          : v.detail;
    const signin = profile.puter
      ? action('Log in / Sign up with Puter', 'puter-login', 'btn primary small', authBusy ? 'disabled' : '')
      : '<a class="btn primary small" href="' + esc(profile.signIn) + '" target="_top">Sign in with ChatGPT</a>';
    let controls = '';
    if (profile.user) {
      controls =
        v.phase === 'signedout'
          ? signin
          : action('Sync now', 'sync-account', 'btn outline small', v.phase === 'syncing' ? 'disabled' : '');
      controls += profile.puter
        ? action('Log out', 'puter-logout', 'btn outline small')
        : ' <a class="text-link" href="' + esc(profile.signOut) + '" target="_top">Sign out</a>';
    } else if (!profile.local)
      controls = profile.unavailable
        ? action('Reconnect', 'reconnect', 'btn outline small') + ' ' + signin
        : signin;
    const migration = v.legacy
      ? '<div class="import-previous"><div><strong>Earlier practice on this browser</strong><p>' +
        (v.legacy.count
          ? count(v.legacy.count) +
            ' saved ' +
            (v.legacy.count === 1 ? 'result' : 'results') +
            ' can be added to this account.'
          : 'Bring your earlier activity into this account.') +
        '</p></div>' +
        action(
          v.importing ? 'Importing…' : 'Import earlier progress',
          'import-progress',
          'btn outline small',
          v.importing ? 'disabled' : '',
        ) +
        (v.importError ? '<p role="alert">' + esc(v.importError) + '</p>' : '') +
        '</div>'
      : '';
    return (
      '<section class="panel account-card" id="account-card"><div class="account-row"><span class="account-icon">' +
      icon('person', 23) +
      '</span><div><h2>' +
      heading +
      '</h2><p>' +
      desc +
      '</p>' +
      (status ? '<small role="status">' + esc(status) + '</small>' : '') +
      '</div><div class="account-actions">' +
      controls +
      '</div></div>' +
      migration +
      '</section>'
    );
  }
  function nextPractice(results) {
    const tried = results
      .filter((r) => r.stats.total >= 3 && r.stats.right < r.stats.total)
      .sort(
        (a, b) =>
          a.stats.right / a.stats.total - b.stats.right / b.stats.total || b.stats.total - a.stats.total,
      );
    if (!tried.length) return '';
    const { topic, stats } = tried[0];
    return (
      '<div class="next-practice"><h3>Suggested practice</h3><p>Of the topics with at least three marked questions, ' +
      esc(topic.name) +
      ' has your lowest accuracy. You earned ' +
      count(stats.right) +
      ' of ' +
      count(stats.total) +
      ' marks.</p>' +
      action('Practise ' + esc(topic.name), 'start', 'btn outline small', 'data-target="' + topic.id + '"') +
      '</div>'
    );
  }
  function paperEntry(entryId) {
    return T.official.compact(state.papers).find((r) => r.entryId === entryId && r.action === 'save');
  }
  function paperSummary() {
    const report = T.official.report(state.papers);
    let next =
      'Start with an unfamiliar official paper, mark it with its model answers, then record the result.';
    if (report.rows.length && !report.eligible)
      next =
        'For an exam-style benchmark, try an unfamiliar paper unaided and time the full attempt. Record its duration to include it here.';
    else if (report.targetMet)
      next =
        'Your latest three qualifying papers meet this practice target. Review remaining mistakes and rehearse the official exam controls.';
    else if (report.latest.some((r) => r.score < 60))
      next = 'Use the notes and topic links below to review missed marks, then try another unfamiliar paper.';
    else if (report.eligible)
      next =
        'Add ' +
        (3 - report.latest.length) +
        ' more unfamiliar, timed, unaided ' +
        (3 - report.latest.length === 1 ? 'paper' : 'papers') +
        ' to build a three-paper comparison.';
    return (
      '<div class="stat-grid paper-stats">' +
      statBox('Logged attempts', count(report.rows.length), 'page') +
      statBox('Unfamiliar timed papers', count(report.eligible), 'timer') +
      statBox('Latest three at 60+', report.reached + ' / 3', 'chart') +
      '</div><section class="panel paper-buffer"><h2>A personal practice buffer</h2>' +
      '<p>Aim for 60/75 on three different papers you had not seen before, each completed unaided within two hours. This is a Cadence practice target. ABRSM’s pass mark is <a class="text-link" href="' +
      spec +
      '" target="_blank" rel="noopener noreferrer">50/75</a>.</p>' +
      (report.latest.length
        ? '<ol class="paper-benchmarks">' +
          report.latest
            .map(
              (r) =>
                '<li><span>' +
                esc(r.paper) +
                '<small>' +
                esc(r.date) +
                ' · ' +
                r.minutes +
                ' min</small></span><strong>' +
                r.score +
                '<small> / 75</small></strong></li>',
            )
            .join('') +
          '</ol>'
        : '') +
      '<p class="paper-next">' +
      esc(next) +
      '</p><details class="daily-rules"><summary>Which attempts count?</summary><p>Cadence uses the earliest dated attempt in your log for each paper name, ignoring case and punctuation. It counts that attempt when you mark it unfamiliar and unaided, enter a timed duration of 120 minutes or less, and use today’s date or earlier. The latest three qualifying papers form the comparison.</p><p>Enter the publication, year and paper number consistently to group retakes. Scores and conditions are entered by you. This log does not predict an exam result or calibrate Cadence’s mock difficulty.</p></details></section>'
    );
  }
  function paperHistory() {
    const report = T.official.report(state.papers);
    return (
      '<section class="panel paper-history"><h2>Your logged papers</h2>' +
      (report.rows.length
        ? '<ul class="paper-entries">' +
          report.rows
            .map((r) => {
              const condition = r.repeat
                ? 'Retake of a logged paper'
                : !r.unseen
                  ? 'Previously seen paper'
                  : !r.unaided
                    ? 'Used notes or help'
                    : r.minutes === null
                      ? 'Untimed attempt'
                      : r.minutes > 120
                        ? 'Over two hours'
                        : r.date > T.official.today()
                          ? 'Future date'
                          : 'Unfamiliar, timed and unaided';
              return (
                '<li class="paper-entry" data-paper-entry="' +
                esc(r.entryId) +
                '"><div class="paper-entry-head"><div><h3>' +
                esc(r.paper) +
                '</h3><p><time datetime="' +
                esc(r.date) +
                '">' +
                esc(r.date) +
                '</time> · ' +
                (r.minutes === null ? 'Time not recorded' : r.minutes + ' min') +
                ' · ' +
                (r.unaided ? 'Unaided' : 'Used help') +
                '</p></div><div class="paper-entry-score"><strong>' +
                r.score +
                '<small> / 75</small></strong><span>' +
                esc(T.band(r.score)) +
                ' range</span></div></div><p class="paper-condition">' +
                esc(condition) +
                '</p>' +
                (r.notes ? '<p class="paper-notes">' + esc(r.notes) + '</p>' : '') +
                (r.topics.length
                  ? '<div class="course-tools paper-topic-links">' +
                    r.topics
                      .map(
                        (id) =>
                          '<a class="text-link" href="#guide/' +
                          id +
                          '">Study ' +
                          esc(topicOf(id).name) +
                          '</a>',
                      )
                      .join('') +
                    '</div>'
                  : '') +
                '<div class="course-tools"><a class="btn outline small" href="#papers/edit/' +
                esc(r.entryId) +
                '">Edit entry<span class="sr-only"> for ' +
                esc(r.paper) +
                '</span></a>' +
                action(
                  'Remove<span class="sr-only"> ' + esc(r.paper) + '</span>',
                  'paper-remove',
                  'text-button',
                  'data-entry="' + esc(r.entryId) + '" data-revision="' + esc(r.id) + '"',
                ) +
                '</div></li>'
              );
            })
            .join('') +
          '</ul>'
        : '<p>Record a result after marking an official Grade 5 practice paper. Your notes and topic links will stay with the score.</p>') +
      '</section>'
    );
  }
  function paperForm() {
    const entryId = route()[1] === 'edit' ? route()[2] : null,
      entry = paperEntry(entryId);
    if (entryId && !entry) {
      const waiting = !mockHistory || (profile.user && cloud.view.phase === 'syncing');
      return (
        '<section class="panel"' +
        (waiting ? ' id="paper-edit-loading"' : '') +
        '><h2>' +
        (waiting ? 'Opening your entry' : 'Entry unavailable') +
        '</h2><p>' +
        (waiting
          ? 'Reading your saved paper log…'
          : 'This entry may have been removed. Open your log to choose another result.') +
        '</p><a class="btn outline" href="#papers">Back to paper log</a></section>'
      );
    }
    return (
      '<section class="panel paper-form-panel"><h2>' +
      (entry ? 'Edit practice result' : 'Log a practice result') +
      '</h2><form id="paper-form" data-entry="' +
      esc(entry?.entryId || '') +
      '" data-revision="' +
      esc(entry?.id || '') +
      '">' +
      '<label class="field-label" for="paper-name">Paper name</label><input id="paper-name" name="paper" type="text" maxlength="120" required list="paper-names" aria-describedby="paper-name-help" placeholder="Publication, year and paper number" value="' +
      esc(entry?.paper || '') +
      '">' +
      '<datalist id="paper-names"><option value="ABRSM Grade 5 Sample Paper 2020"></datalist><small id="paper-name-help">Use the same name for retakes of the same paper.</small>' +
      '<div class="paper-field-grid"><div><label class="field-label" for="paper-date">Date attempted</label><input id="paper-date" name="date" type="date" required max="' +
      T.official.today() +
      '" value="' +
      esc(entry?.date || T.official.today()) +
      '"></div>' +
      '<div><label class="field-label" for="paper-score">Score out of 75</label><input id="paper-score" name="score" type="number" min="0" max="75" step="1" inputmode="numeric" required value="' +
      (entry?.score ?? '') +
      '"></div></div>' +
      '<label class="field-label" for="paper-minutes">Timed duration in minutes (optional)</label><input id="paper-minutes" name="minutes" type="number" min="1" max="600" step="1" inputmode="numeric" aria-describedby="paper-time-help" value="' +
      (entry?.minutes ?? '') +
      '"><small id="paper-time-help">Leave blank if you did not time the full attempt.</small>' +
      '<fieldset class="paper-conditions"><legend>Practice conditions</legend><label><input type="checkbox" name="unseen"' +
      (entry?.unseen ? ' checked' : '') +
      '>This was my first time seeing this paper</label><label><input type="checkbox" name="unaided"' +
      (entry?.unaided ? ' checked' : '') +
      '>I completed it without notes, answers or help</label></fieldset>' +
      '<fieldset class="paper-topics"><legend>Topics to revisit (optional)</legend><div>' +
      topics
        .map(
          (t) =>
            '<label><input type="checkbox" name="topic" value="' +
            t.id +
            '"' +
            (entry?.topics.includes(t.id) ? ' checked' : '') +
            '>' +
            esc(t.name) +
            '</label>',
        )
        .join('') +
      '</div></fieldset>' +
      '<label class="field-label" for="paper-notes">Mistakes and next steps (optional)</label><textarea id="paper-notes" name="notes" rows="4" maxlength="1200" placeholder="What went wrong? What will you practise next?">' +
      esc(entry?.notes || '') +
      '</textarea>' +
      '<p id="paper-form-error" class="paper-form-error" role="alert" tabindex="-1"></p><div class="course-tools"><button class="btn primary" type="submit">' +
      (entry ? 'Save changes' : 'Save practice result') +
      '</button>' +
      (entry ? '<a class="btn outline" href="#papers">Cancel edit</a>' : '') +
      '</div></form></section>'
    );
  }
  function papersPage() {
    return (
      linkedHeading(
        'Official paper log',
        'Bring your official ABRSM practice scores and learning notes into one place.',
        mockProgressLink,
      ) +
      accountCard() +
      '<div id="paper-summary">' +
      paperSummary() +
      '</div><div class="paper-layout"><div id="paper-form-area">' +
      paperForm() +
      '</div><div><section class="panel paper-resources"><h2>Try an official paper</h2><p>Use a Grade 5 paper marked out of 75. Mark it with its model answers before logging your score.</p><div class="paper-resource-links">' +
      '<a class="text-link" target="_blank" rel="noopener noreferrer" href="https://www.abrsm.org/sites/default/files/2023-09/music-theory-grade-5-sample-paper-200722.pdf">Free ABRSM 2020 sample paper</a>' +
      '<a class="text-link" target="_blank" rel="noopener noreferrer" href="https://www.abrsm.org/sites/default/files/2023-09/music-theory-grade-5-sample-model-answers.pdf">Model answers for that sample</a>' +
      '<a class="text-link" target="_blank" rel="noopener noreferrer" href="' +
      officialPractice +
      '">Official practice resources and exam controls</a></div><p class="paper-source-note">These links open ABRSM’s resources. Enter your scores here after completing the paper; they are not imported or verified by ABRSM.</p></section>' +
      '<div id="paper-history" tabindex="-1">' +
      paperHistory() +
      '</div></div></div>'
    );
  }
  function paintPapers() {
    if (route()[0] !== 'papers') return;
    const openingEntry =
      route()[1] === 'edit' && !document.getElementById('paper-form') && paperEntry(route()[2]);
    if (
      openingEntry ||
      (document.getElementById('paper-edit-loading') && mockHistory && cloud.view.phase !== 'syncing')
    ) {
      render();
      return;
    }
    const summary = document.getElementById('paper-summary'),
      history = document.getElementById('paper-history');
    if (summary) summary.innerHTML = paperSummary();
    if (history) history.innerHTML = paperHistory();
  }
  function savePaperResult(form) {
    const error = document.getElementById('paper-form-error');
    const fail = (message) => {
      error.textContent = message;
      error.focus();
    };
    reload();
    const entryId = form.dataset.entry,
      current = paperEntry(entryId);
    if (entryId && (!current || current.id !== form.dataset.revision)) {
      fail(
        'This entry changed on another device or tab. Your draft is still here. Cancel this edit and reopen the saved entry before changing it.',
      );
      return;
    }
    const fields = new FormData(form),
      values = {
        action: 'save',
        paper: fields.get('paper').trim(),
        date: fields.get('date'),
        score: fields.get('score') === '' ? NaN : Number(fields.get('score')),
        minutes: fields.get('minutes') === '' ? null : Number(fields.get('minutes')),
        unseen: fields.has('unseen'),
        unaided: fields.has('unaided'),
        notes: fields.get('notes').trim(),
        topics: fields.getAll('topic'),
      };
    if (values.date > T.official.today()) {
      fail('Choose today or an earlier date for a completed attempt.');
      return;
    }
    let event;
    try {
      event = T.official.event(state.papers, values, entryId || undefined);
    } catch {
      fail('Check the paper name, a valid date, a whole-number score from 0 to 75 and the timed duration.');
      return;
    }
    state.papers = T.official.compact(state.papers, [event]);
    save();
    archiveLocalHistory();
    cloud.sync();
    focusAfter = '#paper-history';
    if (location.hash === '#papers') render();
    else jump('papers');
    announce('Practice result saved.');
  }
  function removePaperResult(button) {
    const entry = paperEntry(button.dataset.entry);
    if (!entry || entry.id !== button.dataset.revision) {
      paintPapers();
      announce('This entry changed. Review the latest saved result before removing it.');
      return;
    }
    confirmDialog(
      'Remove this practice entry?',
      'Remove “' + entry.paper + '” from your paper log? This removal will sync to your other devices.',
      'Remove entry',
      () => {
        reload();
        if (paperEntry(entry.entryId)?.id !== entry.id) {
          paintPapers();
          announce('This entry changed. Review the latest saved result before removing it.');
          return;
        }
        const event = T.official.event(state.papers, { action: 'remove' }, entry.entryId);
        state.papers = T.official.compact(state.papers, [event]);
        save();
        archiveLocalHistory();
        cloud.sync();
        if (route()[1] === 'edit' && route()[2] === entry.entryId) jump('papers');
        else paintPapers();
        announce('Practice entry removed.');
      },
    );
  }
  function progressPage(page = 1) {
    readSummaries();
    const total = totals(),
      all = new Map(summaries);
    for (const a of state.history) all.set(a.id, T.archive.summary(a));
    const history = [...all.values()].sort((a, b) => b.ended - a.ended || b.id.localeCompare(a.id));
    const results = topics.map((topic) => ({ topic, stats: totals(topic.id) }));
    const pages = Math.max(1, Math.ceil(history.length / 10));
    page = Math.max(1, Math.min(pages, Math.floor(Number(page)) || 1));
    const sessionCount = state.totalSessions || history.length;
    const prior = history
      .slice((page - 1) * 10, page * 10)
      .map(
        (s) =>
          '<a class="history-row" href="#results/' +
          s.id +
          '"><span class="history-icon">' +
          icon(s.mode === 'exam' ? 'timer' : 'pencil') +
          '</span><span><strong>' +
          esc(sessionName(s)) +
          '</strong><small>' +
          date(s.ended) +
          ' · ' +
          new Date(s.ended).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) +
          '</small></span><b>' +
          s.score +
          ' / ' +
          s.length +
          '</b></a>',
      )
      .join('');
    return (
      linkedHeading(
        'My progress',
        'Track your results, revisit answers and choose what to practise next.',
        '<div class="course-tools">' + revisionLink + mockProgressLink + officialPapersLink + '</div>',
      ) +
      accountCard() +
      '<div class="stat-grid">' +
      statBox('Completed sessions', count(sessionCount), 'layers') +
      statBox('Overall accuracy', pct(total.right, total.total), 'chart') +
      statBox('Questions to revisit', count(total.missed), 'repeat') +
      '</div>' +
      dailyArea() +
      '<div class="two-col"><section class="panel"><div class="skill-section-heading"><h2>Accuracy by topic</h2><a class="text-link" href="#skills">View skill progress</a></div>' +
      results
        .map(({ topic: t, stats: a }) => {
          return (
            '<div class="topic-stat"><div><span>' +
            t.name +
            '</span><strong>' +
            pct(a.right, a.total) +
            '</strong></div><div class="track"><i style="width:' +
            (a.total ? (a.right * 100) / a.total : 0) +
            '%"></i></div></div>'
          );
        })
        .join('') +
      nextPractice(results) +
      '</section>' +
      '<div class="stack"><section class="panel"><span class="mock-icon">' +
      icon('repeat', 24) +
      '</span><h2>Missed questions</h2><p>' +
      (total.missed
        ? 'Revisit up to 10 questions from your previous attempts. A correct retry removes a question from this list.'
        : 'Questions you miss will appear here for another try.') +
      '</p>' +
      action(
        'Practise missed questions',
        'start',
        'btn outline',
        'data-target="missed" ' + (!total.missed ? 'disabled' : ''),
      ) +
      '</section><section class="panel"><h2>Session history</h2>' +
      (prior ||
        '<p>Finish a quiz or mock exam to see your first result.</p><a class="text-link" href="#practice">Choose a quiz</a>') +
      (pages > 1
        ? '<nav class="history-pages" aria-label="History pages">' +
          (page > 1 ? '<a href="#progress/' + (page - 1) + '">Newer</a>' : '') +
          '<span>Page ' +
          page +
          ' of ' +
          pages +
          '</span>' +
          (page < pages ? '<a href="#progress/' + (page + 1) + '">Older</a>' : '') +
          '</nav>'
        : '') +
      '</section></div></div>'
    );
  }
  function statBox(label, value, symbol, detail = '') {
    return (
      '<div class="stat-box"><span>' +
      icon(symbol, 17) +
      label +
      '</span><strong>' +
      value +
      '</strong>' +
      (detail ? '<p>' + esc(detail) + '</p>' : '') +
      '</div>'
    );
  }
  function labPage(mode, query) {
    const L = T.lab,
      s = L.normalize({ ...Object.fromEntries(new URLSearchParams(query || '')), mode });
    labModel = L.example(s);
    labNotes = [];
    labMessage = 'Ready to listen.';
    const select = (id, label, values, current) =>
      '<label for="lab-' +
      id +
      '">' +
      label +
      '<select id="lab-' +
      id +
      '" name="' +
      id +
      '">' +
      values
        .map(
          ([value, text]) =>
            '<option value="' +
            esc(value) +
            '"' +
            (String(value) === String(current) ? ' selected' : '') +
            '>' +
            esc(text) +
            '</option>',
        )
        .join('') +
      '</select></label>';
    const rootOptions = (s.mode === 'intervals' ? L.intervalRoots(s) : L.roots).map((root) => [
      root,
      T.label(T.parse(root), s.mode !== 'triads'),
    ]);
    let controls = '';
    if (s.mode === 'scales') {
      controls +=
        select('form', 'Scale form', Object.entries(L.forms), s.form) +
        select(
          'key',
          'Key',
          T.keys.filter((key) => key.minor === (s.form !== 'major')).map((key) => [key.name, key.name]),
          s.key,
        );
    } else {
      controls += select('root', s.mode === 'triads' ? 'Root note' : 'Starting note', rootOptions, s.root);
      controls +=
        s.mode === 'intervals'
          ? select(
              'number',
              'Interval number',
              Array.from({ length: 15 }, (_, i) => [
                i + 1,
                i === 0 ? 'Unison' : i === 7 ? 'Octave' : T.ordinal(i + 1),
              ]),
              s.number,
            ) +
            select(
              'quality',
              'Quality',
              L.qualities(s.number).map((value) => [value, value[0].toUpperCase() + value.slice(1)]),
              s.quality,
            )
          : select(
              'triad',
              'Chord quality',
              Object.keys(L.triads).map((value) => [value, value[0].toUpperCase() + value.slice(1)]),
              s.triad,
            ) +
            select(
              'inversion',
              'Position',
              [
                [0, 'Root position'],
                [1, 'First inversion'],
                [2, 'Second inversion'],
              ],
              s.inversion,
            );
    }
    if (s.mode !== 'triads')
      controls += select(
        'direction',
        'Direction',
        [
          ['up', 'Ascending'],
          ['down', 'Descending'],
          ...(s.mode === 'scales' ? [['both', 'Up and down']] : []),
        ],
        s.direction,
      );
    if (s.mode !== 'scales')
      controls += select(
        'style',
        'Play as',
        [
          [
            'sequence',
            s.mode === 'triads' ? 'Arpeggio — one note at a time' : 'Melodic — one note at a time',
          ],
          ['together', s.mode === 'triads' ? 'Chord — notes together' : 'Harmonic — notes together'],
        ],
        s.style,
      );
    controls +=
      '<label for="lab-tempo">Speed in beats per minute<input type="number" id="lab-tempo" name="tempo" min="50" max="160" step="1" value="' +
      s.tempo +
      '"></label>';
    const keyboard = L.keyboard(labModel.notes),
      first = T.midi(labModel.notes[0]);
    return (
      linkedHeading(
        'Music lab',
        'See the notation, hear the notes and find them on the keyboard.',
        '<a class="btn outline" href="#guide">Study course</a>',
      ) +
      '<nav class="set-tabs" aria-label="Music lab activity">' +
      Object.entries(L.modes)
        .map(
          ([id, label]) =>
            '<a href="#lab/' +
            id +
            '"' +
            (id === s.mode ? ' aria-current="page"' : '') +
            '>' +
            label +
            '</a>',
        )
        .join('') +
      '</nav>' +
      '<form class="panel lab-controls" id="lab-controls">' +
      controls +
      '</form>' +
      '<section class="panel lab-example"><h2>' +
      esc(labModel.title) +
      '</h2><p class="lab-explanation">' +
      esc(labModel.description) +
      '</p>' +
      music(labModel.abc, {
        wide: labModel.notes.length > 3,
        zoom: true,
        caption: 'Written example',
        label: labModel.title + ' notation',
      }) +
      '<ul class="lab-note-list" aria-label="Written pitches">' +
      labModel.notes
        .map((note) => '<li data-lab-midi="' + T.midi(note) + '">' + esc(T.label(note, true)) + '</li>')
        .join('') +
      '</ul>' +
      '<div class="lab-transport">' +
      action(icon('play', 15) + 'Play example', 'lab-play', 'btn primary') +
      action('Stop', 'lab-stop', 'btn outline', 'disabled') +
      '<p id="lab-status" role="status">Ready to listen.</p></div></section>' +
      '<section class="panel lab-keyboard"><h2>On the keyboard</h2><p>Green keys belong to this example. Gold keys are sounding.</p>' +
      '<div class="lab-keyboard-wrap" role="region" aria-label="Scrollable piano keyboard"><div class="lab-piano" role="group" aria-label="Piano keys" aria-describedby="lab-keyboard-help" style="--lab-white-count:' +
      keyboard.white +
      '">' +
      keyboard.keys
        .map((key) =>
          action(
            key.name
              .split(' / ')
              .map((name) => '<span>' + esc(key.black ? name.replace(/\d+$/, '') : name) + '</span>')
              .join(''),
            'lab-key',
            'lab-key ' + (key.black ? 'black' : 'white') + (key.selected ? ' selected' : ''),
            'data-midi="' +
              key.midi +
              '" data-lab-midi="' +
              key.midi +
              '" style="--lab-key-position:' +
              key.position +
              '" tabindex="' +
              (key.midi === first ? '0' : '-1') +
              '" aria-label="Play ' +
              esc(key.name) +
              '"',
          ),
        )
        .join('') +
      '</div></div><p id="lab-keyboard-help" class="lab-key-help">Tap a key to hear its pitch. With a keyboard, use Left and Right to move and Enter to play. Middle C is C4.</p>' +
      '<p id="lab-sounding" class="lab-sounding" aria-live="off"></p><p class="lab-key-help">Enharmonic spellings share a piano key. Playback uses equal-tempered tones.</p></section>' +
      '<div class="course-tools lab-study-links"><a class="btn outline" href="#learn/' +
      labModel.lesson +
      '">Read the related lesson</a>' +
      action(
        'Practise this skill',
        'progress-drill',
        'btn outline',
        'data-topic="' + labModel.topic + '" data-family="' + esc(labModel.family) + '"',
      ) +
      '</div>'
    );
  }
  function paintLab() {
    if (route()[0] !== 'lab') return;
    for (const element of main.querySelectorAll('[data-lab-midi]'))
      element.classList.toggle('sounding', labNotes.includes(Number(element.dataset.labMidi)));
    const status = document.getElementById('lab-status'),
      sounding = document.getElementById('lab-sounding'),
      play = main.querySelector('[data-act="lab-play"]'),
      stop = main.querySelector('[data-act="lab-stop"]');
    if (status) status.textContent = labMessage;
    if (sounding)
      sounding.textContent = labNotes.length ? 'Sounding ' + labNotes.map(T.lab.midiName).join(' · ') : '';
    if (play) play.innerHTML = icon('play', 15) + (labPlayer.playing ? 'Restart example' : 'Play example');
    if (stop) stop.disabled = !labPlayer.playing;
    frameLabKeys(true);
  }
  function frameLabKeys(sounding) {
    const wrap = main.querySelector('.lab-keyboard-wrap'),
      keys = [...main.querySelectorAll(sounding ? '.lab-key.sounding' : '.lab-key.selected')];
    if (!wrap || !keys.length) return;
    const left = keys[0].offsetLeft,
      right = keys.at(-1).offsetLeft + keys.at(-1).offsetWidth;
    if (left < wrap.scrollLeft || right > wrap.scrollLeft + wrap.clientWidth)
      wrap.scrollLeft = Math.max(0, left - Math.max(0, (wrap.clientWidth - (right - left)) / 2));
  }
  async function playLab(events) {
    try {
      await labPlayer.play(events);
    } catch (error) {
      labMessage =
        error.message === 'Audio playback is unavailable in this browser.'
          ? error.message
          : 'Audio could not start. Try Play again.';
      paintLab();
    }
  }
  function updateLab(focused) {
    labPlayer.stop();
    focusAfter = '#' + focused;
    jump(
      T.lab
        .url({
          ...labModel.settings,
          ...Object.fromEntries(new FormData(document.getElementById('lab-controls'))),
        })
        .slice(1),
    );
  }
  const cardViews = { ready: 'Due and new', again: 'Again', all: 'All cards' };
  function cardFilter(scope, view) {
    return {
      scope:
        T.course.chapters.some((c) => c.id === scope) || T.course.lessons.some((l) => l.id === scope)
          ? scope
          : 'all',
      view: Object.hasOwn(cardViews, view) ? view : 'ready',
    };
  }
  const cardUrl = (scope = 'all', view = 'ready') => '#flashcards/' + scope + '/' + view;
  function flashcardsPage(requestedScope, requestedView) {
    const { scope, view } = cardFilter(requestedScope, requestedView),
      heading = linkedHeading(
        'Study flashcards',
        count(T.flashcards.cards.length) +
          ' cards for recalling facts, rules and musical directions from the course.',
        '<a class="btn outline" href="#guide">Study course</a>',
      );
    if (profile.user && cloud.view.phase === 'syncing' && !state.study?.some((r) => r.action === 'recall'))
      return heading + '<p id="flashcard-history-loading" role="status">Reading your saved flashcards…</p>';
    const deck = T.flashcards.deck(state.study, scope, view),
      running = state.cards && state.cards.index < state.cards.ids.length,
      resume = running && state.cards.scope === scope && state.cards.view === view,
      option = (item) =>
        '<option value="' +
        item.id +
        '"' +
        (scope === item.id ? ' selected' : '') +
        '>' +
        esc(item.title) +
        '</option>';
    return (
      heading +
      (profile.user && cloud.view.phase === 'pending'
        ? '<p class="storage-notice">Your ratings save on this device while account sync is pending. <a href="#progress">Check sync</a></p>'
        : '') +
      (running
        ? '<div class="resume-strip">' +
          icon('layers', 20) +
          '<div><strong>Flashcards in progress</strong><span>' +
          state.cards.index +
          ' of ' +
          state.cards.ids.length +
          ' reviewed</span></div><a class="btn light small" href="#cards">Resume flashcards</a></div>'
        : '') +
      '<div class="flashcard-controls"><nav class="set-tabs" aria-label="Flashcards to show">' +
      Object.entries(cardViews)
        .map(
          ([id, label]) =>
            '<a href="' +
            cardUrl(scope, id) +
            '"' +
            (id === view ? ' aria-current="page"' : '') +
            '>' +
            label +
            '</a>',
        )
        .join('') +
      '</nav><label for="flashcard-scope">Topic or lesson<select id="flashcard-scope"><option value="all">All chapters</option>' +
      '<optgroup label="Chapters">' +
      T.course.chapters.map(option).join('') +
      '</optgroup>' +
      '<optgroup label="Lessons">' +
      T.course.lessons.map(option).join('') +
      '</optgroup></select></label></div>' +
      '<div class="stat-grid revision-metrics">' +
      statBox('Cards tried', fraction(deck.tried, deck.total), 'layers') +
      statBox('Due today', count(deck.due), 'repeat') +
      statBox('New cards', count(deck.unseen), 'book') +
      '</div>' +
      (deck.next !== null
        ? '<p class="revision-date">Next scheduled recall on ' + T.daily.dateText(deck.next) + '.</p>'
        : '') +
      '<section class="panel flashcard-intro"><span class="mock-icon">' +
      icon('layers', 26) +
      '</span><h2>' +
      (view === 'again'
        ? 'Give difficult cards another try'
        : view === 'all'
          ? 'Explore the collection'
          : 'Recall, reveal and reflect') +
      '</h2><p>Answer from memory, reveal the explanation, then choose Again or Remembered. Each session has up to ten cards and saves your place.</p>' +
      (deck.eligible || resume
        ? '<p>' +
          count(deck.eligible) +
          (deck.eligible === 1 ? ' card is' : ' cards are') +
          ' available in this view.</p>' +
          action(
            resume
              ? 'Resume flashcards'
              : 'Study ' + Math.min(10, deck.eligible) + (deck.eligible === 1 ? ' card' : ' cards'),
            'cards-start',
            'btn primary',
            'data-scope="' + scope + '" data-view="' + view + '"',
          )
        : '<p>' +
          (view === 'again'
            ? 'You have no cards marked Again here.'
            : 'No cards are due or new here today. Use All cards to study ahead.') +
          '</p>' +
          '<a class="btn outline" href="' +
          cardUrl(scope, 'all') +
          '">Browse all cards</a>') +
      '</section><details class="revision-rules"><summary>When cards return</summary><p>Again makes a card available today. Remembered schedules it after 1, 3, 7, 14 and then 30 days as you recall it on its due date. Studying ahead keeps its existing date.</p><p>Each card links to the relevant lesson. Your ratings sync when signed in. A session in progress stays on this device.</p></details>'
    );
  }
  function cardSessionPage() {
    const s = state.cards;
    if (!s || !Array.isArray(s.ids) || !s.ids.length)
      return (
        title('Choose some flashcards', 'Open a topic or lesson to start recalling its key facts.') +
        '<a class="btn primary" href="#flashcards">Study flashcards</a>'
      );
    if (s.index >= s.ids.length) {
      const again = s.ratings.filter((r) => r === 'again').length;
      return (
        title('Flashcard session complete', 'Your ratings have been saved.') +
        '<section class="panel flashcard-summary"><span class="mock-icon">' +
        icon('check', 27) +
        '</span><h2>' +
        s.ids.length +
        (s.ids.length === 1 ? ' card reviewed' : ' cards reviewed') +
        '</h2><p>' +
        (s.ids.length - again) +
        ' marked Remembered · ' +
        again +
        ' marked Again</p>' +
        '<p>Cards marked Again are available for another try today. Remembered cards return on their scheduled dates.</p>' +
        '<div class="course-tools">' +
        (again
          ? '<a class="btn primary" href="' + cardUrl(s.scope, 'again') + '">Revisit Again cards</a>'
          : '') +
        '<a class="btn outline" href="' +
        cardUrl(s.scope, s.view) +
        '">Choose more cards</a><a class="text-link" href="#plan">Revision plan</a></div></section>'
      );
    }
    const card = T.flashcards.byId.get(s.ids[s.index]);
    if (!card)
      return (
        title('Card unavailable', 'Choose cards from the current collection.') +
        '<a class="btn primary" href="#flashcards">Study flashcards</a>'
      );
    return (
      linkedHeading(
        'Recall a fact',
        'Try to answer from memory before revealing the answer.',
        '<a class="btn outline" href="' + cardUrl(s.scope, s.view) + '">Back to flashcards</a>',
      ) +
      '<div class="flashcard-session"><p class="flashcard-position">Card ' +
      (s.index + 1) +
      ' of ' +
      s.ids.length +
      '</p>' +
      '<div class="track" role="progressbar" aria-label="Cards reviewed in this session" aria-valuemin="0" aria-valuemax="' +
      s.ids.length +
      '" aria-valuenow="' +
      s.index +
      '"><i style="width:' +
      (100 * s.index) / s.ids.length +
      '%"></i></div>' +
      '<article class="panel flashcard-panel"><p class="flashcard-source">' +
      esc(card.title) +
      '</p><h2 id="flashcard-prompt" tabindex="-1">' +
      esc(card.front) +
      '</h2>' +
      (card.abc
        ? music(card.abc, {
            wide: true,
            caption: 'Use this score to answer the question.',
            label: 'Score for the flashcard',
          })
        : '') +
      (s.shown
        ? '<section id="flashcard-answer" class="flashcard-answer" tabindex="-1"><h3>Answer and explanation</h3><p>' +
          esc(card.back) +
          '</p>' +
          '<a class="text-link" href="#learn/' +
          card.lesson +
          '/' +
          card.anchor +
          '">Read the related lesson</a></section>' +
          '<p class="flashcard-rating-label">How well did you recall it?</p><div class="flashcard-ratings">' +
          action('Again', 'card-rate', 'btn outline', 'data-rating="again"') +
          action('Remembered', 'card-rate', 'btn primary', 'data-rating="remembered"') +
          '</div>'
        : action('Show answer', 'card-show', 'btn primary')) +
      '</article></div>'
    );
  }
  function startCards(scope, view) {
    const selected = cardFilter(scope, view);
    if (
      state.cards?.index < state.cards?.ids.length &&
      state.cards.scope === selected.scope &&
      state.cards.view === selected.view
    ) {
      jump('cards');
      return;
    }
    const create = () => {
      reload();
      const deck = T.flashcards.deck(state.study, selected.scope, selected.view);
      if (!deck.cards.length) {
        jump(cardUrl(selected.scope, selected.view).slice(1));
        return;
      }
      state.cards = {
        id: crypto.randomUUID(),
        ids: deck.cards.map((c) => c.id),
        index: 0,
        shown: false,
        ratings: [],
        ...selected,
      };
      save();
      focusAfter = '#flashcard-prompt';
      jump('cards');
    };
    if (state.cards?.index < state.cards?.ids.length)
      confirmDialog(
        'Start a new card session?',
        'This replaces your unfinished flashcard session. Earlier ratings are saved.',
        'Start flashcards',
        create,
      );
    else create();
  }
  function revisionPage() {
    const heading = linkedHeading(
      'Revision plan',
      'A suggested order for reading and practice, based on your saved progress.',
      '<a class="btn outline" href="#progress">My progress</a>',
    );
    if (
      !skillHistory ||
      !dailySchedule ||
      (!state.totalSessions &&
        !skillHistory.some((r) => r.questions) &&
        profile.user &&
        cloud.view.phase === 'syncing')
    )
      return heading + '<p id="revision-history-loading" role="status">Reading your saved practice…</p>';
    const plan = T.revision.plan(skillHistory, state.study, dailySchedule),
      running = state.practice?.target === 'daily',
      cards = [];
    if (running || plan.review.dueCount) {
      const description = running
        ? 'Continue the review already saved on this device. Check each explanation after answering.'
        : questionCount(plan.review.dueCount) +
          ' from earlier mistakes ' +
          (plan.review.dueCount === 1 ? 'is' : 'are') +
          ' due. ' +
          (plan.review.dueCount > plan.review.batch.length
            ? 'Start with the oldest ' + questionCount(plan.review.batch.length) + '.'
            : 'Answer from memory, then read each explanation.');
      cards.push(
        revisionCard(
          'Review',
          'Revisit earlier mistakes',
          description,
          action(
            running ? 'Resume daily review' : 'Start daily review',
            'start',
            'btn primary',
            'data-target="daily"',
          ),
          'repeat',
        ),
      );
    }
    if (plan.lesson) {
      const description = plan.focus
        ? 'Read the explanation and worked examples for ' +
          plan.focus.family.toLowerCase() +
          ', then try the drill below.'
        : 'Continue through the course in order. Work through the examples and reveal the self-check answer before marking a lesson studied.';
      cards.push(
        revisionCard(
          plan.revisit ? 'Reread' : 'Read',
          plan.lesson.title,
          description,
          '<a class="btn primary" href="#learn/' +
            plan.lesson.id +
            '">' +
            (plan.revisit ? 'Revisit lesson' : 'Read lesson') +
            '</a>',
          'book',
        ),
      );
    }
    if (plan.focus) {
      const row = plan.focus,
        missed = row.recent - row.right,
        description =
          row.reason === 'misses'
            ? 'Your latest answers on ' +
              questionCount(row.recent) +
              ' in this skill include ' +
              missed +
              (missed === 1 ? ' miss' : ' misses') +
              '. Try other examples, then read the feedback.'
            : 'You have no saved attempts for this skill yet. Try a short drill after reading its lesson.';
      cards.push(
        revisionCard(
          'Practise',
          row.family,
          description,
          progressDrill(row) +
            (row.example
              ? '<a class="text-link" href="' +
                itemUrl(row.example, row.example.index, row.example.status, row.topic) +
                '">Review a recent miss</a>'
              : ''),
          'pencil',
        ),
      );
    } else {
      cards.push(
        revisionCard(
          'Practise',
          'Bring the topics together',
          plan.tried
            ? 'Keep practising across the syllabus with a ten-question mixed quiz. New results will update your suggestions.'
            : 'When you’re ready, try ten questions across the syllabus. Your answers will help Cadence suggest a skill and its lesson.',
          action(
            state.practice?.target === 'mixed' ? 'Resume mixed quiz' : 'Start mixed quiz',
            'start',
            'btn primary',
            'data-target="mixed"',
          ),
          'shuffle',
        ),
      );
    }
    const reviewNote =
      !running && !plan.review.dueCount
        ? '<p class="revision-review-note">' +
          icon('check', 17) +
          'No questions are due for review today.' +
          (plan.review.upcoming.length
            ? ' Next review on ' + T.daily.dateText(plan.review.upcoming[0][0]) + '.'
            : '') +
          '</p>'
        : '';
    return (
      heading +
      '<div id="revision-notice">' +
      revisionNotice() +
      '</div>' +
      (!running ? resumeStrip('practice') : '') +
      resumeStrip('skill') +
      '<p class="revision-date">' +
      T.daily.dateText(T.daily.localDay()) +
      '</p>' +
      '<div class="stat-grid revision-metrics">' +
      statBox('Lessons studied', fraction(plan.studied, plan.lessons), 'book') +
      statBox('Skills tried', fraction(plan.tried, plan.skills), 'layers') +
      statBox('Questions due', count(plan.review.dueCount), 'repeat') +
      '</div>' +
      reviewNote +
      '<h2 class="revision-heading">Suggested order</h2><ol class="revision-steps">' +
      cards.join('') +
      '</ol>' +
      '<section class="panel revision-mock"><div><h2>Practise under exam conditions</h2><p>Choose a full two-hour, 75-mark mock when you have time. Review its answers and explanations afterwards.</p></div>' +
      '<a class="btn outline" href="#mock">' +
      (state.exam ? 'Resume mock exam' : 'Open mock exam') +
      '</a></section>' +
      '<details class="revision-rules"><summary>How your plan updates</summary>' +
      '<p>Due review questions come first. Cadence then pairs the skill with the most misses in its latest saved answers with its lesson. Each skill uses the latest answer on up to ten different questions. Ties favour the lower accuracy, then syllabus order.</p>' +
      '<p>If those answers have no misses, the plan suggests an untried skill. Before your first quiz, it starts with course reading and mixed practice. Once every skill has been tried, it uses any unfinished reading and mixed practice.</p>' +
      '<p>Finishing a quiz, drill or mock updates the plan. Mark a lesson studied when you’ve worked through it. Saving or removing a bookmark leaves these suggestions unchanged.</p></details>'
    );
  }
  function revisionNotice() {
    return archiveUnavailable
      ? '<p class="storage-notice">Using recent answers and earlier totals while the full archive is unavailable.</p>'
      : profile.user && cloud.view.phase === 'pending'
        ? '<p class="storage-notice">Using progress saved on this device while account sync is pending. <a href="#progress">Check sync</a></p>'
        : '';
  }
  function revisionCard(kind, heading, description, controls, symbol) {
    return (
      '<li class="panel revision-step"><span class="revision-symbol">' +
      icon(symbol, 23) +
      '</span><div><span class="revision-kind">' +
      kind +
      '</span><h3>' +
      esc(heading) +
      '</h3><p>' +
      esc(description) +
      '</p><div class="revision-actions">' +
      controls +
      '</div></div></li>'
    );
  }
  const skillViews = { all: 'All skills', misses: 'With misses', untried: 'Untried' };
  const skillsUrl = (topic = 'all', view = 'all') => '#skills/' + topic + '/' + view;
  function progressDrill(row) {
    const skill = { topic: row.topic, family: row.family };
    const resume = sameDrill(state.skill, skill);
    const size = resume ? state.skill.ids.length : T.drillCount(T.skillPool(state, skill));
    return size
      ? action(
          resume ? 'Resume drill' : 'Start drill',
          'progress-drill',
          'btn outline small',
          'data-topic="' +
            row.topic +
            '" data-family="' +
            esc(row.family) +
            '" aria-label="' +
            (resume ? 'Resume' : 'Start') +
            ' drill on ' +
            esc(row.family.toLowerCase()) +
            '"',
        )
      : '<span class="skill-availability">Examples in an open session</span>';
  }
  function lessonLink(topic, family) {
    const lesson = T.course.lessonFor(topic, family);
    return lesson
      ? '<a class="text-link" href="#learn/' +
          lesson.id +
          '" aria-label="Read the lesson on ' +
          esc(family.toLowerCase()) +
          '">Read lesson</a>'
      : '';
  }
  function skillProgressRow(row) {
    const recent = row.recent
      ? row.right + ' / ' + row.recent + ' correct'
      : row.questions
        ? 'Earlier marks only'
        : 'Not tried yet';
    const missed = row.recent - row.right;
    const detail = missed
      ? missed + ' missed' + (row.unanswered ? ' · ' + row.unanswered + ' unanswered' : '')
      : '';
    const example = row.example;
    return (
      '<li class="skill-progress-row"><div class="skill-row-title"><h3>' +
      esc(row.family) +
      '</h3>' +
      (row.latest !== null ? '<span>Last practised ' + date(row.latest) + '</span>' : '') +
      '</div><div class="skill-recent"><strong>' +
      recent +
      '</strong>' +
      (detail ? '<span>' + detail + '</span>' : '') +
      '</div><span class="skill-tried">' +
      questionCount(row.questions) +
      ' tried</span><div class="skill-row-actions">' +
      lessonLink(row.topic, row.family) +
      progressDrill(row) +
      (example
        ? '<a class="text-link" href="' +
          itemUrl(example, example.index, example.status, row.topic) +
          '">Review a miss</a>'
        : '') +
      '</div></li>'
    );
  }
  function skillsPage(requestedTopic, requestedView) {
    const topic = topicOf(requestedTopic)?.id || 'all',
      view = Object.hasOwn(skillViews, requestedView) ? requestedView : 'all';
    const heading = linkedHeading(
      'Skill progress',
      'Find the skills to revisit and choose a short drill.',
      '<a class="btn outline" href="#progress">My progress</a>',
    );
    if (
      !skillHistory ||
      (!skillHistory.some((r) => r.questions) && profile.user && cloud.view.phase === 'syncing')
    )
      return heading + '<p id="skill-history-loading" role="status">Reading your saved practice…</p>';
    const relevant = skillHistory.filter((r) => topic === 'all' || r.topic === topic);
    const tried = relevant.filter((r) => r.questions > 0).length,
      misses = relevant.filter((r) => r.recent > r.right).length;
    const visible = relevant.filter((r) =>
      view === 'misses' ? r.recent > r.right : view === 'untried' ? r.questions === 0 : true,
    );
    const notice = archiveUnavailable
      ? '<p class="storage-notice">Showing recent answers and earlier totals while the full archive is unavailable.</p>'
      : profile.user && cloud.view.phase === 'pending'
        ? '<p class="storage-notice">Showing practice saved on this device while account sync is pending. <a href="#progress">Check sync</a></p>'
        : '';
    const sections = topics
      .map((t) => {
        const rows = visible.filter((r) => r.topic === t.id).sort((a, b) => a.family.localeCompare(b.family));
        return rows.length
          ? '<section class="panel skill-progress-topic"><h2>' +
              topicIcon(t) +
              esc(t.name) +
              '</h2><ul class="skill-progress-list">' +
              rows.map(skillProgressRow).join('') +
              '</ul></section>'
          : '';
      })
      .join('');
    const empty =
      view === 'misses'
        ? 'Your recent saved answers have no misses in this view.'
        : 'You’ve tried every skill in this view.';
    return (
      heading +
      notice +
      resumeStrip('skill') +
      '<div class="skill-progress-controls"><nav class="set-tabs" aria-label="Skills to show">' +
      Object.entries(skillViews)
        .map(
          ([key, label]) =>
            '<a href="' +
            skillsUrl(topic, key) +
            '"' +
            (key === view ? ' aria-current="page"' : '') +
            '>' +
            label +
            '</a>',
        )
        .join('') +
      '</nav><label for="skill-progress-topic">Topic<select id="skill-progress-topic">' +
      '<option value="all">All topics</option>' +
      topics
        .map(
          (t) =>
            '<option value="' +
            t.id +
            '"' +
            (t.id === topic ? ' selected' : '') +
            '>' +
            esc(t.name) +
            '</option>',
        )
        .join('') +
      '</select></label></div>' +
      '<div class="stat-grid skill-metrics">' +
      statBox('Skills tried', tried + ' <small>/ ' + relevant.length + '</small>', 'layers') +
      statBox('Skills with misses', misses, 'repeat') +
      statBox('Untried skills', relevant.length - tried, 'book') +
      '</div>' +
      '<details class="skill-measure"><summary>How these results are counted</summary><p>Each skill shows your latest answer on up to 10 different questions, starting with those you last practised. A retry updates that question’s result. Questions tried counts different questions and includes earlier saved totals. Completed quizzes, drills and mock exams update this view.</p></details>' +
      (sections ||
        '<section class="panel skill-empty"><h2>' +
          empty +
          '</h2><a class="btn outline" href="' +
          skillsUrl(topic) +
          '">View all skills</a></section>')
    );
  }
  function bandKey() {
    return (
      '<p class="band-key">' +
      T.examBands.map((b) => b.name + ' ' + b.mark).join(' · ') +
      ' <a class="text-link" href="' +
      spec +
      '#page=25" target="_blank" rel="noopener">ABRSM marking bands</a></p>'
    );
  }
  function mockScoreHistory(report) {
    const markers = T.examBands
      .map((b) => '<i class="band-mark" style="left:' + (100 * b.mark) / 75 + '%"></i>')
      .join('');
    const rows = report.papers
      .map((p) => {
        const label = p.setNumber ? 'Set ' + count(p.setNumber) : 'Unnumbered paper';
        return (
          '<li><a class="paper-score" href="#results/' +
          encodeURIComponent(p.id) +
          '"><span class="paper-meta"><strong>' +
          label +
          (p.retake ? ' · Retake' : '') +
          '</strong><small>' +
          date(p.ended) +
          (p.unanswered ? ' · ' + p.unanswered + ' unanswered' : '') +
          '</small></span>' +
          '<span class="paper-track" aria-hidden="true"><i class="paper-fill" style="width:' +
          (100 * p.score) / 75 +
          '%"></i>' +
          markers +
          '</span>' +
          '<span class="paper-mark"><strong>' +
          p.score +
          ' / 75</strong><small>' +
          T.band(p.score) +
          '</small></span></a></li>'
        );
      })
      .join('');
    let change = '';
    if (report.change !== null) {
      const n = Math.abs(report.change);
      change =
        report.change === 0
          ? 'The latest score matches the previous one.'
          : 'The latest score is ' +
            n +
            (n === 1 ? ' mark ' : ' marks ') +
            (report.change > 0 ? 'higher' : 'lower') +
            ' than the previous one.';
    }
    return (
      '<section class="panel mock-trend"><h2>Score history</h2><p>' +
      (change ? change + ' ' : '') +
      'Open a paper to review your answers.</p><ol class="paper-scores">' +
      rows +
      '</ol>' +
      bandKey() +
      '</section>'
    );
  }
  function mockFocus(report) {
    const focus = report.focus;
    if (!focus)
      return (
        '<section class="panel mock-focus"><span class="mock-icon">' +
        icon('award', 26) +
        '</span><h2>Full marks in every section</h2><p>You answered every question correctly across the papers shown.</p>' +
        '<a class="btn outline" href="#sets/exam">Choose another paper</a></section>'
      );
    const t = topicOf(focus.id),
      example = focus.example;
    return (
      '<section class="panel mock-focus">' +
      topicIcon(t) +
      '<h2>Practise ' +
      esc(t.name.toLowerCase()) +
      '</h2><p>You missed <strong>' +
      focus.missed +
      ' of ' +
      focus.possible +
      ' marks</strong> in this section, ' +
      (report.tied ? 'tied for the most' : 'the most') +
      ' across the papers shown.' +
      (focus.unanswered
        ? ' ' +
          focus.unanswered +
          (focus.unanswered === 1 ? ' question was' : ' questions were') +
          ' unanswered.'
        : '') +
      '</p><div class="mock-focus-actions">' +
      action('Practise this section', 'start', 'btn primary', 'data-target="' + t.id + '"') +
      '<a class="text-link" href="' +
      itemUrl(example, example.index, example.filter, t.id) +
      '">Review a missed answer</a><a class="text-link" href="' +
      skillsUrl(t.id, 'misses') +
      '">See skills in this section</a></div></section>'
    );
  }
  function mockSectionTable(sections) {
    return (
      '<section class="panel mock-sections"><h2>Section marks</h2><table><caption class="sr-only">Marks across the papers shown. Missed marks include unanswered questions.</caption>' +
      '<thead><tr><th scope="col">Section</th><th scope="col">Earned</th><th scope="col">Missed</th></tr></thead><tbody>' +
      sections
        .map(
          (s) =>
            '<tr><th scope="row">' +
            esc(topicOf(s.id).name) +
            '</th><td>' +
            (s.possible - s.missed) +
            ' / ' +
            s.possible +
            '</td><td>' +
            s.missed +
            '</td></tr>',
        )
        .join('') +
      '</tbody></table><p>Missed marks include unanswered questions.</p></section>'
    );
  }
  function mockProgressPage(includeRetakes) {
    const heading = 'Mock exam progress',
      caption = 'Compare your recent Grade 5 papers and see which section to practise next.';
    const examLink = state.exam
      ? '<a class="btn primary" href="#run/exam">Resume mock exam</a>'
      : '<a class="btn primary" href="#mock">Open mock exam</a>';
    const waiting =
      !mockHistory || (!mockHistory.all.total && profile.user && cloud.view.phase === 'syncing');
    if (waiting)
      return (
        title(heading, caption) +
        '<p id="mock-history-loading" role="status">Reading your saved mock papers…</p>'
      );
    const notice = archiveUnavailable
      ? '<p class="storage-notice">Showing recent papers while the full archive is unavailable.</p>'
      : profile.user && cloud.view.phase === 'pending'
        ? '<p class="storage-notice">Showing papers saved on this device while account sync is pending. <a href="#progress">Check sync</a></p>'
        : '';
    if (!mockHistory.all.total)
      return (
        title(heading, caption) +
        notice +
        '<section class="panel mock-empty"><span class="mock-icon">' +
        icon('timer', 28) +
        '</span><h2>' +
        (state.exam ? 'Your mock exam is in progress' : 'Your first mock paper') +
        '</h2><p>Finish a 75-mark mock exam to see your score and which section to practise next.</p>' +
        examLink +
        bandKey() +
        '</section>'
      );
    const report = includeRetakes ? mockHistory.all : mockHistory.first;
    const n = report.papers.length,
      latest = report.papers.at(-1);
    const noun = includeRetakes ? 'attempt' : 'paper';
    const nextBand = T.examBands.find((b) => b.mark > latest.score);
    const gap = nextBand ? nextBand.mark - latest.score : 0;
    const latestDetail =
      T.band(latest.score) +
      (gap ? ' · ' + gap + (gap === 1 ? ' mark' : ' marks') + ' to ' + nextBand.name : '');
    const scores = report.papers.map((p) => p.score);
    const low = Math.min(...scores),
      high = Math.max(...scores);
    const range =
      n === 1
        ? 'First score in this view'
        : low === high
          ? 'Same score on all ' + n
          : 'Range ' + low + '–' + high + ' marks';
    return (
      linkedHeading(heading, caption, examLink) +
      notice +
      '<nav class="set-tabs mock-scope" aria-label="Mock attempts to compare"><a href="#mock-progress"' +
      (!includeRetakes ? ' aria-current="page"' : '') +
      '>First attempts</a><a href="#mock-progress/all"' +
      (includeRetakes ? ' aria-current="page"' : '') +
      '>All attempts</a></nav>' +
      '<p class="mock-scope-note">Showing ' +
      (report.total > n ? 'the latest ' + n + ' of ' + count(report.total) : n) +
      ' ' +
      noun +
      (report.total === 1 ? '' : 's') +
      '. ' +
      (includeRetakes
        ? 'Repeat papers are included.'
        : 'Each different paper counts once, using its earliest available result.') +
      '</p>' +
      '<div class="stat-grid mock-metrics">' +
      statBox('Latest score', fraction(latest.score, 75), 'page', latestDetail) +
      statBox(
        'Average score',
        fraction(report.average.toLocaleString('en-GB', { maximumFractionDigits: 1 }), 75),
        'chart',
        range,
      ) +
      statBox(
        'At or above pass',
        fraction(report.passed, n),
        'award',
        T.examBands[0].mark + ' marks or more',
      ) +
      '</div>' +
      '<div class="two-col mock-report-grid">' +
      mockScoreHistory(report) +
      mockFocus(report) +
      '</div>' +
      mockSectionTable(report.sections) +
      '<a class="text-link adjacent-link" href="#progress">My progress and session history</a>'
    );
  }
  function noteReadingPage(requested) {
    const clef = Object.hasOwn(T.noteReading.clefs, requested) ? requested : 'treble';
    const anchors = T.course.lessons.find((lesson) => lesson.id === 'four-clefs').parts[0];
    const row = anchors.rowClefs.indexOf(clef);
    const [, pitch, line] = anchors.table[row + 1];
    const reference = pitch + ' is on the ' + line.toLowerCase() + ' from the bottom.';
    return linkedHeading(
      'Find the note',
      'Read four notes on the stave and pick the requested pitch. C4 means middle C. All pitches in this exercise are naturals.',
      '<a class="btn outline" href="#guide">' + icon('book', 17) + 'Study course</a>',
    ) + '<div id="note-reading" data-clef="' + clef + '"></div>' +
      '<details class="note-reading-reference"><summary>' + T.noteReading.clefs[clef] + ' clef reference note</summary>' +
      '<div>' + music(anchors.rowScores[row], { mini: true, label: T.noteReading.clefs[clef] + ' clef. ' + reference }) +
      '<p><strong>' + reference + '</strong> Each step from a line to the next space, or from a space to the next line, moves one letter.</p></div></details>' +
      '<nav class="note-reading-lessons" aria-label="Related lessons"><span>Review a lesson</span>' +
      '<a class="text-link" href="#learn/reading-the-stave">Reading the stave</a>' +
      '<a class="text-link" href="#learn/four-clefs">Treble, bass, alto and tenor clefs</a></nav>';
  }
  function guidePage(subject) {
    const previews = [
      ['reading-the-stave', 'Read the notes'],
      ['note-values', 'Count notes and rests'],
      ['triads', 'Build a triad'],
    ];
    return (
      linkedHeading(
        'Study course',
        'Learn the foundations and the Grade 5 syllabus, one lesson at a time.',
        '<div class="course-tools">' + flashcardsLink + bookmarksLink + skillProgressLink + '</div>',
      ) +
      courseSearchForm() +
      '<nav class="course-score-links" aria-label="Explore lessons through notation">' +
      previews.map(([id, title]) => {
        const example = T.course.lessons.find((lesson) => lesson.id === id).parts[0];
        return '<div class="course-score-card"><a href="#learn/' + id + '"><span>' + title +
          icon('chevron', 16) + '</span></a>' +
          music(example.abc, { label: example.caption, playable: true }) + '</div>';
      }).join('') +
      '</nav>' +
      '<div class="guide-intro"><span class="mock-icon">' +
      icon('book', 24) +
      '</span><div><h2>Read, understand and work through examples</h2><p>' +
      T.course.lessons.length +
      ' lessons cover the foundations and all seven exam topics. Press Play score to follow the notes and rests as you listen. Enlarge a lesson score to slow it down.</p>' +
      '<div class="guide-activities"><a class="btn outline small" href="#note-reading/treble">' +
      icon('pitch', 17) + 'Find the note</a>' +
      '<a class="text-link" href="#lab">Hear scales, intervals and chords in Music lab</a></div>' +
      '<div id="course-progress">' +
      courseProgress() +
      '</div><div class="source-links"><a href="' +
      spec +
      '" target="_blank" rel="noopener">ABRSM qualification specification</a><a href="' +
      officialPractice +
      '" target="_blank" rel="noopener">Official online practice exam</a></div></div></div>' +
      '<section class="panel worked-entry"><h2>Build confidence with worked practice</h2><p>Fourteen additional examples take you from a method to a new question with an explanation. Their self-checks are also in the flashcard collection.</p><div class="course-tools"><a class="btn outline small" href="#learn/grouping-and-rests/section-3">Rhythm grouping and rests</a><a class="btn outline small" href="#learn/transposing-a-melody/section-3">Transpose a whole phrase</a><a class="btn outline small" href="#learn/transposing-instruments/section-3">Written and concert pitch</a><a class="btn outline small" href="#learn/choosing-harmony/section-3">Choose cadential chords</a></div></section>' +
      '<div class="guide-topics">' +
      '<details class="guide-card" ' +
      (!topicOf(subject) ? 'open' : '') +
      '><summary id="guide-topic-foundations"><span class="topic-icon">' +
      icon('book', 27) +
      '</span><span>Foundations</span>' +
      icon('chevron', 18) +
      '</summary><div class="guide-body"><p>' +
      esc(T.course.chapters[0].intro) +
      '</p>' +
      courseLessonList('foundations') +
      '</div></details>' +
      topics
        .map(
          (t) =>
            '<details class="guide-card" ' +
            (t.id === subject ? 'open' : '') +
            '><summary id="guide-topic-' +
            t.id +
            '">' +
            topicIcon(t) +
            '<span>' +
            t.name +
            '</span>' +
            icon('chevron', 18) +
            '</summary><div class="guide-body"><p>' +
            t.tip +
            '</p>' +
            courseLessonList(t.id) +
            '<h3 class="course-book-heading">Further reading in your books</h3><dl>' +
            t.reading.map((v, j) => '<div><dt>' + books[j] + '</dt><dd>' + v + '</dd></div>').join('') +
            '</dl>' +
            action('Practise this topic', 'start', 'btn outline small', 'data-target="' + t.id + '"') +
            '<form class="guide-skill" data-skill-topic="' +
            t.id +
            '"><label for="skill-' +
            t.id +
            '">Choose a skill</label><div><select name="skill" id="skill-' +
            t.id +
            '">' +
            [...T.skills.get(t.id).keys()]
              .sort()
              .map(
                (family) =>
                  '<option' +
                  (selectedSkills.get(t.id) === family ? ' selected' : '') +
                  '>' +
                  esc(family) +
                  '</option>',
              )
              .join('') +
            '</select><button class="btn outline small" type="submit">Start skill drill</button></div><p class="skill-note" role="status"></p></form>' +
            '</div></details>',
        )
        .join('') +
      '</div>'
    );
  }
  function courseSearchForm(query = '') {
    return (
      '<form class="course-search-form" id="course-search-form" role="search"><label for="course-query">Find a lesson or term</label>' +
      '<div><input type="search" id="course-query" name="query" autocomplete="off" placeholder="e.g. compound intervals or sotto voce" value="' +
      esc(query) +
      '"><button type="submit" class="btn primary">Search</button></div></form>'
    );
  }
  const courseSearchUrl = (query) => '#search/' + encodeURIComponent(query.trim());
  function courseSearchResults(query) {
    if (!query.trim())
      return '<p class="course-search-status" role="status">Enter a topic, musical term or question about notation.</p>';
    const results = T.courseSearch.search(query);
    if (!results.length)
      return '<div class="search-empty" role="status"><h2>No matching lessons</h2><p>Try a shorter term, such as tenor clef, minor scale or crescendo.</p></div>';
    return (
      '<p class="course-search-status" role="status">' +
      results.length +
      (results.length === 1 ? ' lesson' : ' lessons') +
      ' found</p><ul class="course-search-list">' +
      results
        .map((result) => {
          const chapter = T.course.chapters.find((c) => c.id === result.chapter);
          return (
            '<li><a class="course-search-result" href="#learn/' +
            result.id +
            '/' +
            result.anchor +
            '/' +
            encodeURIComponent(query.trim()) +
            '"><span class="search-chapter">' +
            esc(chapter.title) +
            '</span><h2>' +
            esc(result.title) +
            '</h2>' +
            (result.heading ? '<strong class="search-section">' + esc(result.heading) + '</strong>' : '') +
            '<p>' +
            esc(result.preview) +
            '</p></a></li>'
          );
        })
        .join('') +
      '</ul>'
    );
  }
  function courseSearchPage(query = '') {
    return (
      linkedHeading(
        'Search the course',
        'Find explanations, worked methods and reference tables.',
        '<a class="btn outline" href="#guide">Course outline</a>',
      ) +
      courseSearchForm(query) +
      '<div id="course-search-results">' +
      courseSearchResults(query) +
      '</div>'
    );
  }
  function courseLessonList(chapter, current) {
    const reading = T.study.view(state.study);
    return (
      '<ul class="course-lesson-list">' +
      T.course.lessons
        .filter((l) => l.chapter === chapter)
        .map(
          (l) =>
            '<li><a href="#learn/' +
            l.id +
            '" data-lesson="' +
            l.id +
            '"' +
            (l.id === current ? ' aria-current="page"' : '') +
            '>' +
            '<span>' +
            esc(l.title) +
            '</span><span class="course-studied"' +
            (reading.studied.has(l.id) ? '' : ' hidden') +
            '>' +
            icon('check', 14) +
            'Studied</span>' +
            '</a></li>',
        )
        .join('') +
      '</ul>'
    );
  }
  function courseProgress() {
    const { studied, last, next } = T.study.view(state.study),
      total = T.course.lessons.length;
    const label =
      studied.size === total
        ? 'Revisit the course'
        : last
          ? 'Continue reading'
          : 'Start with the foundations';
    return (
      '<p class="course-tally"><strong>' +
      studied.size +
      ' of ' +
      total +
      '</strong> lessons marked as studied</p>' +
      '<div class="track course-track" role="progressbar" aria-label="Lessons studied" aria-valuemin="0" aria-valuemax="' +
      total +
      '" aria-valuenow="' +
      studied.size +
      '"><i style="width:' +
      (100 * studied.size) / total +
      '%"></i></div>' +
      '<a class="btn primary" href="#learn/' +
      next.id +
      '">' +
      label +
      '</a>' +
      (last ? '<p class="course-continue-title">' + esc(next.title) + '</p>' : '') +
      '<a class="text-link course-plan-link" href="#plan">Open your revision plan</a>'
    );
  }
  function lessonCompletion(lesson) {
    const studied = T.study.view(state.study).studied.has(lesson.id);
    return (
      '<p>' +
      (studied
        ? icon('check', 17) + 'Marked as studied'
        : 'Mark this lesson when you’ve worked through it.') +
      '</p>' +
      action(
        studied ? 'Mark as unstudied' : 'Mark lesson studied',
        'study-mark',
        studied ? 'btn outline' : 'btn primary',
        'id="study-mark" data-lesson="' +
          lesson.id +
          '" data-target="' +
          (studied ? 'reopen' : 'complete') +
          '"',
      )
    );
  }
  function bookmarkButton(lesson, anchor = 'overview', reading = T.study.view(state.study)) {
    const saved = reading.bookmarks.some((b) => b.lesson === lesson.id && b.anchor === anchor),
      section = anchor !== 'overview',
      label = section ? lesson.parts[Number(anchor.slice(8)) - 1].heading : lesson.title;
    return action(
      icon('bookmark', 16) +
        (saved
          ? section
            ? 'Section saved'
            : 'Lesson saved'
          : section
            ? 'Bookmark section'
            : 'Bookmark lesson'),
      'bookmark-toggle',
      'btn outline small bookmark-toggle',
      'data-lesson="' +
        lesson.id +
        '" data-anchor="' +
        anchor +
        '" aria-pressed="' +
        saved +
        '" aria-label="Bookmark ' +
        (section ? 'section ' : 'lesson ') +
        esc(label) +
        '"',
    );
  }
  function bookmarksPage() {
    return (
      linkedHeading(
        'My bookmarks',
        'Keep useful lessons and reference sections close for revision.',
        '<a class="btn outline" href="#guide">' + icon('book', 17) + 'Study course</a>',
      ) +
      '<div id="bookmark-places">' +
      bookmarksContent(T.study.view(state.study)) +
      '</div>'
    );
  }
  function bookmarksContent({ bookmarks }) {
    return bookmarks.length
      ? '<p class="bookmark-count">' +
          bookmarks.length +
          ' saved ' +
          (bookmarks.length === 1 ? 'place' : 'places') +
          ' · Most recently saved first</p><ul class="bookmark-list">' +
          bookmarks
            .map(
              (b) =>
                '<li><div><span class="bookmark-location">' +
                esc(T.course.chapters.find((c) => c.id === b.chapter).title) +
                ' · ' +
                (b.anchor === 'overview' ? 'Lesson' : 'Section') +
                '</span><h2><a href="#learn/' +
                b.lesson +
                '/' +
                b.anchor +
                '">' +
                esc(b.title) +
                '</a></h2>' +
                (b.anchor === 'overview' ? '' : '<p>' + esc(b.lessonTitle) + '</p>') +
                '</div>' +
                action(
                  'Remove',
                  'bookmark-remove',
                  'btn outline small',
                  'data-lesson="' +
                    b.lesson +
                    '" data-anchor="' +
                    b.anchor +
                    '" aria-label="Remove bookmark for ' +
                    esc(b.title) +
                    '"',
                ) +
                '</li>',
            )
            .join('') +
          '</ul>'
      : '<div class="panel bookmark-empty">' +
          icon('bookmark', 28) +
          '<h2>Your revision list starts here</h2><p>Use Bookmark lesson or Bookmark section as you read the course. Your saved places will appear here.</p>' +
          '<a class="btn primary" href="#guide">Browse the study course</a></div>';
  }
  function paintStudy() {
    const reading = T.study.view(state.study),
      lesson = T.course.lessons.find((l) => l.id === route()[1]);
    for (const [id, html] of [
      ['course-progress', courseProgress()],
      ['lesson-completion', lesson ? lessonCompletion(lesson) : ''],
      ['bookmark-places', route()[0] === 'bookmarks' ? bookmarksContent(reading) : ''],
    ]) {
      const area = document.getElementById(id);
      if (!area) continue;
      const probe = document.createElement('div');
      probe.innerHTML = html;
      if (area.innerHTML === probe.innerHTML) continue;
      const focused = area.contains(document.activeElement);
      area.replaceChildren(...probe.childNodes);
      if (focused) area.querySelector('button,a')?.focus({ preventScroll: true });
    }
    for (const link of main.querySelectorAll('[data-lesson] .course-studied'))
      link.hidden = !reading.studied.has(link.parentElement.dataset.lesson);
    for (const button of main.querySelectorAll('[data-act="bookmark-toggle"]')) {
      const bookmarkedLesson = T.course.lessons.find((l) => l.id === button.dataset.lesson),
        probe = document.createElement('div');
      probe.innerHTML = bookmarkButton(bookmarkedLesson, button.dataset.anchor, reading);
      const replacement = probe.firstElementChild;
      if (button.outerHTML === replacement.outerHTML) continue;
      const focused = button === document.activeElement;
      button.replaceWith(replacement);
      if (focused) replacement.focus({ preventScroll: true });
    }
  }
  function saveStudy(lesson, action, anchor) {
    reload();
    const events = T.study.compact(state.study);
    const event = T.study.event(events, lesson, action, Date.now(), anchor);
    state.study = T.study.compact(events, [event]);
    save();
    archiveLocalHistory();
    cloud.sync();
    paintStudy();
  }
  function lessonReference(part, section) {
    if (part.scaleRows) {
      const target = route()[2];
      const linkedRow = part.scaleRows.find((row) => target === section + '-row-' + row.rowNumber);
      return '<div class="scale-reference">' +
        part.scaleRows.map(({ key, rowNumber, examples }) => {
          const open = linkedRow ? rowNumber === linkedRow.rowNumber : key.count === 0;
          return '<details class="scale-key" tabindex="-1" id="' + section + '-row-' + rowNumber + '"' +
            (open ? ' open' : '') + '><summary><strong>' + esc(key.name) + '</strong><span>' +
            esc(T.signatureText(key.count)) + '</span>' + icon('chevron', 18) +
            '</summary><div class="scale-examples">' + examples.map((example) =>
              music(example.abc, {
                caption: example.caption,
                label: key.name + ', ' + example.caption + '. ' + example.spelling,
                zoom: true,
                playable: true,
              }),
            ).join('') + '</div></details>';
        }).join('') + '</div>';
    }
    const [headers, ...rows] = part.table;
    return '<div class="lesson-table-wrap' + (part.rowScores ? ' illustrated-reference' : '') +
      '" tabindex="0" role="region" aria-label="' + esc(part.heading) + ' reference table"><table' +
      (headers.length > 2 ? ' class="wide-reference"' : '') + '><thead><tr>' +
      headers.map((name, column) => '<th scope="col">' + esc(name) +
        (column === part.scoreColumn ? '<small>' + esc(part.scoreLabel) + '</small>' : '') + '</th>').join('') +
      '</tr></thead><tbody>' + rows.map((row, i) =>
        '<tr id="' + section + '-row-' + (i + 1) + '" tabindex="-1">' +
        row.map((value, column) => {
          const abc = column === part.scoreColumn ? part.rowScores[i] : null;
          const fieldLabel = part.rowScores && column > 0
            ? '<span class="reference-field" aria-hidden="true">' + esc(headers[column]) + '</span>' : '';
          const score = abc ? music(abc, {
            mini: true,
            zoom: true,
            playable: true,
            label: part.scoreLabel + '. ' + row.join(', '),
          }) : '';
          const clef = column === 2 && part.rowClefs?.[i];
          const drill = clef ? '<a class="text-link clef-practice" href="#note-reading/' + clef +
            '">Practise ' + clef + ' clef</a>' : '';
          return (column === 0 ? '<th scope="row">' : '<td>') + fieldLabel + esc(value) +
            score + drill + (column === 0 ? '</th>' : '</td>');
        }).join('') + '</tr>',
      ).join('') + '</tbody></table></div>';
  }
  function lessonPage(id) {
    const index = T.course.lessons.findIndex((l) => l.id === id);
    if (index < 0)
      return (
        title('Lesson unavailable', 'Choose a lesson from the course outline.') +
        '<a class="btn primary" href="#guide">Study course</a>'
      );
    const lesson = T.course.lessons[index],
      reading = T.study.view(state.study),
      chapter = T.course.chapters.find((c) => c.id === lesson.chapter);
    const topic = topicOf(lesson.chapter);
    const parts = lesson.parts
      .map(
        (part, partIndex) =>
          '<section class="lesson-part" id="section-' +
          (partIndex + 1) +
          '" tabindex="-1"><div class="lesson-part-heading"><h2>' +
          esc(part.heading) +
          '</h2>' +
          bookmarkButton(lesson, 'section-' + (partIndex + 1), reading) +
          '</div>' +
          (part.abc ? music(part.abc, {
            wide: part.wide, caption: part.caption, label: part.caption, zoom: true, playable: true,
          }) : '') +
          (part.text || []).map((text) => '<p>' + esc(text) + '</p>').join('') +
          (part.table ? lessonReference(part, 'section-' + (partIndex + 1)) : '') +
          (part.practiceClef ? '<a class="btn outline small" href="#note-reading/' + part.practiceClef +
            '">' + icon('pitch', 16) + 'Find the note on the stave</a>' : '') +
          (part.steps
            ? '<ol class="lesson-steps">' +
              part.steps.map((step) => '<li>' + esc(step) + '</li>').join('') +
              '</ol>'
            : '') +
          (part.check
            ? '<div class="lesson-check"><h3>Try it yourself</h3><p>' +
              esc(part.check.question) +
              '</p><details><summary>Show answer and explanation</summary><p>' +
              esc(part.check.answer) +
              '</p></details></div>'
            : '') +
          '</section>',
      )
      .join('');
    const practice = lesson.skills?.length
      ? '<section class="lesson-practice"><h2>Practise this lesson</h2><div class="lesson-practice-actions">' +
        lesson.skills
          .map((family) =>
            action(
              esc(family === 'Building intervals' ? 'Write intervals on the staff' : family),
              'progress-drill',
              'btn outline small',
              'data-topic="' + lesson.chapter + '" data-family="' + esc(family) + '"',
            ),
          )
          .join('') +
        '</div><a class="text-link" href="' +
        skillsUrl(lesson.chapter) +
        '">View your skill progress</a></section>'
      : '';
    const previous = T.course.lessons[index - 1],
      next = T.course.lessons[index + 1];
    const search = route()[3];
    return (
      (search
        ? '<a class="text-link search-return" href="' +
          courseSearchUrl(search) +
          '">Back to search results</a>'
        : '') +
      '<nav class="lesson-breadcrumb" aria-label="Lesson location"><a href="#guide">Study course</a><span aria-hidden="true">/</span><a href="#guide/' +
      chapter.id +
      '">' +
      esc(chapter.title) +
      '</a></nav><div class="lesson-layout"><article class="panel lesson-reader">' +
      title(esc(lesson.title), esc(lesson.intro)) +
      '<div class="course-tools lesson-tools">' +
      bookmarkButton(lesson, 'overview', reading) +
      '<a class="text-link" href="#bookmarks">My bookmarks</a></div>' +
      '<a class="text-link lesson-flashcards" href="' +
      cardUrl(lesson.id) +
      '">Study this lesson with flashcards</a>' +
      (T.lab.forLesson(lesson.id)
        ? '<a class="text-link lesson-lab" href="' +
          T.lab.forLesson(lesson.id) +
          '">Explore this topic in Music lab</a>'
        : '') +
      parts +
      '<section class="lesson-check"><h2>Check your understanding</h2><p>' +
      esc(lesson.check.question) +
      '</p><details><summary>Show answer</summary><p>' +
      esc(lesson.check.answer) +
      '</p></details></section>' +
      practice +
      '<div id="lesson-completion" class="lesson-completion">' +
      lessonCompletion(lesson) +
      '</div>' +
      '<nav class="lesson-navigation" aria-label="Course lessons">' +
      (previous
        ? '<a class="text-link" href="#learn/' +
          previous.id +
          '">Previous lesson<span>' +
          esc(previous.title) +
          '</span></a>'
        : '<a class="text-link" href="#guide">Course outline</a>') +
      (next
        ? '<a class="btn primary" href="#learn/' + next.id + '">Next lesson</a>'
        : '<a class="btn primary" href="#mock">Try a mock exam</a>') +
      '</nav></article><aside class="panel lesson-outline"><h2>In this chapter</h2>' +
      courseLessonList(chapter.id, lesson.id) +
      (topic ? '<a class="text-link" href="' + skillsUrl(topic.id) + '">Skill progress</a>' : '') +
      '<a class="text-link" href="#guide">All chapters</a>' +
      courseSearchForm() +
      '</aside></div>'
    );
  }
  function timeText(ms) {
    const secs = Math.max(0, Math.ceil(ms / 1000));
    return [Math.floor(secs / 3600), Math.floor(secs / 60) % 60, secs % 60]
      .map((n) => String(n).padStart(2, '0'))
      .join(':');
  }
  const answerText = (v) =>
    Array.isArray(v)
      ? v.length
        ? v.join(' and ')
        : 'Unanswered'
      : v === null || v === undefined || v === ''
        ? 'Unanswered'
        : String(v);
  let scoreJobs = [];
  let activeScore = null;
  const scorePlayer = T.labAudio.create({
    onTime: highlightScore,
    onState(playing, reason) {
      if (reason === 'ended') clearScore();
    },
  });

  function scorePlayButton(id, label, compact = false) {
    return action(
      icon('play', 14) + (compact ? 'Play' : 'Play score'),
      'play-score', 'score-play',
      'data-score="' + id + '" data-compact="' + compact + '" aria-label="Play score. ' + esc(label) + '"',
    );
  }

  function paintScoreButtons(job, playing) {
    for (const button of document.querySelectorAll('[data-act="play-score"][data-score="' + job.id + '"]')) {
      button.dataset.playing = String(playing);
      button.innerHTML = icon(playing ? 'stop' : 'play', 14) +
        (playing ? 'Stop' : button.dataset.compact === 'true' ? 'Play' : 'Play score');
      button.setAttribute('aria-label', (playing ? 'Stop score. ' : 'Play score. ') + job.label);
    }
  }

  function followEnlargedScore() {
    const scroller = dialog.querySelector('.zoom-scroll');
    if (!scroller || scroller.scrollWidth <= scroller.clientWidth) return;
    const mark = scroller.querySelector('.score-current .abcjs-notehead, .score-current.abcjs-rest') ||
      scroller.querySelector('.score-current');
    if (!mark) return;
    const note = mark.getBoundingClientRect(), view = scroller.getBoundingClientRect();
    if (note.left < view.left + 8 || note.right > view.right - 8)
      scroller.scrollLeft += note.left - view.left - scroller.clientWidth * 0.2;
  }

  function highlightScore(elapsed) {
    if (!activeScore) return;
    const { job, sequence, lit } = activeScore;
    const next = new Set(sequence.cues.filter((cue) => cue.at <= elapsed && elapsed < cue.end)
      .map((cue) => cue.startChar));
    if (next.size === lit.size && [...next].every((source) => lit.has(source))) return;
    const mounts = [job.mount];
    if (dialog.open && dialog.dataset.score === job.id) mounts.push(dialog.querySelector('.zoom-score'));
    for (const mount of mounts) {
      for (const group of mount.querySelectorAll('[data-score-char]')) {
        group.classList.toggle('score-current', next.has(Number(group.dataset.scoreChar)));
      }
    }
    activeScore.lit = next;
    if (mounts.length > 1) followEnlargedScore();
  }

  function clearScore() {
    if (!activeScore) return;
    paintScoreButtons(activeScore.job, false);
    document.querySelectorAll('.score-current').forEach((group) => group.classList.remove('score-current'));
    activeScore = null;
  }

  function stopScore() {
    if (!activeScore) return;
    scorePlayer.stop();
    clearScore();
  }

  async function toggleScore(button) {
    const job = scoreJobs.find((item) => item.id === button.dataset.score && item.playable);
    if (!job) return;
    const stopping = activeScore?.job === job;
    stopScore();
    if (stopping) return;
    const controls = button.parentElement;
    controls.querySelector('.score-audio-error')?.remove();
    const playback = { job, lit: new Set() };
    activeScore = playback;
    try {
      const speed = button.closest('dialog') ? Number(dialog.querySelector('.score-speed select').value) : 1;
      playback.sequence = T.scorePlayback.sequence(job.tune, speed);
      paintScoreButtons(job, true);
      await scorePlayer.play(playback.sequence.events, playback.sequence.duration);
    } catch (error) {
      if (activeScore !== playback) return;
      stopScore();
      const message = document.createElement('span');
      message.className = 'score-audio-error';
      message.setAttribute('role', 'status');
      message.textContent = error.message === 'Audio playback is unavailable in this browser.'
        ? error.message : 'Audio could not start. Try playing the score again.';
      controls.append(message);
    }
  }

  function music(
    abc,
    { wide = false, mini = false, caption = '', label = 'Music notation', entry = false, zoom = false, playable = false } = {},
  ) {
    const id = 'music-' + scoreJobs.length;
    scoreJobs.push({ id, abc, wide, mini, entry, label, playable });
    return (
      '<figure class="score-frame ' +
      (wide ? 'wide ' : '') +
      (mini ? 'mini ' : '') +
      (entry ? 'entry-score' : '') +
      '">' +
      (caption
        ? '<figcaption>' +
          esc(caption) +
          (!playable && (wide || zoom) ? action('Enlarge score', 'enlarge', 'text-button') : '') +
          '</figcaption>'
        : '') +
      '<div id="' +
      id +
      '" class="score-mount" role="img" aria-label="' +
      esc(label) +
      '"></div>' +
      (playable
        ? '<div class="score-toolbar">' + scorePlayButton(id, label, mini) +
          (zoom ? action(mini ? 'Enlarge' : 'Enlarge score', 'enlarge', mini ? 'reference-zoom' : 'text-button',
            'aria-label="Enlarge score. ' + esc(label) + '"') : '') + '</div>'
        : '') +
      '</figure>'
    );
  }
  function engrave() {
    for (const job of scoreJobs) {
      const el = document.getElementById(job.id);
      if (!el) continue;
      const reference = el.closest('.illustrated-reference');
      const width = reference ? 132 : job.wide ? 522 : job.mini ? 175 : 300;
      const tuned = window.ABCJS.renderAbc(el, job.abc, {
        staffwidth: width,
        responsive: 'resize',
        paddingtop: 8,
        paddingbottom: 8,
        paddingleft: 8,
        paddingright: 8,
        add_classes: true,
        stretchlast: job.wide ? 1 : 0,
        oneSvgPerLine: false,
        selectionColor: 'currentColor',
        foregroundColor: '#222d28',
        format: {
          titlefont: 'serif 14',
          vocalfont: 'serif 13',
          annotationfont: 'serif 12',
          ...(reference ? { stretchlast: 1 } : {}),
        },
      });
      const svg = el.querySelector('svg');
      if (svg) {
        svg.setAttribute('aria-hidden', 'true');
        svg.setAttribute('focusable', 'false');
        if (reference) drawMissingBreveRest(svg);
        if (job.playable && tuned[0]) {
          job.mount = el;
          job.tune = tuned[0];
          for (const { absEl, svgEl } of job.tune.getSelectableArray()) {
            const element = absEl.abcelem;
            if (element?.el_type === 'note') svgEl.dataset.scoreChar = element.startChar;
          }
        }
      }
      if (!tuned.length) el.textContent = 'The score could not be displayed.';
    }
  }
  // ABCJS 6.7.3 parses a breve rest but has no glyph for it. A breve rest fills one staff space.
  function drawMissingBreveRest(svg) {
    const missing = svg.querySelector('.abcjs-rest.abcjs-d2 .abcjs-debug-msg');
    if (!missing) return;
    const lines = svg.querySelectorAll('.abcjs-staff > path');
    const fourthLine = lines[1].getBBox();
    const thirdLine = lines[2].getBBox();
    const top = fourthLine.y + fourthLine.height / 2;
    const space = thirdLine.y + thirdLine.height / 2 - top;
    const rest = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
    rest.setAttribute('x', missing.getAttribute('x'));
    rest.setAttribute('y', top);
    rest.setAttribute('width', space * 0.6);
    rest.setAttribute('height', space);
    missing.replaceWith(rest);
  }
  function parseEntry(val) {
    const m = String(val || '').match(/^([A-G])(𝄫|♭|♯|𝄪)?([0-8])$/u);
    return m ? { letter: m[1], sign: m[2] || '', oct: m[3] } : null;
  }
  const signMap = { '𝄫': -2, '♭': -1, '': 0, '♯': 1, '𝄪': 2 };
  const hasStaff = (q) => Boolean(T.staffInput?.supports(q));
  let staffController = null;
  function entryAbc(n, q) {
    return n
      ? T.stave([T.pitch(T.letters.indexOf(n.letter), signMap[n.sign], Number(n.oct))], {
          clef: q.entryClef || 'treble',
        })
      : T.score('z4 |]', { clef: q.entryClef || 'treble' });
  }
  function mountAnswerStaff() {
    staffController = null;
    const root = document.getElementById('staff-editor');
    if (!root) return;
    const q = byId.get(root.dataset.question);
    if (!hasStaff(q)) return;
    try {
      staffController = T.staffInput.mount(root, {
        question: q,
        value: root.dataset.value,
        locked: root.dataset.locked === 'true',
        onChange(value) {
          const input = document.getElementById('staff-answer');
          if (!input || input.dataset.question !== q.id) return false;
          input.value = value;
          return updateAnswer(input);
        },
      });
    } catch {
      scoreJobs = [];
      root.innerHTML =
        '<p>Use the note controls below to enter your answer.</p>' + music(q.abc, { label: 'Given note' });
      root.closest('.note-entry').querySelector('.staff-fallback').open = true;
      engrave();
    }
  }
  function staffDiagnosis(q, value) {
    const diagnosis = T.staffInput?.diagnose(q, value);
    if (!diagnosis) return '';
    const labels = {
      correct: 'Both distances agree',
      enharmonic: 'Check the spelling',
      octave: 'Check the octave',
      accidental: 'Check the accidental',
      letter: 'Count the letters',
      unanswered: 'Build the note in two stages',
    };
    return (
      '<p class="staff-diagnosis" data-kind="' +
      diagnosis.kind +
      '"><strong>' +
      esc(labels[diagnosis.kind]) +
      '</strong>' +
      esc(diagnosis.message) +
      '</p>'
    );
  }
  function options(values, current, first) {
    return (
      (first ? '<option value="" ' + (!current ? 'selected' : '') + '>' + first + '</option>' : '') +
      values
        .map(
          ([v, t]) =>
            '<option value="' +
            esc(v) +
            '" ' +
            (v === current ? 'selected' : '') +
            '>' +
            esc(t) +
            '</option>',
        )
        .join('')
    );
  }
  function answerForm(q, value, locked = false) {
    const disabled = locked ? ' disabled' : '';
    if (q.kind === 'number')
      return (
        '<label class="field-label" for="numeric-answer">Your answer</label><input class="number-input" id="numeric-answer" type="text" pattern="[0-9]*" inputmode="numeric" autocomplete="off" placeholder="Enter a number" value="' +
        esc(value) +
        '"' +
        disabled +
        '>'
      );
    if (q.kind === 'note') {
      const n = parseEntry(value),
        noteDraft = n || { letter: '', sign: '', oct: '4' };
      const named =
        '<div class="note-entry"><div class="note-controls"><label>Note<select id="entry-letter"' +
        disabled +
        '>' +
        options(
          [...T.letters].map((l) => [l, l]),
          noteDraft.letter,
          'Choose',
        ) +
        '</select></label><label>Accidental<select id="entry-sign"' +
        disabled +
        '>' +
        options(
          [
            ['', 'Natural'],
            ['♭', 'Flat ♭'],
            ['♯', 'Sharp ♯'],
            ['𝄫', 'Double flat'],
            ['𝄪', 'Double sharp'],
          ],
          noteDraft.sign,
        ) +
        '</select></label><label>Octave<select id="entry-oct"' +
        disabled +
        '>' +
        options(
          ['1', '2', '3', '4', '5', '6', '7'].map((o) => [o, o]),
          noteDraft.oct,
        ) +
        '</select></label></div><div id="entry-preview">' +
        (n
          ? music(entryAbc(n, q), { mini: true, entry: true, label: 'Your entered note ' + value })
          : '<small>Choose a note to see it on the stave. Middle C is C4.</small>') +
        '</div></div>';
      return hasStaff(q)
        ? '<div class="note-entry staff-note-entry"><div id="staff-editor" data-question="' +
            esc(q.id) +
            '" data-value="' +
            esc(value) +
            '" data-locked="' +
            Boolean(locked) +
            '"></div>' +
            '<input type="hidden" id="staff-answer" data-question="' +
            esc(q.id) +
            '" value="' +
            esc(value) +
            '">' +
            '<details class="staff-fallback"><summary>Enter a note by name</summary>' +
            named +
            '</details></div>'
        : named;
    }
    const values = Array.isArray(value) ? value : [value];
    return (
      '<fieldset class="choices ' +
      (q.examples ? 'visual-choices' : '') +
      '"><legend class="sr-only">' +
      (q.kind === 'multi' ? 'Select ' + q.answer.length + ' answers' : 'Choose one answer') +
      '</legend>' +
      q.options
        .map((v, i) => {
          const selected = values.includes(v),
            target = Array.isArray(q.answer) ? q.answer.includes(v) : q.answer === v;
          const status = locked ? (target ? 'is-right' : selected ? 'is-wrong' : '') : '';
          return (
            '<label class="option ' +
            (selected ? 'chosen ' : '') +
            status +
            '"><input type="' +
            (q.kind === 'multi' ? 'checkbox' : 'radio') +
            '" name="answer" value="' +
            esc(v) +
            '" ' +
            (selected ? 'checked' : '') +
            disabled +
            '><span class="choice-indicator" aria-hidden="true">' +
            (locked && target
              ? icon('check', 14)
              : locked && selected
                ? icon('close', 14)
                : q.kind === 'multi'
                  ? selected
                    ? icon('check', 14)
                    : ''
                  : String.fromCharCode(65 + i)) +
            '</span><span class="option-content">' +
            esc(v) +
            (q.examples ? music(q.examples[v], { mini: true, label: v + ' musical notation' }) : '') +
            '</span></label>'
          );
        })
        .join('') +
      '</fieldset>'
    );
  }
  function feedback(q, value) {
    const ok = correct(q, value);
    return (
      '<section class="feedback ' +
      (ok ? 'good' : 'bad') +
      '" role="status"><span class="feedback-icon">' +
      icon(ok ? 'check' : 'pencil', 17) +
      '</span><div><strong>' +
      (ok ? 'Correct' : 'Correct answer · ' + esc(answerText(q.answer))) +
      '</strong><p>' +
      esc(q.explanation) +
      '</p>' +
      staffDiagnosis(q, value) +
      '</div></section>'
    );
  }
  function sameDrill(s, skill, source) {
    const first = drillQuestion(s);
    return (
      s?.target === 'skill' &&
      first?.topic === skill.topic &&
      first.family === skill.family &&
      (!source || (s.sourceId === source.id && s.sourceQuestionId === skill.id))
    );
  }
  function skillAction(source, q) {
    const resume = sameDrill(state.skill, q, source);
    const size = resume ? state.skill.ids.length : T.drillCount(T.skillPool(state, q, source));
    if (!size)
      return (
        '<p class="skill-note">The other examples of ' +
        esc(q.family.toLowerCase()) +
        ' are in this test or an open session.</p>' +
        lessonLink(q.topic, q.family)
      );
    return (
      '<div class="skill-action"><div><strong>' +
      esc(q.family) +
      '</strong><span>' +
      questionCount(size) +
      '</span></div>' +
      '<div class="skill-action-links">' +
      action(
        resume ? 'Resume skill drill' : 'Practise this skill',
        'start-skill',
        'btn outline small',
        'data-source="' + esc(source.id) + '" data-question="' + esc(q.id) + '"',
      ) +
      lessonLink(q.topic, q.family) +
      '</div></div>'
    );
  }
  function drillReturn(s) {
    if (s.sourceId) {
      if (state.practice?.id === s.sourceId)
        return { href: '#run/practice', label: 'Return to original quiz' };
      if (lookupAttempt(s.sourceId) || summaries.has(s.sourceId))
        return {
          href: itemUrl({ id: s.sourceId }, s.sourceQuestionId),
          label: 'Return to original question',
        };
      readSummaries();
    }
    return { href: skillsUrl(drillQuestion(s).topic), label: 'View skill progress' };
  }
  function sequence(s) {
    const i = s.index,
      q = byId.get(s.ids[i]),
      t = topicOf(q.topic),
      isExam = s.mode === 'exam',
      value = s.answers[q.id],
      checked = !isExam && s.checked[q.id],
      ready = answered(q, value);
    const total = s.ids.length,
      label = s.target === 'skill' ? drillQuestion(s).family : nameOf(s.target);
    const line1 = isExam
      ? '<span class="timer">' +
        icon('clock', 17) +
        '<span id="clock">' +
        timeText(s.deadline - Date.now()) +
        '</span></span>'
      : '<a class="text-link" href="' +
        (s.target === 'skill' ? drillReturn(s).href : s.target === 'daily' ? '#daily' : '#practice') +
        '">Save &amp; leave</a>';
    const top =
      '<div class="session-head"><div><span class="overline">' +
      (isExam ? 'Timed paper' : s.target === 'skill' ? 'Skill drill' : 'Practice session') +
      (s.setNumber ? ' · Set ' + count(s.setNumber) : '') +
      '</span><h1>' +
      esc(label) +
      '</h1></div>' +
      line1 +
      '</div>';
    const helper =
      q.kind === 'multi'
        ? 'Select ' + q.answer.length + ' answers.'
        : q.kind === 'number'
          ? 'Enter a whole number.'
          : q.kind === 'note'
            ? hasStaff(q)
              ? 'Place the upper note on the answer staff. Pitch and spelling are marked.'
              : 'Choose a letter, accidental and octave.'
            : 'Choose one answer.';
    const flag = isExam
      ? action(
          icon('flag', 16) + '<span>' + (s.flags[q.id] ? 'Flagged' : 'Flag') + '</span>',
          'flag',
          'flag-btn',
          'aria-pressed="' + Boolean(s.flags[q.id]) + '"',
        )
      : '';
    const topQuestion =
      '<div class="q-meta"><span class="q-topic tone-' +
      t.id +
      '">' +
      icon(t.icon, 17) +
      esc(t.name) +
      '</span><span class="q-position">Question ' +
      (i + 1) +
      ' of ' +
      total +
      '</span>' +
      flag +
      '</div>';
    const visual =
      q.abc && !hasStaff(q)
        ? music(q.abc, {
            wide: q.wide,
            caption: q.caption || '',
            label: q.wide ? 'Score for ' + q.caption : 'Question notation',
          })
        : '';
    let controls;
    if (isExam)
      controls =
        '<div class="actions split">' +
        action('Previous', 'previous', 'btn outline', i === 0 ? 'disabled' : '') +
        (i + 1 < total
          ? action('Next question', 'next-exam', 'btn primary')
          : action('Review exam', 'exam-check', 'btn primary')) +
        '</div>';
    else
      controls = checked
        ? '<div class="actions end">' +
          action(i + 1 === total ? 'See results' : 'Next question', 'next-practice', 'btn primary') +
          '</div>'
        : '<div class="actions split">' +
          action('Skip &amp; show answer', 'reveal', 'text-button') +
          action('Check answer', 'check', 'btn primary', 'id="check-answer" ' + (!ready ? 'disabled' : '')) +
          '</div>';
    const section =
      '<article class="question-panel">' +
      topQuestion +
      '<h2 id="question-title" tabindex="-1">' +
      esc(q.prompt) +
      '</h2>' +
      (helper ? '<p class="answer-hint">' + esc(helper) + '</p>' : '') +
      visual +
      answerForm(q, value, checked) +
      (checked ? feedback(q, value) : '') +
      (checked && s.target !== 'skill' ? skillAction(s, q) : '') +
      controls +
      '</article>';
    const aside = isExam
      ? examNav(s, q)
      : '<aside class="panel session-side"><span class="overline">Session progress</span><div class="session-counter">' +
        Object.keys(s.checked).length +
        ' <small>/ ' +
        total +
        '</small></div><div class="track"><i style="width:' +
        (Object.keys(s.checked).length * 100) / total +
        '%"></i></div><p>Check each answer to see its explanation.</p>' +
        '</aside>';
    return top + '<div class="exam-layout">' + section + aside + '</div>';
  }
  function questionGrid(s, list) {
    return (
      '<div class="question-grid">' +
      list
        .map((id) => {
          const i = s.ids.indexOf(id),
            q = byId.get(id),
            has = answered(q, s.answers[id]),
            flag = s.flags[id];
          return (
            '<button class="grid-number ' +
            (has ? 'is-answered ' : '') +
            (i === s.index ? 'current ' : '') +
            '" data-act="jump" data-index="' +
            i +
            '" aria-label="Question ' +
            (i + 1) +
            (has ? ', answered' : ', unanswered') +
            (flag ? ', flagged' : '') +
            '" ' +
            (i === s.index ? 'aria-current="step"' : '') +
            '>' +
            (i + 1) +
            (flag ? '<i aria-hidden="true"></i>' : '') +
            '</button>'
          );
        })
        .join('') +
      '</div>'
    );
  }
  function examNav(s, q) {
    const ids = s.ids.filter((id) => byId.get(id).topic === q.topic);
    return (
      '<aside class="panel exam-side"><h3>Question navigator</h3><label class="field-label" for="section-jump">Section</label><select id="section-jump">' +
      topics
        .map(
          (t, i) =>
            '<option value="' +
            t.id +
            '" ' +
            (t.id === q.topic ? 'selected' : '') +
            '>' +
            (i + 1) +
            '. ' +
            t.name +
            '</option>',
        )
        .join('') +
      '</select><div id="current-grid">' +
      questionGrid(s, ids) +
      '</div><div class="grid-key"><span><i></i>Answered</span><span><i></i>Flagged</span></div>' +
      action('Review all questions', 'exam-check', 'btn outline') +
      '<a class="text-link" href="#mock">Save &amp; leave</a></aside>'
    );
  }
  function examCheck() {
    const s = state.exam;
    if (!s) return mockSetup();
    const n = s.ids.filter((id) => answered(byId.get(id), s.answers[id])).length,
      flags = s.ids.filter((id) => s.flags[id]).length;
    return (
      '<div class="session-head"><div><span class="overline">Mock exam</span><h1>Review your paper</h1></div><span class="timer">' +
      icon('clock', 17) +
      '<span id="clock">' +
      timeText(s.deadline - Date.now()) +
      '</span></span></div><div class="review-summary"><span><strong>' +
      n +
      '</strong> answered</span><span><strong>' +
      (75 - n) +
      '</strong> unanswered</span><span><strong>' +
      flags +
      '</strong> flagged</span>' +
      action('Submit exam', 'submit-exam', 'btn primary') +
      '</div><div class="map-grid">' +
      topics
        .map(
          (t) =>
            '<section class="panel"><h3>' +
            t.name +
            '</h3>' +
            questionGrid(
              s,
              s.ids.filter((id) => byId.get(id).topic === t.id),
            ) +
            '</section>',
        )
        .join('') +
      '</div>'
    );
  }
  const reviewFilters = {
    all: 'All',
    incorrect: 'Incorrect',
    unanswered: 'Unanswered',
    flagged: 'Flagged',
    correct: 'Correct',
  };
  const sheetUrl = (s, filter = 'all', topic = 'all') =>
    '#results/' + encodeURIComponent(s.id) + '/' + filter + '/' + topic;
  const itemUrl = (s, i, filter = 'all', topic = 'all') =>
    '#review/' + encodeURIComponent(s.id) + '/' + i + '/' + filter + '/' + topic;
  function statusBadge(status) {
    return (
      '<span class="outcome ' +
      status +
      '">' +
      icon({ correct: 'check', incorrect: 'close', unanswered: 'page' }[status], 14) +
      reviewFilters[status] +
      '</span>'
    );
  }
  function workedAnswer(q, value, heading, isKey) {
    let example = '';
    if (q.kind === 'note' && parseEntry(value)) {
      example = music(entryAbc(parseEntry(value), q), {
        mini: true,
        entry: true,
        label: heading + ' on the stave, ' + value,
      });
    } else if (q.examples?.[value]) {
      example = music(q.examples[value], { mini: true, label: heading + ', ' + value });
    }
    const partial = !isKey && !answered(q, value) && answerText(value) !== 'Unanswered';
    return (
      '<div class="answer-value ' +
      (isKey ? 'key-value' : '') +
      '"><dt>' +
      heading +
      '</dt><dd>' +
      esc(answerText(value)) +
      (partial ? ' (incomplete)' : '') +
      example +
      '</dd></div>'
    );
  }
  function reviewChoices(q, value) {
    if (!q.options.length) return '';
    const selected = [value].flat(),
      key = [q.answer].flat();
    const rows = q.options.map((option, i) => {
      const tags = [
        key.includes(option) ? 'Correct choice' : '',
        selected.includes(option) ? 'Your choice' : '',
      ].filter(Boolean);
      return (
        '<li><span class="choice-letter">' +
        String.fromCharCode(65 + i) +
        '</span><div><strong>' +
        esc(option) +
        '</strong>' +
        (tags.length ? '<small>' + tags.join(' · ') + '</small>' : '') +
        (q.examples?.[option] ? music(q.examples[option], { mini: true, label: option + ' notation' }) : '') +
        '</div></li>'
      );
    });
    return (
      '<details class="review-options"><summary>See all answer choices</summary><ul>' +
      rows.join('') +
      '</ul></details>'
    );
  }
  function reviewDetail(s, requested, filter, subject) {
    const indices = T.reviewIndices(s, filter, subject),
      index = indices.includes(requested) ? requested : indices[0];
    const listLink = sheetUrl(s, filter, subject);
    if (index === undefined) return resultPage(s, filter, subject);
    const q = byId.get(s.ids[index]),
      t = topicOf(q.topic),
      value = s.answers[q.id],
      status = T.outcome(q, value),
      position = indices.indexOf(index);
    const linkTo = (i) => itemUrl(s, i, filter, subject);
    const visual = q.abc
      ? music(q.abc, { caption: q.caption || '', wide: q.wide, label: q.caption || 'Question notation' })
      : '';
    const nav =
      '<div class="actions split">' +
      (position > 0
        ? '<a class="btn outline" href="' + linkTo(indices[position - 1]) + '">Previous question</a>'
        : '<a class="btn outline" data-sheet-filter href="' + listLink + '">Answer sheet</a>') +
      (position + 1 < indices.length
        ? '<a class="btn primary" href="' + linkTo(indices[position + 1]) + '">Next question</a>'
        : '<a class="btn primary" data-sheet-filter href="' + listLink + '">Back to answer sheet</a>') +
      '</div>';
    return (
      '<div class="session-head"><div><span class="overline">' +
      esc(sessionName(s)) +
      '</span><h1>Answer review</h1></div><a class="text-link" href="' +
      listLink +
      '">Back to results</a></div>' +
      '<div class="exam-layout"><article class="question-panel"><div class="q-meta"><span class="q-topic tone-' +
      t.id +
      '">' +
      icon(t.icon, 17) +
      esc(t.name) +
      '</span><span class="q-position">Question ' +
      (index + 1) +
      ' of ' +
      s.ids.length +
      '</span>' +
      statusBadge(status) +
      (s.flags?.[q.id] ? '<span class="review-flag">' + icon('flag', 14) + ' Flagged</span>' : '') +
      '</div>' +
      '<h2 id="question-title">' +
      esc(q.prompt) +
      '</h2>' +
      visual +
      '<dl class="answer-compare">' +
      workedAnswer(q, value, 'Your answer', false) +
      workedAnswer(q, q.answer, 'Correct answer', true) +
      '</dl>' +
      '<div class="worked-why"><h3>Why this answer works</h3><p>' +
      esc(q.explanation) +
      '</p>' +
      staffDiagnosis(q, value) +
      '</div>' +
      skillAction(s, q) +
      '<a class="text-link skill-link" href="#guide/' +
      t.id +
      '">' +
      icon('book', 16) +
      ' Study guide · ' +
      esc(t.name) +
      '</a>' +
      reviewChoices(q, value) +
      nav +
      '</article>' +
      '<aside class="panel review-side"><h3>Review questions</h3><p>' +
      esc(reviewFilters[filter]) +
      (subject !== 'all' ? ' · ' + esc(topicOf(subject).name) : '') +
      ' · ' +
      (position + 1) +
      ' of ' +
      indices.length +
      '</p><label class="field-label" for="review-jump">Jump to a question</label><select id="review-jump">' +
      indices
        .map(
          (i) =>
            '<option value="' +
            linkTo(i) +
            '" ' +
            (i === index ? 'selected' : '') +
            '>Q' +
            (i + 1) +
            ' · ' +
            esc(byId.get(s.ids[i]).family) +
            '</option>',
        )
        .join('') +
      '</select><a class="text-link" data-sheet-filter href="' +
      listLink +
      '">Open answer sheet</a></aside></div>'
    );
  }
  function answerSheet(s, filter, subject) {
    const indices = T.reviewIndices(s, filter, subject),
      included = topics.filter((t) => s.ids.some((id) => byId.get(id).topic === t.id));
    const filters = Object.entries(reviewFilters)
      .filter(([f]) => f !== 'flagged' || s.mode === 'exam' || Object.values(s.flags || {}).some(Boolean))
      .map(
        ([f, label]) =>
          '<a data-sheet-filter href="' +
          sheetUrl(s, f, subject) +
          '" ' +
          (f === filter ? 'aria-current="true"' : '') +
          '>' +
          label +
          ' <span>' +
          T.reviewIndices(s, f, subject).length +
          '</span></a>',
      )
      .join('');
    const rows = indices
      .map((i) => {
        const id = s.ids[i],
          q = byId.get(id);
        return (
          '<a class="answer-row" href="' +
          itemUrl(s, i, filter, subject) +
          '"><span class="q-number">Q' +
          (i + 1) +
          '</span><span class="row-body"><small>' +
          esc(topicOf(q.topic).name) +
          ' · ' +
          esc(q.family) +
          '</small><strong>' +
          esc(q.prompt) +
          '</strong></span><span class="row-status">' +
          (s.flags?.[id]
            ? '<span class="review-flag" aria-label="Flagged">' + icon('flag', 14) + '</span>'
            : '') +
          statusBadge(T.outcome(q, s.answers[id])) +
          '</span></a>'
        );
      })
      .join('');
    return (
      '<section class="panel answer-sheet"><div class="sheet-head"><div><h2 id="answer-sheet-title" tabindex="-1">Answer sheet</h2><p>Open a question to compare answers and read the explanation.</p></div>' +
      '<label>Topic<select id="review-topic">' +
      [['all', 'All topics'], ...included.map((t) => [t.id, t.name])]
        .map(
          ([id, n]) =>
            '<option value="' +
            sheetUrl(s, filter, id) +
            '" ' +
            (id === subject ? 'selected' : '') +
            '>' +
            esc(n) +
            '</option>',
        )
        .join('') +
      '</select></label></div>' +
      '<nav class="review-filters" aria-label="Filter answers">' +
      filters +
      '</nav>' +
      (rows ||
        '<p class="empty-review">No questions match this view. <a data-sheet-filter href="' +
          sheetUrl(s) +
          '">Show all questions</a></p>') +
      '</section>'
    );
  }
  function resultPage(s, filter = 'all', subject = 'all') {
    const exam = s.mode === 'exam',
      elapsed = Math.max(0, Math.round((s.ended - s.started) / 60000)),
      missed = s.ids.length - s.score;
    const origin = s.target === 'skill' ? drillReturn(s) : null;
    const sections = topics
      .map((t) => {
        const qs = T.reviewIndices(s, 'all', t.id);
        if (!qs.length) return '';
        const right = T.reviewIndices(s, 'correct', t.id).length;
        return (
          '<div class="topic-stat"><div><a data-sheet-filter href="' +
          sheetUrl(s, 'all', t.id) +
          '">' +
          t.name +
          '</a><strong>' +
          right +
          ' / ' +
          qs.length +
          '</strong></div><div class="track"><i style="width:' +
          (100 * right) / qs.length +
          '%"></i></div></div>'
        );
      })
      .join('');
    return (
      title(
        exam
          ? 'Mock exam result'
          : s.target === 'daily'
            ? 'Daily review result'
            : origin
              ? 'Skill drill result'
              : 'Quiz results',
        esc(sessionName(s)) + ' · ' + date(s.ended),
      ) +
      '<div class="two-col"><section class="panel result-hero"><span class="mock-icon">' +
      icon('award', 28) +
      '</span><h2>Your score</h2><div class="big-score">' +
      s.score +
      ' <small>/ ' +
      s.ids.length +
      '</small></div>' +
      '<p><strong>' +
      (exam ? T.band(s.score) : pct(s.score, s.ids.length) + ' accuracy') +
      '</strong> · ' +
      (exam ? elapsed + ' min' : missed + ' to revisit') +
      '</p>' +
      '<div class="result-buttons"><a class="btn primary" href="' +
      itemUrl(s, 0) +
      '">Review answers</a>' +
      (exam ? '<a class="btn outline" href="#mock-progress/all">Mock exam progress</a>' : '') +
      (origin && s.sourceId
        ? '<a class="btn outline" href="' + origin.href + '">' + origin.label + '</a>'
        : '') +
      (missed
        ? action(
            'Retry ' + missed + ' missed ' + (missed === 1 ? 'question' : 'questions'),
            'retry-result',
            'btn outline',
            'data-id="' + esc(s.id) + '"',
          )
        : '') +
      '</div>' +
      (missed && s.target !== 'daily'
        ? '<p class="result-review"><a class="text-link" href="#daily">View review schedule</a></p>'
        : '') +
      '</section>' +
      '<section class="panel"><h2>Section breakdown</h2>' +
      sections +
      '</section></div>' +
      answerSheet(s, filter, subject) +
      '<div class="actions end"><a class="btn outline" href="#progress">My progress</a>' +
      (s.setNumber
        ? '<a class="btn outline" href="#sets/' +
          (exam ? 'exam' : 'mixed') +
          '/' +
          s.setNumber +
          '">Repeat this set</a>'
        : '') +
      (s.target === 'daily'
        ? '<a class="btn primary" href="#daily">Back to daily review</a>'
        : origin
          ? '<a class="btn primary" href="' + skillsUrl(drillQuestion(s).topic) + '">Skill progress</a>'
          : '<a class="btn primary" href="#sets/' + (exam ? 'exam' : 'mixed') + '">Choose another set</a>') +
      '</div>'
    );
  }
  function expire() {
    if (state.exam && Date.now() >= state.exam.deadline) {
      const ended = finishSession('exam');
      announce('Time is up. Your mock exam has been marked.');
      const r = route();
      if ((r[0] === 'run' && r[1] === 'exam') || r[0] === 'exam-check' || r[0] === 'mock') {
        if (dialog.open) dialog.close();
        jump('results/' + ended.id);
        return true;
      }
    }
    return false;
  }
  function render() {
    if (expire()) return;
    stopScore();
    if (dialog.open && dialog.dataset.score) dialog.close();
    const r = route(),
      name = r[0],
      mode = r[1],
      s = lookupAttempt(r[1]);
    if (name !== 'note-reading' && lastRoute.startsWith('#note-reading')) T.noteReadingView.unmount();
    scoreJobs = [];
    let html, active;
    if (name === 'mock') {
      html = mockSetup();
      active = 'mock';
    } else if (name === 'mock-progress') {
      html = mockProgressPage(r[1] === 'all');
      active = 'progress';
    } else if (name === 'papers') {
      html = papersPage();
      active = 'progress';
    } else if (name === 'daily') {
      html = dailyPage();
      active = 'practice';
    } else if (name === 'sets') {
      html = setsPage(mode === 'exam' ? 'exam' : 'mixed', r[2]);
      active = mode === 'exam' ? 'mock' : 'practice';
    } else if (name === 'skills') {
      html = skillsPage(r[1], r[2]);
      active = 'progress';
    } else if (name === 'plan') {
      html = revisionPage();
      active = 'progress';
    } else if (name === 'lab') {
      html = labPage(r[1], r[2]);
      active = 'guide';
    } else if (name === 'note-reading') {
      html = noteReadingPage(mode);
      active = 'guide';
    } else if (name === 'flashcards') {
      html = flashcardsPage(r[1], r[2]);
      active = 'guide';
    } else if (name === 'cards') {
      html = cardSessionPage();
      active = 'guide';
    } else if (name === 'learn') {
      html = lessonPage(r[1]);
      active = 'guide';
    } else if (name === 'search') {
      html = courseSearchPage(r[1]);
      active = 'guide';
    } else if (name === 'bookmarks') {
      html = bookmarksPage();
      active = 'guide';
    } else if (name === 'guide') {
      html = guidePage(r[1]);
      active = 'guide';
    } else if (name === 'progress') {
      html = progressPage(r[1]);
      active = 'progress';
    } else if (name === 'run' && sessionSlots.includes(mode) && state[mode]) {
      html = sequence(state[mode]);
      active = mode === 'exam' ? 'mock' : 'practice';
    } else if (name === 'exam-check' && state.exam) {
      html = examCheck();
      active = 'mock';
    } else if ((name === 'results' || name === 'review') && r[1]) {
      active = 'progress';
      if (s) {
        const pos = name === 'results' ? 2 : 3;
        const filter = Object.hasOwn(reviewFilters, r[pos]) ? r[pos] : 'all';
        const subject = topicOf(r[pos + 1]) ? r[pos + 1] : 'all';
        html =
          name === 'results'
            ? resultPage(s, filter, subject)
            : reviewDetail(s, byId.has(r[2]) ? s.ids.indexOf(r[2]) : Number(r[2]) || 0, filter, subject);
      } else {
        fetchDetail(r[1]);
        const waiting = profile.user && ['syncing', 'pending'].includes(cloud.view.phase);
        const missing = detailMissing && !waiting;
        html =
          title(
            missing ? 'Result unavailable' : 'Opening your result',
            missing
              ? profile.user
                ? 'This attempt could not be found in your account.'
                : 'This attempt could not be found in this browser.'
              : waiting && cloud.view.phase === 'pending'
                ? 'Reconnect to check your account for this result.'
                : 'Reading your saved answers…',
          ) + '<a class="btn outline" href="#progress">My progress</a>';
      }
    } else {
      html = home();
      active = 'practice';
    }
    main.innerHTML =
      (!storageAvailable
        ? '<p class="storage-notice">Browser storage is unavailable. Keep this tab open to retain your work.</p>'
        : '') + html;
    document.querySelectorAll('[data-nav]').forEach((a) => {
      if (a.dataset.nav === active) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    });
    document.title = (main.querySelector('h1')?.textContent || 'Practice room') + ' · Cadence';
    engrave();
    if (name === 'note-reading') {
      const exercise = document.getElementById('note-reading');
      T.noteReadingView.mount(exercise, exercise.dataset.clef);
    }
    mountAnswerStaff();
    if (name === 'lab') frameLabKeys(false);
    const entering = location.hash !== lastRoute;
    if (entering || focusAfter) {
      const guideTarget = name === 'guide' && topicOf(r[1]) ? '#guide-topic-' + r[1] : null;
      const lessonTarget =
        name === 'learn' && /^section-\d+(-row-\d+)?$/.test(r[2]) && document.getElementById(r[2])
          ? '#' + r[2]
          : null;
      const target = focusAfter || guideTarget || lessonTarget;
      const el = target ? document.querySelector(target) : main;
      el?.focus({ preventScroll: true });
      if (target === '#answer-sheet-title' || target === '#paper-history' || guideTarget || lessonTarget)
        el?.scrollIntoView({ block: 'start', inline: 'start' });
      else if (!target?.startsWith('#lab-')) window.scrollTo(0, 0);
      lastRoute = location.hash;
      focusAfter = null;
    }
    if (entering && name === 'learn' && T.course.lessons.some((l) => l.id === r[1])) saveStudy(r[1], 'open');
  }
  function questionChanged() {
    focusAfter = '#question-title';
    render();
  }
  function confirmDialog(heading, detail, label, fn) {
    confirmAction = fn;
    dialog.innerHTML =
      '<h2 id="dialog-title">' +
      esc(heading) +
      '</h2><p>' +
      esc(detail) +
      '</p><div class="actions end">' +
      action('Go back', 'cancel', 'btn outline', 'autofocus') +
      action(esc(label), 'confirm', 'btn primary') +
      '</div>';
    dialog.showModal();
  }
  function startPractice(target, selection = {}) {
    if (!['mixed', 'missed', 'corrections', 'daily', 'skill', ...topics.map((t) => t.id)].includes(target))
      return;
    const isDrill = target === 'skill',
      slot = isDrill ? 'skill' : 'practice';
    const s = state[slot];
    if (isDrill && !T.skills.get(selection.skill?.topic)?.has(selection.skill.family)) return;
    if (
      s?.target === target &&
      (selection.setNumber === undefined || selection.setNumber === s.setNumber) &&
      (!selection.source || selection.source.id === s.sourceId) &&
      (!isDrill || sameDrill(s, selection.skill, selection.source))
    ) {
      jump('run/' + slot);
      return;
    }
    function reportEmptyDrill() {
      const msg = 'The available examples of this skill are in this test or an open session.';
      const note = main.querySelector(
        '.guide-skill[data-skill-topic="' + selection.skill.topic + '"] .skill-note',
      );
      if (note) note.textContent = msg;
      else {
        render();
        announce(msg);
      }
    }
    if (isDrill && !T.skillPool(state, selection.skill, selection.source).length) {
      reportEmptyDrill();
      return;
    }
    const create = () => {
      if ((state[slot]?.id || null) !== (s?.id || null)) {
        render();
        return;
      }
      if (target === 'mixed' && selection.setNumber === undefined)
        selection.setNumber = T.numbered.nextSet(state, 'mixed') || 1;
      if (target === 'daily') selection.schedule = dailySchedule;
      const next = T.makeSession(state, 'practice', target, selection);
      if (!next.ids.length) {
        if (target === 'daily') {
          announce('Your daily review is up to date.');
          paintDaily();
        }
        if (isDrill) reportEmptyDrill();
        return;
      }
      if (next.setNumber) T.numbered.recordStart(state, 'mixed', next.setNumber);
      state[slot] = next;
      save();
      jump('run/' + slot);
    };
    if (s) {
      confirmDialog(
        isDrill ? 'Start a different skill drill?' : 'Start a different quiz?',
        isDrill
          ? 'This will replace your unfinished drill on ' + drillQuestion(s).family.toLowerCase() + '.'
          : 'Your unfinished ' +
              sessionName(s).toLowerCase() +
              ' quiz will be replaced. Completed results are saved.',
        isDrill ? 'Start new drill' : 'Start new quiz',
        create,
      );
    } else create();
  }
  async function startDaily() {
    if (state.practice?.target === 'daily') return startPractice('daily');
    if (dailyStarting) return;
    const here = location.hash;
    dailyStarting = true;
    try {
      await refreshHistory();
      if (location.hash !== here || dialog.open) return;
      if (state.practice?.target === 'daily' || (dailySchedule && T.daily.plan(dailySchedule).dueCount))
        startPractice('daily');
      else announce('Your daily review is up to date.');
    } finally {
      dailyStarting = false;
    }
  }
  function startExam(number) {
    const active = state.exam;
    if (active && (number === undefined || active.setNumber === number)) {
      jump('run/exam');
      return;
    }
    const create = () => {
      // A confirmation may have been left open while another tab changed the exam.
      if ((state.exam?.id || null) !== (active?.id || null)) {
        render();
        return;
      }
      if (active) finishSession('exam');
      state.exam = T.makeSession(state, 'exam', 'exam', number === undefined ? {} : { setNumber: number });
      if (number !== undefined) T.numbered.recordStart(state, 'exam', number);
      save();
      jump('run/exam');
    };
    if (active)
      confirmDialog(
        'Finish your current mock?',
        'Your current paper will be marked with the answers entered so far and saved to My progress. Then Set ' +
          count(number) +
          ' will start.',
        'Finish and start paper',
        create,
      );
    else create();
  }
  function updateAnswer(el) {
    const [page, mode] = route();
    if (page !== 'run' || !sessionSlots.includes(mode)) return false;
    const displayed = state[mode];
    if (!displayed) return false;
    const displayedId = displayed.ids[displayed.index];
    reload();
    if (expire()) return false;
    const s = state[mode];
    if (!s || s.id !== displayed.id || s.ids[s.index] !== displayedId) {
      render();
      return false;
    }
    const q = byId.get(displayedId);
    if (s.mode === 'practice' && s.checked[q.id]) return false;
    let value;
    if (el.id === 'numeric-answer') value = el.value.trim();
    else if (el.id === 'staff-answer' || el.id.startsWith('entry-')) {
      if (el.id === 'staff-answer') {
        if (!hasStaff(q) || el.dataset.question !== q.id) return false;
        const n = parseEntry(el.value);
        document.getElementById('entry-letter').value = n?.letter || '';
        document.getElementById('entry-sign').value = n?.sign || '';
        document.getElementById('entry-oct').value = n?.oct || '4';
      }
      const l = document.getElementById('entry-letter').value,
        sign = document.getElementById('entry-sign').value,
        oct = document.getElementById('entry-oct').value;
      value = l ? l + sign + oct : '';
      const staffAnswer = document.getElementById('staff-answer');
      if (staffAnswer?.dataset.question === q.id) staffAnswer.value = value;
      const preview = document.getElementById('entry-preview');
      scoreJobs = [];
      preview.innerHTML = value
        ? music(entryAbc(parseEntry(value), q), {
            mini: true,
            entry: true,
            label: 'Your entered note ' + value,
          })
        : '<small>Choose a note to see it on the stave. Middle C is C4.</small>';
      // The entry preview has its own mount, separate from the question’s printed example.
      if (value) {
        const job = scoreJobs[0];
        job.id = 'live-entry-note';
        preview.querySelector('.score-mount').id = job.id;
        engrave();
      }
      staffController?.setValue(value, signMap[sign]);
    } else if (el.name === 'answer') {
      if (q.kind === 'multi') {
        const checked = [...main.querySelectorAll('input[name="answer"]:checked')];
        if (checked.length > q.answer.length) {
          el.checked = false;
          announce('Choose up to ' + q.answer.length + ' answers.');
          return;
        }
        value = checked.map((n) => n.value);
      } else value = el.value;
      main.querySelectorAll('.option').forEach((node) => {
        const input = node.querySelector('input');
        node.classList.toggle('chosen', input.checked);
        if (q.kind === 'multi')
          node.querySelector('.choice-indicator').innerHTML = input.checked ? icon('check', 14) : '';
      });
    } else return;
    s.answers[q.id] = value;
    save();
    const check = document.getElementById('check-answer');
    if (check) check.disabled = !answered(q, value);
    const grid = document.getElementById('current-grid');
    if (grid)
      grid.innerHTML = questionGrid(
        s,
        s.ids.filter((id) => byId.get(id).topic === q.topic),
      );
    return true;
  }
  document.addEventListener('input', (e) => {
    if (e.target.id === 'course-query' && route()[0] === 'search') {
      const query = e.target.value;
      history.replaceState(null, '', courseSearchUrl(query));
      lastRoute = location.hash;
      document.getElementById('course-search-results').innerHTML = courseSearchResults(query);
      return;
    }
    if (e.target.id === 'set-number' && e.target.hasAttribute('aria-invalid')) {
      e.target.removeAttribute('aria-invalid');
      document.getElementById('set-error').textContent = '';
    }
    if (e.target.id === 'numeric-answer') updateAnswer(e.target);
  });
  document.addEventListener('change', (e) => {
    if (e.target.matches('.score-note-names input')) {
      dialog.querySelector('.zoom-score').classList.toggle('hide-note-names', !e.target.checked);
      return;
    }
    if (e.target.matches('.score-speed select')) {
      if (activeScore && dialog.dataset.score === activeScore.job.id) {
        stopScore();
        toggleScore(dialog.querySelector('[data-act="play-score"]'));
      }
      return;
    }
    if (e.target.closest('#lab-controls')) {
      updateLab(e.target.id);
      return;
    }
    if (e.target.id === 'flashcard-scope') {
      focusAfter = '#flashcard-scope';
      jump(cardUrl(e.target.value, cardFilter(route()[1], route()[2]).view).slice(1));
      return;
    }
    if (e.target.id === 'skill-progress-topic') {
      const view = Object.hasOwn(skillViews, route()[2]) ? route()[2] : 'all';
      focusAfter = '#skill-progress-topic';
      jump(skillsUrl(e.target.value, view).slice(1));
      return;
    }
    if (e.target.matches('.guide-skill select')) {
      const form = e.target.form;
      selectedSkills.set(form.dataset.skillTopic, e.target.value);
      form.querySelector('.skill-note').textContent = '';
      return;
    }
    if (e.target.id === 'review-topic' || e.target.id === 'review-jump') {
      if (e.target.id === 'review-topic') focusAfter = '#answer-sheet-title';
      jump(e.target.value.slice(1));
      return;
    }
    if (e.target.id === 'section-jump' && state.exam) {
      const target = e.target.value;
      reload();
      if (expire() || !state.exam) return;
      state.exam.index = state.exam.ids.findIndex((id) => byId.get(id).topic === target);
      save();
      questionChanged();
      return;
    }
    if (e.target.name === 'answer' || e.target.id.startsWith('entry-')) updateAnswer(e.target);
  });
  document.addEventListener('submit', (e) => {
    if (e.target.id === 'paper-form') {
      e.preventDefault();
      savePaperResult(e.target);
      return;
    }
    if (e.target.id === 'lab-controls') {
      e.preventDefault();
      updateLab('lab-tempo');
      return;
    }
    if (e.target.id === 'course-search-form') {
      e.preventDefault();
      jump(courseSearchUrl(e.target.elements.query.value).slice(1));
      return;
    }
    if (e.target.matches('form[data-skill-topic]')) {
      e.preventDefault();
      reload();
      if (expire()) return;
      startPractice('skill', {
        skill: { topic: e.target.dataset.skillTopic, family: e.target.elements.skill.value },
      });
      return;
    }
    if (e.target.id !== 'set-form') return;
    e.preventDefault();
    reload();
    if (expire()) return;
    const field = document.getElementById('set-number'),
      n = T.numbered.parseNumber(field.value);
    if (!n) {
      document.getElementById('set-error').textContent =
        'Enter a whole number between 1 and ' + count(T.numbered.limit) + '.';
      field.setAttribute('aria-invalid', 'true');
      field.focus();
      return;
    }
    if (e.target.dataset.type === 'exam') startExam(n);
    else startPractice('mixed', { setNumber: n });
  });
  document.addEventListener('click', (e) => {
    const sheetLink = e.target.closest('a[data-sheet-filter]');
    if (sheetLink) {
      focusAfter = '#answer-sheet-title';
      if (sheetLink.hash === location.hash) {
        e.preventDefault();
        render();
        return;
      }
    }
    const button = e.target.closest('[data-act]');
    if (!button || button.disabled) return;
    const a = button.dataset.act,
      target = button.dataset.target;
    if (a === 'play-score') {
      toggleScore(button);
      return;
    }
    if (a === 'puter-login' && profile.puter && !authBusy) {
      authBusy = true;
      document.querySelectorAll('[data-act="puter-login"]').forEach((el) => { el.disabled = true; });
      window.CadencePuter.signIn().then(() => {
        location.hash = 'progress';
        location.reload();
      }).catch((error) => {
        authBusy = false;
        document.querySelectorAll('[data-act="puter-login"]').forEach((el) => { el.disabled = false; });
        if (error.error === 'auth_window_closed') return;
        const message = error.error === 'popup_blocked'
          ? 'Allow the Puter pop-up for Cadence, then choose Log in / Sign up again.'
          : 'Puter could not finish the login. Check your connection and allow browser storage, then try again.';
        if (dialog.open) dialog.close();
        dialog.innerHTML = '<h2 id="dialog-title">Account access</h2><p>' + message +
          '</p><div class="actions end">' + action('Close', 'cancel', 'btn outline', 'autofocus') + '</div>';
        dialog.showModal();
      });
      return;
    }
    if (a === 'puter-logout' && profile.puter) {
      window.CadencePuter.signOut();
      location.hash = 'progress';
      location.reload();
      return;
    }
    if (a === 'sync-account') {
      cloud.sync();
      return;
    }
    if (a === 'import-progress') {
      cloud.importPrevious();
      return;
    }
    if (a === 'reconnect') {
      location.reload();
      return;
    }
    if (a === 'lab-play' || a === 'lab-key') {
      if (route()[0] === 'lab' && labModel)
        playLab(
          a === 'lab-key'
            ? [{ midis: [Number(button.dataset.midi)], at: 0, duration: 0.7 }]
            : labModel.events,
        );
      return;
    }
    if (a === 'lab-stop') {
      labPlayer.stop();
      return;
    }
    const before = state[route()[1]],
      beforeCards = state.cards;
    reload();
    if (expire()) return;
    if (a === 'paper-remove') {
      removePaperResult(button);
      return;
    }
    if (a === 'cards-start') {
      startCards(button.dataset.scope, button.dataset.view);
      return;
    }
    if (a === 'card-show' || a === 'card-rate') {
      const s = state.cards;
      if (
        route()[0] !== 'cards' ||
        !s ||
        !beforeCards ||
        s.id !== beforeCards.id ||
        s.index !== beforeCards.index
      ) {
        render();
        return;
      }
      const card = T.flashcards.byId.get(s.ids[s.index]);
      if (!card) return;
      if (a === 'card-show') {
        s.shown = true;
        save();
        focusAfter = '#flashcard-answer';
        render();
        return;
      }
      if (!s.shown || !['again', 'remembered'].includes(button.dataset.rating)) return;
      const event = T.flashcards.review(state.study || [], card, button.dataset.rating);
      state.study = T.study.compact(state.study, [event]);
      s.ratings.push(event.rating);
      s.index++;
      s.shown = false;
      save();
      archiveLocalHistory();
      cloud.sync();
      focusAfter = s.index < s.ids.length ? '#flashcard-prompt' : '#main';
      render();
      announce('Rating saved.');
      return;
    }
    if (a === 'study-mark') {
      const lesson = T.course.lessons.find((l) => l.id === button.dataset.lesson);
      if (lesson && ['complete', 'reopen'].includes(target)) {
        saveStudy(lesson.id, target);
        announce(target === 'complete' ? 'Lesson marked as studied.' : 'Lesson marked as unstudied.');
      }
      return;
    }
    if (a === 'bookmark-toggle' || a === 'bookmark-remove') {
      const lesson = T.course.lessons.find((l) => l.id === button.dataset.lesson),
        anchor = button.dataset.anchor;
      if (
        !lesson ||
        !(
          anchor === 'overview' ||
          (/^section-[1-9]\d{0,2}$/.test(anchor) && lesson.parts[Number(anchor.slice(8)) - 1])
        )
      )
        return;
      const saved = T.study
          .view(state.study)
          .bookmarks.some((b) => b.lesson === lesson.id && b.anchor === anchor),
        remove = a === 'bookmark-remove' || saved,
        buttons = [...main.querySelectorAll('[data-act="bookmark-remove"]')],
        index = buttons.indexOf(button);
      saveStudy(lesson.id, remove ? 'unbookmark' : 'bookmark', anchor);
      if (a === 'bookmark-remove') {
        const remaining = main.querySelectorAll('[data-act="bookmark-remove"]');
        (remaining[Math.min(index, remaining.length - 1)] || main).focus({ preventScroll: true });
      }
      announce(remove ? 'Bookmark removed.' : 'Bookmark saved to My bookmarks.');
      return;
    }
    if (a === 'cancel') {
      dialog.close();
      return;
    }
    if (a === 'enlarge') {
      const figure = button.closest('figure'),
        mount = figure.querySelector('.score-mount'),
        job = scoreJobs.find((item) => item.mount === mount),
        copy = mount.querySelector('svg').cloneNode(true);
      if (activeScore && activeScore.job !== job) stopScore();
      copy.removeAttribute('aria-hidden');
      copy.setAttribute('role', 'img');
      copy.setAttribute('aria-label', figure.querySelector('.score-mount').getAttribute('aria-label'));
      dialog.classList.add('score-dialog');
      if (job) dialog.dataset.score = job.id;
      const lyrics = [...copy.querySelectorAll('.abcjs-lyric')].map((node) => node.textContent.trim()).filter(Boolean);
      // Some scores use the same lyric field for scale degrees or Roman numerals.
      const labelledPitches = lyrics.length && lyrics.every((word) =>
        /^[A-G][♭♮♯𝄫𝄪]?[0-8]?(?:[–-][A-G][♭♮♯𝄫𝄪]?[0-8]?)*$/u.test(word));
      dialog.innerHTML =
        '<h2 id="dialog-title">Score detail</h2><div class="zoom-scroll" tabindex="0" aria-label="Scrollable score"><div class="zoom-score"></div></div>' +
        (job ? '<div class="score-toolbar">' + scorePlayButton(job.id, job.label) +
          '<label class="score-speed">Playback speed <select><option value="1">Normal</option>' +
          '<option value="0.75">75%</option><option value="0.5">50%</option></select></label>' +
          (labelledPitches ? '<label class="score-note-names"><input type="checkbox" checked> Show note names</label>' : '') +
          '</div>' : '') +
        '<div class="actions end">' +
        action('Close', 'cancel', 'btn outline', 'autofocus') +
        '</div>';
      dialog.querySelector('.zoom-score').append(copy);
      dialog.showModal();
      if (job && activeScore?.job === job) {
        paintScoreButtons(job, true);
        followEnlargedScore();
      }
      return;
    }
    if (a === 'confirm') {
      const fn = confirmAction;
      dialog.close();
      if (fn) fn();
      return;
    }
    if (a === 'layout') {
      layout = target;
      try {
        localStorage.setItem('cadence.topic-layout', layout);
      } catch {}
      render();
      main.querySelector('[data-act="layout"][aria-pressed="true"]')?.focus({ preventScroll: true });
      return;
    }
    if (a === 'start') {
      if (target === 'daily') startDaily();
      else startPractice(target);
      return;
    }
    if (a === 'begin-exam') {
      startExam();
      return;
    }
    if (a === 'retry-result') {
      const source = lookupAttempt(button.dataset.id);
      if (source) startPractice('corrections', { source });
      return;
    }
    if (a === 'start-skill') {
      const sourceId = button.dataset.source,
        skill = byId.get(button.dataset.question);
      const source = state.practice?.id === sourceId ? state.practice : lookupAttempt(sourceId);
      if (
        !skill ||
        !source?.ids.includes(skill.id) ||
        (source === state.practice && (!source.checked[skill.id] || source.ids[source.index] !== skill.id))
      ) {
        render();
        return;
      }
      startPractice('skill', { skill, source });
      return;
    }
    if (a === 'progress-drill') {
      startPractice('skill', { skill: { topic: button.dataset.topic, family: button.dataset.family } });
      return;
    }
    if (a === 'exam-check') {
      jump('exam-check');
      return;
    }
    if (a === 'submit-exam') {
      if (!state.exam) return;
      const examId = state.exam.id,
        remaining = state.exam.ids.filter((id) => !answered(byId.get(id), state.exam.answers[id])).length;
      confirmDialog(
        'Submit this exam?',
        remaining
          ? remaining +
              ' unanswered ' +
              (remaining === 1 ? 'item will' : 'items will') +
              ' receive zero marks. Your score and explanations will be available immediately.'
          : 'All 75 items have an answer. Submitting finishes this paper and reveals your score.',
        'Submit exam',
        () => {
          if (state.exam?.id !== examId) {
            render();
            return;
          }
          const result = finishSession('exam');
          jump('results/' + result.id);
        },
      );
      return;
    }
    if (a === 'jump' && state.exam) {
      state.exam.index = Number(button.dataset.index);
      save();
      focusAfter = '#question-title';
      jump('run/exam');
      return;
    }
    const r = route();
    const mode = r[1],
      s = state[mode];
    if (r[0] !== 'run' || !s) return;
    if (!before || s.id !== before.id || s.index !== before.index) {
      render();
      return;
    }
    const q = byId.get(s.ids[s.index]);
    if (a === 'flag') {
      s.flags[q.id] = !s.flags[q.id];
      save();
      render();
      main.querySelector('[data-act="flag"]')?.focus({ preventScroll: true });
      return;
    }
    if ((a === 'check' || a === 'reveal') && s.mode === 'practice') {
      if (s.checked[q.id] || (a === 'check' && !answered(q, s.answers[q.id]))) return;
      if (a === 'reveal') delete s.answers[q.id];
      s.checked[q.id] = true;
      save();
      render();
      main.querySelector('[data-act="next-practice"]')?.focus({ preventScroll: true });
      return;
    }
    if (a === 'next-practice' && s.mode === 'practice' && s.checked[q.id]) {
      if (s.index + 1 === s.ids.length) {
        const res = finishSession(mode);
        jump('results/' + res.id);
      } else {
        s.index++;
        save();
        questionChanged();
      }
      return;
    }
    if (mode === 'exam' && (a === 'next-exam' || a === 'previous')) {
      s.index = Math.max(0, Math.min(s.ids.length - 1, s.index + (a === 'previous' ? -1 : 1)));
      save();
      questionChanged();
    }
  });
  document.querySelector('.skip').addEventListener('click', (e) => {
    e.preventDefault();
    main.focus();
  });
  dialog.addEventListener('close', () => {
    if (dialog.open) return;
    if (activeScore && dialog.dataset.score === activeScore.job.id) stopScore();
    delete dialog.dataset.score;
    confirmAction = null;
    dialog.classList.remove('score-dialog');
  });
  document.addEventListener('toggle', (event) => {
    const details = event.target;
    if (activeScore && details.matches('.scale-key') && !details.open && details.contains(activeScore.job.mount))
      stopScore();
  }, true);
  dialog.addEventListener('click', (e) => {
    if (
      e.target === dialog &&
      !(
        e.clientX >= dialog.getBoundingClientRect().left &&
        e.clientX <= dialog.getBoundingClientRect().right &&
        e.clientY >= dialog.getBoundingClientRect().top &&
        e.clientY <= dialog.getBoundingClientRect().bottom
      )
    )
      dialog.close();
  });
  window.addEventListener('hashchange', () => {
    labPlayer.stop();
    if (dialog.open) dialog.close();
    render();
    if (['mock-progress', 'skills', 'plan', 'flashcards'].includes(route()[0]) && archiveUnavailable)
      refreshHistory();
    if (
      [
        'progress',
        'daily',
        'mock-progress',
        'skills',
        'guide',
        'learn',
        'bookmarks',
        'plan',
        'flashcards',
      ].includes(route()[0])
    )
      cloud.sync();
  });
  window.addEventListener('storage', (e) => {
    if (profile.puter && (e.key === null || e.key === window.CadencePuter.sessionKey)) {
      location.reload();
      return;
    }
    if (e.key === 'cadence.grade5.guest.v1' || e.key?.startsWith('cadence.grade5.import.v1')) {
      if (T.accounts.scope(profile) !== accountScope) {
        location.reload();
        return;
      }
      cloud.inspectLegacy();
    }
    if (e.key === storageKey) {
      const priorCount = state.totalSessions,
        priorLength = state.history.length,
        priorId = state.history[0]?.id,
        priorPapers = JSON.stringify(state.papers);
      reload();
      if (
        priorCount !== state.totalSessions ||
        priorLength !== state.history.length ||
        priorId !== state.history[0]?.id ||
        priorPapers !== JSON.stringify(state.papers)
      ) {
        summariesState = 'new';
        refreshHistory();
      }
      if (route()[0] === 'papers') paintPapers();
      else if (!['lab', 'note-reading'].includes(route()[0])) render();
    }
  });
  function tick() {
    const today = T.daily.localDay();
    if (dailyDay !== today) {
      dailyDay = today;
      paintDaily();
      if (['plan', 'flashcards'].includes(route()[0]) && !dialog.open) render();
      if (route()[0] === 'papers') paintPapers();
    }
    if (state.exam && state.exam.deadline <= Date.now()) {
      reload();
      if (expire()) return;
    }
    const clock = document.getElementById('clock');
    if (clock && state.exam) clock.textContent = timeText(state.exam.deadline - Date.now());
  }
  async function reconnect() {
    if (profile.local) return;
    const current = await T.accounts.identify();
    if (!current.unavailable && current.user?.id !== profile.user?.id) {
      location.reload();
      return;
    }
    cloud.sync();
  }
  window.addEventListener('online', reconnect);
  window.addEventListener('pageshow', (e) => {
    if (e.persisted) reconnect();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      labPlayer.stop();
      stopScore();
    }
    if (!document.hidden) {
      reload();
      tick();
      if (route()[0] === 'papers') paintPapers();
      else if (route()[0] !== 'note-reading') render();
      reconnect();
    }
  });
  document.addEventListener('keydown', (e) => {
    const key = e.target.closest('[data-act="lab-key"]');
    if (!key || !['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return;
    const keys = [...main.querySelectorAll('[data-act="lab-key"]')],
      index = keys.indexOf(key),
      next =
        e.key === 'Home'
          ? 0
          : e.key === 'End'
            ? keys.length - 1
            : Math.max(0, Math.min(keys.length - 1, index + (e.key === 'ArrowRight' ? 1 : -1)));
    e.preventDefault();
    keys.forEach((button, i) => {
      button.tabIndex = i === next ? 0 : -1;
    });
    keys[next].focus({ preventScroll: true });
    keys[next].scrollIntoView({ block: 'nearest', inline: 'nearest' });
  });
  window.addEventListener('pagehide', () => {
    labPlayer.close()?.catch(() => {});
    clearScore();
    scorePlayer.close()?.catch(() => {});
  });
  setInterval(tick, 1000);
  if (profile.puter) {
    const entry = document.querySelector('.grade-tag');
    entry.outerHTML = profile.user
      ? '<a class="grade-tag account-entry" href="#progress">' + icon('person', 16) + 'My account</a>'
      : action(icon('person', 16) + 'Log in / Sign up', 'puter-login', 'grade-tag account-entry');
  }
  render();
  refreshHistory();
  cloud.inspectLegacy();
  cloud.sync();
})();
