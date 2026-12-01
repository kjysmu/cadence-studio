'use strict';
(() => {
  const { add, keys, scale, label, move, score, writer, stave, pitch, midi, passages, ordinal, mod } =
    window.Cadence;
  const terms = [
    ['attacca', 'Continue straight into the next section'],
    ['sotto voce', 'In a subdued voice'],
    ['a niente', 'Fade to silence'],
    ['largamente', 'Broadly'],
    ['sonoro', 'With a resonant tone'],
    ['cantando', 'In a singing style'],
    ['con spirito', 'With spirit'],
    ['doloroso', 'Sorrowfully'],
    ['morendo', 'Dying away'],
    ['perdendosi', 'Dying away'],
    ['rinforzando', 'Reinforce the sound'],
    ['ad libitum', 'At the performer’s discretion'],
    ['quasi', 'As if'],
    ['langsam', 'Slowly'],
    ['schnell', 'Fast'],
    ['lebhaft', 'Lively'],
    ['mäßig', 'At a moderate speed'],
    ['ruhig', 'Calmly'],
    ['traurig', 'Sadly'],
    ['fröhlich', 'Cheerfully'],
    ['zart', 'Delicately'],
    ['wieder', 'Again'],
    ['immer', 'Always'],
    ['ohne', 'Without'],
    ['sehr', 'Very'],
    ['etwas', 'Somewhat'],
    ['einfach', 'Simply'],
    ['crescendo', 'Gradually become louder'],
    ['diminuendo', 'Gradually become quieter'],
    ['accelerando', 'Gradually become faster'],
    ['ritardando', 'Gradually slow down'],
    ['a tempo', 'Return to the previous tempo'],
    ['leggiero', 'Lightly'],
    ['pesante', 'Heavily'],
    ['maestoso', 'Majestically'],
    ['tenuto', 'Hold for the full value'],
    ['marcato', 'With emphasis'],
    ['pizzicato', 'Pluck the strings'],
    ['arco', 'Use the bow'],
    ['très', 'Very'],
    ['vite', 'Fast'],
    ['doux', 'Sweetly'],
    ['lent', 'Slowly'],
  ];
  const anchors = [
    'Continue straight into the next section',
    'In a singing style',
    'With a resonant tone',
    'Return to the previous tempo',
    'Gradually become louder',
    'Use the bow',
    'Pluck the strings',
    'Hold for the full value',
  ];
  for (const [word, meaning] of terms) {
    add(
      'terms',
      'Performance directions',
      'A score is marked “' + word + '”. What does the player do?',
      meaning,
      anchors.filter((a) => a !== meaning),
      '“' + word + '” means “' + meaning.toLowerCase() + '”.',
    );
  }
  const orchestra = [
    ['Violin', 'Strings', 'bowed or plucked strings'],
    ['Viola', 'Strings', 'bowed or plucked strings'],
    ['Cello', 'Strings', 'bowed or plucked strings'],
    ['Double bass', 'Strings', 'bowed or plucked strings'],
    ['Flute', 'Woodwind', 'air blown across an opening'],
    ['Piccolo', 'Woodwind', 'air blown across an opening'],
    ['Clarinet', 'Woodwind', 'a single reed'],
    ['Oboe', 'Woodwind', 'a double reed'],
    ['Cor anglais', 'Woodwind', 'a double reed'],
    ['Bassoon', 'Woodwind', 'a double reed'],
    ['Trumpet', 'Brass', 'the player’s vibrating lips'],
    ['Trombone', 'Brass', 'the player’s vibrating lips'],
    ['Horn', 'Brass', 'the player’s vibrating lips'],
    ['Tuba', 'Brass', 'the player’s vibrating lips'],
    ['Timpani', 'Percussion', 'a struck membrane'],
    ['Xylophone', 'Percussion', 'struck wooden bars'],
    ['Glockenspiel', 'Percussion', 'struck metal bars'],
  ];
  for (const [instrument, family, source] of orchestra) {
    add(
      'terms',
      'Instrument families',
      'To which orchestral family does the ' + instrument.toLowerCase() + ' belong?',
      family,
      ['Strings', 'Woodwind', 'Brass', 'Percussion'],
      'The ' +
        instrument.toLowerCase() +
        ' belongs to the ' +
        family.toLowerCase() +
        ' family. Its sound starts with ' +
        source +
        '.',
    );
    add(
      'terms',
      'Sound production',
      'How is sound normally produced on the ' + instrument.toLowerCase() + '?',
      source,
      [...new Set(orchestra.map((o) => o[2]))],
      'The ' + instrument.toLowerCase() + ' uses ' + source + ' to set the sound in motion.',
    );
  }
  const termsFacts = [
    [
      'Clefs and registers',
      'Which bowed string instrument normally reads the alto clef?',
      'Viola',
      ['Violin', 'Cello', 'Double bass'],
      'The viola normally uses alto clef, with middle C on the middle line.',
    ],
    [
      'Clefs and registers',
      'Which woodwind instrument regularly reads bass clef?',
      'Bassoon',
      ['Oboe', 'Piccolo', 'Flute'],
      'Low bassoon parts are written in bass clef. Higher passages can use tenor clef.',
    ],
    [
      'Clefs and registers',
      'How does a piccolo sound compared with its written pitch?',
      'An octave higher',
      ['An octave lower', 'At written pitch', 'A fifth higher'],
      'Piccolo parts are written an octave below their sounding pitch.',
    ],
    [
      'Clefs and registers',
      'How does a double bass sound compared with its written pitch?',
      'An octave lower',
      ['An octave higher', 'A fifth lower', 'At written pitch'],
      'Its notation places the notes an octave above the pitches the listener hears.',
    ],
    [
      'Piano markings',
      'A pianist sees “una corda”. Which action is intended?',
      'Press the soft pedal',
      ['Press the sustaining pedal', 'Release the soft pedal', 'Cross the hands'],
      'Una corda indicates the soft pedal, normally the left pedal.',
    ],
    [
      'Piano markings',
      'A pianist sees “tre corde” after “una corda”. What changes?',
      'Release the soft pedal',
      ['Play three notes together', 'Press the soft pedal', 'Hold the sustaining pedal'],
      'Tre corde restores the usual sound after the soft pedal.',
    ],
    [
      'Piano markings',
      'Which hand plays a piano line marked “m.s.”?',
      'Left hand',
      ['Right hand', 'Both hands'],
      'M.s. abbreviates mano sinistra, meaning left hand.',
    ],
    [
      'Piano markings',
      'Which hand plays a piano line marked “m.d.”?',
      'Right hand',
      ['Left hand', 'Both hands'],
      'M.d. abbreviates mano destra, meaning right hand.',
    ],
    [
      'Voice types',
      'Which standard SATB part usually lies between soprano and tenor?',
      'Alto',
      ['Bass', 'Soprano', 'Tenor'],
      'The four parts, highest to lowest, are soprano, alto, tenor and bass.',
    ],
    [
      'Voice types',
      'Which is the lowest part of an SATB choir?',
      'Bass',
      ['Alto', 'Soprano', 'Tenor'],
      'Bass takes the lowest register in the usual four-part choir.',
    ],
    [
      'Voice types',
      'In an SATB open score, a small 8 beneath the tenor’s treble clef means what?',
      'Sing an octave below the written notes',
      ['Sing an octave above the written notes', 'Sing a fifth lower', 'Repeat the line eight times'],
      'The octave sign under the clef lowers the sounding pitch by one octave.',
    ],
    [
      'Voice types',
      'In a four-part choir, which line normally lies immediately below the alto?',
      'Tenor',
      ['Bass', 'Soprano', 'Mezzo-soprano'],
      'The inner parts in descending order are alto, then tenor.',
    ],
  ];
  for (const [family, prompt, answer, wrong, why] of termsFacts)
    add('terms', family, prompt, answer, wrong, why);
  for (const [group, a, b, family] of [
    ['double-reed woodwinds', 'Bassoon', 'Cor anglais', 'a double reed'],
    ['brass instruments', 'Horn', 'Trombone', 'vibrating lips'],
    ['string instruments', 'Viola', 'Cello', 'strings'],
  ]) {
    add(
      'terms',
      'Instrument pairs',
      'Select the two ' + group + '.',
      [a, b],
      group.startsWith('double')
        ? ['Clarinet', 'Flute']
        : group.startsWith('brass')
          ? ['Bassoon', 'Viola']
          : ['Trumpet', 'Timpani'],
      a + ' and ' + b + ' both make sound using ' + family + '.',
      { kind: 'multi' },
    );
  }
  const ornaments = [
    ['Upper mordent', [0, 1, 0], 'Move to the upper neighbour and immediately return.'],
    ['Lower mordent', [0, -1, 0], 'Move to the lower neighbour and immediately return.'],
    ['Turn', [1, 0, -1, 0], 'The four notes circle the principal note from above and below.'],
    ['Trill', [0, 1, 0, 1, 0, 1, 0], 'The repeated alternation between adjacent notes identifies a trill.'],
  ];
  for (const key of keys.filter((k) => !k.minor && Math.abs(k.count) <= 2))
    for (const [ornament, pattern, why] of ornaments) {
      const w = writer(key),
        main = scale(key, 2);
      const notes = pattern
        .map((d, i) => w(scale(key, 2 + d)) + (i === pattern.length - 1 ? '4' : ''))
        .join('');
      add(
        'terms',
        'Written-out ornaments',
        'The decorated note is ' + label(main) + '. Which ornament does this written-out figure suggest?',
        ornament,
        ornaments.map((o) => o[0]),
        why,
        { abc: score(notes + ' |]', { unit: '1/32', key }) },
      );
    }
  for (const [sign, answer, why] of [
    ['!fermata!', 'Fermata', 'The curved sign over a dot lets the performer prolong the note.'],
    ['!accent!', 'Accent', 'Emphasise the attack of the marked note.'],
    ['!tenuto!', 'Tenuto', 'The short horizontal line asks for a sustained note.'],
    ['.', 'Staccato', 'The dot asks the player to detach the note.'],
    ['!trill!', 'Trill', 'The tr sign calls for rapid alternation with the upper neighbour.'],
    ['!turn!', 'Turn', 'The sideways curl marks a turn around the main note.'],
  ]) {
    add(
      'terms',
      'Printed signs',
      'What is the sign attached to this note?',
      answer,
      ['Fermata', 'Accent', 'Tenuto', 'Staccato', 'Trill', 'Turn'],
      why,
      { abc: score(sign + 'B2 |]') },
    );
  }

  // Four original four-bar piano studies. Each has a treble melody, independent bass,
  // and two cadential chords that can be read directly in the last two bars.
  const studies = [
    {
      title: 'Window seat',
      meter: 3,
      tempo: 'Andante',
      tempoText: 'At a walking pace',
      dyn: 'p',
      name: 'Softly',
      motif: [0, 1, 2, 4, 2],
      second: [5, 4, 3, 2, 1],
      cad: [4, 0],
    },
    {
      title: 'Paper birds',
      meter: 4,
      tempo: 'Allegretto',
      tempoText: 'Fairly briskly',
      dyn: 'mp',
      name: 'Moderately softly',
      motif: [2, 4, 3, 2, 1, 0],
      second: [3, 2, 1, 2, 4, 3],
      cad: [3, 0],
    },
    {
      title: 'The orchard path',
      meter: 3,
      tempo: 'Moderato',
      tempoText: 'At a moderate pace',
      dyn: 'f',
      name: 'Loudly',
      motif: [4, 2, 1, 0, 2],
      second: [0, 1, 3, 5, 4],
      cad: [0, 4],
    },
    {
      title: 'Lantern waltz',
      meter: 3,
      tempo: 'Dolce',
      tempoText: 'Sweetly',
      dyn: 'pp',
      name: 'Very softly',
      motif: [1, 2, 4, 5, 4],
      second: [4, 3, 2, 0, 1],
      cad: [3, 0],
    },
    {
      title: 'First light',
      meter: 4,
      tempo: 'Allegro',
      tempoText: 'Quickly',
      dyn: 'mf',
      name: 'Moderately loudly',
      motif: [0, 2, 4, 3, 2, 1],
      second: [5, 4, 2, 1, 3, 4],
      cad: [4, 0],
    },
    {
      title: 'Quiet steps',
      meter: 4,
      tempo: 'Tranquillo',
      tempoText: 'Calmly',
      dyn: 'p',
      name: 'Softly',
      motif: [3, 2, 0, 1, 2, 0],
      second: [4, 5, 3, 2, 1, 4],
      cad: [1, 4],
    },
  ];
  const chordLabels = { 0: 'I', 1: 'II', 3: 'IV', 4: 'V' };
  for (const key of keys.filter((k) => ['C major', 'G major', 'D major', 'F major'].includes(k.name)))
    for (const s of studies) {
      const meter = s.meter + '/4',
        last = s.cad[1],
        units = s.meter * 2;
      const notes = (ds) => ds.map((d) => scale(key, d));
      function fig(ds, sign, slur) {
        const w = writer(key),
          ns = notes(ds).map(w);
        return (
          sign +
          (slur ? '(' : '') +
          ns[0] +
          ns[1] +
          (slur ? ')' : '') +
          ' ' +
          ns[2] +
          ns[3] +
          ' ' +
          ns
            .slice(4)
            .map((t) => t + '2')
            .join(' ')
        );
      }
      function bassChord(root) {
        const w = writer(key);
        return (
          '[' +
          [0, 2, 4]
            .map((offset) => scale(key, root + offset))
            .map((n) => w({ ...n, o: n.o - 2 }))
            .join('') +
          ']'
        );
      }
      const finalMel = [scale(key, last), scale(key, last + 2)];
      const penultimate = scale(key, s.cad[0] + 2);
      const upper =
        [
          fig(s.motif, '!' + s.dyn + '!', true),
          fig(s.second, '.', false),
          writer(key)(penultimate) + units,
          writer(key)(finalMel[0]) + units,
        ].join(' | ') + ' |]';
      const bass =
        [
          bassChord(0) + '2 z2 ' + bassChord(4) + (units - 4),
          bassChord(3) + '2 ' + bassChord(4) + (units - 2),
          bassChord(s.cad[0]) + units,
          bassChord(last) + units,
        ].join(' | ') + ' |]';
      const abc =
        'X:1\n%%score { RH LH }\nM:' +
        meter +
        '\nL:1/8\nV:RH clef=treble\nV:LH clef=bass\nK:' +
        key.abc +
        '\n[V:RH] "' +
        '^' +
        s.tempo +
        '"' +
        upper +
        '\n[V:LH] ' +
        bass;
      const group = s.title + ' / ' + key.name;
      const meta = { abc, passage: group, caption: s.title + ' · Piano', wide: true };
      const section = [];
      function ask(family, prompt, answer, wrong, why, extra = {}) {
        const q = add('context', family, prompt, answer, wrong, why, { ...meta, ...extra });
        section.push(q.id);
      }
      ask(
        'Reading the metre',
        'How many crotchet beats are there in each full bar?',
        s.meter,
        [],
        'The time signature is ' + meter + '. The upper figure gives ' + s.meter + ' crotchet beats.',
        { kind: 'number' },
      );
      ask(
        'Reading a direction',
        'How should the opening direction “' + s.tempo + '” be interpreted?',
        s.tempoText,
        studies.map((x) => x.tempoText),
        'The word above the treble stave is ' + s.tempo + ', meaning “' + s.tempoText.toLowerCase() + '”.',
      );
      ask(
        'Reading dynamics',
        'At what dynamic does the right hand begin?',
        s.name,
        ['Very softly', 'Softly', 'Moderately softly', 'Moderately loudly', 'Loudly', 'Very loudly'],
        'The sign under the opening is ' + s.dyn + ', which means ' + s.name.toLowerCase() + '.',
      );
      ask(
        'Melodic detail',
        'Which is the first note of the right-hand melody?',
        label(scale(key, s.motif[0])),
        Array.from({ length: 7 }, (_, i) => label(scale(key, i))),
        'Read the first treble note with the key signature. It is ' + label(scale(key, s.motif[0])) + '.',
      );
      ask(
        'Articulation',
        'How should the first two notes in the right hand be played?',
        'Smoothly connected',
        ['Both accented', 'Both detached', 'An octave higher'],
        'The slur links two different notes and asks for legato playing.',
      );
      ask(
        'Articulation in context',
        'What does the dot on the first melody note of bar 2 tell the pianist?',
        'Detach the note',
        ['Lengthen the note by half', 'Sustain with the pedal', 'Pause on the note'],
        'The dot is above or below the notehead. It marks staccato. A duration dot would sit to the right.',
      );
      ask(
        'Reading a rest',
        'Which rest appears in the left hand in bar 1?',
        'Crotchet rest',
        ['Minim rest', 'Quaver rest', 'Semibreve rest'],
        'After the first bass chord, the hand rests for one crotchet beat.',
      );
      const first = scale(key, s.motif[0]),
        next = scale(key, s.motif[1]),
        dist = Math.abs(s.motif[1] - s.motif[0]) + 1;
      ask(
        'Reading an interval',
        'By number, what interval separates the first two right-hand notes?',
        ordinal(dist),
        ['2nd', '3rd', '4th', '5th', '6th'],
        label(first) + ' to ' + label(next) + ' spans ' + dist + ' letters when both ends are included.',
      );
      const high = notes(s.second).sort((a, b) => midi(b) - midi(a))[0];
      ask(
        'Extremes of pitch',
        'What is the highest right-hand pitch in bar 2? Middle C is C4.',
        label(high, true),
        Array.from({ length: 7 }, (_, i) => label(scale(key, i), true)),
        'The notes in bar 2 are ' +
          notes(s.second)
            .map((n) => label(n, true))
            .join(', ') +
          '. The highest is ' +
          label(high, true) +
          '.',
      );
      ask(
        'Tonal centre',
        'Which major key fits the signature and the opening bass chord?',
        key.name,
        keys.filter((k) => !k.minor && Math.abs(k.count) <= 4).map((k) => k.name),
        'The signature and opening tonic triad point to ' + key.name + '.',
      );
      const cadence = last === 4 ? 'Imperfect' : s.cad[0] === 4 ? 'Perfect' : 'Plagal';
      ask(
        'Cadence in context',
        'In ' + key.name + ', which cadence do the last two left-hand chords form?',
        cadence,
        ['Perfect', 'Plagal', 'Imperfect'],
        'The two chords are ' +
          chordLabels[s.cad[0]] +
          ' and ' +
          chordLabels[last] +
          ', a ' +
          cadence.toLowerCase() +
          ' cadence.',
      );
      const tonicCount = s.motif.filter((i) => i === 0).length;
      ask(
        'Counting a scale degree',
        'How many times does the tonic of ' + key.name + ' occur in the right hand in bar 1?',
        tonicCount,
        [],
        'The tonic is ' +
          label(key.tonic) +
          '. Read the first bar from left to right: ' +
          notes(s.motif)
            .map((n) => label(n))
            .join(', ') +
          '.',
        { kind: 'number' },
      );
      passages.set(group, section);
    }
})();
