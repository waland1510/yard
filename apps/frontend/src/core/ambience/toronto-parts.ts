import type { Corner, Side } from '../street-corner';
import { midi } from '../synth';
import { babble } from './capitol-parts';

export type Sound = (corner: Corner, at: number, side: Side) => void;
type Out = Pick<Corner, 'tone' | 'hiss'>;
type Lively = Pick<Corner, 'tone' | 'hiss' | 'random'>;

/** The city's own door chime. It must never come to resemble the falling triad of the real subway. */
export const DOOR_CHIME = [72, 79, 74] as const;

export function doorChime({ tone }: Out, at: number, peak: number, { tired = 0, every = 0.24 } = {}) {
  DOOR_CHIME.forEach((key, i) => {
    const last = i === DOOR_CHIME.length - 1;
    const pitch = midi(key);
    const decay = last ? 0.9 : 0.5;
    const slideTo = last && tired ? pitch * 2 ** (-tired / 12) : undefined;
    tone('triangle', pitch, at + i * every, { peak, attack: 0.008, decay, cutoff: 3000, slideTo });
    tone('sine', pitch * 2, at + i * every, { peak: peak * 0.3, attack: 0.008, decay: decay * 0.5 });
  });
}

export function gong({ tone, hiss }: Out, at: number, peak: number) {
  for (const [ratio, share, ring] of [
    [1, 1, 0.9],
    [1.52, 0.5, 0.5],
    [2.63, 0.4, 0.34],
    [4.1, 0.16, 0.16],
  ])
    tone('sine', 742 * ratio, at, { peak: peak * share, attack: 0.002, decay: ring });
  hiss(at, { peak: peak * 0.5, decay: 0.018, cutoff: 2800 });
}

export function squeal({ tone, hiss }: Out, at: number, seconds: number, peak: number, pitch = 2350) {
  const half = seconds / 2;
  for (const [ratio, share, bend] of [
    [1, 1, 1.05],
    [1.013, 0.7, 1.09],
    [1.51, 0.4, 0.97],
  ])
    tone('triangle', pitch * ratio, at, {
      peak: peak * share,
      attack: half,
      decay: half,
      cutoff: 5600,
      slideTo: pitch * ratio * bend,
    });
  hiss(at, { peak: peak * 1.6, attack: half, decay: half, cutoff: pitch * 1.4 });
}

export function honk({ tone }: Out, at: number, peak: number, pitch = 330) {
  tone('sawtooth', pitch, at, { peak, attack: 0.018, decay: 0.09, cutoff: 1700, slideTo: pitch * 1.5 });
  tone('square', pitch * 1.52, at + 0.075, {
    peak: peak * 0.7,
    attack: 0.012,
    decay: 0.2,
    cutoff: 1900,
    slideTo: pitch * 1.28,
  });
}

export function chitter({ tone, random }: Lively, at: number, notes: number, peak: number) {
  for (let i = 0; i < notes; i++) {
    const pitch = 760 + (i % 3) * 130 + random() * 190;
    tone('sawtooth', pitch, at + i * 0.062, {
      peak: peak * (0.7 + 0.3 * Math.sin((i / notes) * Math.PI)),
      attack: 0.008,
      decay: 0.045,
      cutoff: 2600,
      slideTo: pitch * 1.42,
    });
  }
}

export function lidFalls({ tone, hiss }: Out, at: number, peak: number) {
  let when = at;
  for (let i = 0; i < 8; i++) {
    const left = 0.8 ** i;
    tone('triangle', 214 + (i % 2) * 38, when, { peak: peak * left, decay: 0.07, slideTo: 128 });
    hiss(when, { peak: peak * 0.8 * left, decay: 0.035, cutoff: 1300 });
    when += 0.24 * 0.78 ** i;
  }
}

export function announce(
  corner: Lively,
  at: number,
  pitch: number,
  syllables: readonly (number | null)[],
  { peak = 0.12, every = 0.17 } = {}
) {
  const seconds = syllables.length * every;
  corner.hiss(at, { peak: peak * 0.7, attack: 0.03, decay: 0.06, cutoff: 2200 });
  corner.hiss(at + 0.05, { peak: peak * 0.22, attack: seconds, decay: 0.12, cutoff: 1700 });
  babble(corner, at + 0.12, pitch, syllables, { peak, every, cutoff: 820 });
  for (let i = 0; i < 7; i++)
    corner.hiss(at + 0.1 + corner.random() * seconds, { peak: peak * 1.3, decay: 0.012, cutoff: 3600 });
  corner.hiss(at + 0.22 + seconds, { peak: peak * 0.8, decay: 0.05, cutoff: 1800 });
}

export function carHorn({ tone }: Out, at: number, seconds: number, peak: number) {
  for (const key of [65, 69]) tone('sawtooth', midi(key), at, { peak, attack: 0.015, decay: seconds, cutoff: 1500 });
}

export function blinker({ tone, hiss }: Out, at: number, times: number, peak: number, every = 0.36) {
  for (let i = 0; i < times; i++) {
    tone('triangle', i % 2 ? 980 : 1320, at + i * every, { peak, decay: 0.022 });
    hiss(at + i * every, { peak: peak * 0.8, decay: 0.012, cutoff: 2500 });
  }
}
