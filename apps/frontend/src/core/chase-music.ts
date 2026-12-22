import {
  answerTurn,
  BEATS_PER_BAR,
  beatSeconds,
  chapterAt,
  chordAt,
  composeBar,
  type MusicCue,
  type Note,
  tensionAt,
} from './chase-music-composer';
import { createSynth, midi } from './synth';

export interface ChaseMusic {
  /** Heard from the next bar on, never in the middle of one. */
  setCue: (cue: MusicCue) => void;
  /** Fades out and sleeps, or wakes and starts a fresh bar. */
  setPlaying: (playing: boolean) => void;
  /** Browsers hold sound back until the first click or key press; call this from one. */
  wake: () => void;
  yourTurn: () => void;
  stop: () => void;
}

const VOLUME = 0.066;
const LOOKAHEAD_SECONDS = 0.25;
const TICK_MS = 60;
const FADE_OUT_SECONDS = 0.35;
const FADE_IN_SECONDS = 2.4;
const ECHO_SECONDS = 0.41;
/** Leaves the turn banner's own chime room to finish. */
const ANSWER_DELAY_SECONDS = 0.3;

const sameSection = (a: MusicCue, b: MusicCue) => a.holding === b.holding && chapterAt(a.round) === chapterAt(b.round);

/** The band behind the hunt. Null where audio is unavailable. */
export function createChaseMusic(first: MusicCue): ChaseMusic | null {
  const synth = createSynth(VOLUME, 'music');
  if (!synth) return null;
  const { audio, master, tone, hiss } = synth;
  const now = () => audio.currentTime;

  const band = audio.createGain();
  band.gain.value = 0;
  band.connect(master);
  const echo = audio.createDelay(1);
  echo.delayTime.value = ECHO_SECONDS;
  const repeat = audio.createGain();
  repeat.gain.value = 0.3;
  echo.connect(repeat).connect(echo);
  repeat.connect(band);
  const trumpetMute = audio.createBiquadFilter();
  trumpetMute.type = 'bandpass';
  trumpetMute.frequency.value = 1250;
  trumpetMute.Q.value = 0.9;
  trumpetMute.connect(band);
  trumpetMute.connect(echo);
  const vibraphone = audio.createGain();
  vibraphone.connect(band);
  vibraphone.connect(echo);

  let wanted = first;
  let cue = first;
  let bar = 0;
  let queue: Note[] = [];
  let barAt = 0;
  let beat = beatSeconds(cue.round);
  let playing = false;
  let stopped = false;
  let answers = 0;
  let sleepTimer: number | undefined;

  function sound({ voice, beats, key, level: written }: Note, at: number) {
    const length = beats * beat;
    const pitch = midi(key);
    const tension = tensionAt(cue.round);
    const level = written * (0.7 + 0.6 * tension);
    switch (voice) {
      case 'bass':
        tone('triangle', pitch, at, { out: band, peak: 0.28 * level, attack: 0.012, decay: length, cutoff: 900 });
        tone('sine', pitch, at, { out: band, peak: 0.14 * level, attack: 0.01, decay: length * 0.9 });
        return;
      case 'swish':
        hiss(at, { out: band, peak: 0.1 * level, attack: 0.06, decay: 0.26, cutoff: 5200 });
        return;
      case 'tap':
        hiss(at, { out: band, peak: 0.15 * level, decay: 0.09, cutoff: 7400 });
        return;
      case 'vibes':
        tone('sine', pitch, at, { out: vibraphone, peak: 0.2 * level, attack: 0.006, decay: length + 0.8 });
        // A slightly sharp twin beats against the first, like the motor of a real vibraphone.
        tone('sine', pitch + 4.5, at, { out: vibraphone, peak: 0.11 * level, attack: 0.006, decay: length + 0.6 });
        tone('sine', pitch * 4, at, { out: vibraphone, peak: 0.036 * level, decay: 0.3 });
        return;
      case 'horn':
        tone('sawtooth', pitch, at, {
          out: trumpetMute,
          peak: 0.36 * level,
          attack: 0.07,
          decay: length,
          cutoff: 2400,
        });
        return;
      case 'pad':
        tone('sawtooth', pitch, at, {
          out: band,
          peak: 0.08 * level,
          attack: length * 0.35,
          decay: length * 0.8,
          cutoff: 420 + tension * 500,
        });
        return;
      case 'strings':
        tone('sawtooth', pitch, at, {
          out: band,
          peak: 0.07 * level,
          attack: length * 0.4,
          decay: length * 0.7,
          cutoff: 2200,
        });
        return;
      case 'pulse':
        tone('sawtooth', pitch, at, { out: band, peak: 0.2 * level, decay: length, cutoff: 500 + tension * 2400 });
        return;
      case 'kick':
        tone('sine', 105, at, { out: band, peak: 0.4 * level, decay: 0.18, slideTo: 42 });
        return;
      case 'snare':
        hiss(at, { out: band, peak: 0.24 * level, decay: 0.12, cutoff: 1900 });
        return;
      case 'clock':
        hiss(at, { out: band, peak: 0.24 * level, decay: 0.025, cutoff: 3600 });
        tone('sine', written > 0.7 ? 1900 : 1500, at, { out: band, peak: 0.045 * level, decay: 0.04 });
        return;
      case 'inhale':
        hiss(at, { out: band, peak: 0.13 * level, attack: length, decay: 0.12, cutoff: 1400 });
        return;
    }
  }

  function openBar(at: number) {
    if (!sameSection(cue, wanted)) bar = 0;
    cue = wanted;
    barAt = at;
    beat = beatSeconds(cue.round);
    queue = composeBar(cue, bar, Math.random).sort((a, b) => a.beat - b.beat);
    bar += 1;
  }

  function restart() {
    bar = 0;
    queue = [];
    barAt = now() + 0.1 - BEATS_PER_BAR * beat;
  }

  const timer = window.setInterval(() => {
    if (!playing || audio.state !== 'running') return;
    const horizon = now() + LOOKAHEAD_SECONDS;
    for (;;) {
      const next = queue[0];
      const due = barAt + (next?.beat ?? BEATS_PER_BAR) * beat;
      if (due > horizon) return;
      // After a stall the whole bar slides later, so the missed notes don't all sound at once.
      const late = Math.max(0, now() + 0.01 - due);
      if (next) {
        barAt += late;
        queue.shift();
        sound(next, due + late);
      } else {
        openBar(due + late);
      }
    }
  }, TICK_MS);

  const wake = () => {
    if (!stopped && playing) void audio.resume().catch(() => undefined);
  };
  const sleep = () => void audio.suspend().catch(() => undefined);

  return {
    setCue: (next) => {
      wanted = next;
    },
    setPlaying: (next) => {
      if (stopped || next === playing) return;
      playing = next;
      window.clearTimeout(sleepTimer);
      band.gain.cancelScheduledValues(now());
      band.gain.setTargetAtTime(next ? 1 : 0, now(), (next ? FADE_IN_SECONDS : FADE_OUT_SECONDS) / 4);
      if (next) {
        restart();
        wake();
      } else {
        sleepTimer = window.setTimeout(sleep, FADE_OUT_SECONDS * 1000);
      }
    },
    wake,
    yourTurn: () => {
      if (!playing || audio.state !== 'running') return;
      const beatsIn = Math.ceil((now() + ANSWER_DELAY_SECONDS - barAt) / beat);
      const at = barAt + beatsIn * beat;
      for (const note of answerTurn(chordAt(cue, Math.max(0, bar - 1)), answers)) sound(note, at + note.beat * beat);
      answers += 1;
    },
    stop: () => {
      if (stopped) return;
      stopped = true;
      window.clearInterval(timer);
      window.clearTimeout(sleepTimer);
      synth.close(FADE_OUT_SECONDS);
    },
  };
}
