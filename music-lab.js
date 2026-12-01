'use strict';
(() => {
  const T = window.Cadence,
    modes = { scales: 'Scales', intervals: 'Intervals', triads: 'Triads' },
    forms = {
      major: 'Major',
      natural: 'Natural minor',
      harmonic: 'Harmonic minor',
      melodic: 'Melodic minor',
    },
    roots = ['C', 'C#', 'Db', 'D', 'D#', 'Eb', 'E', 'F', 'F#', 'Gb', 'G', 'G#', 'Ab', 'A', 'A#', 'Bb', 'B'],
    triads = { major: [4, 7], minor: [3, 7], diminished: [3, 6], augmented: [4, 8] },
    baseSteps = [0, 2, 4, 5, 7, 9, 11];
  const member = (value, values, fallback) => (values.includes(value) ? value : fallback);
  function qualities(number) {
    return number === 1
      ? ['perfect', 'augmented']
      : [0, 3, 4].includes((number - 1) % 7)
        ? ['perfect', 'augmented', 'diminished']
        : ['major', 'minor', 'augmented', 'diminished'];
  }
  function interval(number, quality) {
    const degree = (number - 1) % 7,
      perfect = [0, 3, 4].includes(degree),
      offset =
        quality === 'minor'
          ? -1
          : quality === 'augmented'
            ? 1
            : quality === 'diminished'
              ? perfect
                ? -1
                : -2
              : 0;
    return baseSteps[degree] + 12 * Math.floor((number - 1) / 7) + offset;
  }
  function intervalRoots(settings) {
    const sign = settings.direction === 'down' ? -1 : 1;
    return roots.filter(
      (root) =>
        Math.abs(
          T.move(
            T.parse(root),
            sign * (settings.number - 1),
            sign * interval(settings.number, settings.quality),
          ).a,
        ) <= 2,
    );
  }
  function normalize(input = {}) {
    const mode = member(input.mode, Object.keys(modes), 'scales'),
      number =
        Number.isInteger(Number(input.number)) && Number(input.number) >= 1 && Number(input.number) <= 15
          ? Number(input.number)
          : 5,
      form = member(input.form, Object.keys(forms), 'major'),
      availableKeys = T.keys.filter((k) => k.minor === (form !== 'major')),
      oldKey = T.keyByName[input.key],
      key =
        availableKeys.find((k) => k.name === input.key) ||
        availableKeys.find((k) => oldKey && T.label(k.tonic) === T.label(oldKey.tonic)) ||
        availableKeys.find((k) => oldKey && k.count === oldKey.count) ||
        availableKeys.find((k) => k.name === (form === 'major' ? 'C major' : 'A minor'));
    const settings = {
      mode,
      form,
      key: key.name,
      number,
      quality: member(input.quality, qualities(number), qualities(number)[0]),
      root: member(input.root, roots, 'C'),
      direction: member(
        input.direction,
        mode === 'scales' ? ['up', 'down', 'both'] : ['up', 'down'],
        mode === 'scales' ? 'both' : 'up',
      ),
      style: member(input.style, ['sequence', 'together'], mode === 'triads' ? 'together' : 'sequence'),
      triad: member(input.triad, Object.keys(triads), 'major'),
      inversion: [0, 1, 2].includes(Number(input.inversion)) ? Number(input.inversion) : 0,
      tempo: Number.isFinite(Number(input.tempo))
        ? Math.max(50, Math.min(160, Math.round(Number(input.tempo))))
        : 90,
    };
    if (mode === 'intervals' && !intervalRoots(settings).includes(settings.root)) settings.root = 'C';
    return settings;
  }
  function url(input) {
    const s = normalize(input),
      fields =
        s.mode === 'scales'
          ? ['form', 'key', 'direction', 'tempo']
          : s.mode === 'intervals'
            ? ['root', 'number', 'quality', 'direction', 'style', 'tempo']
            : ['root', 'triad', 'inversion', 'style', 'tempo'];
    return (
      '#lab/' +
      s.mode +
      '/' +
      new URLSearchParams(fields.map((field) => [field, String(s[field])])).toString()
    );
  }
  function example(input = {}) {
    const s = normalize(input);
    let notes,
      title,
      description,
      lesson,
      topic,
      family,
      key = null;
    if (s.mode === 'scales') {
      key = T.keyByName[s.key];
      const up = Array.from({ length: 8 }, (_, i) => T.scale(key, i, s.form)),
        down = Array.from({ length: 8 }, (_, i) =>
          T.scale(key, 7 - i, s.form === 'melodic' ? 'natural' : s.form),
        );
      notes = s.direction === 'up' ? up : s.direction === 'down' ? down : [...up, ...down.slice(1)];
      title = s.form === 'major' ? key.name : T.label(key.tonic) + ' ' + forms[s.form].toLowerCase();
      description =
        s.form === 'major'
          ? 'The major pattern is tone–tone–semitone–tone–tone–tone–semitone.'
          : s.form === 'natural'
            ? 'Natural minor uses the key signature without raised degrees.'
            : s.form === 'harmonic'
              ? 'Harmonic minor raises degree 7 in both directions.'
              : 'Classical melodic minor raises degrees 6 and 7 ascending, then restores the natural minor form descending.';
      lesson = s.form === 'major' ? 'major-scales' : 'minor-scales';
      topic = 'keys';
      family = s.form === 'major' ? 'Reading a scale' : 'Minor scale forms';
    } else if (s.mode === 'intervals') {
      const root = T.parse(s.root),
        sign = s.direction === 'down' ? -1 : 1,
        semitones = interval(s.number, s.quality);
      notes = [root, T.move(root, sign * (s.number - 1), sign * semitones)];
      const name = s.number === 1 ? 'unison' : s.number === 8 ? 'octave' : T.ordinal(s.number);
      title = s.quality[0].toUpperCase() + s.quality.slice(1) + ' ' + name;
      description =
        'From ' +
        T.label(notes[0], true) +
        ' ' +
        (sign > 0 ? 'up' : 'down') +
        ' to ' +
        T.label(notes[1], true) +
        '. Count ' +
        s.number +
        ' letter positions inclusively. The distance is ' +
        semitones +
        (semitones === 1 ? ' semitone.' : ' semitones.');
      lesson = s.number > 8 ? 'compound-intervals' : 'interval-quality';
      topic = 'intervals';
      family = s.number > 8 ? 'Compound intervals' : 'Simple intervals';
    } else {
      const root = T.parse(s.root),
        [third, fifth] = triads[s.triad];
      notes = [root, T.move(root, 2, third), T.move(root, 4, fifth)];
      for (let i = 0; i < s.inversion; i++) notes[i] = T.changeOct(notes[i], notes[i].o + 1);
      notes.sort((a, b) => T.midi(a) - T.midi(b));
      title = T.label(root) + ' ' + s.triad + ' triad';
      description =
        'The third is ' +
        third +
        ' semitones and the fifth is ' +
        fifth +
        ' semitones above the root. ' +
        ['Root position', 'First inversion', 'Second inversion'][s.inversion] +
        ' places the ' +
        ['root', 'third', 'fifth'][s.inversion] +
        ', ' +
        T.label(notes[0], true) +
        ', in the bass.';
      lesson = s.inversion ? 'chord-inversions' : 'triads';
      topic = 'chords';
      family = s.inversion ? 'Inversions' : 'Triad notes';
    }
    const together = s.mode !== 'scales' && s.style === 'together',
      groups = together ? [notes] : notes.map((note) => [note]),
      write = T.writer(key),
      body = groups
        .map((group) => (group.length > 1 ? '[' + group.map(write).join('') + ']2' : write(group[0])))
        .join(' '),
      clef = Math.max(...notes.map(T.midi)) <= 60 ? 'bass' : 'treble',
      beat = 60 / s.tempo;
    return {
      settings: s,
      notes,
      title,
      description,
      lesson,
      topic,
      family,
      abc: T.score(body + ' |]', { key, clef }),
      events: groups.map((group, i) => ({
        midis: group.map(T.midi),
        at: i * beat,
        duration: beat * (together ? 1.8 : 0.85),
      })),
    };
  }
  function midiName(midi) {
    const octave = Math.floor(midi / 12) - 1,
      names = [
        ['C'],
        ['C♯', 'D♭'],
        ['D'],
        ['D♯', 'E♭'],
        ['E'],
        ['F'],
        ['F♯', 'G♭'],
        ['G'],
        ['G♯', 'A♭'],
        ['A'],
        ['A♯', 'B♭'],
        ['B'],
      ][midi % 12];
    return names.map((name) => name + octave).join(' / ');
  }
  function keyboard(notes) {
    const midis = notes.map(T.midi),
      start = 12 * Math.floor(Math.min(...midis) / 12),
      end = Math.max(start + 12, 12 * Math.ceil(Math.max(...midis) / 12));
    let white = 0;
    const keys = Array.from({ length: end - start + 1 }, (_, i) => {
      const midi = start + i,
        black = [1, 3, 6, 8, 10].includes(midi % 12),
        key = {
          midi,
          black,
          position: black ? white - 0.32 : white,
          name: midiName(midi),
          selected: midis.includes(midi),
        };
      if (!black) white++;
      return key;
    });
    return { keys, white };
  }
  function forLesson(id) {
    if (['keys-and-patterns', 'key-signatures', 'major-scales', 'scale-degrees'].includes(id))
      return '#lab/scales';
    if (id === 'minor-scales') return url({ mode: 'scales', form: 'harmonic', key: 'A minor' });
    if (['interval-number', 'interval-quality', 'compound-intervals', 'building-intervals'].includes(id))
      return '#lab/intervals';
    if (['triads', 'chords-in-a-key', 'chord-inversions', 'choosing-harmony'].includes(id))
      return '#lab/triads';
    return null;
  }
  T.lab = {
    modes,
    forms,
    roots,
    triads,
    qualities,
    interval,
    intervalRoots,
    normalize,
    url,
    example,
    midiName,
    keyboard,
    forLesson,
  };
})();
