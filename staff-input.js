'use strict';
(() => {
  const T = window.Cadence;
  const accidentals = [
    [-2, '𝄫', 'Double flat'],
    [-1, '♭', 'Flat'],
    [0, '♮', 'Natural'],
    [1, '♯', 'Sharp'],
    [2, '𝄪', 'Double sharp'],
  ];
  const clefs = {
    treble: { bottom: 30, middle: 34, min: 21, max: 48 },
    bass: { bottom: 18, middle: 22, min: 7, max: 34 },
  };
  const low = 7,
    high = 55,
    step = 10,
    padding = 56;
  const clamp = (n, min = low, max = high) => Math.max(min, Math.min(max, n));
  function parse(value) {
    const match = String(value ?? '').match(/^([A-G])(𝄫|♭|♯|𝄪|bb|b|##|#)?([1-7])$/u);
    if (!match) return null;
    return T.pitch(
      T.letters.indexOf(match[1]),
      { '𝄫': -2, bb: -2, '♭': -1, b: -1, '♯': 1, '#': 1, '𝄪': 2, '##': 2 }[match[2]] || 0,
      Number(match[3]),
    );
  }
  const position = (note) => note.o * 7 + note.l;
  const at = (pos, accidental = 0) =>
    T.pitch(
      T.mod(clamp(Math.round(pos)), 7),
      clamp(accidental, -2, 2),
      Math.floor(clamp(Math.round(pos)) / 7),
    );
  const name = (note) => (note ? T.label(note, true) : '');
  const supports = (q) =>
    q?.kind === 'note' &&
    q.family === 'Building intervals' &&
    Boolean(parse(q.intervalRoot)) &&
    Number.isInteger(q.intervalNumber) &&
    q.intervalNumber >= 2 &&
    q.intervalNumber <= 15 &&
    ['perfect', 'major', 'minor', 'augmented', 'diminished'].includes(q.intervalQuality);
  function layout(q, value) {
    const clef = q.entryClef === 'bass' ? 'bass' : 'treble',
      settings = clefs[clef],
      root = parse(q.intervalRoot),
      note = parse(value),
      positions = [position(root), ...(note ? [position(note)] : [])];
    const min = Math.max(low, Math.min(settings.min, ...positions.map((p) => p - 1))),
      max = Math.min(high, Math.max(settings.max, ...positions.map((p) => p + 1))),
      y = (pos) => padding + (max - pos) * step;
    return {
      clef,
      min,
      max,
      root,
      note,
      bottom: settings.bottom,
      middle: settings.middle,
      width: 420,
      height: (max - min) * step + padding * 2,
      step,
      lines: [0, 2, 4, 6, 8].map((d) => y(settings.bottom + d)),
      y,
    };
  }
  function fromY(y, model, accidental = 0) {
    return at(clamp(Math.round(model.max - (y - padding) / step), model.min, model.max), accidental);
  }
  function ledgerPositions(note, bottom) {
    const pos = position(note),
      result = [];
    for (let p = bottom - 2; p >= pos; p -= 2) result.push(p);
    for (let p = bottom + 10; p <= pos; p += 2) result.push(p);
    return result;
  }
  function move(value, delta, clef = 'treble', accidental = 0) {
    const note = parse(value),
      center = clefs[clef]?.middle ?? clefs.treble.middle;
    return name(at((note ? position(note) : center) + delta, note?.a ?? accidental));
  }
  function diagnose(q, value) {
    if (!supports(q)) return null;
    const root = parse(q.intervalRoot),
      expected = parse(q.answer),
      actual = parse(value);
    if (!expected) return null;
    const required = T.midi(expected) - T.midi(root),
      actualSemitones = actual ? T.midi(actual) - T.midi(root) : null,
      actualLetters = actual ? Math.abs(position(actual) - position(root)) + 1 : null,
      targetSign = accidentals.find(([a]) => a === expected.a)[2].toLowerCase();
    let kind, message;
    if (!actual) {
      kind = 'unanswered';
      message =
        'No note was placed. Count ' +
        q.intervalNumber +
        ' letter names from ' +
        T.label(root) +
        ', including both ends, then choose the accidental that gives ' +
        required +
        ' semitones.';
    } else if (name(actual) === name(expected)) {
      kind = 'correct';
      message = 'Both the letter distance and the semitone distance are correct.';
    } else if (T.midi(actual) === T.midi(expected)) {
      kind = 'enharmonic';
      message =
        name(actual) +
        ' sounds like ' +
        name(expected) +
        ', but the spelling matters. A ' +
        T.ordinal(q.intervalNumber) +
        ' above the letter ' +
        T.letters[root.l] +
        ' must use ' +
        T.letters[expected.l] +
        '. Your note uses ' +
        T.letters[actual.l] +
        '.';
    } else if (actual.l === expected.l && actual.o !== expected.o) {
      kind = 'octave';
      message =
        'The letter ' +
        T.letters[expected.l] +
        ' is right. Use octave ' +
        expected.o +
        ' instead of octave ' +
        actual.o +
        '. ' +
        (actual.a !== expected.a ? 'Also set the accidental to ' + targetSign + '. ' : '') +
        'The required note is ' +
        name(expected) +
        '.';
    } else if (actual.l === expected.l && actual.o === expected.o) {
      kind = 'accidental';
      message =
        'Your note is on the right line or space. Set the accidental to ' +
        targetSign +
        ': your interval has ' +
        actualSemitones +
        ' semitones, while this ' +
        q.intervalQuality +
        ' ' +
        T.ordinal(q.intervalNumber) +
        ' needs ' +
        required +
        '.';
    } else {
      kind = 'letter';
      message =
        'Count ' +
        q.intervalNumber +
        ' letter names from ' +
        T.letters[root.l] +
        ', including both ends, to reach ' +
        T.letters[expected.l] +
        '. Your ' +
        name(actual) +
        ' is ' +
        actualLetters +
        ' letter positions ' +
        (position(actual) < position(root) ? 'below' : 'above') +
        ' the given note. Then use ' +
        name(expected) +
        ' to get the required ' +
        required +
        ' semitones.';
    }
    return { kind, message, requiredSemitones: required, actualSemitones, actualLetters };
  }

  const cache = new Map(),
    svgNS = 'http://www.w3.org/2000/svg';
  function cleanClone(source) {
    const clone = source.cloneNode(true);
    for (const node of [clone, ...clone.querySelectorAll('*')]) {
      node.removeAttribute('tabindex');
      node.removeAttribute('role');
      node.removeAttribute('aria-label');
      if (node.tagName.toLowerCase() === 'path') node.setAttribute('fill', 'currentColor');
    }
    return clone;
  }
  // Read the bundled ABCJS glyphs and staff-line geometry; note placement itself uses the model above.
  // No library event handlers or undocumented engraving objects are retained.
  function glyphs(parent, clef) {
    if (cache.has(clef)) return cache.get(clef);
    const scratch = document.createElement('div');
    scratch.className = 'staff-writer-measure';
    parent.append(scratch);
    try {
      const anchor = at(clefs[clef].middle),
        tokens = [null, 0, -2, -1, 1, 2],
        notes = new Map();
      let info;
      for (const accidental of tokens) {
        const note = { ...anchor, a: accidental ?? 0 };
        const token = (accidental === 0 ? '=' : '') + T.writer()(note) + '4 |]';
        window.ABCJS.renderAbc(scratch, T.score(token, { clef }), {
          staffwidth: 240,
          add_classes: true,
          selectTypes: false,
          paddingtop: 8,
          paddingbottom: 8,
        });
        const staff = scratch.querySelector('.abcjs-staff'),
          lines = [...staff.children].filter((n) => n.tagName.toLowerCase() === 'path');
        if (lines.length !== 5) throw Error('Staff lines unavailable');
        const center = (path) => {
          const b = path.getBBox();
          return b.y + b.height / 2;
        };
        const bottom = center(lines[4]),
          gap = (bottom - center(lines[0])) / 4,
          clefGroup = scratch.querySelector('.abcjs-clef'),
          head = scratch.querySelector('.abcjs-notehead'),
          group = scratch.querySelector('.abcjs-note');
        if (!head || !group || !clefGroup || !(gap > 0)) throw Error('Notation glyphs unavailable');
        const box = head.getBBox();
        if (!info) info = { clef: cleanClone(clefGroup), clefX: clefGroup.getBBox().x, bottom, gap, notes };
        notes.set(accidental === null ? 'plain' : accidental, {
          group: cleanClone(group),
          x: box.x + box.width / 2,
          y: box.y + box.height / 2,
        });
      }
      cache.set(clef, info);
      return info;
    } finally {
      scratch.remove();
    }
  }
  function mount(parent, { question: q, value = '', locked = false, onChange }) {
    let current = name(parse(value)),
      accidental = parse(current)?.a ?? 0,
      preview = null,
      pointer = null,
      dragModel = null;
    parent.className = 'staff-writer';
    parent.innerHTML =
      '<div class="staff-writer-heading"><strong></strong><span>Place the upper note</span></div>' +
      '<span class="sr-only" id="staff-writer-given"></span>' +
      '<div class="staff-writer-surface" role="slider" tabindex="0" aria-label="Your answer note on the staff" aria-orientation="vertical" aria-describedby="staff-writer-given staff-writer-help staff-writer-status"></div>' +
      '<output id="staff-writer-status" class="staff-writer-status" aria-live="polite"></output>' +
      '<p id="staff-writer-help" class="staff-writer-help">Tap a line or space in the shaded area, or drag to adjust. Up and Down move by one letter. Choose an accidental below.</p>' +
      '<div class="staff-writer-signs" role="group" aria-label="Answer accidental"></div>' +
      '<div class="staff-writer-actions" role="group" aria-label="Move the answer note"></div>' +
      '<details class="staff-writer-keys"><summary>Keyboard shortcuts</summary><p>Focus the staff. Up/Down moves one letter; Shift+Up/Down or Page Up/Down moves an octave. Left/Right changes the accidental. Enter or Space places a note on the middle line when the staff is empty. A–G chooses a letter in the current octave. Home/End reaches the lowest/highest register. Delete or Backspace clears your note.</p></details>';
    const surface = parent.querySelector('.staff-writer-surface'),
      status = parent.querySelector('output'),
      native = glyphs(parent, q.entryClef === 'bass' ? 'bass' : 'treble'),
      svg = document.createElementNS(svgNS, 'svg');
    svg.classList.add('staff-writer-svg');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('focusable', 'false');
    surface.append(svg);
    surface.setAttribute('aria-valuemin', low);
    surface.setAttribute('aria-valuemax', high);
    surface.setAttribute('aria-disabled', String(locked));
    if (locked) surface.tabIndex = -1;
    const buttons = [];
    const spoken = (note) =>
      T.letters[note.l] +
      ' ' +
      accidentals.find(([a]) => a === note.a)[2].toLowerCase() +
      ', octave ' +
      note.o;
    parent.querySelector('#staff-writer-given').textContent =
      'Given note: ' + spoken(parse(q.intervalRoot)) + '.';
    function button(text, label, container, fn) {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = text;
      b.setAttribute('aria-label', label);
      b.disabled = locked;
      b.addEventListener('click', fn);
      container.append(b);
      return b;
    }
    function commit(next) {
      if (locked || !parent.isConnected) return;
      const canonical = name(parse(next));
      if (onChange(canonical) === false || !parent.isConnected) return;
      current = canonical;
      accidental = parse(current)?.a ?? 0;
      paint();
    }
    for (const [a, sign, label] of accidentals) {
      const b = button(sign + ' ' + label, label, parent.querySelector('.staff-writer-signs'), () => {
        accidental = a;
        const note = parse(current);
        if (note) commit(name({ ...note, a }));
        else paint();
      });
      b.dataset.accidental = String(a);
      buttons.push(b);
    }
    const actions = parent.querySelector('.staff-writer-actions');
    for (const [label, delta] of [
      ['Down a step', -1],
      ['Up a step', 1],
      ['Down an octave', -7],
      ['Up an octave', 7],
    ])
      button(label, label, actions, () => commit(move(current, delta, q.entryClef, accidental)));
    button('Clear note', 'Clear note', actions, () => commit(''));
    function make(type, attrs, target = svg, text) {
      const node = document.createElementNS(svgNS, type);
      for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, String(value));
      if (text) node.textContent = text;
      target.append(node);
      return node;
    }
    function paint() {
      const value = preview ?? current,
        model = dragModel ? { ...dragModel, note: parse(value) } : layout(q, value),
        note = model.note,
        scale = 20 / native.gap;
      parent.querySelector('.staff-writer-heading strong').textContent =
        (model.clef === 'bass' ? 'Bass' : 'Treble') + ' clef';
      svg.setAttribute('viewBox', '0 0 ' + model.width + ' ' + model.height);
      svg.replaceChildren();
      make('rect', {
        x: 230,
        y: 32,
        width: 170,
        height: model.height - 64,
        rx: 12,
        class: 'staff-writer-zone',
      });
      for (const y of model.lines)
        make('line', { x1: 20, x2: 400, y1: y, y2: y, class: 'staff-writer-line' });
      const clef = native.clef.cloneNode(true);
      clef.setAttribute(
        'transform',
        'translate(' +
          (25 - native.clefX * scale) +
          ' ' +
          (model.y(model.bottom) - native.bottom * scale) +
          ') scale(' +
          scale +
          ')',
      );
      svg.append(clef);
      for (const [n, x, role] of [
        [model.root, 150, 'given'],
        [note, 310, 'answer'],
      ]) {
        if (!n) continue;
        const group = make('g', {
          class: 'staff-writer-note staff-writer-' + role,
          'data-note': name(n),
          'data-correct': locked && role === 'answer' ? String(name(n) === q.answer) : '',
        });
        for (const p of ledgerPositions(n, model.bottom))
          make(
            'line',
            { x1: x - 26, x2: x + 26, y1: model.y(p), y2: model.y(p), class: 'staff-writer-ledger' },
            group,
          );
        const glyph = native.notes.get(role === 'given' && n.a === 0 ? 'plain' : n.a),
          copy = glyph.group.cloneNode(true);
        copy.setAttribute(
          'transform',
          'translate(' +
            (x - glyph.x * scale) +
            ' ' +
            (model.y(position(n)) - glyph.y * scale) +
            ') scale(' +
            scale +
            ')',
        );
        group.append(copy);
      }
      make('text', { x: 150, y: 21, 'text-anchor': 'middle', class: 'staff-writer-label' }, svg, 'Given');
      make(
        'text',
        { x: 310, y: 21, 'text-anchor': 'middle', class: 'staff-writer-label' },
        svg,
        'Your answer',
      );
      surface.setAttribute('aria-valuenow', note ? position(note) : model.middle);
      surface.setAttribute(
        'aria-valuetext',
        note ? spoken(note) : 'No note placed. Press Enter to place a note on the middle line.',
      );
      status.textContent = note
        ? 'Your note: ' + name(note)
        : 'No note placed · ' + accidentals.find(([a]) => a === accidental)[2] + ' selected';
      for (const b of buttons)
        b.setAttribute('aria-pressed', String(Number(b.dataset.accidental) === accidental));
    }
    function point(event) {
      const matrix = svg.getScreenCTM();
      if (!matrix) return null;
      const p = svg.createSVGPoint();
      p.x = event.clientX;
      p.y = event.clientY;
      return p.matrixTransform(matrix.inverse());
    }
    surface.addEventListener('pointerdown', (event) => {
      if (locked || pointer !== null || !event.isPrimary || event.button !== 0) return;
      const p = point(event);
      const model = layout(q, current);
      if (!p || p.x < 230 || p.x > 400 || p.y < 32 || p.y > model.height - 32) return;
      event.preventDefault();
      surface.focus({ preventScroll: true });
      pointer = event.pointerId;
      surface.setPointerCapture(pointer);
      dragModel = model;
      preview = name(fromY(p.y, dragModel, accidental));
      paint();
    });
    surface.addEventListener('pointermove', (event) => {
      if (event.pointerId !== pointer) return;
      const p = point(event);
      if (!p) return;
      preview = name(fromY(p.y, dragModel, accidental));
      paint();
    });
    function end(event, cancel) {
      if (event.pointerId !== pointer) return;
      const next = preview,
        id = pointer;
      pointer = null;
      preview = null;
      dragModel = null;
      if (surface.hasPointerCapture(id)) surface.releasePointerCapture(id);
      if (!cancel && next) commit(next);
      else paint();
    }
    surface.addEventListener('pointerup', (event) => end(event, false));
    surface.addEventListener('pointercancel', (event) => end(event, true));
    surface.addEventListener('lostpointercapture', (event) => end(event, true));
    surface.addEventListener('keydown', (event) => {
      if (locked || event.altKey || event.ctrlKey || event.metaKey) return;
      if (event.key === 'Escape' && pointer !== null) {
        event.preventDefault();
        const id = pointer;
        pointer = null;
        preview = null;
        dragModel = null;
        if (surface.hasPointerCapture(id)) surface.releasePointerCapture(id);
        paint();
        return;
      }
      const delta = {
        ArrowUp: event.shiftKey ? 7 : 1,
        ArrowDown: event.shiftKey ? -7 : -1,
        PageUp: 7,
        PageDown: -7,
      }[event.key];
      if (delta) {
        event.preventDefault();
        commit(move(current, delta, q.entryClef, accidental));
      } else if (['ArrowLeft', 'ArrowRight'].includes(event.key)) {
        event.preventDefault();
        accidental = clamp(accidental + (event.key === 'ArrowRight' ? 1 : -1), -2, 2);
        const note = parse(current);
        if (note) commit(name({ ...note, a: accidental }));
        else paint();
      } else if (['Enter', ' '].includes(event.key)) {
        event.preventDefault();
        if (!current) commit(name(at(clefs[q.entryClef]?.middle ?? clefs.treble.middle, accidental)));
      } else if (/^[a-g]$/i.test(event.key)) {
        event.preventDefault();
        const note = parse(current) || at(clefs[q.entryClef]?.middle ?? clefs.treble.middle);
        commit(name(T.pitch(T.letters.indexOf(event.key.toUpperCase()), accidental, note.o)));
      } else if (['Home', 'End'].includes(event.key)) {
        event.preventDefault();
        commit(name(at(event.key === 'Home' ? low : high, accidental)));
      } else if (['Delete', 'Backspace'].includes(event.key)) {
        event.preventDefault();
        commit('');
      }
    });
    paint();
    return {
      setValue(value, draftAccidental) {
        current = name(parse(value));
        preview = null;
        accidental =
          parse(current)?.a ?? (Number.isInteger(draftAccidental) ? clamp(draftAccidental, -2, 2) : 0);
        paint();
      },
    };
  }
  T.staffInput = {
    parse,
    position,
    at,
    name,
    supports,
    layout,
    fromY,
    ledgerPositions,
    move,
    diagnose,
    mount,
    low,
    high,
  };
})();
