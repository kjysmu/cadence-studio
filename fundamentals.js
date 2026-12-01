'use strict';
(() => {
  const T = window.Cadence;
  const {
    add,
    score,
    stave,
    keys,
    scale,
    parse,
    pitch,
    move,
    midi,
    label,
    mod,
    signatureText,
    degreeNames,
    ordinal,
  } = T;
  const number = (topic, family, prompt, value, explanation, extras = {}) =>
    add(topic, family, prompt, value, [], explanation, { kind: 'number', ...extras });
  const truth = (topic, family, prompt, value, explanation, extras = {}) =>
    add(topic, family, prompt, value ? 'True' : 'False', [value ? 'False' : 'True'], explanation, extras);
  const metres = {
    '2/4': [2, 'crotchet', 'simple duple'],
    '3/4': [3, 'crotchet', 'simple triple'],
    '4/4': [4, 'crotchet', 'simple quadruple'],
    '2/2': [2, 'minim', 'simple duple'],
    '3/2': [3, 'minim', 'simple triple'],
    '4/2': [4, 'minim', 'simple quadruple'],
    '3/8': [3, 'quaver', 'simple triple'],
    '6/8': [2, 'dotted crotchet', 'compound duple'],
    '9/8': [3, 'dotted crotchet', 'compound triple'],
    '12/8': [4, 'dotted crotchet', 'compound quadruple'],
    '6/4': [2, 'dotted minim', 'compound duple'],
    '9/4': [3, 'dotted minim', 'compound triple'],
    '12/4': [4, 'dotted minim', 'compound quadruple'],
    '6/16': [2, 'dotted quaver', 'compound duple'],
    '9/16': [3, 'dotted quaver', 'compound triple'],
    '12/16': [4, 'dotted quaver', 'compound quadruple'],
  };
  const beatUnits = ['minim', 'crotchet', 'quaver', 'dotted minim', 'dotted crotchet', 'dotted quaver'];
  const classes = [...new Set(Object.values(metres).map((v) => v[2]))];
  for (const [m, [count, unit, category]] of Object.entries(metres)) {
    number(
      'rhythm',
      'Metre',
      'How many ' + unit + ' beats make a complete bar of ' + m + '?',
      count,
      'The pulse is a ' + unit + '. There are ' + count + ' of these beats in each bar of ' + m + '.',
    );
    add(
      'rhythm',
      'Beat unit',
      'Which note is one main beat in ' + m + '?',
      unit,
      beatUnits,
      m + ' is ' + category + ' time. Its main beat is a ' + unit + '.',
    );
    add(
      'rhythm',
      'Metre type',
      'How is ' + m + ' classified?',
      category,
      classes,
      'There are ' +
        count +
        ' main beats, and each divides into ' +
        (category.startsWith('compound') ? 'three' : 'two') +
        ' equal parts.',
    );
  }
  const values = [
    ['breve', 64],
    ['semibreve', 32],
    ['dotted minim', 24],
    ['minim', 16],
    ['double-dotted crotchet', 14],
    ['dotted crotchet', 12],
    ['crotchet', 8],
    ['dotted quaver', 6],
    ['quaver', 4],
    ['semiquaver', 2],
    ['demisemiquaver', 1],
  ];
  for (const [long, longUnits] of values)
    for (const [short, shortUnits] of values) {
      const count = longUnits / shortUnits;
      if (count < 2 || !Number.isInteger(count) || short.startsWith('dotted') || short.startsWith('double'))
        continue;
      number(
        'rhythm',
        'Duration',
        'How many ' + short + 's have the same duration as one ' + long + '?',
        count,
        'Count in demisemiquavers. A ' +
          long +
          ' lasts ' +
          longUnits +
          ' and a ' +
          short +
          ' lasts ' +
          shortUnits +
          ', giving ' +
          count +
          ' equal notes.',
      );
    }
  const groups = [
    [2, 3],
    [3, 2],
    [2, 2, 3],
    [3, 2, 2],
    [2, 3, 2],
  ];
  const tunes = ['GABcdef', 'edcBAGF', 'BAGABcd'];
  for (const pattern of groups)
    for (const notes of tunes) {
      const n = pattern.reduce((s, x) => s + x, 0);
      let offset = 0;
      const bits = pattern.map((x) => {
        const part = notes.slice(offset, offset + x);
        offset += x;
        return part;
      });
      const abc = score(bits.join(' ') + ' |]', { unit: '1/8' });
      add(
        'rhythm',
        'Beaming',
        'Which grouping do the beams show?',
        pattern.join(' + '),
        groups.map((g) => g.join(' + ')).concat('3 + 3'),
        'Read each joined group from left to right. The beams collect ' +
          pattern.join(', then ') +
          ' quavers.',
        { abc },
      );
      add(
        'rhythm',
        'Missing metre',
        'Which time signature with a quaver as the counting unit fits this complete bar?',
        n + '/8',
        ['3/8', '5/8', '6/8', '7/8', '9/8'],
        'The complete bar contains ' + n + ' quavers in groups of ' + pattern.join(' + ') + '.',
        { abc },
      );
    }
  const tuplets = [
    ['quintuplet', 5, 4],
    ['sextuplet', 6, 4],
    ['triplet', 3, 2],
    ['duplet', 2, 3],
  ];
  for (const [name, actual, normal] of tuplets)
    for (const [unit, value] of [
      ['quaver', 4],
      ['semiquaver', 2],
      ['crotchet', 8],
    ]) {
      const denom = 32 / value;
      const abc = score(
        '(' +
          actual +
          ':' +
          normal +
          ':' +
          actual +
          'GABcde'
            .slice(0, actual)
            .split('')
            .join(denom <= 4 ? ' ' : '') +
          ' |]',
        { unit: '1/' + denom },
      );
      number(
        'rhythm',
        'Tuplets',
        'This ' + name + ' occupies the time of how many ordinary ' + unit + 's?',
        normal,
        'The ' + actual + ' equal notes fit into the time normally occupied by ' + normal + ' ' + unit + 's.',
        { abc },
      );
      const time = values.find((x) => x[1] === normal * value);
      if (time)
        add(
          'rhythm',
          'Tuplet values',
          'Which single note has the same total duration as this group?',
          time[0],
          values.map((x) => x[0]),
          'These ' +
            actual +
            ' ' +
            unit +
            's occupy the time of ' +
            normal +
            ' ordinary ones, equal to a ' +
            time[0] +
            '.',
          { abc },
        );
    }
  for (const m of ['5/4', '7/4', '5/8', '7/8', '3/4', '4/4', '6/8', '9/8', '12/8']) {
    const [top, bottom] = m.split('/').map(Number);
    for (const rest of [2, 4, 8, 12, 16]) {
      const total = top * (32 / bottom),
        before = total - rest;
      if (before <= 0) continue;
      const missing = values.find((v) => v[1] === rest);
      const counting = bottom === 8 ? 'quaver' : 'crotchet';
      const whole = Math.floor(before / (32 / bottom)),
        half = before % (32 / bottom);
      const beforeText = [
        whole && whole + ' ' + counting + (whole === 1 ? '' : 's'),
        half && (values.find((v) => v[1] === half) || [])[0],
      ]
        .filter(Boolean)
        .join(' and one ');
      if (!beforeText) continue;
      add(
        'rhythm',
        'Rests',
        'A bar of ' + m + ' begins with ' + beforeText + '. Which single rest fills the remaining duration?',
        missing[0] + ' rest',
        values.map((v) => v[0] + ' rest'),
        'A full bar lasts ' +
          total +
          ' demisemiquavers. The notes use ' +
          before +
          ', leaving ' +
          rest +
          ' for a ' +
          missing[0] +
          ' rest.',
      );
    }
  }
  for (const [a, b, pulses] of [
    ['2/4', '6/8', 2],
    ['3/4', '9/8', 3],
    ['4/4', '12/8', 4],
    ['2/2', '6/4', 2],
    ['3/2', '9/4', 3],
    ['4/2', '12/4', 4],
  ]) {
    add(
      'rhythm',
      'Rewriting metre',
      'Rewrite ' +
        a +
        ' in compound time, keeping ' +
        pulses +
        ' beats and changing each ' +
        (a.endsWith('2') ? 'minim' : 'crotchet') +
        ' beat into its dotted equivalent. Which metre results?',
      b,
      ['3/8', '6/8', '9/8', '12/8', '6/4', '9/4', '12/4'],
      'Each of the ' +
        pulses +
        ' main beats now has three subdivisions. The new time signature is ' +
        b +
        '.',
    );
  }

  const clefAnchors = {
    treble: ['G4', -4, 'G on the second line'],
    bass: ['F3', -5, 'F on the fourth line'],
    alto: ['C4', -6, 'middle C on the third line'],
    tenor: ['C4', -7, 'middle C on the fourth line'],
  };
  function neighbours(n, withOct = false) {
    const pos = n.o * 7 + n.l;
    return [-3, -2, -1, 0, 1, 2, 3]
      .map((i) => label(pitch(mod(pos + i, 7), n.a, Math.floor((pos + i) / 7)), withOct))
      .concat([label({ ...n, a: 0 }, withOct), label({ ...n, a: n.a === 1 ? -1 : 1 }, withOct)]);
  }
  for (const [clef, [anchor, start, reference]] of Object.entries(clefAnchors)) {
    const base = parse(anchor);
    for (let step = start; step < start + 16; step++) {
      const pos = base.o * 7 + base.l + step;
      for (const accidental of [-1, 0, 1]) {
        const n = pitch(mod(pos, 7), accidental, Math.floor(pos / 7));
        const abc = stave([n], { clef });
        add(
          'pitch',
          'Reading clefs',
          'Name the note on this stave.',
          label(n),
          neighbours(n),
          'The ' +
            clef +
            ' clef places ' +
            reference +
            '. Counting to this note gives ' +
            label(n) +
            ' (' +
            label(n, true) +
            ').',
          { abc },
        );
      }
    }
    for (const delta of [-7, 7]) {
      for (let i = 0; i < 5; i++) {
        const n = pitch(i, 0, clef === 'bass' ? 3 : 4),
          target = move(n, delta, delta > 0 ? 12 : -12);
        add(
          'pitch',
          'Octave transposition',
          'Enter the note one octave ' +
            (delta > 0 ? 'above' : 'below') +
            ' the printed note. Middle C is C4.',
          label(target, true),
          [],
          'An octave keeps the same letter name and accidental. From ' +
            label(n, true) +
            ' the destination is ' +
            label(target, true) +
            '.',
          { kind: 'note', abc: stave([n], { clef }), entryClef: delta > 0 ? 'treble' : 'bass' },
        );
      }
    }
  }
  const spellings = [];
  for (let l = 0; l < 7; l++) for (let a = -2; a <= 2; a++) spellings.push(pitch(l, a, 4));
  for (const n of spellings) {
    const equivalents = spellings.filter((s) => s.l !== n.l && mod(midi(s) - midi(n), 12) === 0);
    const answer = equivalents.sort((x, y) => Math.abs(x.a) - Math.abs(y.a))[0];
    const wrong = spellings
      .filter((s) => Math.abs(s.a) < 2 && mod(midi(s) - midi(n), 12) !== 0)
      .map((s) => label(s));
    add(
      'pitch',
      'Enharmonics',
      'Which spelling sounds the same as ' + label(n) + ' on a piano?',
      label(answer),
      wrong,
      'Both ' +
        label(n) +
        ' and ' +
        label(answer) +
        ' reach the same piano key. Their letter names describe different spellings.',
    );
  }
  const instruments = [
    ['clarinet in B♭', 1, 2, 'major second'],
    ['clarinet in A', 2, 3, 'minor third'],
    ['horn in F', 4, 7, 'perfect fifth'],
  ];
  for (const [instrument, letters, semitones, interval] of instruments) {
    for (const name of ['C4', 'D4', 'E4', 'F4', 'G4', 'A4', 'B4', 'Bb4', 'Eb4', 'F#4', 'C#5']) {
      const n = parse(name);
      for (const direction of [-1, 1]) {
        const toConcert = direction === -1,
          target = move(n, letters * direction, semitones * direction);
        const prompt = toConcert
          ? 'A ' +
            instrument +
            ' sounds a ' +
            interval +
            ' below its written part. Which concert pitch sounds here?'
          : 'This is concert pitch. Enter the written note for a ' +
            instrument +
            ', a ' +
            interval +
            ' higher. Middle C is C4.';
        const extras = { abc: stave([n]), kind: toConcert ? 'choice' : 'note', entryClef: 'treble' };
        add(
          'pitch',
          'Transposing instruments',
          prompt,
          label(target, true),
          neighbours(target, true),
          'Move ' +
            (toConcert ? 'down' : 'up') +
            ' a ' +
            interval +
            ' (' +
            semitones +
            ' semitones) from ' +
            label(n, true) +
            ' to ' +
            label(target, true) +
            '.',
          extras,
        );
      }
    }
  }
  // The key signature is visible, but the tonic is not printed in these recognition questions.
  for (const key of keys) {
    const peers = keys.filter((k) => k.minor === key.minor);
    const mode = key.minor ? 'minor' : 'major';
    add(
      'keys',
      'Key signatures',
      'Which ' + mode + ' key uses this signature?',
      key.name,
      peers.map((k) => k.name),
      'The signature has ' +
        signatureText(key.count) +
        '. Its ' +
        mode +
        ' tonic is ' +
        label(key.tonic) +
        '.',
      { abc: score('z4 |]', { key }) },
    );
    add(
      'keys',
      'Signature contents',
      'Which key signature belongs to ' + key.name + '?',
      signatureText(key.count),
      Array.from({ length: 13 }, (_, i) => signatureText(i - 6)),
      key.name + ' is written with ' + signatureText(key.count) + '.',
    );
    const relative = keys.find((k) => k.count === key.count && k.minor !== key.minor);
    add(
      'keys',
      'Relative keys',
      'Which key is the relative ' + (key.minor ? 'major' : 'minor') + ' of ' + key.name + '?',
      relative.name,
      keys.filter((k) => k.minor !== key.minor).map((k) => k.name),
      'Relative keys share a signature. ' +
        key.name +
        ' and ' +
        relative.name +
        ' both use ' +
        signatureText(key.count) +
        '.',
    );
    for (let d = 1; d < 7; d++) {
      const form = key.minor ? 'harmonic' : 'natural';
      const n = scale(key, d, form);
      const title = key.minor ? label(key.tonic) + ' harmonic minor' : key.name;
      add(
        'keys',
        'Scale degrees',
        'What is the ' + degreeNames[d] + ' of ' + title + '?',
        label(n),
        neighbours(n),
        'The ' +
          degreeNames[d] +
          ' is degree ' +
          (d + 1) +
          '. Count from ' +
          label(key.tonic) +
          ' through the scale to ' +
          label(n) +
          '.',
      );
      if (!key.minor || d < 6)
        truth(
          'keys',
          'Degree recognition',
          'In ' + title + ', the printed note is the ' + degreeNames[d % 2 ? d : (d + 1) % 7] + '.',
          Boolean(d % 2),
          'In this scale ' + label(n) + ' is the ' + degreeNames[d] + ', degree ' + (d + 1) + '.',
          { abc: stave([n], { key }) },
        );
    }
    if (key.minor)
      for (const [form, dir] of [
        ['harmonic', 'ascending'],
        ['melodic', 'ascending'],
        ['natural', 'descending'],
      ]) {
        const displayForm = form === 'natural' ? 'melodic' : form;
        for (const degree of [5, 6]) {
          const n = scale(key, degree, form);
          add(
            'keys',
            'Minor scale forms',
            'In the ' +
              dir +
              ' ' +
              label(key.tonic) +
              ' ' +
              displayForm +
              ' minor scale, how is degree ' +
              (degree + 1) +
              ' spelt?',
            label(n),
            [...neighbours(n), ...[-2, -1, 0, 1, 2].map((a) => label({ ...n, a }))],
            'The ' +
              dir +
              ' form uses ' +
              label(n) +
              ' as degree ' +
              (degree + 1) +
              '. ' +
              (form === 'natural'
                ? 'In classical melodic minor the descending form follows the key signature.'
                : form === 'harmonic'
                  ? 'Harmonic minor raises degree 7 in both directions.'
                  : 'Ascending melodic minor raises degrees 6 and 7.'),
          );
        }
      }
    const tones = Array.from({ length: 7 }, (_, i) => scale(key, i, key.minor ? 'harmonic' : 'natural'));
    const formName = key.minor ? label(key.tonic) + ' harmonic minor' : key.name;
    const outside = spellings
      .filter((n) => Math.abs(n.a) < 2 && !tones.some((t) => t.l === n.l && t.a === n.a))
      .map((n) => label(n));
    add(
      'keys',
      'Scale membership',
      'Select both notes spelt as they appear in ' + formName + '.',
      [label(tones[2]), label(tones[5])],
      outside,
      'The scale is ' + tones.map((n) => label(n)).join(' · ') + '.',
      { kind: 'multi' },
    );
  }
  for (const n of T.keys.filter((k) => !k.minor).map((k) => k.tonic)) {
    const above = move(n, 1, 1);
    add(
      'keys',
      'Chromatic scale',
      'A chromatic scale rises from ' + label(n) + '. Which listed note sounds one semitone higher?',
      label(above),
      spellings.filter((p) => Math.abs(p.a) <= 1 && mod(midi(p) - midi(n), 12) !== 1).map((p) => label(p)),
      'A chromatic scale moves in semitones. ' +
        label(above) +
        ' is one piano key higher than ' +
        label(n) +
        '.',
    );
  }
})();
