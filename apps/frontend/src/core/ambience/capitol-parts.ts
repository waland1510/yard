import type { Corner, Side } from '../street-corner';
import { midi } from '../synth';

export type Sound = (corner: Corner, at: number, side: Side) => void;
type Out = Pick<Corner, 'tone' | 'hiss'>;

export function flare({ tone, hiss }: Out, at: number, peak: number) {
  tone('sine', 130, at, { peak, attack: 0.02, decay: 0.3, slideTo: 44 });
  hiss(at, { peak, attack: 0.09, decay: 0.95, cutoff: 340 });
  hiss(at + 0.04, { peak: peak * 0.5, attack: 0.12, decay: 0.7, cutoff: 1200 });
  for (let i = 0; i < 9; i++)
    hiss(at + 0.25 + i * 0.09 + (i % 3) * 0.03, { peak: peak * 0.26, decay: 0.016, cutoff: 2600 + (i % 4) * 900 });
}

export function clapping({ hiss, random }: Corner, at: number, seconds: number, peak: number) {
  hiss(at, { peak: peak * 0.55, attack: seconds, decay: 0.03, cutoff: 1250 });
  hiss(at, { peak: peak * 0.4, attack: seconds * 0.25, decay: seconds * 0.75, cutoff: 2100 });
  for (let i = 0; i < 34; i++) {
    const when = at + random() * (seconds - 0.05);
    hiss(when, { peak: peak * (0.6 + random() * 0.4), decay: 0.045, cutoff: 1000 + random() * 1100 });
  }
}

export function cheer({ tone, hiss, random }: Corner, at: number, seconds: number, peak: number) {
  hiss(at, { peak, attack: seconds * 0.25, decay: seconds * 0.75, cutoff: 760 });
  hiss(at + 0.1, { peak: peak * 0.45, attack: seconds * 0.25, decay: seconds * 0.65, cutoff: 1800 });
  for (let i = 0; i < 8; i++) {
    const pitch = 230 + random() * 330;
    tone('sawtooth', pitch, at + random() * seconds * 0.4, {
      peak: peak * 0.13,
      attack: 0.12,
      decay: seconds * 0.4,
      cutoff: 1400,
      slideTo: pitch * 1.35,
    });
  }
}

/** Speech without words: each syllable is so many semitones from the speaker's own pitch, and null is a breath. */
export function babble(
  { tone }: Out,
  at: number,
  pitch: number,
  syllables: readonly (number | null)[],
  { every = 0.15, peak = 0.12, cutoff = 1100 }: { every?: number; peak?: number; cutoff?: number } = {}
) {
  syllables.forEach((step, i) => {
    if (step === null) return;
    const from = pitch * 2 ** (step / 12);
    tone('sawtooth', from, at + i * every, {
      peak,
      attack: every * 0.25,
      decay: every * 1.5,
      cutoff,
      slideTo: from * (i % 2 ? 0.88 : 1.1),
    });
  });
}

export function blare({ tone }: Out, at: number, keys: readonly number[], length: number, peak: number) {
  for (const key of keys) {
    tone('sawtooth', midi(key), at, { peak, attack: 0.025, decay: length, cutoff: 2100 });
    tone('sawtooth', midi(key) * 1.004, at, { peak: peak * 0.6, attack: 0.03, decay: length, cutoff: 1500 });
  }
}

export function ding({ tone }: Out, at: number, key: number, peak: number, ring = 0.9) {
  tone('sine', midi(key), at, { peak, attack: 0.002, decay: ring });
  tone('sine', midi(key) * 2.74, at, { peak: peak * 0.24, attack: 0.002, decay: ring * 0.35 });
}

export function hoof({ tone, hiss }: Out, at: number, peak: number, pitch: number) {
  tone('triangle', pitch, at, { peak, attack: 0.002, decay: 0.07, slideTo: pitch * 0.48 });
  tone('sine', pitch * 0.4, at, { peak: peak * 0.6, attack: 0.002, decay: 0.06, slideTo: pitch * 0.2 });
  hiss(at, { peak: peak * 0.45, decay: 0.025, cutoff: 1500 });
}
