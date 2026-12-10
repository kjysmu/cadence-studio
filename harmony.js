'use strict';
(() => {
  const T = window.Cadence;
  const { add, keys, parse, move, pitch, midi, label, scale, stave, score, writer, ordinal, mod } = T;
  const qualities = { perfect: 0, major: 0, minor: -1, augmented: 1, diminished: -1 };
  const naturalWidths = [0, 2, 4, 5, 7, 9, 11];
  const numbers = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13];
  function available(n) {
    return [0, 3, 4].includes((n - 1) % 7)
      ? ['perfect', 'augmented', 'diminished']
      : ['major', 'minor', 'augmented', 'diminished'];
  }
  function width(n, q) {
    const i = (n - 1) % 7;
    const offset = q === 'diminished' && ![0, 3, 4].includes(i) ? -2 : qualities[q];
    return Math.floor((n - 1) / 7) * 12 + naturalWidths[i] + offset;
  }
  const intervalName = (n, q) => q + ' ' + ordinal(n);
  const withArticle = (name) => (name.startsWith('augmented ') ? 'an ' : 'a ') + name;
  // add() hashes the original prompt for saved progress. extras.prompt supplies the text shown to students.
  const originalIntervalPrompt = (prompt) => prompt.replace('an augmented ', 'a augmented ');
  for (const name of ['C5', 'D5', 'E5', 'F5', 'F#5', 'G5', 'Ab5', 'A4', 'Bb4', 'B4', 'Eb4', 'G4', 'Db5']) {
    const upper = parse(name);
    for (const n of numbers)
      for (const quality of available(n)) {
        const semitones = width(n, quality),
          lower = move(upper, 1 - n, -semitones);
        if (Math.abs(lower.a) > 2) continue;
        const answer = intervalName(n, quality);
        const other = available(n)
          .map((q) => intervalName(n, q))
          .concat(intervalName(n + 1, available(n + 1)[0]));
        const clef = n > 8 && upper.o === 4 ? 'alto' : 'treble';
        const why =
          'The lower pitch is ' +
          label(lower, true) +
          ' and the upper pitch is ' +
          label(upper, true) +
          '. Count both ends to get ' +
          n +
          ' letter positions. Their distance of ' +
          semitones +
          ' semitones gives ' +
          withArticle(answer) +
          '.';
        add(
          'intervals',
          'Descending intervals',
          'Name the size and quality of this descending interval.',
          answer,
          other,
          why,
          { abc: stave([upper, lower], { clef }) },
        );
        if (n > 2)
          add(
            'intervals',
            'Harmonic intervals',
            'What interval is formed by the two notes sounding together?',
            answer,
            other,
            why,
            { abc: stave([lower, upper], { clef, chord: true }) },
          );
      }
  }
  for (const name of ['C4', 'D4', 'Eb4', 'F3', 'F#3', 'G3', 'Ab3', 'A3', 'Bb3', 'B3']) {
    const root = parse(name),
      clef = root.o === 3 ? 'bass' : 'treble';
    for (const n of numbers)
      for (const quality of available(n)) {
        const semitones = width(n, quality),
          target = move(root, n - 1, semitones);
        if (Math.abs(target.a) > 2) continue;
        const answer = intervalName(n, quality),
          options = available(n)
            .filter((q) => q !== quality)
            .map((q) => intervalName(n, q));
        for (const other of [n - 1, n + 1])
          if (other > 1) options.push(intervalName(other, available(other)[0]));
        const simply = n > 8 ? ' Its simple equivalent is ' + withArticle(intervalName(n - 7, quality)) + '.' : '';
        const why =
          label(root, true) +
          ' to ' +
          label(target, true) +
          ' covers ' +
          n +
          ' letter positions and ' +
          semitones +
          ' semitone' +
          (semitones === 1 ? '' : 's') +
          '.' +
          simply;
        add(
          'intervals',
          n > 8 ? 'Compound intervals' : 'Simple intervals',
          'Identify the rising interval.',
          answer,
          options,
          why,
          { abc: stave([root, target], { clef }) },
        );
        if ((n + root.l) % 3 === 0) {
          const prompt = 'Build ' + withArticle(answer) + ' above the printed note. Middle C is C4.';
          add(
            'intervals',
            'Building intervals',
            originalIntervalPrompt(prompt),
            label(target, true),
            [],
            why,
            {
              prompt,
              abc: stave([root], { clef }),
              kind: 'note',
              entryClef: target.o >= 4 ? 'treble' : 'bass',
              intervalRoot: label(root, true),
              intervalNumber: n,
              intervalQuality: quality,
            },
          );
        }
      }
  }
  for (const key of keys.filter((k) => !k.minor && k.count !== 0))
    for (const d of [1, 2, 3, 4, 5, 6]) {
      const n = d + 1,
        lower = key.tonic,
        upper = scale(key, d),
        q = available(n)[0];
      const options = available(n)
        .slice(1)
        .map((x) => intervalName(n, x))
        .concat(
          available(n + 1)
            .slice(0, 2)
            .map((x) => intervalName(n + 1, x)),
        );
      add(
        'intervals',
        'Intervals in a key',
        'Read the key signature and name the interval.',
        intervalName(n, q),
        options,
        'In ' +
          key.name +
          ' the two notes are ' +
          label(lower) +
          ' and ' +
          label(upper) +
          ', ' +
          (midi(upper) - midi(lower)) +
          ' semitones apart.',
        { abc: stave([lower, upper], { key }) },
      );
    }
  for (let n = 9; n <= 15; n++) {
    for (const q of available(n)) {
      const prompt = 'Reduce ' + withArticle(intervalName(n, q)) + ' by one octave. Which interval remains?';
      add(
        'intervals',
        'Compound names',
        originalIntervalPrompt(prompt),
        intervalName(n - 7, q),
        available(n - 7)
          .map((x) => intervalName(n - 7, x))
          .concat([intervalName(n - 6, available(n - 6)[0])]),
        'Removing an octave reduces the interval number by seven and keeps its quality.',
        { prompt },
      );
    }
  }

  const roots = [0, 1, 3, 4],
    numerals = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'];
  const positions = ['Root position', 'First inversion', 'Second inversion'];
  function triad(key, root) {
    return [0, 2, 4].map((s) => scale(key, root + s, key.minor ? 'harmonic' : 'natural'));
  }
  for (const key of keys) {
    for (const root of roots) {
      const tones = triad(key, root),
        chord = numerals[root];
      const chordName = chord + ' in ' + key.name;
      for (let inversion = 0; inversion < 3; inversion++) {
        let tonesInOrder = tones
          .slice(inversion)
          .concat(tones.slice(0, inversion).map((n) => ({ ...n, o: n.o + 1 })));
        // Keep the bass note within easy reading distance of the stave.
        const lowerBy = tonesInOrder[0].o - 3;
        tonesInOrder = tonesInOrder.map((n) => ({ ...n, o: n.o - lowerBy }));
        const abc = stave(tonesInOrder, { clef: 'bass', key, chord: true });
        const note = label(tones[inversion]);
        const explanation =
          'Chord ' +
          chord +
          ' contains ' +
          tones.map((n) => label(n)).join(', ') +
          '. The bass is ' +
          note +
          ', the ' +
          ['root', 'third', 'fifth'][inversion] +
          ' of that chord.';
        add(
          'chords',
          'Inversions',
          'Which position of chord ' + chordName + ' is shown?',
          positions[inversion],
          positions,
          explanation,
          { abc },
        );
        add(
          'chords',
          'Chord labels',
          'How is this chord labelled in ' + key.name + '? Use a, b and c for the three positions.',
          chord + 'abc'[inversion],
          roots.flatMap((r) => ['a', 'b', 'c'].map((inv) => numerals[r] + inv)),
          explanation + ' This gives ' + chord + 'abc'[inversion] + '.',
          { abc },
        );
      }
      add(
        'chords',
        'Triad notes',
        'Which set of notes forms chord ' + chordName + '?',
        tones.map((n) => label(n)).join(' · '),
        roots
          .filter((r) => r !== root)
          .map((r) =>
            triad(key, r)
              .map((n) => label(n))
              .join(' · '),
          ),
        'Build in thirds from scale degree ' + (root + 1) + ', beginning on ' + label(tones[0]) + '.',
      );
    }
  }
  const progressions = [
    [4, 0, 'Perfect'],
    [3, 0, 'Plagal'],
    [0, 4, 'Imperfect'],
    [1, 4, 'Imperfect'],
    [3, 4, 'Imperfect'],
  ];
  for (const key of keys.filter((k) => ['C major', 'G major', 'D major', 'F major'].includes(k.name))) {
    for (const [a, b, kind] of progressions) {
      const chordTokens = (r) => {
        const tones = triad(key, r).map((n) => ({ ...n, o: n.o - 1 }));
        const w = writer(key);
        return '[' + tones.map(w).join('') + ']2';
      };
      const abc = score(chordTokens(a) + ' | ' + chordTokens(b) + ' |]', { key, clef: 'bass', meter: '2/4' });
      add(
        'chords',
        'Cadence recognition',
        'Which cadence closes this phrase in ' + key.name + '?',
        kind,
        ['Perfect', 'Plagal', 'Imperfect'],
        'The final chords are ' +
          numerals[a] +
          '–' +
          numerals[b] +
          ' in ' +
          key.name +
          '. This is a ' +
          kind.toLowerCase() +
          ' cadence.',
        { abc },
      );
    }
    for (const [degree, chord] of [
      [1, 4],
      [2, 0],
      [5, 3],
      [3, 1],
    ]) {
      // Requiring both melody notes identifies exactly one of the four prescribed chords.
      const otherDegree = { 1: 6, 2: 0, 5: 0, 3: 1 }[degree],
        w = writer(key);
      const melody = [degree, otherDegree].map((i) => w(scale(key, i)) + '2').join(' ');
      add(
        'chords',
        'Choosing harmony',
        'In ' + key.name + ', which of chords I, II, IV and V contains both melody notes?',
        numerals[chord],
        roots.map((r) => numerals[r]),
        'The melody uses ' +
          label(scale(key, degree)) +
          ' and ' +
          label(scale(key, otherDegree)) +
          '. Chord ' +
          numerals[chord] +
          ' contains both.',
        { abc: score(melody + ' |]', { key, meter: '4/4' }) },
      );
    }
  }
})();
