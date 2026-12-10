'use strict';
(() => {
  const T = window.Cadence;
  let session = null;

  function start(clef, rounds, review = false) {
    session = { clef, rounds, review, index: 0, attempts: rounds.map(() => []) };
  }

  function clefTabs(clef) {
    return '<nav class="nr-clefs" aria-label="Practice clef"><span>Choose a clef</span><div>' +
      Object.entries(T.noteReading.clefs).map(([key, name]) =>
        '<a href="#note-reading/' + key + '"' + (key === clef ? ' aria-current="page"' : '') + '>' + name + '</a>'
      ).join('') + '</div></nav>';
  }

  function render(container, focus = false) {
    const { clef, rounds, review, index, attempts } = session;
    const clefName = T.noteReading.clefs[clef];
    container.innerHTML = clefTabs(clef) + '<section class="nr-session" aria-labelledby="nr-prompt"></section>';
    const section = container.querySelector('.nr-session');
    if (index === rounds.length) {
      const missed = rounds.filter((_, i) => attempts[i].length > 1);
      section.innerHTML = '<p class="nr-eyebrow">' + clefName + ' clef</p>' +
        '<h2 class="nr-prompt" id="nr-prompt" tabindex="-1">' + (review ? 'Review complete' : 'Set complete') + '</h2>' +
        '<p class="nr-result"><strong>' + (rounds.length - missed.length) + ' of ' + rounds.length + '</strong> on the first try</p>' +
        '<ul class="nr-results">' + rounds.map((r, i) => '<li><strong>' + r.target + '</strong><span>' +
          (attempts[i].length === 1 ? 'First try' : 'After a hint') + '</span></li>').join('') + '</ul>' +
        '<div class="nr-actions">' +
        (missed.length ? '<button class="btn primary" data-nr-action="retry" type="button">Retry missed notes</button>' : '') +
        '<button class="btn ' + (missed.length ? 'outline' : 'primary') +
        '" data-nr-action="new" type="button">Start a new set</button></div>';
      section.querySelector('[data-nr-action="retry"]')?.addEventListener('click', () => {
        start(clef, T.noteReading.retry(clef, missed), true);
        render(container, true);
      });
      section.querySelector('[data-nr-action="new"]').addEventListener('click', () => {
        start(clef, T.noteReading.create(clef));
        render(container, true);
      });
    } else {
      const round = rounds[index], chosen = attempts[index];
      section.innerHTML = '<div class="nr-progress"><span class="nr-eyebrow">' + clefName + ' clef</span><span>' +
        (review ? 'Review' : 'Round') + ' ' + (index + 1) + ' of ' + rounds.length + '</span></div>' +
        '<div class="nr-track" aria-hidden="true">' + rounds.map((_, i) =>
          '<span class="' + (i < index ? 'nr-complete' : i === index ? 'nr-current' : '') + '"></span>'
        ).join('') + '</div>' +
        '<h2 class="nr-prompt" id="nr-prompt" tabindex="-1">Find <strong>' + round.target + '</strong> on the stave.</h2>' +
        '<p class="nr-instructions">Choose a note or its number below the stave.<span class="nr-keyboard-tip"> You can also tab to the notes, then use the arrow keys and Enter.</span></p>' +
        '<div class="nr-paper"><div class="nr-stage" role="group" aria-labelledby="nr-prompt">' +
        '<div class="nr-notation" aria-hidden="true"></div><div class="nr-options"></div></div></div>' +
        '<div class="nr-response"><p class="nr-feedback" role="status" aria-atomic="true"></p>' +
        '<button class="btn primary nr-next" type="button" data-nr-action="next" hidden>' +
        (index === rounds.length - 1 ? 'See results' : 'Next note') + '</button></div>';
      const layer = section.querySelector('.nr-options');
      const notation = section.querySelector('.nr-notation');
      const positions = choicePositions(notation, round);
      if (!positions) {
        notation.hidden = true;
        section.querySelector('.nr-stage').classList.add('nr-text-options');
        section.querySelector('.nr-instructions').textContent =
          'The stave could not be displayed. Choose the matching staff position.';
      }

      const buttons = round.notes.map((pitch, i) => {
        const button = document.createElement('button');
        button.className = 'nr-option';
        button.type = 'button';
        button.dataset.choice = i;
        const description = 'Note ' + (i + 1) + ', ' + T.noteReading.position(clef, pitch);
        button.setAttribute('aria-label', description);
        button.innerHTML = '<span class="nr-number" aria-hidden="true">' + (i + 1) + '</span>';
        if (positions) {
          const { left, right, center } = positions[i];
          button.style.left = left + '%';
          button.style.width = (right - left) + '%';
          button.style.setProperty('--nr-center', ((center - left) / (right - left)) * 100 + '%');
        } else {
          button.append(document.createTextNode(T.noteReading.position(clef, pitch)));
        }
        layer.append(button);
        button.addEventListener('click', () => {
          if (chosen.includes(round.answer) || chosen.includes(i)) return;
          chosen.push(i);
          paint();
        });
        button.addEventListener('keydown', (event) => {
          const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
          if (!step || chosen.includes(round.answer)) return;
          event.preventDefault();
          buttons[(i + step + buttons.length) % buttons.length].focus();
        });
        return button;
      });
      const feedback = section.querySelector('.nr-feedback'), next = section.querySelector('.nr-next');
      const engravedNotes = notation.querySelectorAll('g.abcjs-note');
      function paint() {
        const solved = chosen.includes(round.answer);
        for (const [i, button] of buttons.entries()) {
          const result = !chosen.includes(i) ? '' : i === round.answer ? 'found' : 'missed';
          button.dataset.result = result;
          if (engravedNotes[i]) engravedNotes[i].dataset.result = result;
          button.setAttribute('aria-disabled', String(solved || !!result));
          button.tabIndex = solved ? -1 : 0;
          const base = 'Note ' + (i + 1) + ', ' + T.noteReading.position(clef, round.notes[i]);
          button.setAttribute('aria-label', base + (result ? ', ' + round.notes[i] + (result === 'found' ? ', correct' : ', already tried') : ''));
          button.querySelector('.nr-number').textContent = (i + 1) + (result === 'found' ? ' ✓' : result === 'missed' ? ' ×' : '');
        }
        feedback.dataset.state = solved ? 'correct' : chosen.length ? 'hint' : '';
        const location = T.noteReading.position(clef, round.target);
        feedback.textContent = solved
          ? 'Correct. ' + round.target + ' is ' + (location.includes('space') ? 'in ' : 'on ') + location + '.'
          : chosen.length ? 'That was ' + round.notes[chosen[chosen.length - 1]] + '. ' + round.hint + ' Try another note.' : '';
        next.hidden = !solved;
      }
      next.addEventListener('click', () => {
        if (!chosen.includes(round.answer)) return;
        session.index++;
        render(container, true);
      });
      paint();
    }
    if (focus) section.querySelector('.nr-prompt').focus();
  }

  // Divide the staff at the midpoints between the engraved noteheads. Percentages
  // keep the hit areas and their number labels aligned when the SVG changes size.
  function choicePositions(notation, round) {
    try {
      window.ABCJS.renderAbc(notation, round.abc, {
        responsive: 'resize', add_classes: true, staffwidth: 285, stretchlast: 1,
        paddingleft: 6, paddingright: 6, paddingtop: 14, paddingbottom: 12,
        foregroundColor: '#24362a',
      });
      const svg = notation.querySelector('svg'), bounds = svg.getBoundingClientRect();
      svg.setAttribute('focusable', 'false');
      const centers = [...svg.querySelectorAll('g.abcjs-note')].map((group) => {
        // ABCJS 6.7 gives the notehead path its ABC pitch name, such as C or d'.
        const head = [...group.querySelectorAll('path[data-name]')].find((path) => /^[a-g][,']*$/i.test(path.dataset.name)) || group;
        const box = head.getBoundingClientRect();
        return (box.left + box.width / 2 - bounds.left) / bounds.width * 100;
      });
      if (centers.length !== round.notes.length || centers.some((v, i) => !Number.isFinite(v) || (i && v <= centers[i - 1])))
        return null;
      return centers.map((center, i) => ({
        center,
        left: i ? (centers[i - 1] + center) / 2 : Math.max(0, center - (centers[1] - center) / 2),
        right: i + 1 < centers.length ? (centers[i + 1] + center) / 2 :
          Math.min(100, center + (center - centers[i - 1]) / 2),
      }));
    } catch {
      return null;
    }
  }

  T.noteReadingView = {
    mount(container, requested) {
      const clef = Object.hasOwn(T.noteReading.clefs, requested) ? requested : 'treble';
      if (session?.clef !== clef) start(clef, T.noteReading.create(clef));
      render(container);
    },
    unmount() { session = null; },
  };
})();
