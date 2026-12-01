'use strict';
(() => {
  const T = window.Cadence;
  const { add, keys, pitch, label, move, midi, scale, writer, score, degreeNames } = T;
  const majors = keys.filter((k) => !k.minor);

  function fillBar(count, letters) {
    const notes = [];
    for (const unit of [8, 6, 4, 3, 2, 1]) {
      if (unit > count) continue;
      notes.push(letters[notes.length % letters.length] + (unit === 1 ? '' : unit));
      count -= unit;
    }
    return notes.join(' ');
  }
  for (const meter of ['2/4', '3/4', '4/4', '5/8', '6/8', '7/8', '9/8', '12/8']) {
    const [top, bottom] = meter.split('/').map(Number);
    const barLength = (top * 8) / bottom;
    for (const left of [1, 2, 3, 4, 6, 8])
      for (const right of [1, 2, 3, 4, 6, 8]) {
        if (left >= barLength || right >= barLength) continue;
        const body =
          fillBar(barLength - left, 'GA') +
          ' B' +
          left +
          '- | B' +
          right +
          ' ' +
          fillBar(barLength - right, 'dc') +
          ' |]';
        add(
          'rhythm',
          'Ties across bar lines',
          'How many quavers long is the sound held across the bar line?',
          left + right,
          [],
          'The tied B lasts ' +
            left +
            ' quaver ' +
            (left === 1 ? 'unit' : 'units') +
            ' in bar 1 and ' +
            right +
            ' in bar 2. Keep the sound going across the line for ' +
            (left + right) +
            ' in total.',
          { kind: 'number', abc: score(body, { meter, unit: '1/8' }) },
        );
      }
  }

  const registers = { treble: 4, alto: 4, tenor: 3, bass: 3 };
  for (const key of majors)
    for (const [clef, octave] of Object.entries(registers)) {
      for (let letter = 0; letter < 7; letter++) {
        const normal = pitch(letter, key.alter[letter], octave);
        const altered = { ...normal, a: normal.a ? 0 : letter % 2 ? 1 : -1 };
        const other = pitch((letter + 2) % 7, key.alter[(letter + 2) % 7], octave);
        for (const cross of [false, true]) {
          const w = writer(key),
            next = writer(key);
          const line = cross
            ? w(altered) + ' ' + w(other) + ' | ' + next(other) + ' ' + next(normal) + ' |]'
            : w(other) + ' ' + w(altered) + ' ' + w(other) + ' ' + w(altered) + ' |]';
          const note = cross ? normal : altered;
          const wrong = [-2, -1, 0, 1, 2].filter((a) => a !== note.a).map((a) => label({ ...note, a }, true));
          add(
            'pitch',
            'Accidentals in a bar',
            'What is the last note in the printed music? Middle C is C4.',
            label(note, true),
            wrong,
            cross
              ? 'The first bar changes ' +
                  label(normal, true) +
                  ' to ' +
                  label(altered, true) +
                  '. At the bar line that accidental expires. In ' +
                  key.name +
                  ' the final note is ' +
                  label(normal, true) +
                  '.'
              : 'The accidental on the second note sets ' +
                  label(altered, true) +
                  '. Its next occurrence is on the same stave position in the same bar, so it still sounds as ' +
                  label(altered, true) +
                  '.',
            { abc: score(line, { key, clef, meter: cross ? '2/4' : '4/4' }) },
          );
        }
      }
    }

  for (const key of keys) {
    for (const [instrument, letters, semitones, interval] of [
      ['B♭ clarinet', 1, 2, 'major second'],
      ['clarinet in A', 2, 3, 'minor third'],
      ['horn in F', 4, 7, 'perfect fifth'],
    ]) {
      for (const dir of [-1, 1]) {
        const target = move(key.tonic, dir * letters, dir * semitones);
        const otherKey = keys.find(
          (k) => k.minor === key.minor && k.tonic.l === target.l && k.tonic.a === target.a,
        );
        if (!otherKey) continue;
        const prompt =
          dir === 1
            ? 'A melody in concert ' +
              key.name +
              ' is being copied for ' +
              instrument +
              '. Which written key is a ' +
              interval +
              ' higher?'
            : 'A part for ' +
              instrument +
              ' is written in ' +
              key.name +
              '. Which concert key sounds a ' +
              interval +
              ' lower?';
        add(
          'keys',
          'Transposing a key',
          prompt,
          otherKey.name,
          keys.filter((k) => k.minor === key.minor).map((k) => k.name),
          'Move the tonic ' +
            label(key.tonic) +
            ' ' +
            (dir === 1 ? 'up' : 'down') +
            ' a ' +
            interval +
            ' to ' +
            label(target) +
            '. Keep the ' +
            (key.minor ? 'minor' : 'major') +
            ' mode. ' +
            otherKey.name +
            ' has ' +
            T.signatureText(otherKey.count) +
            '.',
        );
      }
    }
    for (const clef of ['treble', 'alto', 'tenor', 'bass'])
      for (let start = 0; start < 7; start++) {
        const form = key.minor ? 'harmonic' : 'natural',
          name = key.minor ? label(key.tonic) + ' harmonic minor' : key.name;
        const ns = [start + 2, start, start + 1].map((i) => {
          const n = scale(key, i, form);
          return { ...n, o: n.o - (clef === 'bass' || clef === 'tenor' ? 1 : 0) };
        });
        const w = writer(key);
        const answer = degreeNames[start],
          abc = score(ns.map(w).join(' ') + ' |]', { key, clef, meter: '3/4' });
        add(
          'keys',
          'Degrees in a melody',
          'Which scale degree does the middle note of this bar represent in ' + name + '?',
          answer,
          degreeNames,
          'The notes are ' +
            ns.map((n) => label(n)).join(', ') +
            '. Counting the tonic as degree 1, ' +
            label(ns[1]) +
            ' is degree ' +
            (start + 1) +
            ', the ' +
            answer +
            '.',
          { abc },
        );
      }
  }

  const roots = [0, 1, 3, 4],
    roman = { 0: 'I', 1: 'II', 3: 'IV', 4: 'V' };
  for (const key of keys)
    for (const root of roots) {
      const triad = [0, 2, 4].map((i) => scale(key, root + i, key.minor ? 'harmonic' : 'natural'));
      for (let inversion = 0; inversion < 3; inversion++)
        for (const order of [
          [0, 2, 1],
          [1, 0, 2],
        ]) {
          const bass = { ...triad[inversion], o: 3 };
          const upper = order.map((i) => ({ ...triad[i], o: 4 }));
          for (let i = 1; i < upper.length; i++)
            if (midi(upper[i]) <= midi(upper[i - 1])) upper[i].o = upper[i - 1].o + 1;
          if (upper[2].o > 5) {
            upper[2].o--;
            upper.sort((a, b) => midi(a) - midi(b));
          }
          const wr = writer(key),
            wl = writer(key);
          const abc =
            'X:1\n%%score { R L }\nM:2/4\nL:1/4\nV:R clef=treble\nV:L clef=bass\nK:' +
            key.abc +
            '\n[V:R] [' +
            upper.map(wr).join('') +
            ']2 |]\n[V:L] ' +
            wl(bass) +
            '2 |]';
          const code = roman[root] + 'abc'[inversion];
          add(
            'chords',
            'Chords on two staves',
            'Name the chord and its position in ' +
              key.name +
              '. Use a, b and c for root position and the two inversions.',
            code,
            roots.flatMap((r) => ['a', 'b', 'c'].map((s) => roman[r] + s)),
            'Across both hands the chord contains ' +
              triad.map((n) => label(n)).join(', ') +
              '. The lowest sounding note is ' +
              label(bass, true) +
              ', the ' +
              ['root', 'third', 'fifth'][inversion] +
              '. This gives chord ' +
              code +
              '.',
            { abc },
          );
        }
    }

  const dynamics = [
    ['pp', 'very softly'],
    ['p', 'softly'],
    ['mp', 'moderately softly'],
    ['mf', 'moderately loudly'],
    ['f', 'loudly'],
    ['ff', 'very loudly'],
  ];
  const directions = [
    ['Langsam', 'slowly'],
    ['Schnell', 'quickly'],
    ['Ruhig', 'calmly'],
    ['Lebhaft', 'in a lively manner'],
    ['Dolce', 'sweetly'],
    ['Cantando', 'in a singing style'],
    ['Pesante', 'heavily'],
    ['Leggiero', 'lightly'],
    ['Maestoso', 'majestically'],
    ['Largamente', 'broadly'],
    ['Con spirito', 'with spirit'],
    ['Traurig', 'sadly'],
  ];
  for (const [word, character] of directions)
    for (const [sign, volume] of dynamics) {
      const phrase = (v, c) => v[0].toUpperCase() + v.slice(1) + ' and ' + c;
      const alternatives = [
        ...dynamics.filter((d) => d[0] !== sign).map((d) => phrase(d[1], character)),
        ...directions.filter((d) => d[0] !== word).map((d) => phrase(volume, d[1])),
      ];
      add(
        'terms',
        'Combined directions',
        'Which description follows both opening markings?',
        phrase(volume, character),
        alternatives,
        'The dynamic ' +
          sign +
          ' means ' +
          volume +
          '. The direction ' +
          word +
          ' asks for the music to be played ' +
          character +
          '.',
        { abc: score('"^' + word + '"!' + sign + '!G A B2 |]', { meter: '4/4' }) },
      );
    }
  const families = {
    Strings: ['Violin', 'Viola', 'Cello', 'Double bass'],
    Woodwind: ['Flute', 'Piccolo', 'Clarinet', 'Oboe', 'Cor anglais', 'Bassoon'],
    Brass: ['Trumpet', 'Horn', 'Trombone', 'Tuba'],
    Percussion: ['Timpani', 'Xylophone', 'Glockenspiel', 'Snare drum'],
  };
  for (const [family, instruments] of Object.entries(families)) {
    const outside = Object.entries(families)
      .filter(([f]) => f !== family)
      .flatMap(([, names]) => names);
    for (let i = 0; i < instruments.length; i++)
      for (const second of instruments.slice(i + 1)) {
        const pair = [instruments[i], second];
        add(
          'terms',
          'Orchestral line-ups',
          'Select the two members of the ' + family.toLowerCase() + ' family from this line-up.',
          pair,
          outside,
          pair.join(' and ') +
            ' belong to the ' +
            family.toLowerCase() +
            ' family. ' +
            {
              Strings: 'Their bowed or plucked strings vibrate.',
              Woodwind: 'Sound begins with air passing across an edge or through a reed.',
              Brass: 'The player buzzes the lips into a mouthpiece.',
              Percussion: 'These instruments are sounded by striking a surface.',
            }[family],
          { kind: 'multi', identity: pair.join('|') },
        );
      }
  }
})();
