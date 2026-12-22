import { createSynth, midi, type Synth } from './synth';

const FADE_SECONDS = 0.15;
const VOLUME = 0.5;

function perform(lengthMs: number, score: (synth: Synth, now: number) => void): () => void {
  const synth = createSynth(VOLUME);
  if (!synth) return () => undefined;
  score(synth, synth.audio.currentTime + 0.02);
  const stop = () => synth.close(FADE_SECONDS);
  const timer = window.setTimeout(stop, lengthMs);
  return () => {
    window.clearTimeout(timer);
    stop();
  };
}

/** Paper sliding on paper is many small scuffs, never one long hiss. */
function rustle({ hiss }: Synth, at: number, seconds: number, peak: number) {
  const scuffs = Math.round(seconds * 26);
  for (let i = 0; i < scuffs; i++) {
    const progress = i / scuffs;
    const swell = Math.sin(Math.PI * (progress * 0.86 + 0.1));
    const uneven = 0.45 + 0.55 * Math.abs(Math.sin(i * 2.4));
    hiss(at + progress * seconds, {
      peak: peak * swell * uneven,
      attack: 0.008,
      decay: 0.045 + 0.03 * uneven,
      cutoff: 3200 + 2600 * Math.abs(Math.sin(i * 1.7)),
    });
  }
}

function crack({ tone, hiss }: Synth, at: number) {
  hiss(at, { peak: 0.9, attack: 0.001, decay: 0.035, cutoff: 2300 });
  tone('square', 940, at, { peak: 0.16, attack: 0.001, decay: 0.03, slideTo: 260, cutoff: 3200 });
  tone('sine', 210, at, { peak: 0.55, attack: 0.001, decay: 0.09, slideTo: 90 });
  [0.045, 0.07, 0.12, 0.19].forEach((later, i) => {
    hiss(at + later, { peak: 0.34 - i * 0.07, attack: 0.001, decay: 0.018, cutoff: 3600 + i * 700 });
  });
}

/** Wax snaps, the flap lifts and a letter slides out. Returns a function that cuts it short. */
export function playSealBreak(): () => void {
  return perform(2300, (synth, now) => {
    crack(synth, now);
    rustle(synth, now + 0.42, 0.34, 0.2);
    rustle(synth, now + 0.92, 0.72, 0.26);
    synth.hiss(now + 1.68, { peak: 0.2, attack: 0.01, decay: 0.12, cutoff: 1300 });
  });
}

export function playLetterUnfold(): () => void {
  return perform(900, (synth, now) => rustle(synth, now, 0.42, 0.22));
}

/** A brass stamp pressed into soft wax, with a fanfare when it's the week's last. */
export function playWaxStamp(delayMs: number, last: boolean): () => void {
  return perform(delayMs + (last ? 2200 : 1100), ({ tone, hiss }, now) => {
    const at = now + delayMs / 1000;
    tone('sine', 120, at, { peak: 0.8, attack: 0.004, decay: 0.2, slideTo: 44 });
    hiss(at, { peak: 0.24, attack: 0.012, decay: 0.16, cutoff: 700 });
    const notes = last ? [67, 71, 74, 79, 83] : [74, 79];
    notes.forEach((note, i) => {
      const beat = at + 0.3 + i * 0.11;
      const ring = i === notes.length - 1 ? 1 : 0.35;
      tone('triangle', midi(note), beat, { peak: 0.24, decay: ring, cutoff: 3000 });
      tone('sine', midi(note + 12), beat, { peak: 0.08, decay: ring });
    });
  });
}
