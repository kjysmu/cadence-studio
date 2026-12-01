'use strict';
(() => {
  const { add, keys, scale, label, midi, writer, ordinal, passages } = window.Cadence;
  // Each inner group is one beat (or one unequal beat group) in quaver units.
  const metres = {
    '2/4': [
      [[1, 1], [2]],
      [[2], [1, 1]],
    ],
    '3/4': [
      [[2], [1, 1], [2]],
      [[1, 1], [2], [1, 1]],
    ],
    '4/4': [
      [[1, 1], [2], [2], [1, 1]],
      [[2], [1, 1], [1, 1], [2]],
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
    ],
    '9/8': [
      [[2, 1], [3], [1, 1, 1]],
      [[1, 2], [1, 1, 1], [3]],
    ],
    '5/8': [
      [
        [1, 1],
        [1, 1, 1],
      ],
      [[2], [2, 1]],
    ],
    '7/8': [
      [[1, 1], [2], [2, 1]],
      [[2], [1, 1], [1, 1, 1]],
    ],
  };
  const studies = [
    ['Reed dance', '6/8', [0, 2, 4, 5, 4], [3, 2, 1, 2, 4], 'Allegro', 'briskly', 'mf', 4, 0],
    ['By the mill', '6/8', [2, 1, 0, 4, 2], [5, 3, 2, 1, 0], 'Dolce', 'sweetly', 'p', 3, 0],
    ['Little semaphore', '2/4', [4, 3, 2], [1, 2, 4], 'Marcato', 'with emphasis', 'f', 0, 4],
    ['Copper bells', '3/4', [0, 4, 5, 2], [3, 4, 5, 3, 1], 'Cantando', 'in a singing style', 'mp', 4, 0],
    ['The glasshouse', '9/8', [2, 3, 4, 5, 4, 2], [3, 1, 2, 3, 4, 2], 'Tranquillo', 'calmly', 'pp', 3, 0],
    ['A crooked path', '5/8', [0, 2, 4, 3, 1], [3, 2, 4], 'Leggiero', 'lightly', 'mp', 1, 4],
    ['Steps in seven', '7/8', [2, 4, 1, 3, 2], [3, 2, 1, 4, 3, 2], 'Con spirito', 'with spirit', 'f', 4, 0],
    [
      'Tide tables',
      '4/4',
      [0, 1, 2, 4, 5, 4],
      [3, 2, 1, 2, 3, 4],
      'Andante',
      'at a walking pace',
      'mf',
      3,
      0,
    ],
    ['The blue gate', '2/4', [2, 1, 0], [4, 5, 3], 'Lento', 'slowly', 'p', 4, 0],
    ['From the balcony', '3/4', [4, 2, 3, 5], [3, 2, 0, 2, 1], 'Maestoso', 'majestically', 'ff', 0, 4],
    [
      'Rain on slate',
      '9/8',
      [4, 2, 0, 1, 3, 4],
      [5, 4, 3, 1, 2, 0],
      'Sostenuto',
      'in a sustained manner',
      'mp',
      4,
      0,
    ],
    ['Fox tracks', '5/8', [4, 2, 1, 0, 2], [5, 4, 1], 'Allegretto', 'fairly briskly', 'p', 3, 0],
  ];
  const dynNames = {
    pp: 'Very softly',
    p: 'Softly',
    mp: 'Moderately softly',
    mf: 'Moderately loudly',
    f: 'Loudly',
    ff: 'Very loudly',
  };
  const roman = { 0: 'I', 1: 'II', 3: 'IV', 4: 'V' };
  const timeSignatures = Object.keys(metres);
  function length(n) {
    return n === 1 ? '' : String(n);
  }
  function held(token, groups) {
    const value = groups.reduce((n, g) => n + g, 0);
    if ([2, 3, 4, 6, 8, 12].includes(value)) return token + value;
    return groups.map((g) => token + length(g)).join('- ');
  }
  for (const key of keys.filter((k) => ['C major', 'F major', 'G major', 'D major'].includes(k.name))) {
    for (const [title, meter, degrees1, degrees2, direction, meaning, dyn, penultimate, last] of studies) {
      const [rhythm1, rhythm2] = metres[meter];
      const beats = rhythm1.map((group) => group.reduce((a, b) => a + b, 0)),
        total = beats.reduce((a, b) => a + b, 0);
      function melody(degrees, groups) {
        const w = writer(key);
        let index = 0;
        return groups
          .map((g) => g.map((n) => w(scale(key, degrees[index++])) + length(n)).join(''))
          .join(' ');
      }
      function chord(root) {
        const w = writer(key);
        return (
          '[' +
          [0, 2, 4]
            .map((d) => scale(key, root + d))
            .map((n) => w({ ...n, o: n.o - 2 }))
            .join('') +
          ']'
        );
      }
      const firstBass = beats
        .map((duration, i) => (i === 1 ? 'z' : chord(i === 0 ? 0 : 4)) + length(duration))
        .join(' ');
      const upper = [
        '"^' + direction + '"!' + dyn + '!' + melody(degrees1, rhythm1),
        melody(degrees2, rhythm2),
        held(writer(key)(scale(key, penultimate + 2)), beats),
        held(writer(key)(scale(key, last)), beats),
      ];
      const lower = [
        firstBass,
        held(chord(3), beats),
        held(chord(penultimate), beats),
        held(chord(last), beats),
      ];
      const abc =
        'X:1\n%%score { R L }\nM:' +
        meter +
        '\nL:1/8\nV:R clef=treble\nV:L clef=bass\nK:' +
        key.abc +
        '\n[V:R] ' +
        upper.join(' | ') +
        ' |]\n[V:L] ' +
        lower.join(' | ') +
        ' |]';
      const group = title + ' / ' + key.name;
      const meta = { abc, passage: group, caption: title + ' · Piano', wide: true };
      const ids = [];
      function ask(family, prompt, answer, other, why, kind = 'choice') {
        ids.push(add('context', family, prompt, answer, other, why, { ...meta, kind }).id);
      }
      const pitches = degrees2.map((d) => scale(key, d));
      const notes2 = pitches.map((n) => label(n, true)).join(', ');
      const highest = pitches.reduce((a, b) => (midi(a) >= midi(b) ? a : b));
      const possiblePitches = Array.from({ length: 7 }, (_, i) => label(scale(key, i), true));
      const interval = Math.abs(degrees1[0] - degrees1[1]) + 1;
      const pair = degrees1.slice(0, 2).map((d) => label(scale(key, d), true));
      const cadence = last === 4 ? 'Imperfect' : penultimate === 4 ? 'Perfect' : 'Plagal';
      ask(
        'Reading an interval',
        'By number, what is the interval between the first two right-hand notes?',
        ordinal(interval),
        ['2nd', '3rd', '4th', '5th', '6th'],
        'Count both ends from ' +
          pair[0] +
          ' to ' +
          pair[1] +
          '. The interval covers ' +
          interval +
          ' letter names.',
      );
      ask(
        'Cadence in context',
        'Read the final two bass chords in ' + key.name + '. Which cadence do they form?',
        cadence,
        ['Perfect', 'Plagal', 'Imperfect'],
        'The roots are ' +
          label(scale(key, penultimate)) +
          ' and ' +
          label(scale(key, last)) +
          '. This is ' +
          roman[penultimate] +
          '–' +
          roman[last] +
          ', a ' +
          cadence.toLowerCase() +
          ' cadence.',
      );
      ask(
        'Counting the bar',
        'How many quaver units fit in a complete bar of this piece?',
        total,
        [],
        meter + ' has ' + total + ' quaver units. The first bar groups them as ' + beats.join(' + ') + '.',
        'number',
      );
      ask(
        'Reading the metre',
        'Which time signature appears at the start of both parts?',
        meter,
        timeSignatures,
        'The upper and lower figures on each stave read ' + meter + '.',
      );
      ask(
        'Reading dynamics',
        'How loudly should the opening be played?',
        dynNames[dyn],
        Object.values(dynNames),
        'The initial dynamic is ' + dyn + ', meaning ' + dynNames[dyn].toLowerCase() + '.',
      );
      ask(
        'Reading a direction',
        'How should the opening direction affect the performance?',
        meaning,
        studies.map((s) => s[5]),
        direction + ' asks the pianist to play ' + meaning + '.',
      );
      ask(
        'Melodic detail',
        'Which pitch starts bar 2 of the right hand? Middle C is C4.',
        label(pitches[0], true),
        possiblePitches,
        'The right-hand pitches in bar 2, including the key signature, are ' + notes2 + '.',
      );
      ask(
        'Extremes of pitch',
        'Which pitch is the highest in the right hand in bar 2? Middle C is C4.',
        label(highest, true),
        possiblePitches,
        'Bar 2 reads ' + notes2 + '. Its highest pitch is ' + label(highest, true) + '.',
      );
      ask(
        'Reading a rest',
        'For how many quaver units is the left hand silent in bar 1?',
        beats[1],
        [],
        'The left hand rests for the entire second group. That rest lasts ' + beats[1] + ' quaver units.',
        'number',
      );
      ask(
        'Tonal centre',
        'Which major key fits the opening signature?',
        key.name,
        keys.filter((k) => !k.minor).map((k) => k.name),
        'The key signature has ' +
          window.Cadence.signatureText(key.count) +
          '. Its major tonic is ' +
          label(key.tonic) +
          '.',
      );
      ask(
        'Counting attacks',
        'How many separate melody notes does the right hand play in bar 1?',
        degrees1.length,
        [],
        'Read the noteheads in the beat groups. There are ' +
          rhythm1.map((g) => g.length).join(' + ') +
          ' = ' +
          degrees1.length +
          ' separate attacks.',
        'number',
      );
      const tally = degrees2.filter((d) => d === 4).length;
      ask(
        'Counting a scale degree',
        'How many times does the dominant of ' + key.name + ' occur in bar 2 of the right hand?',
        tally,
        [],
        'The dominant is ' +
          label(scale(key, 4)) +
          '. In bar 2 the notes are ' +
          notes2 +
          ', giving ' +
          tally +
          ' ' +
          (tally === 1 ? 'occurrence' : 'occurrences') +
          '.',
        'number',
      );
      passages.set(group, ids);
    }
  }
})();
