'use strict';
(() => {
  const T = window.Cadence;
  const accidentals = { dblflat: -2, flat: -1, natural: 0, sharp: 1, dblsharp: 2 };
  const ornamentSigns = ['turn', 'trill', 'uppermordent', 'lowermordent'];
  const signature = (key) => Object.fromEntries(
    (key?.accidentals || []).map((a) => [a.note.toUpperCase(), accidentals[a.acc]]),
  );

  // ABCJS writes every played occurrence back onto the original note, including rests
  // and tied continuations. A repeat can give the same printed note several start times.
  function writtenVoices(tune, audio) {
    const voices = new Map();
    for (const line of tune.lines) {
      (line.staff || []).forEach((staff, staffIndex) => {
        staff.voices.forEach((elements, voiceIndex) => {
          const id = staffIndex + '/' + voiceIndex;
          if (!voices.has(id)) voices.set(id, { cues: [], alterations: new Map(), slurs: 0, tuplet: 1, tempoRatio: 1 });
          const voice = voices.get(id);
          const { cues, alterations } = voice;
          let signs = signature(staff.key);
          for (const element of elements) {
            if (element.el_type === 'key') signs = signature(element);
            if (element.el_type === 'key' || element.el_type === 'bar') alterations.clear();
            if (element.el_type === 'tempo' && element.bpm > 0) {
              const beat = tune.getBeatLength();
              const rate = element.bpm * (element.duration?.reduce((sum, d) => sum + d, 0) || beat);
              voice.tempoRatio = (audio.tempo * beat) / rate;
            }
            if (element.el_type !== 'note') continue;
            if (element.startTriplet) voice.tuplet = element.tripletMultiplier;
            const slurStarts = element.pitches?.[0]?.startSlur?.length || 0;
            const slurEnds = element.pitches?.[0]?.endSlur?.length || 0;
            voice.slurs += slurStarts;
            for (const pitch of element.pitches || []) {
              if (pitch.accidental) alterations.set(pitch.pitch, accidentals[pitch.accidental]);
            }
            const midiAt = (position) => {
              const letter = T.mod(position, 7);
              return 60 + 12 * Math.floor(position / 7) + T.natural[letter] +
                (alterations.get(position) ?? signs[T.letters[letter]] ?? 0);
            };
            const pitch = element.pitches?.[0]?.pitch;
            const neighbours = pitch != null && element.decoration?.some((sign) => ornamentSigns.includes(sign))
              ? [midiAt(pitch - 1), midiAt(pitch), midiAt(pitch + 1)] : null;
            for (const at of [].concat(element.currentTrackWholeNotes ?? [])) {
              cues.push({
                at, element, neighbours, portato: voice.slurs > 0 && element.decoration?.includes('staccato'),
                length: element.duration * voice.tuplet * voice.tempoRatio,
              });
            }
            if (element.endTriplet) voice.tuplet = 1;
            voice.slurs = Math.max(0, voice.slurs - slurEnds);
          }
        });
      });
    }
    return Array.from(voices.values(), ({ cues }, index) => {
      cues.sort((a, b) => a.at - b.at);
      const lastSound = (audio.tracks[index] || []).reduce(
        (end, n) => n.cmd === 'note' ? Math.max(end, n.start + n.duration) : end, 0,
      );
      for (const [i, cue] of cues.entries()) {
        cue.end = cues[i + 1]?.at ?? (voices.size === 1 ? audio.totalDuration :
          Math.min(audio.totalDuration, cue.element.rest ? cue.at + cue.length : lastSound));
      }
      return cues;
    });
  }

  // The bundled sequencer supplies the notes for ornaments, but uses fixed chromatic
  // neighbours. It also leaves rolled chords and slashed grace notes unarticulated.
  function articulate(notes, cue, secondsPerWhole) {
    const { element, neighbours, at, end } = cue;
    const signs = element.decoration || [];
    const slashed = element.gracenotes?.some((note) => note.acciaccatura);
    if (!neighbours && !slashed && !cue.portato && !signs.includes('arpeggio') && !signs.includes('wedge')) return;
    const group = notes.filter((n) => n.start >= at && n.start < end);
    if (neighbours) {
      const [lower, principal, upper] = neighbours;
      for (const n of group.filter((n) => n.style === 'decoration')) {
        if (n.pitch !== principal) n.pitch = n.pitch < principal ? lower : upper;
      }
    }
    if (slashed) {
      const graces = group.filter((n) => n.style === 'grace');
      const main = group.filter((n) => n.startChar === element.startChar);
      const graceLength = main[0]?.start - at;
      if (graces.length && graceLength > 0) {
        const ratio = Math.min(1, 0.075 / secondsPerWhole / graceLength);
        for (const grace of graces) {
          grace.start = at + (grace.start - at) * ratio;
          grace.duration *= ratio;
        }
        for (const n of main) {
          n.start -= graceLength * (1 - ratio);
          n.duration += graceLength * (1 - ratio);
        }
      }
    }
    if (signs.includes('arpeggio')) {
      const chord = group.filter((n) => n.startChar === element.startChar).sort((a, b) => a.pitch - b.pitch);
      const stagger = Math.min(0.045 / secondsPerWhole, (end - at) / (2 * chord.length));
      chord.forEach((n, i) => {
        n.start += i * stagger;
        n.duration -= i * stagger;
      });
    }
    if (signs.includes('wedge')) {
      for (const n of group) n.gap = n.duration * 0.8;
    } else if (cue.portato) {
      for (const n of group) n.gap = n.duration * 0.15;
    }
  }

  function sequence(tune, speed = 1) {
    if (!Number.isFinite(speed) || speed <= 0) throw Error('Invalid playback speed.');
    const beat = tune.getBeatLength();
    const audio = tune.setUpAudio({ chordsOff: true, defaultQpm: 90 * 0.25 / beat });
    const secondsPerWhole = 60 / (beat * audio.tempo);
    const voices = writtenVoices(tune, audio);
    const fermatas = new Map();
    for (const cue of voices.flat()) {
      if (cue.element.decoration?.includes('fermata')) {
        fermatas.set(cue.end, Math.max(fermatas.get(cue.end) || 0, (cue.end - cue.at) / 2));
      }
    }
    function time(position) {
      let held = 0;
      // ABCJS rounds tuplet positions to six decimal places in whole notes.
      for (const [boundary, extra] of fermatas) if (position >= boundary - 1e-7) held += extra;
      return (position + held) * secondsPerWhole / speed;
    }
    const events = [];
    audio.tracks.forEach((track, i) => {
      const notes = track.filter((n) => n.cmd === 'note' && n.duration > 0).map((n) => ({ ...n }));
      for (const cue of voices[i] || []) articulate(notes, cue, secondsPerWhole);
      for (const n of notes) {
        const at = time(n.start);
        const gap = Math.max(0, Math.min(n.duration, n.gap || 0));
        events.push({
          midis: [n.pitch],
          at,
          duration: time(n.start + n.duration) - at - gap * secondsPerWhole / speed,
          volume: Math.min(1, Math.max(0, n.volume / 127)),
        });
      }
    });
    const cues = voices.flat()
      .filter(({ element, at, end }) => element.startChar >= 0 && end > at)
      .map(({ at, end, element }) => ({ at: time(at), end: time(end), startChar: element.startChar }));
    return {
      events: events.sort((a, b) => a.at - b.at),
      cues: cues.sort((a, b) => a.at - b.at),
      duration: time(audio.totalDuration),
    };
  }

  T.scorePlayback = { sequence };
})();
