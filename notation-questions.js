'use strict';
(() => {
  const { add, keys, score, writer, scale, move, label, hash, seeded, shuffle } = window.Cadence;
  function illustrated(topic, family, prompt, variants, why, extras = {}) {
    const random = seeded(hash(prompt + variants.join('') + (extras.abc || '')));
    const order = shuffle(
        variants.map((_, i) => i),
        random,
      ),
      names = variants.map((_, i) => 'Version ' + String.fromCharCode(65 + i));
    const examples = Object.fromEntries(names.map((s, i) => [s, variants[order[i]]]));
    const q = add(topic, family, prompt, names[order.indexOf(0)], names, why, {
      ...extras,
      examples,
      identity: variants.join('|'),
    });
    q.options = names;
  }
  for (const key of keys) {
    const candidates = keys
      .filter((k) => k.minor === key.minor && k !== key)
      .sort((a, b) => Math.abs(a.count - key.count) - Math.abs(b.count - key.count));
    const clef = ['treble', 'bass', 'alto', 'tenor'][Math.abs(key.count) % 4];
    const versions = [key, candidates[0], candidates[1]].map((k) => score('z4 |]', { key: k, clef }));
    illustrated(
      'keys',
      'Written signatures',
      'Which stave shows the key signature of ' + key.name + '?',
      versions,
      'Look for ' + window.Cadence.signatureText(key.count) + ' in the conventional order.',
    );
  }
  for (const key of keys.filter((k) => k.minor)) {
    for (const form of ['natural', 'harmonic', 'melodic']) {
      const pitches = Array.from({ length: 8 }, (_, d) => scale(key, d, form));
      const w = writer(null);
      const abc = score(pitches.map(w).join(' ') + ' |]');
      const characteristic =
        form === 'harmonic'
          ? 'Only the seventh degree is raised.'
          : form === 'melodic'
            ? 'Both the sixth and seventh degrees are raised.'
            : 'The sixth and seventh degrees both follow the key signature.';
      const names = ['Natural minor', 'Harmonic minor', 'Melodic minor'];
      add(
        'keys',
        'Reading a scale',
        'Which form of the ascending ' + key.name + ' scale is shown?',
        names[['natural', 'harmonic', 'melodic'].indexOf(form)],
        names,
        characteristic +
          ' The last three notes are ' +
          pitches
            .slice(-3)
            .map((n) => label(n))
            .join(', ') +
          '.',
        { abc },
      );
      for (const degree of [5, 6]) {
        const turning = pitches.slice(0, degree);
        const w2 = writer(null);
        const extract = score(turning.map(w2).join(' ') + ' |]');
        const next = pitches[degree];
        add(
          'keys',
          'Completing a scale',
          'Enter the next note of the ascending ' +
            label(key.tonic) +
            ' ' +
            form +
            ' minor scale. Middle C is C4.',
          label(next, true),
          [],
          characteristic + ' Degree ' + (degree + 1) + ' is ' + label(next, true) + '.',
          { kind: 'note', abc: extract, entryClef: 'treble' },
        );
      }
    }
  }
  for (const n of [5, 7]) {
    const groups =
      n === 5
        ? [
            [3, 2],
            [2, 3],
          ]
        : [
            [3, 2, 2],
            [2, 3, 2],
            [2, 2, 3],
          ];
    for (const pattern of groups) {
      const durations = pattern.map((len) => (len === 3 ? 'G3' : 'G2'));
      const abc = score(durations.join(' ') + ' |]', { unit: '1/4' });
      add(
        'rhythm',
        'Irregular crotchet metre',
        'Treat each note as a beat group. Which crotchet grouping fills this bar?',
        pattern.join(' + '),
        ['3 + 2', '2 + 3', '3 + 2 + 2', '2 + 3 + 2', '2 + 2 + 3'],
        'A dotted minim lasts three crotchets and a minim lasts two. The bar is in ' + n + '/4.',
        { abc },
      );
    }
  }
  for (const m of [2, 3, 4]) {
    const total = 3 * m,
      notes = 'GABcdeBcdefg'.slice(0, total);
    function bars(groups) {
      let i = 0;
      return score(
        groups
          .map((n) => {
            const part = notes.slice(i, i + n);
            i += n;
            return part;
          })
          .join(' ') + ' |]',
        { meter: total + '/8', unit: '1/8' },
      );
    }
    const good = Array(m).fill(3),
      wrongA = m === 3 ? [2, 2, 2, 3] : Array(total / 2).fill(2);
    const wrongB = [4, 2, ...Array(m - 2).fill(3)];
    illustrated(
      'rhythm',
      'Beat grouping',
      'Which version beams each dotted-crotchet beat separately in ' + total + '/8?',
      [bars(good), bars(wrongA), bars(wrongB)],
      'In ' +
        total +
        '/8 the main beat contains three quavers. There should be ' +
        m +
        ' separate groups of three.',
    );
  }
  const patterns = [
    [0, 1, 3, 2],
    [4, 3, 1, 2],
    [2, 4, 3, 1],
    [3, 1, 0, 2],
  ];
  for (const key of keys.filter((k) => !k.minor && Math.abs(k.count) <= 3))
    for (const ds of patterns) {
      const notes = ds.map((d) => scale(key, d));
      function bar(ns, clef, k) {
        const w = writer(k);
        return score(ns.map(w).join(' ') + ' |]', { key: k, clef, meter: '4/4' });
      }
      for (const clef of ['alto', 'tenor']) {
        const down = notes.map((n) => move(n, -7, -12));
        const wrong = down.map((n, i) => (i === 2 ? move(n, 1, 2) : n));
        const variants = [bar(down, clef, key), bar(wrong, clef, key), bar(notes, clef, key)];
        illustrated(
          'pitch',
          'Melody between clefs',
          'Which ' + clef + '-clef version sounds exactly one octave below the printed melody?',
          variants,
          'All four letters and accidentals stay the same. The new pitches are ' +
            down.map((n) => label(n, true)).join(', ') +
            '.',
          { abc: bar(notes, 'treble', key) },
        );
      }
    }
  for (const key of keys.filter((k) => !k.minor && Math.abs(k.count) <= 2)) {
    const ton = key.tonic;
    for (const [instrument, steps, semitones, interval] of [
      ['clarinet in B♭', 1, 2, 'major second'],
      ['clarinet in A', 2, 3, 'minor third'],
      ['horn in F', 4, 7, 'perfect fifth'],
    ]) {
      const transTonic = move(ton, steps, semitones);
      const newKey = keys.find((k) => !k.minor && label(k.tonic) === label(transTonic));
      if (!newKey) continue;
      const ns = [0, 2, 1, 3].map((i) => scale(key, i));
      const targets = ns.map((n) => move(n, steps, semitones));
      const make = (arr, k) => {
        const w = writer(k);
        return score(arr.map(w).join(' ') + ' |]', { key: k, meter: '4/4' });
      };
      const versions = [
        make(targets, newKey),
        make(
          targets.map((n, i) => (i === 2 ? { ...n, a: n.a === 1 ? 0 : 1 } : n)),
          newKey,
        ),
        make(ns, key),
      ];
      illustrated(
        'pitch',
        'Transposing a phrase',
        'The printed melody is at concert pitch. Which written part for ' +
          instrument +
          ' is a ' +
          interval +
          ' higher?',
        versions,
        'Move every note up a ' +
          interval +
          '. The written line is ' +
          targets.map((n) => label(n, true)).join(', ') +
          ' in ' +
          newKey.name +
          '.',
        { abc: make(ns, key) },
      );
    }
  }
})();
