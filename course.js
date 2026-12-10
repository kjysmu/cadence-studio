'use strict';
(() => {
  const T = window.Cadence;
  const chapters = [
    {
      id: 'foundations',
      title: 'Foundations',
      intro: 'Start with the language of notation and the building blocks used throughout the course.',
    },
    ...T.topics.map((topic) => ({ id: topic.id, title: topic.name, intro: topic.summary })),
  ];
  const majorKeys = T.keys.filter((key) => !key.minor);
  const minorKeys = T.keys.filter((key) => key.minor);
  const clefAnchors = [['treble', 'G4'], ['bass', 'F3'], ['alto', 'C4'], ['tenor', 'C4']];
  const shortScores = (bars) => bars.map((bar) => T.score(bar + ' |]'));

  function scaleExample(key, form, descending = false) {
    const notes = Array.from({ length: 8 }, (_, index) =>
      T.scale(key, descending ? 7 - index : index, descending && form === 'melodic' ? 'natural' : form),
    );
    const names = notes.map((note) => T.label(note));
    const title = key.minor ? form[0].toUpperCase() + form.slice(1) + ' minor' : 'Major scale';
    return {
      caption: title + (descending ? ' descending' : ' ascending'),
      spelling: names.join(' · '),
      abc: T.score(notes.map(T.writer(key)).join(' ') + ' |]\nw: ' + names.join(' '), { key }),
    };
  }
  function scaleReference(keys, forms, headings) {
    const table = [headings];
    const scaleRows = keys.map((key, index) => {
      const examples = forms.map((form) => scaleExample(key, form));
      table.push([key.name, ...examples.map((example) => example.spelling)]);
      if (key.minor) examples.push(scaleExample(key, 'melodic', true));
      return { key, rowNumber: index + 1, examples };
    });
    // Keep the original table order for search links and saved flashcard IDs.
    scaleRows.sort((a, b) => Math.abs(a.key.count) - Math.abs(b.key.count) || b.key.count - a.key.count);
    return { scaleRows, table };
  }
  const lessons = [
    {
      id: 'reading-the-stave',
      chapter: 'foundations',
      title: 'Reading the stave',
      intro: 'A written note tells you both a pitch and a length. Begin by reading its position.',
      parts: [
        {
          heading: 'Lines, spaces and letter names',
          practiceClef: 'treble',
          text: [
            'The stave has five lines. Count them from the bottom. Notes move through the letters A, B, C, D, E, F and G, then return to A. Moving from a line to the next space, or a space to the next line, moves to the next letter.',
            'The clef gives the starting point. Treble clef places G above middle C on the second line. Bass clef places F below middle C on the fourth line. A ledger line is a short extra line used above or below the stave.',
            'Middle C is C4 in scientific pitch notation. It sits on the first ledger line below the treble stave and the first ledger line above the bass stave. The next C above it is C5. B4 is immediately below C5.',
          ],
          abc: T.score('C D E F G A B c |]\nw: C4 D4 E4 F4 G4 A4 B4 C5'),
          caption: 'Start on the ledger line at middle C. Each new note moves up one line or space.',
        },
        {
          heading: 'Read from an anchor',
          abc: 'X:1\n%%score { R L }\nM:none\nL:1/4\nV:R clef=treble\nV:L clef=bass\nK:C\n[V:R] C4 |]\n[V:L] C4 |]',
          caption: 'Both noteheads are middle C. Its ledger line is just below the treble stave and just above the bass stave.',
          steps: [
            'Identify the clef before naming a note.',
            'Locate a known pitch, such as middle C or the clef’s reference note.',
            'Count lines and spaces to the written note, including any ledger lines.',
            'Apply the key signature and any accidental before deciding the sounding pitch.',
          ],
          text: [
            'When the music changes clef, the position of a pitch changes. The pitch itself changes only if the new notation tells you to move it.',
          ],
        },
      ],
      check: {
        question:
          'Which comes immediately above B4, and does crossing to that note change the octave number?',
        answer: 'C5. Octave numbers change at C, so B4 is followed by C5.',
      },
    },
    {
      id: 'note-values',
      chapter: 'foundations',
      title: 'Note values, rests, dots and ties',
      intro: 'Duration is proportional. A crotchet may be quick or slow, but it is always half a minim.',
      parts: [
        {
          heading: 'The value ladder',
          abc: T.score('G2 z2 | G G z G |]', { meter: '4/4' }),
          caption: 'The first bar pairs a minim with a minim rest. In the second bar, beat three is a crotchet rest.',
          scoreColumn: 0,
          scoreLabel: 'Note and matching rest',
          rowScores: shortScores(['8', '4', '2', '', '/2', '/4', '/8'].map((length) => 'G' + length + ' z' + length)),
          text: [
            'Read each pair from left to right. The note and its matching rest last the same length of time. Each step down the table halves that length. A whole-bar rest is normally shown with a semibreve rest, even when the bar is shorter or longer than four crotchets. A multiple-bar rest has a number showing how many complete bars are silent.',
          ],
          table: [
            ['British name', 'American name', 'Crotchet units'],
            ['Breve', 'Double whole note', '8'],
            ['Semibreve', 'Whole note', '4'],
            ['Minim', 'Half note', '2'],
            ['Crotchet', 'Quarter note', '1'],
            ['Quaver', 'Eighth note', '½'],
            ['Semiquaver', 'Sixteenth note', '¼'],
            ['Demisemiquaver', 'Thirty-second note', '⅛'],
          ],
        },
        {
          heading: 'Adding duration',
          text: [
            'A dot adds half the original value. A dotted minim is 2 + 1 = 3 crotchets. A dotted quaver is ½ + ¼ = ¾ of a crotchet.',
            'A second dot adds half the first dot. A double-dotted crotchet lasts 1 + ½ + ¼ = 1¾ crotchets, or seven semiquavers. Dots can also extend rests.',
            'A tie joins two notes of the same sounding pitch into one continuous sound. Add their durations. A slur connects different notes into a phrase or smooth group and does not add their values.',
          ],
          abc: T.score('C2 C C | C3 C | C-C2 z |]', { meter: '4/4' }),
          caption:
            'A minim and two crotchets fill bar one. A dotted minim and a crotchet fill bar two. In bar three a crotchet ties to a minim, then comes a rest.',
        },
        {
          heading: 'A reliable way to count',
          steps: [
            'Choose a small common unit, such as a semiquaver.',
            'Convert every note and rest to that unit.',
            'Add the values and compare with the required bar length.',
          ],
          text: [
            'For example, a dotted quaver plus a semiquaver is 3 + 1 = 4 semiquavers, exactly one crotchet.',
          ],
        },
      ],
      check: {
        question: 'How many quavers equal a double-dotted minim?',
        answer: 'Seven. A minim is four quavers, the first dot adds two and the second dot adds one.',
      },
    },
    {
      id: 'tones-and-accidentals',
      chapter: 'foundations',
      title: 'Tones, semitones and accidentals',
      intro: 'Use letter names to describe spelling and semitones to measure distance.',
      parts: [
        {
          heading: 'The smallest step',
          abc: T.score('"_Flat"_G "_Natural"=G "_Sharp"^G | "_Double flat"__G "_Double sharp"^^G |]'),
          caption: 'All five notes sit on the G line. The sign in front of the notehead changes its pitch.',
          scoreColumn: 0,
          scoreLabel: 'Written pitches',
          rowScores: shortScores(['C', '^C _D', 'D', '^D _E', 'E _F', 'F ^E', '^F _G', 'G', '^G _A', 'A', '^A _B', 'B _c', 'c ^B']),
          text: [
            'A semitone is the distance between adjacent piano keys, including black keys. A tone is two semitones. Between the natural notes E and F, and B and C, there is already a semitone. Every other adjacent pair of natural letter names is a tone apart.',
            'A sharp raises a written natural note by one semitone. A flat lowers it by one semitone. A natural restores the natural form of that letter. A double sharp raises it by two semitones and a double flat lowers it by two.',
            'A sharp does not always name a black key. E♯ sounds like F, and C♭ sounds like B. Read the accidental relative to the natural letter, even when the key signature already contains an altered form of it.',
          ],
          table: [
            ['Spelling', 'Semitones above C4'],
            ['C4', '0'],
            ['C♯4 or D♭4', '1'],
            ['D4', '2'],
            ['D♯4 or E♭4', '3'],
            ['E4 or F♭4', '4'],
            ['F4 or E♯4', '5'],
            ['F♯4 or G♭4', '6'],
            ['G4', '7'],
            ['G♯4 or A♭4', '8'],
            ['A4', '9'],
            ['A♯4 or B♭4', '10'],
            ['B4 or C♭5', '11'],
            ['C5 or B♯4', '12'],
          ],
        },
        {
          heading: 'The same sound can have different names',
          abc: T.score('C _D | C ^C |]\nw: C D♭ C C♯'),
          caption: 'Both pairs rise a semitone. D flat takes the next letter position, while C sharp stays on the C ledger line.',
          text: [
            'Notes such as F♯ and G♭ are enharmonic equivalents on an equally tempered keyboard. Their names still matter. C to D♭ uses two letters and is a minor second. C to C♯ uses one letter and is a chromatic semitone.',
            'When cancelling a double sharp, a single sharp sign gives the singly sharpened note. A natural sign gives the unaltered note. Calculate the resulting pitch rather than counting the printed symbols as additions.',
          ],
        },
      ],
      check: {
        question: 'What is the difference between G♯ and G𝄪?',
        answer: 'G♯ is one semitone above G. G𝄪 is two semitones above G and sounds like A on a piano.',
      },
    },
    {
      id: 'keys-and-patterns',
      chapter: 'foundations',
      title: 'Keys, scales and the tonic',
      intro: 'A key organises pitches around a home note, called the tonic.',
      parts: [
        {
          heading: 'A scale is an ordered pattern',
          text: [
            'A diatonic scale uses each of the seven letter names once before reaching the octave. In C major, C–D–E–F–G–A–B–C has tones between most neighbours and semitones at E–F and B–C.',
            'The major pattern is tone, tone, semitone, tone, tone, tone, semitone. Starting on another tonic means adding accidentals so the pattern stays the same.',
            'A key signature writes the usual sharps or flats once at the start of each stave. Those changes apply to that letter in every octave, unless a later accidental overrides them. A key signature alone usually has two possible interpretations, a major key and its relative minor.',
          ],
          abc: T.score('C D E F | G A B c |]', { meter: '4/4' }),
          caption: 'C major ascending. Sing or imagine the pull from B up to the tonic C.',
        },
        {
          heading: 'Major and minor',
          abc: T.score('C D E | C D _E |]\nw: C D E C D E♭'),
          caption: 'Compare the third note of each group. Lowering E to E flat changes the major third to a minor third.',
          text: [
            'Major and minor scales have different patterns. The third degree is particularly helpful for hearing and identifying the difference. C major contains E natural, while C minor contains E♭.',
            'Relative keys share a signature. C major and A minor both have no sharps or flats in the signature. Tonic keys share the starting note instead. C major and C minor have the same tonic but different signatures.',
            'Learn the principles now, then use the keys chapter for the complete Grade 5 key table and all three minor forms.',
          ],
        },
      ],
      check: {
        question: 'Why is D major written with F♯ and C♯?',
        answer:
          'Those changes preserve the major scale pattern. D–E–F♯–G–A–B–C♯–D has semitones at degrees 3–4 and 7–8.',
      },
    },
    {
      id: 'simple-and-compound-time',
      chapter: 'rhythm',
      title: 'Simple and compound time',
      skills: ['Metre', 'Beat unit', 'Metre type', 'Missing metre'],
      intro: 'Read the beat unit before deciding how many beats a bar contains.',
      parts: [
        {
          heading: 'Simple beats divide into two',
          abc: T.score('CD EF | GA Bc |]', { meter: '2/4', unit: '1/8' }),
          caption: 'Each pair of beamed quavers fills one crotchet beat. There are two pairs in each bar of 2/4.',
          text: [
            'In simple time, the top number counts beats and the bottom number identifies the beat value. A bottom number of 2 means a minim, 4 a crotchet and 8 a quaver. Simple duple, triple and quadruple time have two, three and four beats respectively.',
          ],
          table: [
            ['Signature', 'Beats in a bar', 'Beat unit'],
            ['2/2', '2', 'Minim'],
            ['3/2', '3', 'Minim'],
            ['4/2', '4', 'Minim'],
            ['2/4', '2', 'Crotchet'],
            ['3/4', '3', 'Crotchet'],
            ['4/4 or common time C', '4', 'Crotchet'],
            ['2/8, 3/8, 4/8', '2, 3, 4', 'Quaver'],
          ],
        },
        {
          heading: 'Compound beats divide into three',
          text: [
            'In 6/8 the six quavers group into two dotted-crotchet beats. In 9/8 there are three dotted-crotchet beats, and in 12/8 there are four. The top number counts subdivisions, so divide it by three to find the number of compound beats.',
            'A compound signature ending in 4 uses dotted minims as beats. Thus 6/4 is compound duple with two dotted-minim beats. Cut time, the C symbol crossed by a vertical line, means 2/2.',
          ],
          abc: T.score('CDE GAB | cBA GFE |]', { meter: '6/8', unit: '1/8' }),
          caption: '6/8 groups six quavers into two beats, each containing three quavers.',
        },
        {
          heading: 'Finding a missing signature',
          steps: [
            'Add the full bar’s duration, including rests.',
            'Look for the grouping pattern in beams, ties and longer notes.',
            'Choose a signature that explains both the total and the beat structure.',
          ],
          text: [
            '3/4 and 6/8 contain the same total duration, but 3/4 groups it as three crotchets and 6/8 as two dotted crotchets.',
          ],
        },
      ],
      check: {
        question: 'How many beats are there in 9/8 and what is the beat unit?',
        answer: 'Three dotted-crotchet beats. Each beat contains three quavers.',
      },
    },
    {
      id: 'grouping-and-rests',
      chapter: 'rhythm',
      title: 'Beams, rests and ties across beats',
      skills: ['Beaming', 'Beat grouping', 'Rests', 'Ties across bar lines'],
      intro: 'The way a rhythm is written should make its beats easy to see.',
      parts: [
        {
          heading: 'Show the pulse',
          text: [
            'In simple time, beam quavers and semiquavers so that the beat or main half-bar division remains clear. In 4/4 the division between beats 2 and 3 is especially important. Short notes that cross a beat may need to be split and tied.',
            'In compound time, group the subdivisions into threes. In 6/8, two groups of three quavers show the two dotted-crotchet beats. A single beam across all six can hide that structure in an exam grouping question.',
            'Stems normally point down for notes on or above the middle line and up below it. Within a beamed group, stem direction follows the group’s position and must keep the notes readable.',
          ],
        },
        {
          heading: 'Writing silence clearly',
          text: [
            'Group rests to reveal the same beat pattern as the notes. Use complete beat rests where possible, then smaller rests for an incomplete beat. A rest that starts halfway through a beat should not conceal the next strong beat.',
            'For an entirely silent bar, use the whole-bar rest convention. For a partly silent 4/4 bar, separate the main halves when necessary. In compound time, a dotted rest can represent a complete compound beat.',
            'A tie across a bar line preserves the sound into the next bar. Count only the part of the tied note belonging to each bar when checking the metre. The two tied noteheads have the same pitch.',
          ],
          abc: T.score('C C C2- | C C z2 |]', { meter: '4/4' }),
          caption: 'The minim at the end of the first bar continues for one crotchet into the next bar.',
        },
      ],
      check: {
        question: 'Why might a note lasting across the middle of a 4/4 bar be split into tied notes?',
        answer:
          'The split can show the division between the two halves of the bar while the tie preserves the full continuous sound.',
      },
    },
    {
      id: 'irregular-time',
      chapter: 'rhythm',
      title: 'Irregular time signatures',
      skills: ['Irregular crotchet metre'],
      intro: 'Five and seven units usually combine smaller groups of two, three or four.',
      parts: [
        {
          heading: 'Find the internal groups',
          text: [
            'The Grade 5 irregular signatures are 5/4, 7/4, 5/8 and 7/8. A 5/8 bar may group as 2+3 or 3+2 quavers. A 7/8 bar may use 2+2+3, 2+3+2 or 3+2+2.',
            'In 5/4 the counted units are crotchets. A pattern of three crotchets followed by two crotchets groups the bar as 3+2. In 7/4 you may find 4+3 or 3+4, with smaller subdivisions inside them.',
            'Beams, rests and ties should follow the groups established by the music. Add the total first, then check that the notation shows the intended internal divisions.',
          ],
          abc: T.score('CD EFG | AB cde |]', { meter: '5/8', unit: '1/8' }),
          caption: '5/8 grouped as two quavers followed by three.',
        },
        {
          heading: 'Avoid a common counting error',
          text: [
            'A 7/8 bar is seven quavers long. It does not contain seven crotchet beats. Its subdivisions are unequal when heard as 2+2+3, so a dotted beat is longer than either of the two-quaver groups.',
          ],
          steps: [
            'Read the denominator.',
            'Count the written units.',
            'Look for repeating groups in the beams.',
            'Use that pattern when replacing missing notes, rests or ties.',
          ],
        },
      ],
      check: {
        question: 'How many semiquavers fit into one complete 7/8 bar?',
        answer: 'Fourteen. Each of the seven quavers equals two semiquavers.',
      },
    },
    {
      id: 'tuplets',
      chapter: 'rhythm',
      title: 'Triplets, duplets and other tuplets',
      skills: ['Tuplets', 'Tuplet values', 'Duration'],
      intro: 'A tuplet fits an irregular number of notes into a stated ordinary duration.',
      parts: [
        {
          heading: 'Read the ratio',
          table: [
            ['Group', 'Usual meaning'],
            ['Triplet in simple time', '3 in the time of 2 of the same written value'],
            ['Duplet in compound time', '2 in the time of 3'],
            ['Quintuplet in simple time', '5 in the time of 4'],
            ['Sextuplet in simple time', '6 in the time of 4'],
            ['Septuplet in simple time', '7 in the time of 4'],
            ['Nonuplet in simple time', '9 in the time of 8'],
          ],
          text: [
            'A triplet of quavers lasts one crotchet, because its three notes occupy the time of two ordinary quavers. A duplet of quavers can fill a dotted crotchet beat in compound time.',
            'A quintuplet of semiquavers usually fills the time of four semiquavers, one crotchet. In a sextuplet of semiquavers, six notes fit into that same crotchet. The group may include rests or mixtures of note values.',
            'An explicit ratio or the surrounding metre can refine the meaning. Work from the total duration stated or implied for the group, then divide it equally among the written units.',
          ],
          abc: T.score('(3CDE G2 | (3FED C2 |]', { meter: '2/4', unit: '1/8' }),
          caption: 'Each quaver triplet fills one crotchet beat, followed by an ordinary crotchet.',
        },
        {
          heading: 'Calculate a whole group first',
          steps: [
            'Identify the ordinary note value replaced by the tuplet.',
            'Convert that total to the unit asked for.',
            'Add any notes or rests outside the bracket.',
          ],
          text: [
            'Six quintuplet groups that each last a crotchet have a total length of six crotchets, regardless of how many noteheads appear.',
          ],
        },
      ],
      check: {
        question: 'How long is a normal quintuplet of five semiquavers in simple time?',
        answer: 'One crotchet. The five semiquavers occupy the time of four ordinary semiquavers.',
      },
    },
    {
      id: 'rewriting-metre',
      chapter: 'rhythm',
      title: 'Rewriting metre and recognising upbeats',
      skills: ['Rewriting metre'],
      intro: 'Keep track of both the number of beats and the division of each beat.',
      parts: [
        {
          heading: 'Simple and compound equivalents',
          abc: T.score('(3CDE G2 | [M:6/8] CDE G3 |]', { meter: '2/4', unit: '1/8' }),
          caption: 'The triplet in 2/4 becomes three ordinary quavers in 6/8. Both phrases have two main beats.',
          text: [
            'To rewrite a rhythm from simple duple to compound duple while preserving its beat pattern, change each crotchet beat into a dotted-crotchet beat. A triplet of quavers in 2/4 becomes three ordinary quavers in 6/8.',
            'An ordinary pair of quavers dividing a simple beat into two needs a duplet to divide a compound beat equally into two. Merely changing the signature from 2/4 to 6/8 leaves the note values incomplete.',
            'When the task changes the written beat unit, scale every value by the same factor. If a crotchet becomes a minim, every note and rest doubles. Dots and tuplet ratios still preserve the relationships within the rhythm.',
          ],
        },
        {
          heading: 'Incomplete opening bars',
          abc: T.score('G | c2 B2 A2 | G2 E2 D |]', { meter: '3/4', unit: '1/8' }),
          caption: 'The opening G lasts one quaver. The last bar has five quavers, completing the six with the upbeat.',
          text: [
            'An upbeat, or anacrusis, starts before the first complete bar. Count its actual duration. A one-quaver upbeat to 3/4 is not a full three-crotchet bar.',
            'The final bar often complements the upbeat. A quaver upbeat and a final bar of two crotchets plus a quaver together equal one complete 3/4 bar. Follow the actual notation rather than assuming every last bar has that shape.',
            'When counting bars in a score, an incomplete opening upbeat is commonly called bar 0. Use any printed bar numbers and the wording of the question.',
          ],
        },
      ],
      check: {
        question:
          'What happens to three triplet quavers when one crotchet beat in 2/4 is rewritten as one dotted-crotchet beat in 6/8?',
        answer: 'They become three ordinary quavers occupying the compound beat.',
      },
    },
    {
      id: 'four-clefs',
      chapter: 'pitch',
      title: 'Treble, bass, alto and tenor clefs',
      skills: ['Reading clefs'],
      intro: 'A clef assigns a pitch to a line. Learn one secure anchor for each clef.',
      parts: [
        {
          heading: 'Four anchors',
          scoreColumn: 1,
          scoreLabel: 'Clef and anchor note',
          rowClefs: clefAnchors.map(([clef]) => clef),
          rowScores: clefAnchors.map(
            ([clef, anchor]) => T.stave([T.parse(anchor)], { clef }),
          ),
          table: [
            ['Clef', 'Reference pitch', 'Position'],
            ['Treble or G clef', 'G4', 'Second line'],
            ['Bass or F clef', 'F3', 'Fourth line'],
            ['Alto or C clef', 'C4', 'Third line'],
            ['Tenor or C clef', 'C4', 'Fourth line'],
          ],
          text: [
            'For alto and tenor clefs, the centre of the clef identifies middle C. Alto is centred on line 3 and tenor on line 4. They have the same shape in different positions.',
            'Move through letters one line or space at a time. The line below middle C in alto clef is A3, while the space just below middle C is B3. In tenor clef, the line below middle C is A3 as well, but it is the third line.',
            'Apply a key signature to the named letter in any octave. The printed positions of signature signs change with the clef, but the order of sharp or flat letters stays the same.',
          ],
        },
        {
          heading: 'The same pitch in different clefs',
          abc: T.score('C2 | [K:C clef=bass] C2 | [K:C clef=alto] C2 | [K:C clef=tenor] C2 |]\nw: Treble Bass Alto Tenor'),
          caption: 'All four notes are middle C. In treble and bass clefs, look for a ledger line. In alto and tenor clefs, look for the line through the centre of the clef.',
          text: [
            'The viola normally reads alto clef. Cello, bassoon and trombone may use tenor clef for higher passages. Identifying the clef before reading avoids an entire melody being displaced.',
          ],
        },
        {
          heading: 'Middle C in tenor clef',
          abc: T.score('"C4"C4 |]', { clef: 'tenor' }),
          caption: 'In tenor clef, the fourth line is middle C.',
        },
      ],
      check: {
        question: 'What pitch is written on the fourth line of the tenor clef?',
        answer: 'Middle C, C4.',
      },
    },
    {
      id: 'accidentals-in-bars',
      chapter: 'pitch',
      title: 'Accidentals within a bar',
      skills: ['Accidentals in a bar', 'Enharmonics'],
      intro: 'Combine the key signature with local accidentals in the order the music gives them.',
      parts: [
        {
          heading: 'What an accidental changes',
          text: [
            'A key signature affects all octaves of a letter. An accidental in the bar normally affects later notes on the same line or space, at that octave, until the bar line. A printed natural cancels the previous sharp or flat for that note position.',
            'At the next bar, return to the key signature. A note tied across the bar line retains its pitch for the tied continuation. A later new note in that bar follows the signature unless an accidental tells you otherwise.',
            'A cautionary accidental may repeat a sign to remove doubt, sometimes in brackets. It confirms the pitch. It is not an additional semitone change.',
          ],
          abc: T.score('^F F =F F | F4 |]', { meter: '4/4' }),
          caption:
            'In a passage without a key signature, the first two Fs are sharp, the next two natural, and the next bar begins with F natural.',
        },
        {
          heading: 'Make a temporary note list',
          steps: [
            'Read the key signature.',
            'Write the first pitch with its octave.',
            'Keep a record of each accidental for its line or space.',
            'Reset the local record at a bar line, while preserving a tied continuation.',
          ],
          text: [
            'Enharmonic respelling changes the letter name as well as the sign. An enharmonic answer must sound the same and satisfy any requested different letter or notation.',
          ],
        },
      ],
      check: {
        question:
          'In G major, an F natural appears halfway through a bar. What is a later F at the same octave in that bar, and the first untied F in the next bar?',
        answer:
          'The later F in that bar is natural. The new bar returns to the signature, so the first untied F is sharp unless marked otherwise.',
      },
    },
    {
      id: 'octaves-and-clef-changes',
      chapter: 'pitch',
      title: 'Octave transposition and clef changes',
      skills: ['Octave transposition', 'Melody between clefs'],
      intro: 'Distinguish changing the clef from changing the sounding octave.',
      parts: [
        {
          heading: 'Preserve the requested pitch',
          text: [
            'Writing a melody in another clef at the same pitch changes its position on the page. C4 must still be C4. Transposing it an octave higher makes C4 become C5, retaining the letter and accidental.',
            'An octave contains eight letter positions when both ends are included. Moving up an octave means adding seven diatonic steps. Every note in a melody moves by the same distance.',
            'An 8va sign above a passage means to sound it an octave higher than written. An octave sign below can direct an octave lower. The dotted line shows its extent and loco restores normal pitch.',
          ],
          abc: T.score('C D E G | c d e g |]', { meter: '4/4' }),
          caption: 'The second bar repeats the first an octave higher.',
        },
        {
          heading: 'Check the first and last notes',
          steps: [
            'Name the first written note precisely, including its octave.',
            'Apply the requested octave shift.',
            'Place that result in the destination clef.',
            'Move every remaining note consistently, retaining rhythm and accidentals.',
            'Check the last note and the intervals between successive notes.',
          ],
          text: [
            'For example, G3 written in bass clef becomes G4 when moved an octave higher into treble clef. Keeping it at G3 would change only the clef.',
          ],
        },
      ],
      check: {
        question:
          'A melody begins at D4 and is transposed an octave lower into bass clef. What is its first sounding pitch?',
        answer: 'D3. The new clef determines where to write D3 on the stave.',
      },
    },
    {
      id: 'transposing-a-melody',
      chapter: 'pitch',
      title: 'Transposing a melody by an interval',
      skills: ['Transposing a phrase'],
      intro: 'Move both the letter distance and the precise semitone distance.',
      parts: [
        {
          heading: 'Transpose the key and the notes',
          text: [
            'For an upward major second, C becomes D, D becomes E and E becomes F♯. Each note moves one letter step and two semitones. The change from E to F♯ shows why copying the old accidental signs can fail.',
            'Transpose the tonic first to find the new key. A melody in C major moved up a major second is in D major. A melody in A minor moved up a minor third is in C minor.',
            'Preserve each note’s relation to the key. A raised fourth degree should remain a raised fourth degree in the destination. Treat chromatic notes by spelling the required interval from the actual source pitch.',
          ],
          abc: T.score('C D ^F G | D E ^G A |]', { meter: '4/4' }),
          caption: 'C–D–F♯–G moved up a major second becomes D–E–G♯–A.',
        },
        {
          heading: 'A worked chromatic example',
          steps: [
            'Start with F♯4 and move it up a minor third.',
            'A third above any F must use the letter A.',
            'F♯ to A natural is three semitones, so the target is A4.',
            'Check the destination signature before deciding whether that A needs an accidental.',
          ],
        },
      ],
      check: {
        question: 'What is B♭ transposed up a perfect fifth?',
        answer: 'F. Five letters inclusive give F, and B♭ to F spans seven semitones.',
      },
    },
    {
      id: 'transposing-instruments',
      chapter: 'pitch',
      title: 'Written pitch and concert pitch',
      skills: ['Transposing instruments', 'Transposing a phrase'],
      intro: 'A transposing instrument sounds a different pitch from the one it reads. Playback follows the printed notes so you can hear the interval between the written and concert versions.',
      parts: [
        {
          heading: 'Use written C as your reference',
          abc: T.score('C2 | _B,2 |]\nw: Written~C Sounding~B♭'),
          caption: 'A B-flat clarinet’s written middle C sounds a major second lower, as B flat below middle C.',
          table: [
            ['Instrument', 'A written C sounds', 'Written to sounding'],
            ['B♭ clarinet or B♭ trumpet', 'B♭ below', 'Down a major second'],
            ['Clarinet in A', 'A below', 'Down a minor third'],
            ['Horn in F or cor anglais', 'F below', 'Down a perfect fifth'],
            ['Piccolo', 'C one octave higher', 'Up an octave'],
            ['Double bass', 'C one octave lower', 'Down an octave'],
          ],
          text: [
            'For an instrument in B♭, the instrument’s name tells you the sounding result of written C. To obtain concert pitch, transpose its line down a major second. To prepare its written part from concert pitch, go up a major second.',
            'An A clarinet part moves down a minor third to concert pitch. An F instrument moves down a perfect fifth. The reverse conversions move up by those intervals. Follow any direction stated in the question.',
            'The tonic transposes too. A B♭ clarinet part in written D major sounds in C major. Written G major for horn in F sounds in C major.',
          ],
        },
        {
          heading: 'Keep spelling and rhythm',
          steps: [
            'Decide whether you are converting written to concert pitch or the reverse.',
            'State the direction and interval.',
            'Transpose the key signature.',
            'Transpose each note, checking chromatic alterations.',
            'Leave the rhythm unchanged.',
          ],
        },
      ],
      check: {
        question: 'A horn in F plays written G4. What sounds?',
        answer: 'C4, a perfect fifth below. To write a concert C4 for that horn, write G4.',
      },
    },
  ];
  lessons.push(
    {
      id: 'key-signatures',
      chapter: 'keys',
      title: 'All Grade 5 key signatures',
      skills: ['Key signatures', 'Signature contents', 'Written signatures'],
      intro: 'Learn the order of sharps and flats, then connect each signature to its major and minor tonic.',
      parts: [
        {
          heading: 'The two orders',
          scoreColumn: 0,
          scoreLabel: 'Signature and major tonic',
          rowScores: majorKeys.map((key) => T.stave([key.tonic], { key })),
          text: [
            'Sharps enter in the order F, C, G, D, A, E. Flats enter in the order B, E, A, D, G, C. Read the letters in that order even when the clef moves the signs to other lines or spaces.',
            'For a sharp major key, the last sharp is its leading note. Raise that pitch a semitone to find the tonic. For a flat major key with at least two flats, the penultimate flat names the tonic. F major, with B♭, is the single-flat exception.',
            'The relative minor is a minor third below the major tonic, or degree 6 of the major scale. It shares the signature. Distinguish major and minor by the tonic, leading note and harmonic context.',
          ],
          table: [
            ['Signature', 'Major key', 'Relative minor'],
            ...majorKeys.map((k) => [
              T.signatureText(k.count),
              k.name,
              minorKeys.find((m) => m.count === k.count).name,
            ]),
          ],
        },
        {
          heading: 'Reading a written signature',
          abc: T.score('G4 |]', { key: T.keyByName['G♭ major'] }),
          caption: 'Six flats follow the treble clef in G-flat major. The final flat is on C. The notehead marks the tonic, G flat.',
          steps: [
            'Identify the clef.',
            'Name each signature sign from its line or space.',
            'Check the signs follow the correct sharp or flat order.',
            'Use the table or last-sign rule to identify the key.',
          ],
          text: [
            'F♯ major and G♭ major sound alike on a piano but use different spellings. F♯ major has six sharps. G♭ major has six flats. Its signature includes C♭, which sounds like B.',
          ],
        },
      ],
      check: {
        question: 'Which major and minor keys share a signature of four sharps?',
        answer: 'E major and C♯ minor. The signature contains F♯, C♯, G♯ and D♯.',
      },
    },
    {
      id: 'major-scales',
      chapter: 'keys',
      title: 'Constructing and reading major scales',
      skills: ['Scale membership', 'Reading a scale', 'Completing a scale'],
      intro: 'Use every letter once and place semitones between degrees 3–4 and 7–8.',
      parts: [
        {
          heading: 'A scale-building method',
          abc: scaleExample(T.keyByName['G♭ major'], 'major').abc,
          caption: 'Follow the six flats in the signature as you read. The fourth note of G-flat major is C flat.',
          steps: [
            'Write the tonic and continue through eight letter names, ending on its octave.',
            'Apply the key signature to all matching letters.',
            'Check tone–tone–semitone–tone–tone–tone–semitone.',
            'For a descending major scale, reverse exactly the same pitches.',
          ],
          text: [
            'For example, G♭ major uses G♭–A♭–B♭–C♭–D♭–E♭–F–G♭. Writing B natural instead of C♭ gives the same piano key but repeats the letter B and omits C. Correct spelling matters.',
          ],
        },
        {
          heading: 'Major scale reference',
          ...scaleReference(majorKeys, ['major'], ['Key', 'Ascending notes']),
        },
        {
          heading: 'Filling a missing note',
          text: [
            'Read the direction and identify the degree before choosing an accidental. In D major, the seventh degree is C♯. Its octave position does not change that spelling.',
            'A note belongs to a key if its spelling matches the relevant scale. A printed accidental can temporarily create a chromatic note. The presence of a chromatic note by itself does not prove that the key has changed.',
          ],
        },
      ],
      check: {
        question: 'What is the fourth degree of B major?',
        answer: 'E natural. B–C♯–D♯–E–F♯–G♯–A♯–B places a semitone between D♯ and E.',
      },
    },
    {
      id: 'minor-scales',
      chapter: 'keys',
      title: 'Natural, harmonic and melodic minor',
      skills: ['Minor scale forms'],
      intro:
        'The minor key signature supplies the natural minor. Harmonic and melodic forms alter particular degrees.',
      parts: [
        {
          heading: 'Three related forms',
          text: [
            'Natural minor has the pattern tone–semitone–tone–tone–semitone–tone–tone. Harmonic minor raises degree 7 by one semitone, creating a leading note. The raised seventh remains raised when the harmonic scale descends.',
            'In classical melodic minor, raise degrees 6 and 7 ascending. Descending, return both to their natural minor forms. A minor therefore ascends A–B–C–D–E–F♯–G♯–A and descends A–G–F–E–D–C–B–A.',
            'Raise a degree from its key-signature form. In E♭ harmonic minor the seventh changes from D♭ to D natural. In D♯ harmonic minor it changes from C♯ to C𝄪. A natural or double sharp can therefore be essential.',
          ],
          abc: T.score('A B c d | e f ^g a | a ^g f e | d c B A |]', { meter: '4/4' }),
          caption: 'A harmonic minor ascending and descending. G♯ stays raised in both directions.',
        },
        {
          heading: 'Minor scale reference',
          text: [
            'Compare the sixth and seventh degrees in each form. Follow the descending melodic example to see both degrees return to their natural minor pitches.',
          ],
          ...scaleReference(minorKeys, ['natural', 'harmonic', 'melodic'], [
            'Key', 'Natural minor', 'Harmonic minor', 'Melodic ascending',
          ]),
        },
      ],
      check: {
        question: 'Which notes change in C♯ melodic minor ascending, compared with its natural minor?',
        answer:
          'A becomes A♯ and B becomes B♯. These are raised degrees 6 and 7. Descending, return to A natural and B natural.',
      },
    },
    {
      id: 'scale-degrees',
      chapter: 'keys',
      title: 'Scale degrees and related keys',
      skills: [
        'Scale degrees',
        'Degree recognition',
        'Degrees in a melody',
        'Relative keys',
        'Transposing a key',
      ],
      intro: 'A degree describes a note’s position relative to the tonic, regardless of octave.',
      parts: [
        {
          heading: 'The seven degree names',
          abc: T.score('F G A B c d e f |]\nw: 1 2 3 4 5 6 7 1', { key: T.keyByName['F major'] }),
          caption: 'Count from F as degree 1. The fourth note is B flat and the fifth, C, is the dominant.',
          table: [
            ['Degree', 'Technical name'],
            ['1', 'Tonic'],
            ['2', 'Supertonic'],
            ['3', 'Mediant'],
            ['4', 'Subdominant'],
            ['5', 'Dominant'],
            ['6', 'Submediant'],
            ['7', 'Leading note'],
          ],
          text: [
            'Count the tonic as degree 1. In F major, F is tonic, G supertonic, A mediant, B♭ subdominant and C dominant. Notes in another octave keep the same degree names.',
            'The raised seventh in harmonic or ascending melodic minor acts as the leading note. In A harmonic minor that is G♯. The unraised seventh of natural minor lies a tone below the tonic and is often called the subtonic.',
          ],
        },
        {
          heading: 'Relative, tonic and transposed keys',
          text: [
            'Relative major and minor keys share a signature. Find the relative minor from the major’s sixth degree. Find the relative major a minor third above a minor tonic.',
            'Tonic major and tonic minor share a starting pitch. D major and D minor are tonic counterparts. To transpose a key, move its tonic by the stated interval and retain its major or minor character.',
            'In a melody, read the key first, locate the note’s letter within that scale, then check whether an accidental has raised or lowered it. In D major, G♯ is a raised subdominant.',
          ],
        },
      ],
      check: {
        question: 'What is the dominant of E♭ minor, and what is its relative major?',
        answer: 'The dominant is B♭. The relative major is G♭ major.',
      },
    },
    {
      id: 'chromatic-scales',
      chapter: 'keys',
      title: 'Chromatic scales and spelling',
      skills: ['Chromatic scale'],
      intro: 'A chromatic scale moves in semitones through all twelve pitch classes.',
      parts: [
        {
          heading: 'Diatonic and chromatic movement',
          abc: T.score('C ^C D ^D E F ^F G ^G A ^A B c |]\nw: C C♯ D D♯ E F F♯ G G♯ A A♯ B C'),
          wide: true,
          caption: 'Each step rises by one semitone. Sharpened notes share their letter’s line or space.',
          text: [
            'Diatonic writing follows a seven-note key pattern. Chromatic movement includes the pitches between its notes. A chromatic octave has twelve semitone steps and thirteen written notes when both ends are included.',
            'A straightforward ascending chromatic spelling often uses sharps for intervening notes, and a descending one often uses flats. E–F and B–C are already semitones. There are several legitimate spellings, so follow any stated notation rule and retain a recognisable tonic at each end.',
            'For example, ascending from C you can write C–C♯–D–D♯–E–F–F♯–G–G♯–A–A♯–B–C. Descending can use C–B–B♭–A–A♭–G–G♭–F–E–E♭–D–D♭–C.',
          ],
        },
        {
          heading: 'Spotting the missing chromatic note',
          abc: T.score('c B _B A _A G _G F E _E D _D C |]\nw: C B B♭ A A♭ G G♭ F E E♭ D D♭ C'),
          wide: true,
          caption: 'Read this chromatic octave downwards. A flat lowers the pitch on the same line or space.',
          steps: [
            'Identify the direction.',
            'Check that each neighbouring pair is exactly one semitone apart.',
            'Choose a spelling that follows the question’s pattern.',
            'Check accidental carry within the bar.',
          ],
          text: [
            'A chromatic semitone such as C–C♯ keeps the same letter. A diatonic semitone such as E–F uses different letters. Both have the same size in semitones.',
          ],
        },
      ],
      check: {
        question: 'Is F♯–G a chromatic or diatonic semitone?',
        answer: 'It is a diatonic semitone because it uses two letter names. F–F♯ is a chromatic semitone.',
      },
    },
    {
      id: 'interval-number',
      chapter: 'intervals',
      title: 'Counting melodic and harmonic intervals',
      skills: ['Simple intervals', 'Descending intervals', 'Harmonic intervals'],
      intro: 'The letter names give an interval its number before the accidentals give its quality.',
      parts: [
        {
          heading: 'Include both ends',
          text: [
            'Count C–D–E as three letters. C up to E is a third. Count A–G–F–E as four letters, so A down to E is a descending fourth. Accidentals do not change these numbers.',
            'A melodic interval has notes one after another. A harmonic interval has simultaneous notes. For an ordinary harmonic interval, read from the lower sounding note upwards. Be careful with ledger lines and two different clefs.',
            'An interval up to and including an octave is simple. A compound interval extends beyond an octave. The same written pair of letters in different octaves can therefore give different numbers.',
          ],
          abc: T.score('C E [CE]2 | C F [CF]2 |]', { meter: '4/4' }),
          caption: 'A melodic third and harmonic third, followed by a melodic fourth and harmonic fourth.',
        },
        {
          heading: 'Direction is part of the question',
          steps: [
            'Read the exact pitches and their octaves.',
            'Decide whether the question asks upwards, downwards or between simultaneous notes.',
            'Count letter positions inclusively in that direction.',
            'Then measure semitones for quality.',
          ],
          text: [
            'C5 down to A4 is a third. C4 up to A4 is a sixth. Treating a descending question as an ascending one reverses the relationship.',
          ],
        },
      ],
      check: {
        question: 'What is the interval number from F♯4 down to B3?',
        answer: 'A fifth. Count F–E–D–C–B in the descending direction.',
      },
    },
    {
      id: 'interval-quality',
      chapter: 'intervals',
      title: 'Major, minor, perfect, augmented and diminished',
      skills: ['Intervals in a key'],
      intro: 'After finding the number, compare the semitone distance with the interval’s normal size.',
      parts: [
        {
          heading: 'Reference sizes',
          abc: T.score('C ^F | C _G |]\nw: C F♯ C G♭'),
          caption: 'Both pairs span six semitones. The upper note sits on F for the augmented fourth and on G for the diminished fifth.',
          table: [
            ['Simple interval', 'Perfect or major size', 'Minor size'],
            ['Unison', '0 semitones', '—'],
            ['2nd', '2', '1'],
            ['3rd', '4', '3'],
            ['4th', '5', '—'],
            ['5th', '7', '—'],
            ['6th', '9', '8'],
            ['7th', '11', '10'],
            ['Octave', '12', '—'],
          ],
          text: [
            'Unisons, fourths, fifths and octaves belong to the perfect group. Seconds, thirds, sixths and sevenths belong to the major/minor group.',
            'An augmented interval is one semitone wider than the perfect or major form. A diminished interval is one semitone narrower than the perfect form, or one semitone narrower than the minor form. A diminished third is therefore two semitones, because a minor third is three.',
            'Spelling decides which family of names to use. C–F♯ is an augmented fourth. C–G♭ is a diminished fifth. Both span six semitones on a piano.',
          ],
        },
        {
          heading: 'A worked example',
          abc: T.score('_D B [_DB]2 |]\nw: D♭ B *'),
          caption: 'Read D flat up to B as a sixth. The last chord shows the same two notes sounding together.',
          steps: [
            'D♭4 to B4 uses six letters, D–E–F–G–A–B, so it is a sixth.',
            'D♭ to B spans ten semitones.',
            'A major sixth spans nine semitones.',
            'One semitone larger makes this an augmented sixth.',
          ],
          text: [
            'Always apply the key signature and local accidentals before measuring. A signature can change either endpoint.',
          ],
        },
      ],
      check: {
        question: 'Name C♯4 to E♭4.',
        answer:
          'A diminished third. It uses C–D–E, but spans only two semitones, one less than a minor third.',
      },
    },
    {
      id: 'compound-intervals',
      chapter: 'intervals',
      title: 'Compound intervals',
      skills: ['Compound intervals', 'Compound names'],
      intro:
        'Reduce the letter distance by seven for each complete octave, then restore the compound number.',
      parts: [
        {
          heading: 'Add seven for an octave',
          abc: T.score('C E | C e |]\nw: C4 E4 C4 E5'),
          caption: 'Move the upper E up one octave. The third in the first pair becomes a tenth in the second.',
          text: [
            'An octave plus a second is a ninth. An octave plus a third is a tenth. The shared note at the boundary is counted once, so add seven rather than eight.',
            'C4 to E5 is a tenth with sixteen semitones. Subtract twelve to obtain the four semitones of a major third. Its full name is a major tenth.',
            'Quality remains the same when an octave is added. A perfect fifth becomes a perfect twelfth. A diminished fifth becomes a diminished twelfth. If the interval spans two extra octaves, add fourteen to the simple number.',
          ],
          table: [
            ['Simple form', 'One octave larger'],
            ['2nd', '9th'],
            ['3rd', '10th'],
            ['4th', '11th'],
            ['5th', '12th'],
            ['6th', '13th'],
            ['7th', '14th'],
            ['Octave', '15th'],
          ],
        },
        {
          heading: 'Read both staves',
          abc: 'X:1\n%%score { R L }\nM:none\nL:1/4\nV:R clef=treble\nV:L clef=bass\nK:C\n[V:R] E4 |]\n[V:L] C,4 |]',
          caption: 'Bass C3 and treble E4 sound together. Read vertically from the lower stave to see the tenth.',
          text: [
            'A bass clef note and a treble clef note can be far apart even when they sit close together on the page. Name the exact octaves first. A bass C3 and treble E4 form a tenth.',
            'When the question asks for a simple equivalent, give the reduced number. When it asks for the compound interval, keep the full number.',
          ],
        },
      ],
      check: {
        question: 'What is an octave plus a minor sixth?',
        answer: 'A minor thirteenth. Add seven to six.',
      },
    },
    {
      id: 'building-intervals',
      chapter: 'intervals',
      title: 'Building intervals and checking inversions',
      skills: ['Building intervals'],
      intro: 'Choose the target letter first, then adjust its accidental to obtain the requested quality.',
      parts: [
        {
          heading: 'Build in two stages',
          abc: T.score('^F d [^Fd]2 |]\nw: F♯4 D5 *'),
          caption: 'Count six letter names up from F to D. F sharp to D natural makes a minor sixth.',
          steps: [
            'For a minor sixth above F♯, count F–G–A–B–C–D. The destination letter is D.',
            'A minor sixth spans eight semitones. F♯ to D natural has exactly that distance.',
            'Write D in the correct octave.',
            'Check whether the signature requires an explicit natural.',
          ],
          text: [
            'For a perfect fifth below D, count D–C–B–A–G. G below D is seven semitones away, so G is the destination. Applying only a keyboard distance could produce an enharmonic spelling with the wrong interval number.',
          ],
        },
        {
          heading: 'Interval inversion as a check',
          abc: T.score('"^Third"[CE]2 "^Sixth"[Ec]2 |]'),
          caption: 'Raise the lower C an octave. The major third C–E becomes the minor sixth E–C.',
          text: [
            'Move the lower note up an octave to invert a simple interval. The numbers add to nine. A second inverts to a seventh, a third to a sixth and a fourth to a fifth.',
            'Major inverts to minor, minor to major, perfect to perfect, augmented to diminished and diminished to augmented. C–E is a major third. E–C above is a minor sixth.',
            'Use inversion to check an answer you have already spelled, particularly sixths and sevenths. Read the requested direction before applying it.',
          ],
        },
      ],
      check: {
        question: 'Build a diminished fifth above B.',
        answer: 'F natural. B–C–D–E–F is a fifth, and B–F has six semitones, one less than a perfect fifth.',
      },
    },
    {
      id: 'triads',
      chapter: 'chords',
      title: 'Triads and chord quality',
      skills: ['Triad notes'],
      intro: 'A triad uses a root, a third and a fifth. The gaps between them determine its quality.',
      parts: [
        {
          heading: 'Stack alternate letters',
          abc: T.score('C E G2 | [CEG]4 |]\nw: C E G C–E–G', { meter: '4/4' }),
          caption: 'Read C, E and G one at a time, then read the same three notes stacked as a C major triad.',
          scoreColumn: 3,
          scoreLabel: 'Triad on the stave',
          rowScores: shortScores(['[CEG]4', '[C_EG]4', '[C_E_G]4', '[CE^G]4']),
          text: [
            'Build a triad on C by taking C, E and G. A major triad has a major third and perfect fifth above its root. A minor triad lowers the third by a semitone.',
            'A diminished triad has a minor third and diminished fifth. B–D–F is diminished. An augmented triad has a major third and augmented fifth, such as C–E–G♯.',
            'The root is the note on which the triad is built. It may appear above the lowest note when the chord is inverted. Repeating a chord note in another octave does not add another chord member.',
          ],
          table: [
            ['Triad', 'Root to third', 'Root to fifth', 'Example'],
            ['Major', '4 semitones', '7 semitones', 'C–E–G'],
            ['Minor', '3', '7', 'C–E♭–G'],
            ['Diminished', '3', '6', 'C–E♭–G♭'],
            ['Augmented', '4', '8', 'C–E–G♯'],
          ],
        },
        {
          heading: 'Read every sounding note',
          text: [
            'A chord may be spread across treble and bass staves. Combine the notes sounding at the same instant. Include notes held by ties from an earlier beat.',
            'Reduce doubled notes to their letter spellings, then rearrange them into thirds to find the root. E–G–C can be rearranged as C–E–G.',
          ],
        },
      ],
      check: {
        question: 'What quality is the triad D–F–A?',
        answer: 'Minor. D–F is a minor third and D–A is a perfect fifth.',
      },
    },
    {
      id: 'chords-in-a-key',
      chapter: 'chords',
      title: 'Tonic, supertonic, subdominant and dominant',
      skills: ['Chord labels'],
      intro: 'Roman numerals identify a chord by the scale degree of its root.',
      parts: [
        {
          heading: 'The four Grade 5 roots',
          abc: T.score('[CEG]2 [DFA]2 | [FAc]2 [GBd]2 |]\nw: I ii IV V', { meter: '4/4' }),
          caption: 'In C major, read the bottom note of each stack. C, D, F and G are the roots of I, ii, IV and V.',
          scoreColumn: 0,
          scoreLabel: 'C major, then A minor',
          rowScores: [
            T.score('[CEG]2 [Ace]2 |]\nw: I i'),
            T.score('[DFA]2 [Bdf]2 |]\nw: ii ii°'),
            T.score('[FAc]2 [DFA]2 |]\nw: IV iv'),
            T.score('[GBd]2 [E^GB]2 |]\nw: V V'),
          ],
          text: [
            'Build chords on degrees 1, 2, 4 and 5. In C major they are C–E–G, D–F–A, F–A–C and G–B–D. Their root labels are I, ii, IV and V. Uppercase shows major and lowercase minor in quality-sensitive Roman notation.',
            'In harmonic minor, use the raised seventh when building these chords. A harmonic minor gives A–C–E, B–D–F, D–F–A and E–G♯–B. These are i, ii°, iv and V. The small circle shows a diminished triad.',
            'Some exam materials use uppercase Roman numerals for degree identification and add inversion letters. Read the notation convention in the question. The actual note spellings determine the chord.',
          ],
          table: [
            ['Degree', 'C major', 'A harmonic minor'],
            ['Tonic 1', 'C–E–G', 'A–C–E'],
            ['Supertonic 2', 'D–F–A', 'B–D–F'],
            ['Subdominant 4', 'F–A–C', 'D–F–A'],
            ['Dominant 5', 'G–B–D', 'E–G♯–B'],
          ],
        },
        {
          heading: 'Identify before labelling',
          abc: T.score('[Ace]2 [Bdf]2 | [DFA]2 [E^GB]2 |]\nw: i ii° iv V', { meter: '4/4' }),
          caption: 'The same four degrees in A harmonic minor. Look for the raised G sharp in the dominant chord.',
          steps: [
            'Establish the key.',
            'Rearrange the chord notes into a triad.',
            'Find the root’s scale degree.',
            'Check any raised minor-key leading note.',
            'Then read the bass to identify inversion.',
          ],
        },
      ],
      check: {
        question: 'What notes form chord V in D minor?',
        answer: 'A–C♯–E. The harmonic minor leading note C♯ makes the dominant chord major.',
      },
    },
    {
      id: 'chord-inversions',
      chapter: 'chords',
      title: 'Root position, inversions and spacing',
      skills: ['Inversions', 'Chords on two staves'],
      intro: 'The lowest sounding note determines a triad’s inversion.',
      parts: [
        {
          heading: 'Find the bass',
          scoreColumn: 1,
          scoreLabel: 'C major triad',
          rowScores: shortScores(['[CEG]4', '[EGc]4', '[Gce]4']),
          table: [
            ['Position', 'Chord member in bass', 'Letter label', 'Figured-bass form'],
            ['Root position', 'Root', 'a', '5/3'],
            ['First inversion', 'Third', 'b', '6/3, often 6'],
            ['Second inversion', 'Fifth', 'c', '6/4'],
          ],
          text: [
            'C–E–G with C in the bass is root position. With E in the bass it is first inversion, and with G in the bass it is second inversion. In C major, those tonic forms can be labelled Ia, Ib and Ic.',
            'The top note does not determine inversion. A chord can have the root at the top and still have the third as its bass. Wide spacing and octave doublings also leave the inversion unchanged.',
            'When two staves are used, inspect the lowest note in the bass part at the exact moment of the chord. A note held over from the preceding beat remains part of the sound.',
          ],
          abc: 'X:1\n%%score { R L }\nM:none\nL:1/4\nV:R clef=treble\nV:L clef=bass\nK:C\n[V:R] [EGc]4 | [Gce]4 | [ceg]4 |]\n[V:L] C,4 | E,4 | G,4 |]\nw: Ia Ib Ic',
          caption: 'Read the lower stave from left to right. C, E and G in the bass give the root position, first inversion and second inversion of the same triad.',
        },
        {
          heading: 'The cadential 6/4',
          abc: T.score('[G,CE]2 [G,B,D]2 | [CEG]4 |]\nw: Ic Va Ia', { meter: '4/4' }),
          caption: 'G stays in the bass for the first two chords while C and E fall to B and D. The bass then moves to C.',
          text: [
            'A tonic second-inversion chord followed by root-position dominant is Ic–Va. Both can have degree 5 in the bass. In C major, G–C–E moves to G–B–D.',
            'The upper notes above G change from a sixth and fourth to a fifth and third. This explains the name 6/4–5/3. It often leads on to tonic at a perfect cadence.',
          ],
        },
      ],
      check: {
        question:
          'A chord in F major contains A–F–C, with A the lowest sounding note. Give its degree and inversion.',
        answer: 'Tonic first inversion, Ib. The notes form F–A–C and the third A is in the bass.',
      },
    },
    {
      id: 'cadences',
      chapter: 'chords',
      title: 'Perfect, plagal and imperfect cadences',
      skills: ['Cadence recognition'],
      intro: 'A cadence is a harmonic arrival at the end of a phrase.',
      parts: [
        {
          heading: 'Read the final two roots',
          scoreColumn: 2,
          scoreLabel: 'Cadence on the stave',
          rowScores: [
            T.score('[G,DGB]2 [CEGc]2 |]\nw: V I'),
            T.score('[FAc]2 [CEG]2 |]\nw: IV I'),
            T.score('[CEG]2 [G,B,D]2 |]\nw: I V'),
          ],
          table: [
            ['Cadence', 'Chord pattern', 'C major example'],
            ['Perfect', 'V–I', 'G–B–D → C–E–G'],
            ['Plagal', 'IV–I', 'F–A–C → C–E–G'],
            ['Imperfect', 'A chord ending on V', 'I–V, ii–V or IV–V'],
          ],
          text: [
            'A perfect cadence moves from dominant to tonic. The leading note in the dominant tends to resolve up to the tonic, helping the arrival sound settled.',
            'A plagal cadence also arrives on tonic, but approaches from the subdominant. An imperfect cadence ends on the dominant and usually leaves a sense of continuation.',
            'For the Grade 5 choice-of-chords tasks, learn these patterns in C, G, D and F major. Identify each triad before naming the cadence. A melody ending on the tonic note alone is insufficient evidence for its harmonic cadence.',
          ],
        },
        {
          heading: 'A worked pair',
          abc: T.score('[DFA]2 [GBd]2 |]\nw: V I', { key: T.keyByName['G major'] }),
          caption: 'In G major, the signature supplies F sharp in the D major triad. D major resolving to G major forms a perfect cadence.',
          steps: [
            'In G major, the last two chords contain D–F♯–A and G–B–D.',
            'The roots are D and G.',
            'Those are degrees 5 and 1.',
            'V–I is a perfect cadence.',
          ],
          text: [
            'If the first of those chords were C–E–G instead, the pattern would be IV–I, a plagal cadence.',
          ],
        },
      ],
      check: {
        question: 'In F major, the final chords are B♭–D–F and C–E–G. What cadence do they form?',
        answer: 'Imperfect. The chords are IV–V and the phrase ends on the dominant.',
      },
    },
    {
      id: 'choosing-harmony',
      chapter: 'chords',
      title: 'Choosing chords for a melody',
      skills: ['Choosing harmony'],
      intro: 'Combine melody membership with a sensible cadence and the notes sounding at the marked point.',
      parts: [
        {
          heading: 'List the available notes',
          text: [
            'For C major, the common Grade 5 choices are I = C–E–G, ii = D–F–A, IV = F–A–C and V = G–B–D. Write equivalent lists for G, D and F major.',
            'At a marked point, look for a chord containing the important melody note or notes. A long or accented melody note is strong evidence. Short passing or neighbouring notes may connect chord tones, so consider the marked time-span carefully.',
            'Several chords may contain a single pitch. In C major, an A can belong to ii or IV. The following chord and the intended cadence help decide. An approach chord before a final V–I must also fit the melody.',
          ],
        },
        {
          heading: 'Work backwards from the cadence',
          steps: [
            'Find the key and the marked cadence points.',
            'Identify the last chord from the final melody and any written harmony.',
            'Choose a preceding chord that forms the requested cadence.',
            'Check each marked melody note against the proposed chord notes.',
            'Choose an approach chord, if asked, from the permitted vocabulary.',
          ],
          text: [
            'For a C major melody with F at the penultimate point and G at the last point, IV–V can support an imperfect cadence. If a final C follows a penultimate B natural, V–I is a natural candidate. Always check the complete written evidence.',
          ],
        },
      ],
      check: {
        question: 'Which two of I, ii, IV and V in C major contain the note A?',
        answer: 'ii, D–F–A, and IV, F–A–C. The surrounding harmony helps choose between them.',
      },
    },
  );
  lessons.push(
    {
      id: 'tempo',
      chapter: 'terms',
      title: 'Tempo and changes of speed',
      skills: ['Performance directions'],
      intro: 'A tempo instruction sets the pace. Changes of tempo tell you how that pace moves.',
      parts: [
        {
          heading: 'Read a metronome mark',
          abc: 'X:1\nM:3/4\nL:1/4\nQ:1/4=72\nK:C\nG A B | c2 z |]',
          caption: 'The crotchet in the metronome mark gets one click. Each bar of this phrase contains three clicks at 72 per minute.',
          text: [
            'A mark of crotchet = 72 means 72 crotchet beats in one minute. In compound time a dotted-crotchet metronome mark can count the main beats. The note symbol is part of the instruction.',
            'Tempo words suggest a character as well as speed. Their precise metronome ranges vary with the music. Learn their relative meanings and read added words such as molto, poco and non troppo.',
          ],
          table: [
            ['Term', 'Meaning'],
            ['grave', 'Very slow and solemn'],
            ['largo', 'Slow and broad'],
            ['larghetto', 'Rather slow, usually a little quicker than largo'],
            ['lento', 'Slow'],
            ['adagio', 'Slow'],
            ['andante', 'At a walking pace'],
            ['andantino', 'A little change from andante, often slightly quicker'],
            ['moderato', 'At a moderate pace'],
            ['allegretto', 'Fairly lively, usually less fast than allegro'],
            ['allegro', 'Quick and lively'],
            ['vivace / vivo', 'Lively and brisk'],
            ['presto', 'Very fast'],
            ['prestissimo', 'Extremely fast'],
            ['largamente', 'Broadly'],
          ],
        },
        {
          heading: 'Changing the pace',
          table: [
            ['Term', 'Action'],
            ['accelerando, accel.', 'Gradually speed up'],
            ['affrettando', 'Hurry forwards'],
            ['stringendo', 'Press forwards with increasing urgency'],
            ['incalzando', 'Press on, becoming more urgent'],
            ['rallentando, rall.', 'Gradually slow down'],
            ['ritardando, ritard.', 'Gradually slow down'],
            ['ritenuto, riten.', 'Hold the pace back'],
            ['allargando', 'Broaden, usually with increasing weight'],
            ['a tempo', 'Return to the preceding tempo'],
            ['tempo primo / tempo I', 'Return to the first tempo'],
            ['tempo giusto', 'Keep strict time'],
            ['rubato', 'Allow expressive flexibility in time'],
            ['ad libitum, ad lib.', 'At the performer’s choice'],
            ['l’istesso tempo', 'Keep the same pace'],
            ['meno mosso', 'Less movement, usually slower'],
            ['più mosso', 'More movement, usually quicker'],
            ['doppio movimento', 'Twice the speed'],
            ['calando', 'Subside in sound and usually in pace'],
          ],
          text: [
            'The abbreviation rit. can be used for different Italian instructions. Read the full word when it is provided and use the context.',
          ],
        },
      ],
      check: {
        question: 'What does poco rallentando ask for?',
        answer: 'Slow down gradually by a little. Poco qualifies the amount of slowing.',
      },
    },
    {
      id: 'dynamics-and-articulation',
      chapter: 'terms',
      title: 'Dynamics, accents and articulation',
      skills: ['Printed signs'],
      intro: 'Dynamics concern loudness. Articulation concerns how each note begins, connects and ends.',
      parts: [
        {
          heading: 'Dynamic levels and changes',
          abc: T.score('!p!!crescendo(!C D E F | !crescendo)!!f!G2 z2 |]', { meter: '4/4' }),
          caption: 'Start quietly at p. The opening hairpin grows wider towards the G marked f.',
          table: [
            ['Mark or word', 'Meaning'],
            ['ppp / pianississimo', 'Extremely quiet'],
            ['pp / pianissimo', 'Very quiet'],
            ['p / piano', 'Quiet'],
            ['mp / mezzo piano', 'Moderately quiet'],
            ['mf / mezzo forte', 'Moderately loud'],
            ['f / forte', 'Loud'],
            ['ff / fortissimo', 'Very loud'],
            ['fff / fortississimo', 'Extremely loud'],
            ['crescendo / cresc. / opening hairpin', 'Gradually become louder'],
            ['diminuendo / dim. / decrescendo / closing hairpin', 'Gradually become quieter'],
            ['sf, sfz / sforzando', 'Emphasise with a forceful accent'],
            ['fp / fortepiano', 'Loud, then immediately quiet'],
            ['rf, rfz / rinforzando', 'Reinforce or emphasise'],
            ['subito', 'Suddenly'],
            ['sotto voce', 'In a subdued voice'],
            ['a niente', 'Fade to nothing'],
          ],
          text: [
            'A long hairpin changes the dynamic through its span. A short accent sign applies to a note. Watch their length and placement. Dynamic levels are relative to the instrument and musical setting.',
          ],
        },
        {
          heading: 'Shape the notes',
          scoreColumn: 0,
          scoreLabel: 'Articulation on the stave',
          rowScores: shortScores(['(G A)', '.G .A', '!wedge!G', '!tenuto!G', '!accent!G', '(.G .A)', '!fermata!G2']),
          table: [
            ['Sign or term', 'Performance'],
            ['legato / slur', 'Connect notes smoothly'],
            ['staccato / dot', 'Shorten and detach'],
            ['staccatissimo / wedge', 'Very short and detached'],
            ['tenuto / short line', 'Give the note its full weight or length'],
            ['accent / > or wedge accent', 'Emphasise the note'],
            ['Dots under a slur / portato', 'Gently separate within a connected phrase'],
            ['fermata / pause', 'Hold the note or rest longer than its written value'],
          ],
          text: [
            'A slur over different notes is a phrasing or articulation instruction. A tie joins notes of the same pitch and extends one sound. A staccato dot above or below a note has a different function from a duration dot beside the notehead.',
          ],
          abc: T.score('!p!(C D E F) | .G .A !>!B c |]', { meter: '4/4' }),
          caption: 'A quiet slurred group, detached notes and an accented note.',
        },
      ],
      check: {
        question: 'What is the difference between p and cresc.?',
        answer: 'P sets a quiet dynamic level. Crescendo asks for a gradual increase in loudness.',
      },
    },
    {
      id: 'expression-and-modifiers',
      chapter: 'terms',
      title: 'Italian expression and qualifying words',
      skills: ['Combined directions'],
      intro: 'Translate the whole phrase, including the small words that qualify the main direction.',
      parts: [
        {
          heading: 'Character and expression',
          abc: T.score('"^dolce"!p!(G A B c) | (B2 G2) |]', { meter: '4/4' }),
          caption: 'Dolce asks for a sweet character. The slurs group the notes into phrases and p sets the quiet dynamic.',
          table: [
            ['Term', 'Meaning'],
            ['cantabile / cantando', 'In a singing manner'],
            ['dolce', 'Sweetly'],
            ['espressivo, espress.', 'Expressively'],
            ['grazioso', 'Gracefully'],
            ['maestoso', 'Majestically'],
            ['scherzando / scherzoso', 'Playfully'],
            ['giocoso', 'Joyfully or playfully'],
            ['con brio', 'With vigour'],
            ['con forza', 'With force'],
            ['con fuoco', 'With fire'],
            ['con moto', 'With movement'],
            ['con spirito', 'With spirit'],
            ['con dolore', 'With grief'],
            ['doloroso / dolente', 'Sorrowfully'],
            ['mesto', 'Sadly'],
            ['agitato', 'Agitated'],
            ['animato', 'Animated'],
            ['appassionato', 'Passionately'],
            ['affettuoso', 'Tenderly'],
            ['amabile', 'Pleasantly'],
            ['tranquillo', 'Calmly'],
            ['triste / tristamente', 'Sadly'],
            ['semplice', 'Simply'],
            ['alla marcia', 'In a march style'],
            ['comodo / tempo comodo', 'At a comfortable pace'],
            ['misterioso', 'Mysteriously'],
            ['ritmico', 'Rhythmically'],
            ['risoluto', 'Resolutely'],
            ['deciso', 'Decisively'],
            ['energico', 'Energetically'],
            ['pesante', 'Heavily'],
            ['leggiero / leggiermente', 'Lightly'],
            ['sostenuto', 'Sustained'],
            ['sonoro', 'Resonant, with a rich tone'],
            ['nobilmente', 'Nobly'],
            ['teneramente', 'Tenderly'],
            ['lacrimoso / piangevole', 'Tearfully or plaintively'],
            ['lusingando', 'Coaxingly'],
            ['piacevole', 'Pleasantly'],
            ['brillante', 'Brilliantly'],
            ['martellato', 'Hammered or strongly marked'],
            ['marcato', 'Marked or emphasised'],
            ['morendo / perdendosi / smorzando', 'Dying away'],
            ['veloce', 'Swiftly'],
            ['volante', 'With a flying lightness'],
          ],
        },
        {
          heading: 'Words that change another instruction',
          table: [
            ['Word', 'Meaning'],
            ['a', 'To or at'],
            ['con', 'With'],
            ['col', 'With the'],
            ['senza', 'Without'],
            ['e / ed', 'And'],
            ['ma', 'But'],
            ['non', 'Not'],
            ['molto', 'Very or much'],
            ['poco', 'A little'],
            ['pochettino', 'Rather little'],
            ['più', 'More'],
            ['meno', 'Less'],
            ['troppo', 'Too much'],
            ['assai', 'Very'],
            ['sempre', 'Always'],
            ['ben', 'Well'],
            ['prima / primo', 'First'],
            ['simile / sim.', 'Continue in the same manner'],
            ['quasi', 'As if or almost'],
            ['come', 'As or like'],
            ['possibile', 'Possible'],
            ['sopra', 'Above'],
            ['sotto', 'Below'],
            ['voce', 'Voice'],
            ['lunga', 'Long'],
            ['misura', 'Measure or measured time'],
            ['facile', 'Easy'],
            ['ossia', 'An alternative version'],
            ['tosto', 'Quickly, or in some phrases rather'],
            ['loco', 'At the normal written pitch'],
          ],
          text: [
            'Allegro ma non troppo means quick, but not too quick. Sempre cantando means to keep a singing manner. Poco a poco crescendo means become louder little by little. Parse each word before combining the instruction.',
          ],
        },
      ],
      check: {
        question: 'Translate tranquillo con dolore.',
        answer: 'Calmly, with grief. The second phrase adds an expressive character to the first.',
      },
    },
    {
      id: 'french-and-german',
      chapter: 'terms',
      title: 'French and German directions',
      intro: 'Recognise the same musical idea in several languages.',
      parts: [
        {
          heading: 'French reference',
          abc: T.score('"^doux"!p!G A B c | "^plus fort"!f!G4 |]', { meter: '4/4' }),
          caption: 'Doux asks for a gentle sound in the first bar. Plus fort asks for a louder sound at the G in bar two.',
          table: [
            ['Term', 'Meaning'],
            ['à', 'To or at'],
            ['animé', 'Animated'],
            ['assez', 'Enough or sufficiently'],
            ['avec', 'With'],
            ['cédez', 'Yield or relax the pace'],
            ['doux / douce', 'Sweet or gentle'],
            ['en dehors', 'Bring out prominently'],
            ['et', 'And'],
            ['légèrement', 'Lightly'],
            ['lent', 'Slow'],
            ['mais', 'But'],
            ['moins', 'Less'],
            ['modéré', 'At a moderate pace'],
            ['non', 'Not'],
            ['peu', 'A little'],
            ['plus', 'More'],
            ['presser', 'Hurry forwards'],
            ['ralentir', 'Slow down'],
            ['retenu', 'Held back'],
            ['sans', 'Without'],
            ['très', 'Very'],
            ['un / une', 'A or one'],
            ['vif / vive', 'Lively'],
            ['vite', 'Fast'],
            ['sourdine / sourdines', 'Mute or mutes'],
          ],
        },
        {
          heading: 'German reference',
          abc: T.score('"^ruhig"(G2 A2) | "^bewegt"B/c/ d/c/ B A |]', { meter: '4/4' }),
          caption: 'Read ruhig above the sustained notes as calm and bewegt above the moving figure as animated.',
          table: [
            ['Term', 'Meaning'],
            ['langsam', 'Slow'],
            ['lebhaft', 'Lively'],
            ['mässig / mäßig', 'At a moderate pace'],
            ['ruhig', 'Calm or peaceful'],
            ['schnell', 'Fast'],
            ['traurig', 'Sad'],
            ['aber', 'But'],
            ['Ausdruck', 'Expression'],
            ['bewegt', 'With movement'],
            ['breit', 'Broad'],
            ['ein', 'A or one'],
            ['einfach', 'Simple'],
            ['etwas', 'Somewhat'],
            ['fröhlich', 'Cheerful'],
            ['immer', 'Always'],
            ['mit', 'With'],
            ['nicht', 'Not'],
            ['ohne', 'Without'],
            ['sehr', 'Very'],
            ['süss / süß', 'Sweet'],
            ['und', 'And'],
            ['voll', 'Full'],
            ['wenig', 'A little'],
            ['wieder', 'Again'],
            ['zart', 'Tender or delicate'],
            ['zu', 'To or too'],
          ],
          text: [
            'The six directions at the start of the German table are central Grade 5 additions. Their Italian counterparts include lento, vivace, moderato, tranquillo, allegro and mesto.',
            'Compare related phrases. Avec sourdines and con sordini both ask for mutes. Sans sourdines and senza sordini ask for their removal.',
          ],
        },
      ],
      check: {
        question: 'Which is quicker in ordinary usage, langsam or schnell?',
        answer: 'Schnell means fast. Langsam means slow.',
      },
    },
    {
      id: 'ornaments',
      chapter: 'terms',
      title: 'Recognising ornaments',
      skills: ['Written-out ornaments'],
      intro: 'An ornament decorates a principal note using nearby pitches or small grace notes.',
      parts: [
        {
          heading: 'Read the shape of the decoration',
          scoreColumn: 0,
          scoreLabel: 'Ornament on the stave',
          rowScores: shortScores(['!uppermordent!G2', '!lowermordent!G2', '!turn!G2', '!trill!G2', '{/f}g2', '{f}g2']),
          table: [
            ['Ornament', 'Characteristic motion'],
            ['Upper mordent', 'Principal note → upper neighbour → principal'],
            ['Lower mordent', 'Principal → lower neighbour → principal'],
            ['Turn', 'Upper neighbour → principal → lower neighbour → principal'],
            ['Trill, tr', 'Rapid alternation of principal and upper neighbour'],
            ['Acciaccatura', 'Small grace note, normally with a diagonal stroke through its stem'],
            ['Appoggiatura', 'Small grace note, usually without that stroke, leaning onto the main note'],
          ],
          text: [
            'Work out the principal note before naming the ornament. Neighbouring notes normally follow the key signature, with any extra accidental signs altering the indicated neighbour.',
            'A turn sign above a note can indicate a turn beginning around its attack. A turn sign between notes places the decoration later in the principal note’s duration. The exact realisation depends on musical style and context.',
            'An acciaccatura is usually a very short grace note. An appoggiatura is normally a leaning note that takes a share of the main note’s time. Its duration depends on the written values and performance convention.',
          ],
        },
        {
          heading: 'A written-out pattern',
          abc: T.score('G/2A/2G3 | G/2F/2G3 | A/2G/2F/2G/2 G2 |]', { meter: '4/4' }),
          caption:
            'Upper mordent around G, lower mordent around G, then a turn around G, each followed by enough duration to complete the bar.',
          text: [
            'To match a written-out ornament to a sign, identify the principal note, the number and order of its neighbours, and whether there are small grace notes. A lower mordent’s sign has a vertical stroke through the zigzag in the common modern convention.',
          ],
        },
        {
          heading: 'Match the signs',
          abc: T.score(
            '"Trill"!trill!G4 | "Upper mordent"!uppermordent!G4 | "Lower mordent"!lowermordent!G4 | "Turn"!turn!G4 |]',
            { meter: '4/4' },
          ),
          caption: 'Four common ornament signs above the principal note G.',
        },
        {
          heading: 'Small grace notes',
          abc: T.score('"Appoggiatura"{g}a4 "Acciaccatura"{/g}a4 |]'),
          caption: 'An unslashed grace note and a slashed grace note before the principal A.',
        },
      ],
      check: {
        question: 'What decoration is suggested by A–G–F–G when G is the principal note?',
        answer: 'A turn. It moves upper neighbour, principal, lower neighbour, principal.',
      },
    },
    {
      id: 'instruments',
      chapter: 'terms',
      title: 'Instrument families, clefs and sound',
      skills: [
        'Instrument families',
        'Sound production',
        'Instrument pairs',
        'Orchestral line-ups',
        'Clefs and registers',
      ],
      intro:
        'Classify an instrument by how its sound is produced, then learn its ordinary clef and register.',
      parts: [
        {
          heading: 'Strings, woodwind and brass',
          abc: 'X:1\n%%score [ Violin Viola ]\nM:2/4\nL:1/4\nV:Violin clef=treble name="Violin"\nV:Viola clef=alto name="Viola"\nK:C\n[V:Violin] G A | B c |]\n[V:Viola] C D | E F |]',
          caption: 'The violin reads the upper treble stave. The viola begins on middle C, on the middle line of the lower alto stave.',
          table: [
            ['Family', 'Instrument', 'Sound and usual notation'],
            ['Strings', 'Violin', 'Bowed or plucked string. Treble clef.'],
            ['Strings', 'Viola', 'Bowed or plucked string. Alto clef, treble higher up.'],
            ['Strings', 'Cello', 'Bowed or plucked string. Bass, tenor and treble clefs.'],
            ['Strings', 'Double bass', 'Bowed or plucked string. Mainly bass clef, sounds an octave lower.'],
            ['Strings', 'Harp', 'Plucked strings. Treble and bass staves.'],
            ['Woodwind', 'Piccolo', 'Air across an opening. Treble clef, sounds an octave higher.'],
            ['Woodwind', 'Flute', 'Air across an opening. Treble clef.'],
            ['Woodwind', 'Oboe', 'Double reed. Treble clef.'],
            ['Woodwind', 'Cor anglais', 'Double reed. Treble clef, instrument in F.'],
            ['Woodwind', 'Clarinet', 'Single reed. Treble clef, commonly B♭ or A.'],
            ['Woodwind', 'Bassoon', 'Double reed. Mainly bass and tenor clefs.'],
            ['Brass', 'Trumpet', 'Vibrating lips in a mouthpiece. Treble clef.'],
            ['Brass', 'Horn', 'Vibrating lips. Usually treble clef, instrument in F.'],
            ['Brass', 'Trombone', 'Vibrating lips. Bass and tenor clefs are common.'],
            ['Brass', 'Tuba', 'Vibrating lips. Normally bass clef in orchestral notation.'],
          ],
          text: [
            'The highest-to-lowest order within the orchestral string family is violin, viola, cello, double bass. The piccolo extends the woodwind register above the flute. The cor anglais lies below the oboe.',
          ],
        },
        {
          heading: 'Definite and indefinite percussion pitch',
          table: [
            ['Group', 'Instruments and mechanism'],
            ['Definite pitch', 'Timpani use tuned membranes. Xylophone and marimba use struck wooden bars.'],
            [
              'Definite pitch',
              'Glockenspiel and vibraphone use struck metal bars. Tubular bells use struck metal tubes.',
            ],
            ['Definite pitch', 'Celesta uses a keyboard mechanism to strike metal plates or bars.'],
            ['Indefinite pitch', 'Side drum and bass drum use struck membranes.'],
            ['Indefinite pitch', 'Cymbals, triangle and tam-tam use vibrating metal.'],
            [
              'Indefinite pitch',
              'Tambourine uses jingles and often a membrane. Castanets use struck wooden pieces.',
            ],
          ],
          text: [
            'Definite pitch means you can identify particular notes. Indefinite pitch instruments still have a register or sound colour. The piano makes sound with hammers striking strings and usually reads treble and bass staves. It is a keyboard instrument with a percussive attack.',
          ],
        },
      ],
      check: {
        question: 'Which two instruments here use a double reed and mainly read treble clef?',
        answer: 'Oboe and cor anglais. Bassoon is also double reed, but normally reads bass or tenor clef.',
      },
    },
    {
      id: 'voices-and-scores',
      chapter: 'terms',
      title: 'Voices, ranges and score layout',
      skills: ['Voice types'],
      intro: 'A voice type describes a broad range and character. Individual singers’ limits vary.',
      parts: [
        {
          heading: 'Relative vocal registers',
          table: [
            ['Higher voices', 'Relative register'],
            ['Soprano', 'Highest usual adult upper voice'],
            ['Mezzo-soprano', 'Between soprano and alto'],
            ['Alto / contralto', 'Low upper voice'],
            ['Lower voices', 'Relative register'],
            ['Tenor', 'Highest usual adult lower voice'],
            ['Baritone', 'Between tenor and bass'],
            ['Bass', 'Lowest usual adult lower voice'],
          ],
          text: [
            'For broad reference, a choral soprano often works around C4–A5, alto around G3–D5, tenor around C3–A4 and bass around E2–E4. These are approximate practical ranges. Musical context and the printed clef are more reliable than a rigid boundary.',
            'Soprano and alto normally use treble clef. Bass uses bass clef. A tenor part often uses treble clef with a small 8 below it, sounding an octave lower than written.',
          ],
        },
        {
          heading: 'Short score and open score',
          abc: 'X:1\n%%score { (S A) (T B) }\nM:4/4\nL:1/4\nV:S clef=treble\nV:A clef=treble\nV:T clef=bass\nV:B clef=bass\nK:C\n[V:S] e2 d2 | c4 |]\n[V:A] c2 B2 | G4 |]\n[V:T] G2 G2 | E4 |]\n[V:B] C,2 G,2 | C,4 |]',
          caption: 'Four voices share two staves. On each stave, follow the upward stems for the upper voice and the downward stems for the lower voice.',
          text: [
            'SATB means soprano, alto, tenor and bass. Short score commonly puts soprano and alto on a treble stave, tenor and bass on a bass stave. Upward stems often show the upper voice and downward stems the lower voice on each stave.',
            'Open score uses separate staves. To rewrite a tenor part from bass clef in short score into octave-transposing treble clef, write it an octave above its sounding pitch. Keep the sounding note, rhythm and vertical alignment consistent.',
            'When reading chords in either format, include all voices sounding at the marked instant. A tie in one voice may continue while another voice changes note.',
          ],
        },
      ],
      check: {
        question: 'What do the four letters SATB stand for?',
        answer: 'Soprano, alto, tenor and bass.',
      },
    },
    {
      id: 'piano-and-navigation',
      chapter: 'terms',
      title: 'Piano marks, playing directions and repeats',
      skills: ['Piano markings'],
      intro: 'Read directions about technique separately from the route through the score.',
      parts: [
        {
          heading: 'Playing directions',
          abc: T.score('!arpeggio![CEGc]2 [CEGc]2 |]'),
          caption: 'The vertical wavy line tells the pianist to spread the first chord from the bottom up. Play the second chord together.',
          table: [
            ['Direction', 'Action'],
            ['una corda', 'Use the piano’s soft pedal'],
            ['tre corde', 'Release the soft pedal'],
            ['Ped. / con pedale', 'Use the sustaining pedal'],
            ['Pedal release star or raised bracket end', 'Release the sustaining pedal'],
            ['senza pedale', 'Play without the sustaining pedal'],
            ['mano destra, m.d.', 'Right hand'],
            ['mano sinistra, m.s.', 'Left hand'],
            ['Arpeggiation, vertical wavy line', 'Spread a chord, normally from its lowest note upwards'],
            ['pizzicato, pizz.', 'Pluck a bowed string instrument'],
            ['arco', 'Return to bowing'],
            ['con sordini / con sord.', 'Use a mute or mutes'],
            ['senza sordini', 'Remove mute or mutes'],
            ['sul G', 'Play on the G string'],
            ['Down-bow / up-bow signs', 'Give the indicated bow direction'],
          ],
          text: [
            'The soft pedal and sustaining pedal have different effects. The sustaining pedal lets strings continue resonating after the keys are released. Una corda changes the soft-pedal mechanism and colour. An arpeggio changes how chord notes are attacked.',
          ],
        },
        {
          heading: 'Following the music',
          abc: T.score('|: C D E F |1 G4 :|2 c4 |]', { meter: '4/4' }),
          caption: 'Play the ending marked 1 and repeat the opening bar. On the second pass, skip to ending 2.',
          table: [
            ['Mark', 'Route'],
            [
              'Repeat bar lines',
              'Return from the closing repeat to its matching opening repeat, or the beginning',
            ],
            [
              'First and second endings',
              'Use the first ending on the first pass, then the second after repeating',
            ],
            ['Da capo / D.C.', 'Return to the beginning'],
            ['Dal segno / D.S.', 'Return to the segno sign'],
            ['Fine', 'Finish here when following the indicated return'],
            ['D.C. or D.S. al Fine', 'Return as directed and stop at Fine'],
            ['D.C. or D.S. al Coda', 'Return, then jump at the coda instruction to the coda'],
            ['Attacca / segue', 'Continue straight into the next section'],
            ['One-bar repeat sign', 'Repeat the preceding bar'],
            ['Tremolo strokes', 'Rapidly repeat a note or alternate the indicated notes, as notated'],
          ],
          text: [
            'Follow the wording of the score question about repeats. Counting written bars and counting performed bars can produce different totals. A coda is a final section reached by the printed navigation instructions.',
          ],
        },
      ],
      check: {
        question: 'What does D.S. al Fine tell you to do?',
        answer: 'Return to the segno sign, continue from there and finish at Fine.',
      },
    },
    {
      id: 'reading-a-score',
      chapter: 'context',
      title: 'Reading a score in a useful order',
      skills: [
        'Reading the metre',
        'Reading a direction',
        'Reading dynamics',
        'Articulation',
        'Articulation in context',
        'Reading a rest',
      ],
      intro: 'Gather the score’s basic information before solving a local question.',
      parts: [
        {
          heading: 'Start with the frame',
          abc: 'X:1\n%%score { R L }\nM:3/4\nL:1/4\nV:R clef=treble\nV:L clef=bass\nK:G\n[V:R] !p!G A B | z d2 |]\n[V:L] G,3- | G,2 D, |]',
          caption: 'Read the brace, the one-sharp signature and 3/4. On the first beat of bar two, the right hand rests while the left-hand G continues.',
          steps: [
            'Read the instrument or voice name and every clef.',
            'Read the key signature and time signature.',
            'Locate tempo, dynamics and articulation.',
            'Count complete bars and note any upbeat or change of clef.',
            'Locate the exact bar, beat and part named in the question.',
          ],
          text: [
            'On a piano score, the upper stave is normally played by the right hand and the lower by the left, unless directions say otherwise. A brace joins the staves. Read vertically to see what sounds together.',
            'A direction above the stave may apply from that point until changed. A hairpin has a span. A rest belongs to a particular part or voice, so another part may continue sounding.',
          ],
        },
        {
          heading: 'Read performance information precisely',
          text: [
            'Identify whether a question concerns speed, dynamic level, articulation or technique. Allegro is a speed and character direction. Forte concerns loudness. Staccato asks for separated notes. Una corda concerns piano pedalling.',
            'For a direction mid-phrase, read from the nearest preceding relevant marking and any subsequent change. A note under a diminuendo is getting quieter through the span. The exact dynamic level may be relative.',
          ],
        },
      ],
      check: {
        question:
          'If the right hand has a rest but the left hand holds a tied note, is the whole piano silent?',
        answer: 'No. The left-hand note continues sounding for its tied duration.',
      },
    },
    {
      id: 'analysing-a-passage',
      chapter: 'context',
      title: 'Finding notes, degrees, intervals and cadences',
      skills: [
        'Melodic detail',
        'Reading an interval',
        'Extremes of pitch',
        'Tonal centre',
        'Cadence in context',
        'Counting a scale degree',
      ],
      intro: 'Apply the same methods from the earlier chapters to a real passage.',
      parts: [
        {
          heading: 'An original four-bar study',
          abc: 'X:1\n%%score { R L }\nM:4/4\nL:1/4\nV:R clef=treble\nV:L clef=bass\nK:C\n[V:R] !p!E G c B | A2 F2 | G B d B | c4 |]\n[V:L] [C,E,G,]4 | [F,A,C]4 | [G,B,D]4 | [C,E,G,]4 |]',
          wide: true,
          caption: 'A short C major study. The bass roots are C, F, G and C.',
          text: [
            'The metre is simple quadruple. The first two right-hand notes are E4 and G4, a major third apart. The highest right-hand note is D5, in bar 3. The first right-hand A, in bar 2, is the submediant of C major.',
            'The final two bass chords are G–B–D and C–E–G. Their roots are dominant and tonic, giving V–I, a perfect cadence. The final right-hand C agrees with that arrival.',
          ],
        },
        {
          heading: 'A systematic approach',
          text: [
            'For a highest or lowest note, name candidate pitches with octaves and accidentals. Visual height on different clefs can mislead. For the interval, count the letter number before its quality.',
            'To identify a tonal centre, combine the signature with the final bass, final melody and leading-note alterations. A signature of one sharp could mean G major or E minor. D♯ approaching E can support E minor.',
            'For a cadence, collect every note sounding in each of the last two chords, including tied notes. Identify roots and bass positions before choosing its name.',
          ],
        },
      ],
      check: {
        question: 'What is the final cadence in the study, and which bass notes show it?',
        answer: 'A perfect cadence. The bass moves G to C, dominant to tonic in C major.',
      },
    },
    {
      id: 'counting-and-exam-method',
      chapter: 'context',
      title: 'Counting attacks and checking exam answers',
      skills: ['Counting the bar', 'Counting attacks'],
      intro: 'Read what the question counts, then use a consistent unit.',
      parts: [
        {
          heading: 'Notes, attacks and duration',
          abc: T.score('G-G2 z |]', { meter: '4/4' }),
          caption: 'The two G noteheads make one attack. The tie carries the sound through beats two and three, and the rest fills beat four.',
          text: [
            'A notehead is a written symbol. A new attack begins a sound. A tied continuation has another notehead but no new attack. A rest has duration but no sounding attack.',
            'If asked for a particular occurrence of a note, check whether the question includes both hands or one part. For a scale degree, accidentals may change its precise pitch. For a bar number, use the printed numbering and account for an upbeat.',
            'When a question counts beats or values, use the specified unit. Two dotted crotchets equal six quavers, even if several tied notes produce those durations.',
          ],
        },
        {
          heading: 'A final checking routine',
          steps: [
            'Check the clef and key before accepting a pitch answer.',
            'Read the direction of a transposition or interval again.',
            'Count a rhythm using a single small unit.',
            'For a chord inversion, check the lowest sounding note.',
            'For multiple selection, check how many answers are required.',
            'Return to flagged or unanswered questions before submitting.',
          ],
          text: [
            'Grade 5 brings together earlier-grade knowledge and its new material in seven sections. In Cadence, use a topic or skill drill after reading, then a full mock paper to combine topics under the time limit. Review both incorrect and unanswered items.',
            'Use the mock report to select a section, skill progress to select a particular skill, and daily review to revisit earlier mistakes after time has passed.',
          ],
        },
      ],
      check: {
        question:
          'A crotchet is tied to a minim, followed by a quaver rest. How many sounding attacks are there?',
        answer: 'One. The tie continues the first sound. The rest adds silence and no attack.',
      },
    },
  );
  // Append new material so saved section bookmarks and table-based card IDs stay valid.
  const extend = (id, ...parts) => lessons.find((lesson) => lesson.id === id).parts.push(...parts);
  const tempo = lessons.find((lesson) => lesson.id === 'tempo');
  tempo.parts[1].table.push(
    ['alla breve', 'In minim beats: cut time, usually 2/2'],
    ['come prima', 'As before: return to the earlier manner of performance'],
  );
  tempo.parts[1].text.push(
    'Alla breve usually means two minim beats in a 2/2 bar; it does not mean that the bar contains only two crotchets. Come prima means as before and can restore an earlier manner of playing. A tempo restores the preceding tempo, while tempo primo restores the first tempo.',
  );
  lessons
    .find((lesson) => lesson.id === 'dynamics-and-articulation')
    .parts[0].table.push(['sforzato', 'A forceful accent, like sforzando; often shown as sf or sfz']);
  extend(
    'grouping-and-rests',
    {
      heading: 'Worked example: a note crossing the middle of 4/4',
      abc: T.score('C2 C2- C2 C2 |]', { meter: '4/4', unit: '1/8' }),
      caption: 'Crotchet, tied crotchet to crotchet, crotchet. Count 1, 2, 3, 4.',
      text: [
        'The middle sound begins on beat 2 and lasts through beat 3. Its total value is a minim, but writing two tied crotchets makes the half-bar boundary visible. The tie joins one sound; it does not create another attack.',
      ],
      steps: [
        'Draw the four crotchet beats. Mark the main division just before beat 3.',
        'Place the first crotchet on beat 1 and the long sound on beats 2–3.',
        'Split the long sound at beat 3, then tie the identical pitches.',
        'Add the last crotchet on beat 4. The values total four crotchets and there are three attacks.',
      ],
      check: {
        question:
          'If that middle sound lasted from beat 2 through beat 4 instead, how many crotchets would it last and how many attacks would it create?',
        answer:
          'Three crotchets, one attack. A crotchet on beat 2 tied to a minim on beats 3–4 shows the middle of the bar.',
      },
    },
    {
      heading: 'Worked example: rests after an off-beat start',
      abc: T.score('C z z2 z4 |]', { meter: '4/4', unit: '1/8' }),
      caption: 'One quaver of sound, then seven quavers of silence in 4/4.',
      steps: [
        'Use quavers as the counting unit: the complete bar needs eight.',
        'The note uses the first quaver of beat 1. A quaver rest finishes that beat.',
        'A crotchet rest fills beat 2, reaching the middle of the bar.',
        'A minim rest fills beats 3–4. Do not replace all seven silent quavers with one rest that hides those boundaries.',
      ],
      check: {
        question:
          'In 4/4, a quaver rest comes first and then a quaver note. How would you show silence for the rest of the bar?',
        answer:
          'A crotchet rest for beat 2 and a minim rest for beats 3–4. The initial rest and note have already completed beat 1.',
      },
    },
    {
      heading: 'Worked example: keep the two beats of 6/8 visible',
      abc: T.score('C z2 z3 | z3 CDE |]', { meter: '6/8', unit: '1/8' }),
      caption: 'Each bar has two dotted-crotchet beats, each worth three quavers.',
      steps: [
        'Label quavers 1–3 as the first beat and 4–6 as the second.',
        'In bar 1 the quaver note and crotchet rest fill beat 1. A dotted-crotchet rest fills beat 2.',
        'In bar 2 the dotted-crotchet rest fills beat 1. Beam the three following quavers as beat 2.',
        'Check both the six-quaver total and the 3+3 structure. The same total in 3/4 would have three crotchet beats.',
      ],
      check: {
        question:
          'A 9/8 bar is silent for its first two complete beats. Which two equal rests can show them?',
        answer:
          'Two dotted-crotchet rests. Each fills one three-quaver beat; the final beat still needs three quavers of notes or rests.',
      },
    },
  );
  extend('irregular-time', {
    heading: 'Worked example: 7/8 grouped 2+3+2',
    abc: T.score('CD EFG AB | CD z3 AB |]', { meter: '7/8', unit: '1/8' }),
    caption: 'Both bars preserve the stated 2+3+2 grouping, including the silent middle group.',
    steps: [
      'The denominator names quavers. The numerator requires seven of them.',
      'Here the beams establish groups of two, three and two. Their boundaries come after quavers 2 and 5.',
      'Replace the middle group with a dotted-crotchet rest: it lasts three quavers and stays within that group.',
      'Do not assume every 7/8 passage groups 2+2+3. Follow the pattern specified or shown.',
    ],
    check: {
      question:
        'Where are the group boundaries in 7/8 grouped 3+2+2, and how many semiquavers are in its first group?',
      answer: 'After quavers 3 and 5. The first group has three quavers, or six semiquavers.',
    },
  });
  extend(
    'transposing-a-melody',
    {
      heading: 'Worked phrase: down a major second with a chromatic note',
      abc: 'X:1\nM:4/4\nL:1/4\nK:D\n"^Source: D major"D E F G | A ^G A d |]\nK:C\n"^Result: C major"C D E F | G ^F G c |]',
      caption: 'Source phrase, then its complete transposition down two semitones.',
      steps: [
        'D major moves down a major second to C major. Replace two sharps with no sharps or flats.',
        'Move every letter down one place: D–E–F♯–G becomes C–D–E–F.',
        'Read the source G♯ as an actual pitch. One letter below G is F; two semitones below G♯ is F♯.',
        'Bar 2 therefore becomes G4–F♯4–G4–C5. F natural would be a minor third below G♯ and would change the melody.',
        'Check the original eight crotchets against the eight crotchets in the result. Rhythm and phrase shape stay the same.',
      ],
      check: {
        question:
          'If the source bar in D major were A–G natural–F♯–E, what would it become down a major second?',
        answer:
          'G–F natural–E–D in C major. Transpose the actual source pitches, including its G natural; do not preserve the appearance of its accidental signs.',
      },
    },
    {
      heading: 'Worked phrase: a minor key and a raised leading note',
      abc: 'X:1\nM:4/4\nL:1/4\nK:Am\n"^Source: A minor"A B c B | A ^G A2 |]\nK:Cm\n"^Result: C minor"c d e d | c =B c2 |]',
      caption: 'A minor up a minor third becomes C minor; G♯ becomes B natural.',
      steps: [
        'A to C is a minor third: two letter steps and three semitones upwards.',
        'Use the C minor signature, with B♭, E♭ and A♭. The first bar becomes C5–D5–E♭5–D5.',
        'The raised leading note G♯4 must become B4, three semitones higher. Its natural sign cancels the destination B♭ signature.',
        'The final bar is C5–B4–C5, with the original crotchet, crotchet and minim rhythm.',
      ],
      check: {
        question: 'A source F♯4 occurs in A minor. What is its transposition up a minor third, and why?',
        answer:
          'A4 natural. A is a third above the letter F and three semitones above F♯. In C minor an explicit natural cancels the signature’s A♭.',
      },
    },
  );
  extend('octaves-and-clef-changes', {
    heading: 'Worked phrase: tenor clef to bass clef, an octave lower',
    abc: 'X:1\nM:4/4\nL:1/4\nK:G clef=tenor\n"^Source"D E F G |]\nK:G clef=bass\n"^An octave lower"D, E, F, G, |]',
    caption: 'D4–E4–F♯4–G4 in tenor clef becomes D3–E3–F♯3–G3 in bass clef.',
    steps: [
      'Anchor middle C on the fourth line of the tenor stave, then name all four source pitches.',
      'Keep the G major signature: moving an octave does not change the key.',
      'Subtract one from each octave number and place the resulting notes in bass clef.',
      'Check that every note sounds twelve semitones lower, while all four crotchets keep their value.',
    ],
    check: {
      question:
        'If the task said “rewrite at the same pitch in alto clef” instead, what pitches would you write?',
      answer: 'D4–E4–F♯4–G4. Only their stave positions change; middle C is on the third line of alto clef.',
    },
  });
  extend(
    'transposing-instruments',
    {
      heading: 'Worked phrase: B♭ clarinet to concert pitch',
      abc: 'X:1\nM:4/4\nL:1/4\nK:D\n"^Written for B-flat clarinet"D F A ^G |]\nK:C\n"^Concert pitch"C E G ^F |]',
      caption: 'Written D4–F♯4–A4–G♯4 sounds C4–E4–G4–F♯4.',
      steps: [
        'Written to sounding for B♭ clarinet means down a major second.',
        'D major becomes C major. Move each note down one letter and two semitones.',
        'The signature supplies the written F♯. Its concert pitch is E, not E♭.',
        'The chromatic G♯ becomes F♯. Keep the four crotchets unchanged.',
      ],
      check: {
        question: 'A written B4 natural is added to that clarinet phrase. Which concert pitch is it?',
        answer: 'A4 natural, a major second below. B♭4 would instead sound A♭4.',
      },
    },
    {
      heading: 'Worked phrase: concert pitch to clarinet in A',
      abc: 'X:1\nM:4/4\nL:1/4\nK:C\n"^Concert pitch"C E ^F G |]\nK:Eb\n"^Written for clarinet in A"E G =A B |]',
      caption: 'Concert C4–E4–F♯4–G4 becomes written E♭4–G4–A4–B♭4.',
      steps: [
        'An A clarinet sounds a minor third below its written part. To prepare its part from concert pitch, reverse that direction.',
        'Move up two letter steps and three semitones. C major becomes E♭ major.',
        'The source F♯ moves to A natural. Write a natural sign to cancel the new signature’s A♭. A♭ would be only two semitones above F♯ and would be wrong.',
        'Read the new signature: written E and B here are E♭ and B♭. Play the result a minor third lower to check the conversion.',
      ],
      check: {
        question: 'Concert B3 is required. Which note must an A clarinet read?',
        answer: 'D4 natural, a minor third above B3. D♯4 would be a major third above it.',
      },
    },
    {
      heading: 'Worked phrase: concert pitch to horn in F',
      abc: 'X:1\nM:4/4\nL:1/4\nK:F\n"^Concert pitch"F A B c |]\nK:C\n"^Written for horn in F"c e f g |]',
      caption: 'Concert F4–A4–B♭4–C5 becomes written C5–E5–F5–G5.',
      steps: [
        'A horn in F sounds a perfect fifth below written pitch. Concert to written therefore moves up a perfect fifth.',
        'F major becomes C major. Count five letter names including both ends, then check seven semitones.',
        'The concert B♭ becomes F natural. Copying its flat sign would give the wrong interval.',
        'Reverse the process: written C5–E5–F5–G5 sounds F4–A4–B♭4–C5.',
      ],
      check: {
        question: 'What written note produces a concert E4 natural on horn in F?',
        answer: 'B4 natural, a perfect fifth above E4. Written E4 would instead sound A3.',
      },
    },
  );
  for (const [keyName, roots] of [
    ['C major', [1, 4, 0, 4, 0]],
    ['G major', [0, 4, 1, 4, 0]],
    ['D major', [3, 4, 0, 3, 0]],
    ['F major', [1, 4, 3, 4, 0]],
  ]) {
    const key = T.keyByName[keyName],
      note = (degree) => T.label(T.scale(key, degree)),
      triad = (root) => [0, 2, 4].map((d) => note(root + d)).join('–'),
      marks = ['A', 'B', 'C', 'D', 'E'],
      romans = { 0: 'I', 1: 'II', 3: 'IV', 4: 'V' },
      finalCadence = roots[3] === 3 ? 'plagal' : 'perfect';
    // Each span supplies all three chord tones; no passing-note judgement is hidden in the answer.
    const body = roots
      .map((root, index) => {
        const w = T.writer(key);
        return '"^' + marks[index] + '"' + [0, 2, 4].map((d) => w(T.scale(key, root + d))).join(' ');
      })
      .join(' | ');
    extend('choosing-harmony', {
      heading: 'Worked cadences in ' + keyName,
      abc: T.score(body + ' |]', { key, meter: '3/4' }),
      caption: 'Five marked spans: an imperfect cadence at A–B, then a ' + finalCadence + ' cadence at D–E.',
      text: [
        'Choose I, II, IV or V. II names the supertonic triad (minor ii in a major key). Each marked bar supplies all three chord tones. For example, a single tonic melody note can belong to I or IV; read the whole span before choosing.',
      ],
      steps: [
        'Write the vocabulary for ' +
          keyName +
          ': I = ' +
          triad(0) +
          '; II = ' +
          triad(1) +
          '; IV = ' +
          triad(3) +
          '; V = ' +
          triad(4) +
          '.',
        'A contains ' +
          triad(roots[0]) +
          ', so choose ' +
          romans[roots[0]] +
          '. The other three chords each miss at least one of those pitches.',
        'B contains ' +
          triad(4) +
          ': choose V. ' +
          romans[roots[0]] +
          '–V forms an imperfect cadence because its arrival is V.',
        'C contains ' +
          triad(roots[2]) +
          ': choose ' +
          romans[roots[2]] +
          '. D contains ' +
          triad(roots[3]) +
          ': choose ' +
          romans[roots[3]] +
          '. E contains ' +
          triad(0) +
          ': choose I.',
        'The final pattern ' +
          romans[roots[3]] +
          '–I is ' +
          finalCadence +
          '. Check the preceding chord as well as the tonic arrival: V–I is perfect, while IV–I is plagal.',
      ],
      check: {
        question:
          'If D were replaced with ' +
          triad(roots[3] === 3 ? 4 : 3) +
          ' while E stayed I, how would the final cadence change?',
        answer:
          roots[3] === 3
            ? 'It would become V–I, a perfect cadence. The original was IV–I, plagal.'
            : 'It would become IV–I, a plagal cadence. The original was V–I, perfect.',
      },
    });
  }
  T.course = {
    chapters,
    lessons,
    lessonFor(topic, family) {
      return lessons.find((l) => l.chapter === topic && l.skills?.includes(family));
    },
  };
})();
