'use strict';
window.Cadence = (() => {
  const topics = [
    {
      id: 'rhythm',
      name: 'Rhythm',
      icon: 'rhythm',
      marks: 10,
      summary: 'Time signatures, grouping and tuplets.',
      reading: ['Chapter 1, pp. 1–9', 'Grade 5, §§1–2', 'pp. 4–5, 26'],
      tip: 'Find the pulse before you count the smaller notes. A 7/8 bar can group its quavers as 2 + 2 + 3, 2 + 3 + 2 or 3 + 2 + 2.',
    },
    {
      id: 'pitch',
      name: 'Pitch',
      icon: 'pitch',
      marks: 10,
      summary: 'Four clefs, enharmonics and transposition.',
      reading: ['Chapters 2–3, pp. 10–26', 'Grade 5, §§3, 12', 'pp. 6–7, 14–22'],
      tip: 'Anchor middle C on the middle line of the alto stave and the fourth line of the tenor stave. For a transposing instrument, check whether you are finding the written or sounding pitch.',
    },
    {
      id: 'keys',
      name: 'Keys & scales',
      icon: 'keys',
      marks: 15,
      summary: 'Key signatures, scale forms and degrees.',
      reading: ['Chapter 4, pp. 27–34', 'Grade 5, §§4–5', 'pp. 8–13'],
      tip: 'A key signature describes the natural minor form. Raise degree 7 for harmonic minor. For melodic minor, raise 6 and 7 going up and restore both going down.',
    },
    {
      id: 'intervals',
      name: 'Intervals',
      icon: 'intervals',
      marks: 10,
      summary: 'Simple, compound and chromatic intervals.',
      reading: ['Chapter 5, pp. 35–43', 'Grade 5, §§6–7', 'pp. 27–29'],
      tip: 'Count both letter names to find the number, then check the semitones for the quality. An octave plus a third is a tenth because the shared note is counted once.',
    },
    {
      id: 'chords',
      name: 'Chords & cadences',
      icon: 'chords',
      marks: 10,
      summary: 'Triads, inversions and phrase endings.',
      reading: ['Chapter 6, pp. 44–60', 'Grade 5, §§8–11', 'pp. 30–32, 48–50'],
      tip: 'First arrange the notes as a stack of thirds to find the root. Then check the actual bass. A third in the bass means first inversion, and a fifth means second inversion.',
    },
    {
      id: 'terms',
      name: 'Terms, signs & instruments',
      icon: 'terms',
      marks: 10,
      summary: 'Performance directions, ornaments and the orchestra.',
      reading: ['Chapters 7–8, pp. 61–75', 'Grade 5, §§14–15', 'pp. 47, 51–52'],
      tip: 'Read a direction as something a player can do. For example, ruhig asks for a calm character, while una corda tells a pianist to use the soft pedal.',
    },
    {
      id: 'context',
      name: 'Music in context',
      icon: 'context',
      marks: 10,
      summary: 'Read a score and connect the details.',
      reading: ['Chapter 9, pp. 76–83', 'Grade 5, §15', 'General exercises, p. 53 onwards'],
      tip: 'Locate the bar and part named in the question. Read the clef, key and metre together, then follow the notes, dynamics and articulation in that part.',
    },
  ];
  const letters = 'CDEFGAB';
  const natural = [0, 2, 4, 5, 7, 9, 11];
  const symbols = { '-2': '𝄫', '-1': '♭', 0: '', 1: '♯', 2: '𝄪' };
  const abcAcc = { '-2': '__', '-1': '_', 0: '=', 1: '^', 2: '^^' };
  const degreeNames = [
    'tonic',
    'supertonic',
    'mediant',
    'subdominant',
    'dominant',
    'submediant',
    'leading note',
  ];
  const majorSteps = [0, 2, 4, 5, 7, 9, 11];
  const minorSteps = [0, 2, 3, 5, 7, 8, 10];
  const mod = (n, m) => ((n % m) + m) % m;
  function parse(name) {
    const [, l, sign = '', oct] = name.match(/^([A-G])([#b]*)(-?\d+)?$/);
    return {
      l: letters.indexOf(l),
      a: sign.startsWith('b') ? -sign.length : sign.length,
      o: oct === undefined ? 4 : Number(oct),
    };
  }
  const pitch = (l, a = 0, o = 4) => ({ l, a, o });
  const midi = (n) => 12 * (n.o + 1) + natural[n.l] + n.a;
  const label = (n, oct = false) => letters[n.l] + symbols[n.a] + (oct ? n.o : '');
  const changeOct = (n, octave) => ({ ...n, o: octave });
  function move(n, letterSteps, semitones) {
    const pos = n.o * 7 + n.l + letterSteps,
      o = Math.floor(pos / 7),
      l = mod(pos, 7);
    return pitch(l, midi(n) + semitones - (12 * (o + 1) + natural[l]), o);
  }
  function scale(key, index, form = 'natural') {
    const position = mod(index, 7),
      octave = Math.floor(index / 7);
    const steps = key.minor ? minorSteps : majorSteps;
    const raised =
      key.minor &&
      ((position === 6 && ['harmonic', 'melodic'].includes(form)) || (position === 5 && form === 'melodic'));
    return move(key.tonic, index, steps[position] + 12 * octave + Number(raised));
  }
  const majorKeys = ['Gb', 'Db', 'Ab', 'Eb', 'Bb', 'F', 'C', 'G', 'D', 'A', 'E', 'B', 'F#'];
  const minorKeys = ['Eb', 'Bb', 'F', 'C', 'G', 'D', 'A', 'E', 'B', 'F#', 'C#', 'G#', 'D#'];
  const keys = [majorKeys, minorKeys].flatMap((list, type) =>
    list.map((name, i) => {
      const tonic = parse(name),
        minor = Boolean(type);
      const key = {
        name: label(tonic) + (minor ? ' minor' : ' major'),
        abc: name + (minor ? 'm' : ''),
        count: i - 6,
        tonic,
        minor,
      };
      key.alter = Array(7).fill(0);
      for (let d = 0; d < 7; d++) {
        const note = scale(key, d);
        key.alter[note.l] = note.a;
      }
      return key;
    }),
  );
  const keyByName = Object.fromEntries(keys.map((k) => [k.name, k]));
  function abcLetter(n) {
    if (n.o >= 5) return letters[n.l].toLowerCase() + "'".repeat(n.o - 5);
    return letters[n.l] + ','.repeat(4 - n.o);
  }
  // ABC accidentals carry within a bar. Some examples deliberately cancel a previous accidental.
  function writer(key) {
    const previous = new Map();
    return (n) => {
      const id = letters[n.l] + n.o;
      const prior = previous.has(id) ? previous.get(id) : key?.alter[n.l] || 0;
      previous.set(id, n.a);
      return (n.a === prior ? '' : abcAcc[n.a]) + abcLetter(n);
    };
  }
  function score(body, { clef = 'treble', key = null, meter = 'none', unit = '1/4' } = {}) {
    return 'X:1\nM:' + meter + '\nL:' + unit + '\nK:' + (key?.abc || 'none') + ' clef=' + clef + '\n' + body;
  }
  function stave(notes, { clef = 'treble', key = null, chord = false } = {}) {
    const write = writer(key);
    const tokens = notes.map(write);
    return score(chord ? '[' + tokens.join('') + ']4 |]' : tokens.map((t) => t + '4').join(' ') + ' |]', {
      clef,
      key,
    });
  }
  function signatureText(n) {
    return n === 0
      ? 'no sharps or flats'
      : Math.abs(n) + ' ' + (n > 0 ? 'sharp' : 'flat') + (Math.abs(n) === 1 ? '' : 's');
  }
  const ordinal = (n) =>
    n + (['th', 'st', 'nd', 'rd'][n % 100 >= 11 && n % 100 <= 13 ? 0 : Math.min(n % 10, 4)] || 'th');
  function hash(text) {
    let n = 2166136261;
    for (let i = 0; i < text.length; i++) n = Math.imul(n ^ text.charCodeAt(i), 16777619);
    return n >>> 0;
  }
  function seeded(seed) {
    return () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
  }
  function shuffle(list, random = Math.random) {
    const a = list.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }
  const bank = [],
    byId = new Map(),
    passages = new Map();
  function add(topic, family, prompt, answer, other, explanation, extras = {}) {
    const visual = extras.abc || '';
    const key = topic + '|' + prompt + '|' + visual + '|' + (extras.passage || '') + (extras.identity || '');
    const id = topic + '-' + hash(key).toString(36);
    if (byId.has(id)) return byId.get(id);
    const kind = extras.kind || 'choice',
      rng = seeded(hash(id));
    let correct = Array.isArray(answer) ? answer.map(String) : String(answer),
      options = [];
    if (kind === 'choice' || kind === 'multi') {
      const right = Array.isArray(correct) ? correct : [correct];
      const wrong = [...new Set((other || []).map(String))].filter((x) => !right.includes(x));
      options = shuffle(
        [...right, ...shuffle(wrong, rng).slice(0, (extras.optionCount || 4) - right.length)],
        rng,
      );
    }
    const q = { id, topic, family, prompt, answer: correct, options, explanation, kind, ...extras };
    byId.set(id, q);
    bank.push(q);
    return q;
  }
  return {
    topics,
    letters,
    natural,
    degreeNames,
    keys,
    keyByName,
    pitch,
    parse,
    midi,
    label,
    changeOct,
    move,
    scale,
    score,
    stave,
    writer,
    signatureText,
    ordinal,
    mod,
    shuffle,
    hash,
    seeded,
    bank,
    byId,
    passages,
    add,
  };
})();
