'use strict';
(() => {
  const frequency = (midi) => 440 * 2 ** ((midi - 69) / 12);
  function create({
    makeContext = () => {
      const Context = window.AudioContext || window.webkitAudioContext;
      if (!Context) throw Error('Audio playback is unavailable in this browser.');
      return new Context();
    },
    onState = () => {},
    onNotes,
    onTime = () => {},
    frame = (fn) => requestAnimationFrame(fn),
    cancel = (id) => cancelAnimationFrame(id),
  } = {}) {
    let context = null,
      generation = 0,
      playing = false,
      frameId = null;
    const voices = new Set();
    function finish(reason) {
      if (frameId !== null) cancel(frameId);
      frameId = null;
      playing = false;
      onNotes?.([]);
      onState(false, reason);
    }
    function stop() {
      generation++;
      for (const voice of voices) {
        try {
          voice.gain.gain.cancelScheduledValues(context.currentTime);
          voice.gain.gain.setTargetAtTime(0, context.currentTime, 0.008);
          voice.osc.stop(context.currentTime + 0.035);
        } catch {
          voice.osc.disconnect();
          voice.gain.disconnect();
        }
      }
      voices.clear();
      finish('stopped');
    }
    async function play(events, durationSeconds) {
      if (
        !Array.isArray(events) ||
        (!events.length && durationSeconds === undefined) ||
        (durationSeconds !== undefined && (!Number.isFinite(durationSeconds) || durationSeconds <= 0)) ||
        events.some(
          (e) =>
            !Array.isArray(e?.midis) ||
            !e.midis.length ||
            e.midis.some((m) => !Number.isInteger(m) || m < 0 || m > 127) ||
            !Number.isFinite(e.at) ||
            e.at < 0 ||
            !Number.isFinite(e.duration) ||
            e.duration <= 0 ||
            !Number.isFinite(e.at + e.duration) ||
            (e.volume !== undefined && (!Number.isFinite(e.volume) || e.volume < 0 || e.volume > 1)),
        )
      )
        throw Error('This example cannot be played.');
      stop();
      const ticket = generation;
      context ||= makeContext();
      try {
        await context.resume();
      } catch (error) {
        if (ticket !== generation) return false;
        throw error;
      }
      if (ticket !== generation) return false;
      const start = context.currentTime + 0.035;
      const soundingEnd = events.reduce((end, event) => Math.max(end, event.at + event.duration), 0);
      const duration = Math.max(soundingEnd, durationSeconds ?? 0);
      playing = true;
      onState(true, 'playing');
      try {
        for (const event of events)
          for (const midi of event.midis) {
            const osc = context.createOscillator(),
              gain = context.createGain(),
              at = start + event.at,
              end = at + event.duration,
              volume = (0.12 * (event.volume ?? 1)) / event.midis.length,
              voice = { osc, gain };
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(frequency(midi), at);
            gain.gain.setValueAtTime(0, at);
            gain.gain.linearRampToValueAtTime(volume, at + Math.min(0.012, event.duration / 4));
            gain.gain.linearRampToValueAtTime(volume * 0.65, at + Math.min(0.12, event.duration / 2));
            gain.gain.setValueAtTime(volume * 0.65, end - Math.min(0.035, event.duration / 4));
            gain.gain.linearRampToValueAtTime(0, end);
            osc.connect(gain);
            gain.connect(context.destination);
            voices.add(voice);
            osc.onended = () => {
              osc.disconnect();
              gain.disconnect();
              voices.delete(voice);
              if (ticket === generation && playing && !voices.size && durationSeconds === undefined)
                finish('ended');
            };
            osc.start(at);
            osc.stop(end);
          }
        let last = '';
        const tick = () => {
          if (ticket !== generation || !playing) return;
          const elapsed = context.currentTime - start;
          if (durationSeconds !== undefined && elapsed >= duration) {
            onTime(duration);
            finish('ended');
            return;
          }
          if (elapsed >= 0) onTime(elapsed);
          if (onNotes) {
            const midis = events
              .filter((e) => elapsed >= e.at && elapsed < e.at + e.duration)
              .flatMap((e) => e.midis);
            const key = midis.join(',');
            if (key !== last) {
              onNotes(midis);
              last = key;
            }
          }
          if (ticket === generation && playing) frameId = frame(tick);
        };
        frameId = frame(tick);
        return true;
      } catch (error) {
        stop();
        throw error;
      }
    }
    return {
      play,
      stop,
      get playing() {
        return playing;
      },
      close() {
        stop();
        const old = context;
        context = null;
        return old?.close();
      },
    };
  }
  window.Cadence.labAudio = { frequency, create };
})();
