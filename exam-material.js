'use strict';
(() => {
  const T = window.Cadence;
  const { add, keys, keyByName, scale, label, move, writer, score, midi, ordinal } = T;
  // Later material is available in topic drills and fresh mocks. Edition 1 stays reproducible.
  const later = { catalogueEdition: 2 };
  for (const [term, answer, wrong, explanation] of [
    [
      'alla breve',
      'Two minim beats in a usual 2/2 bar',
      ['Two crotchet beats in a 2/2 bar', 'Three minim beats in a bar', 'Gradually double the speed'],
      'Alla breve is cut time, normally 2/2. Each minim beat contains two crotchets, so the bar contains four crotchets in total.',
    ],
    [
      'come prima',
      'As before',
      ['Always twice as fast', 'Gradually louder', 'With the mute'],
      'Come prima restores the earlier manner of performance. Read the context: it is broader than the tempo-only instructions a tempo and tempo primo.',
    ],
    [
      'sforzato',
      'Give a forceful accent',
      ['Gradually become louder', 'Play very quietly throughout', 'Hold the note twice as long'],
      'Sforzato and sforzando indicate a forceful emphasis, often abbreviated sf or sfz. A crescendo instead asks for a gradual increase.',
    ],
  ])
    add(
      'terms',
      'Performance directions',
      'How should a player interpret “' + term + '”?',
      answer,
      wrong,
      explanation,
      later,
    );

  function illustrated(topic, family, prompt, variants, why, meta) {
    const options = variants.map((_, i) => 'Option ' + (i + 1));
    return add(topic, family, prompt, options[0], options.slice(1), why, {
      ...later,
      ...meta,
      examples: Object.fromEntries(options.map((option, i) => [option, variants[i]])),
    });
  }
  for (const note of ['C', 'D', 'E', 'G']) {
    illustrated(
      'rhythm',
      'Beaming',
      'In 4/4, choose the version that shows the boundary between beats 2 and 3 while keeping a continuous sound across it.',
      [
        note + '2 ' + note + '2- ' + note + '2 ' + note + '2',
        note + '2 ' + note + '4 ' + note + '2',
        note + '2 ' + note + '2 ' + note + '2 ' + note + '2',
      ].map((body) => score(body + ' |]', { meter: '4/4', unit: '1/8' })),
      'A crotchet on beat 2 tied to a crotchet on beat 3 makes one minim-length sound and shows the middle of the bar. The unsplit minim hides that boundary; the untied crotchets make separate attacks.',
      { abc: score(note + '2 ' + note + '4 ' + note + '2 |]', { meter: '4/4', unit: '1/8' }) },
    );
    illustrated(
      'rhythm',
      'Rests',
      'A 4/4 bar begins with this quaver. Which completion shows the remaining silence and the main half-bar division clearly?',
      [note + ' z z2 z4', note + ' z3 z4', note + ' z z6'].map((body) =>
        score(body + ' |]', { meter: '4/4', unit: '1/8' }),
      ),
      'A quaver rest completes beat 1, a crotchet rest fills beat 2, and a minim rest fills beats 3–4. All versions have eight quaver units, but only this grouping preserves both the first beat and the half-bar boundary.',
      { abc: score(note + ' |]', { meter: 'none', unit: '1/8' }) },
    );
  }

  const conversions = [
    ['B♭ clarinet', 'written to concert', -1, -2, 'down a major second'],
    ['B♭ clarinet', 'concert to written', 1, 2, 'up a major second'],
    ['clarinet in A', 'written to concert', -2, -3, 'down a minor third'],
    ['clarinet in A', 'concert to written', 2, 3, 'up a minor third'],
    ['horn in F', 'written to concert', -4, -7, 'down a perfect fifth'],
    ['horn in F', 'concert to written', 4, 7, 'up a perfect fifth'],
  ];
  for (const keyName of ['C major', 'G major', 'D major', 'F major', 'A minor']) {
    const sourceKey = keyByName[keyName];
    const source = [0, 2, 1, 3, 4, 4, 6, 7].map((d) => scale(sourceKey, d, 'harmonic'));
    source[3] = move(source[3], 0, 1); // A raised fourth, independently checked in the destination.
    function phrase(notes, key) {
      const rhythms = [
        [2, 1, 1, 2, 2],
        [2, 2, 4],
      ];
      let index = 0;
      const body = rhythms
        .map((durations) => {
          const w = writer(key);
          return durations.map((duration) => w(notes[index++]) + duration).join(' ');
        })
        .join(' | ');
      return score(body + ' |]', { key, meter: '4/4', unit: '1/8' });
    }
    for (const [instrument, direction, steps, semitones, interval] of conversions) {
      const tonic = move(sourceKey.tonic, steps, semitones),
        destination = keys.find((k) => k.minor === sourceKey.minor && label(k.tonic) === label(tonic));
      if (!destination) continue;
      const target = source.map((n) => move(n, steps, semitones));
      const changed = target.map((n, i) => (i === 3 ? { ...n, a: n.a - 1 } : n));
      const reverse = source.map((n) => move(n, -steps, -semitones));
      const reverseTonic = move(sourceKey.tonic, -steps, -semitones);
      const reverseKey = keys.find(
        (k) => k.minor === sourceKey.minor && label(k.tonic) === label(reverseTonic),
      );
      const candidates = [
        phrase(target, destination),
        phrase(changed, destination),
        phrase(reverse, reverseKey || sourceKey),
      ];
      illustrated(
        'pitch',
        'Transposing a phrase',
        'Convert this two-bar phrase for ' +
          instrument +
          ' from ' +
          direction +
          ' pitch. Which version moves ' +
          interval +
          '?',
        candidates,
        'Move ' +
          interval +
          ': ' +
          sourceKey.name +
          ' becomes ' +
          destination.name +
          '. The result is ' +
          target.map((n) => label(n, true)).join(', ') +
          '. The raised fourth must keep its chromatic alteration. Check every letter and semitone distance, then preserve the rhythm. One alternative loses that alteration; the other reverses the transposition.',
        {
          abc: phrase(source, sourceKey),
          transposition: { steps, semitones, sourceKey: sourceKey.name, destinationKey: destination.name },
        },
      );
    }
  }

  const romans = { 0: 'I', 1: 'II', 3: 'IV', 4: 'V' };
  const cadencePatterns = [
    [1, 4, 0, 4, 0],
    [0, 4, 1, 4, 0],
    [3, 4, 0, 3, 0],
    [1, 4, 3, 4, 0],
  ];
  for (const keyName of ['C major', 'G major', 'D major', 'F major']) {
    const key = keyByName[keyName];
    for (const [patternIndex, roots] of cadencePatterns.entries()) {
      const markedBars = [2, 3, 5, 6, 7],
        allRoots = [0, 3, roots[0], roots[1], 0, roots[2], roots[3], roots[4]];
      const body = allRoots
        .map((root, bar) => {
          const w = writer(key),
            marker = markedBars.includes(bar) ? '"^' + 'ABCDE'[markedBars.indexOf(bar)] + '"' : '';
          const ordering = patternIndex % 2 ? [4, 2, 0] : [0, 2, 4];
          return marker + ordering.map((d) => w(scale(key, root + d))).join(' ');
        })
        .map((bar, index) => bar + (index === 3 ? ' ||\n' : index === 7 ? ' |]' : ' |'))
        .join(' ');
      const abc = score(body, { key, meter: '3/4' });
      for (const [point, root] of roots.entries()) {
        const tones = [0, 2, 4].map((d) => label(scale(key, root + d))).join('–'),
          ending = roots[3] === 3 ? 'IV–I is plagal' : 'V–I is perfect';
        add(
          'chords',
          'Choosing harmony',
          'In ' +
            keyName +
            ', choose I, II, IV or V for the whole bar marked ' +
            'ABCDE'[point] +
            '. All three melody notes in that bar are chord tones.',
          romans[root],
          ['I', 'II', 'IV', 'V'],
          'The marked span contains ' +
            tones +
            ', the notes of ' +
            romans[root] +
            ' in ' +
            keyName +
            '. The other chords each miss at least one of these notes. Across A–E the choices are ' +
            roots.map((r) => romans[r]).join('–') +
            '. A–B ends on V, so it is imperfect; at D–E, ' +
            ending +
            '. II is the minor supertonic triad in a major key.',
          {
            ...later,
            abc,
            wide: true,
            caption: 'Cadence study ' + (patternIndex + 1) + ' · two phrases',
            harmonyBar: markedBars[point],
            cadenceStudy: true,
          },
        );
      }
    }
  }

  const rhythms = {
    '2/4': [
      [[1, 1], [2]],
      [[2], [1, 1]],
      [[2], [2]],
      [[2], [1, 1]],
      [[1, 1], [2]],
    ],
    '3/4': [
      [[1, 1], [2], [1, 1]],
      [[2], [1, 1], [2]],
      [[2], [2], [2]],
      [[2], [1, 1], [2]],
      [[2], [2], [2]],
    ],
    '4/4': [
      [[1, 1], [2], [1, 1], [2]],
      [[2], [1, 1], [2], [1, 1]],
      [[2], [2], [2], [2]],
      [[2], [2], [1, 1], [2]],
      [[2], [2], [4]],
    ],
    '6/8': [
      [
        [1, 1, 1],
        [2, 1],
      ],
      [
        [2, 1],
        [1, 1, 1],
      ],
      [[3], [3]],
      [[3], [1, 1, 1]],
      [[1, 1, 1], [3]],
    ],
  };
  const ensembles = [
    { names: ['Flute', 'Cello'], clef: 'treble', octave: 0 },
    { names: ['Viola', 'Cello'], clef: 'alto', octave: -1 },
    { names: ['Cello', 'Bassoon'], clef: 'tenor', octave: 0 },
    { names: ['Oboe', 'Bassoon'], clef: 'treble', octave: 0 },
  ];
  const studies = [
    ['Willow bridge', 0, '3/4', [0, 2, 4, 5, 4], [3, 2, 1, 3], 4, 0, 'Dolce', 'Sweetly', 'p'],
    [
      'Across the courtyard',
      0,
      '6/8',
      [2, 4, 5, 4, 2],
      [1, 3, 2, 1, 0],
      3,
      0,
      'Andante',
      'At a walking pace',
      'mp',
    ],
    [
      'Amber thread',
      1,
      '4/4',
      [4, 2, 3, 1, 0, 2],
      [3, 5, 4, 2, 1, 0],
      1,
      4,
      'Cantabile',
      'In a singing manner',
      'mf',
    ],
    ['Turning leaves', 1, '2/4', [0, 4, 2], [1, 3, 4], 4, 0, 'Allegretto', 'Fairly lively', 'p'],
    ['Stone arch', 2, '3/4', [2, 0, 1, 3, 2], [4, 5, 3, 2], 3, 0, 'Sostenuto', 'In a sustained manner', 'mp'],
    ['Evening train', 2, '6/8', [4, 2, 1, 0, 2], [3, 4, 5, 3, 1], 4, 0, 'Tranquillo', 'Calmly', 'p'],
    [
      'A small procession',
      3,
      '4/4',
      [0, 1, 3, 2, 4, 5],
      [5, 4, 2, 3, 1, 0],
      0,
      4,
      'Maestoso',
      'Majestically',
      'f',
    ],
    ['Weather vane', 3, '2/4', [4, 3, 1], [2, 4, 5], 4, 0, 'Leggiero', 'Lightly', 'mp'],
  ];
  const dynamicNames = { p: 'Quietly', mp: 'Moderately quietly', mf: 'Moderately loudly', f: 'Loudly' };
  for (const keyName of ['C major', 'G major', 'D major', 'F major']) {
    const key = keyByName[keyName];
    for (const [
      title,
      ensembleIndex,
      meter,
      first,
      second,
      penultimate,
      last,
      direction,
      meaning,
      dynamic,
    ] of studies) {
      const ensemble = ensembles[ensembleIndex],
        groups = rhythms[meter],
        total = groups[0].flat().reduce((a, b) => a + b, 0),
        upperPitch = (degree) => {
          const n = scale(key, degree);
          return { ...n, o: n.o + ensemble.octave };
        };
      const sourcePitches = [];
      function bar(degrees, pattern, index) {
        const w = writer(key),
          notes = [];
        let position = 0;
        const body = pattern
          .map((group) =>
            group
              .map((duration) => {
                let n = upperPitch(degrees[position % degrees.length]);
                if (index === 2 && position === 1) n = move(n, 0, 1);
                const silent = index === 3 && position === 0;
                position++;
                if (!silent) notes.push(n);
                return (silent ? 'z' : w(n)) + (duration === 1 ? '' : duration);
              })
              .join(''),
          )
          .join(' ');
        sourcePitches.push(notes);
        return body;
      }
      const upper = [
        '"^' + direction + '"!' + dynamic + '!' + bar(first, groups[0], 0),
        bar(second, groups[1], 1),
        bar([4, 3, 2, 1], groups[2], 2),
        bar([0, 2, 4, 2, 1], groups[3], 3),
        bar([penultimate, penultimate + 2, penultimate + 4, penultimate], groups[4], 4),
        bar([last, last + 2, last + 4, last], groups[4], 5),
      ];
      const lower = [0, 3, 4, 0, penultimate, last].map((degree) => {
        const n = scale(key, degree);
        return writer(key)({ ...n, o: n.o - 2 }) + total;
      });
      const abc =
        'X:1\n%%score [ U B ]\n%%barnumbers 1\nM:' +
        meter +
        '\nL:1/8\nV:U clef=' +
        ensemble.clef +
        ' name="' +
        ensemble.names[0] +
        '"\nV:B clef=bass name="' +
        ensemble.names[1] +
        '"\nK:' +
        key.abc +
        '\n[V:U] ' +
        upper.slice(0, 3).join(' | ') +
        ' |\n[V:B] ' +
        lower.slice(0, 3).join(' | ') +
        ' |\n[V:U] ' +
        upper.slice(3).join(' | ') +
        ' |]\n[V:B] ' +
        lower.slice(3).join(' | ') +
        ' |]';
      const passage = title + ' / ' + keyName,
        ids = [];
      const meta = {
        ...later,
        abc,
        passage,
        caption: title + ' · ' + ensemble.names.join(' and '),
        wide: true,
        bars: 6,
      };
      function ask(family, prompt, answer, other, why, kind = 'choice') {
        ids.push(add('context', family, prompt, answer, other, why, { ...meta, kind }).id);
      }
      const interval = Math.abs(first[1] - first[0]) + 1,
        notes2 = sourcePitches[1],
        highest = notes2.reduce((a, b) => (midi(a) > midi(b) ? a : b)),
        cadence = last === 4 ? 'Imperfect' : penultimate === 4 ? 'Perfect' : 'Plagal',
        possible = Array.from({ length: 8 }, (_, i) => label(upperPitch(i), true));
      ask(
        'Reading an interval',
        'By number, what interval separates the first two notes of the ' +
          ensemble.names[0].toLowerCase() +
          ' part?',
        ordinal(interval),
        ['2nd', '3rd', '4th', '5th', '6th'],
        'Read the ' +
          ensemble.clef +
          ' clef: the notes are ' +
          sourcePitches[0]
            .slice(0, 2)
            .map((n) => label(n, true))
            .join(' and ') +
          '. Count both letter names to obtain a ' +
          ordinal(interval) +
          '.',
      );
      ask(
        'Cadence in context',
        'Using the melody and bass in bars 5–6, identify the final cadence in ' + keyName + '.',
        cadence,
        ['Perfect', 'Plagal', 'Imperfect'],
        'Bar 5 outlines ' +
          romans[penultimate] +
          ' above its root in the lower part. Bar 6 outlines ' +
          romans[last] +
          '. ' +
          romans[penultimate] +
          '–' +
          romans[last] +
          ' is a ' +
          cadence.toLowerCase() +
          ' cadence. Read the two parts together.',
      );
      ask(
        'Counting the bar',
        'How many quaver units fill one complete bar?',
        total,
        [],
        meter + ' requires ' + total + ' quavers per bar, including rests.',
        'number',
      );
      ask(
        'Reading the metre',
        'Which time signature is printed for this duet?',
        meter,
        Object.keys(rhythms),
        'The signature shown at the opening is ' +
          meter +
          '. Read both figures before considering the grouping.',
      );
      ask(
        'Reading dynamics',
        'How loud is the opening of the upper part?',
        dynamicNames[dynamic],
        Object.values(dynamicNames),
        'The upper part begins ' + dynamic + ', meaning ' + dynamicNames[dynamic].toLowerCase() + '.',
      );
      ask(
        'Reading a direction',
        'How should the opening word affect the upper part’s performance?',
        meaning,
        studies.map((s) => s[8]),
        direction + ' means ' + meaning.toLowerCase() + '.',
      );
      ask(
        'Melodic detail',
        'Name the first pitch in bar 2 of the ' + ensemble.names[0].toLowerCase() + ' part. Middle C is C4.',
        label(notes2[0], true),
        possible,
        'Use the ' +
          ensemble.clef +
          ' clef and ' +
          keyName +
          ' signature. Bar 2 reads ' +
          notes2.map((n) => label(n, true)).join(', ') +
          '.',
      );
      ask(
        'Extremes of pitch',
        'What is the highest pitch in bar 2 of the upper part? Middle C is C4.',
        label(highest, true),
        possible,
        'Bar 2 has ' +
          notes2.map((n) => label(n, true)).join(', ') +
          '. The highest is ' +
          label(highest, true) +
          '. Compare sounding pitches, not the two parts’ different stave positions.',
      );
      ask(
        'Counting attacks',
        'How many separate notes begin in bar 4 of the upper part? Do not count rests.',
        sourcePitches[3].length,
        [],
        'The bar begins with a rest. The ' +
          sourcePitches[3].length +
          ' following noteheads each start a separate sound.',
        'number',
      );
      ask(
        'Tonal centre',
        'Which major key fits this opening signature?',
        key.name,
        keys.filter((k) => !k.minor).map((k) => k.name),
        'The signature contains ' +
          T.signatureText(key.count) +
          '. Its major tonic is ' +
          label(key.tonic) +
          '; the closing harmony confirms the tonal context.',
      );
      T.passages.set(passage, ids);
    }
  }
})();
