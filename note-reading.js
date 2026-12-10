'use strict';
(() => {
  const T = window.Cadence;
  const clefs = { treble: 'Treble', bass: 'Bass', alto: 'Alto', tenor: 'Tenor' };
  const bottomLine = { treble: 'E4', bass: 'G2', alto: 'F3', tenor: 'D3' };
  const diatonic = (note) => note.o * 7 + note.l;
  const baseOf = (clef) => diatonic(T.parse(bottomLine[clef]));
  const offsets = Array.from({ length: 13 }, (_, i) => i - 2);
  const ordinals = ['first', 'second', 'third', 'fourth', 'fifth'];

  function location(offset) {
    if (offset === -2) return 'the first ledger line below the stave';
    if (offset === -1) return 'the space just below the bottom line';
    if (offset === 9) return 'the space just above the top line';
    if (offset === 10) return 'the first ledger line above the stave';
    if (offset < 0 || offset > 8) return '';
    return 'the ' + ordinals[Math.floor(offset / 2)] +
      (offset % 2 ? ' space' : ' line') + ' from the bottom';
  }

  function position(clef, label) {
    if (!Object.hasOwn(clefs, clef) || !/^[A-G][0-8]$/.test(label)) return '';
    return location(diatonic(T.parse(label)) - baseOf(clef));
  }

  function round(clef, target, answer, random, previous = []) {
    const base = baseOf(clef);
    const others = T.shuffle(offsets.filter((offset) => offset !== target), random);
    // Include a neighbouring note so the learner must distinguish a line from a space.
    const neighbour = others.find((offset) => Math.abs(offset - target) === 1);
    const distractors = others.filter((n) => n !== neighbour && !previous.includes(n)).slice(0, 2);
    const options = T.shuffle([neighbour, ...distractors], random);
    options.splice(answer, 0, target);
    const pitches = options.map((offset) => {
      const pos = base + offset;
      return T.pitch(T.mod(pos, 7), 0, Math.floor(pos / 7));
    });
    const notes = pitches.map((p) => T.label(p, true));
    return {
      abc: T.score(pitches.map(T.writer()).join(' ') + ' |]', { clef }),
      notes,
      target: notes[answer],
      answer,
      hint: 'Look for ' + location(target) + '.',
    };
  }

  function create(clef, random = Math.random) {
    if (!Object.hasOwn(clefs, clef)) clef = 'treble';
    const shuffle = (list) => T.shuffle(list, random);
    const targets = shuffle([
      ...shuffle([0, 2, 4, 6, 8]).slice(0, 2),
      ...shuffle([1, 3, 5, 7]).slice(0, 2),
      shuffle([-2, -1, 9, 10])[0],
    ]);
    const slots = shuffle([0, 1, 2, 3, Math.floor(random() * 4)]);
    return targets.map((target, i) => round(clef, target, slots[i], random));
  }

  function retry(clef, rounds, random = Math.random) {
    if (!Object.hasOwn(clefs, clef)) clef = 'treble';
    return rounds.map((old) => {
      const previous = old.notes.map((label) => diatonic(T.parse(label)) - baseOf(clef));
      const slot = T.shuffle([0, 1, 2, 3].filter((i) => i !== old.answer), random)[0];
      return round(clef, previous[old.answer], slot, random, previous);
    });
  }

  T.noteReading = { clefs, create, position, retry };
})();
