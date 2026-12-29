import type { Synth } from './synth';

export interface Engine {
  pitch: AudioParam;
  level: AudioParam;
}

export interface Kit extends Pick<Synth, 'tone' | 'hiss'> {
  /** Loud bells and horns stay silent on a hidden ticket. */
  hushed: boolean;
  onFoot: boolean;
  again: (from: number, until: number, play: (at: number) => number) => void;
  engine: (type: OscillatorType, pitch: number, cutoff: number, throb: number) => Engine;
  bed: (cutoff: number) => AudioParam;
}

export type Cue = (at: number) => void;

export type Piece = (kit: Kit, at: number) => Cue | { depart: Cue; arrive: Cue };

export const glide = (param: AudioParam, at: number, value: number, seconds: number) =>
  param.setTargetAtTime(value, at, seconds / 3);

export function thunk({ tone, hiss }: Pick<Kit, 'tone' | 'hiss'>, at: number, peak: number) {
  tone('sine', 105, at, { peak, decay: 0.17, slideTo: 44 });
  tone('triangle', 190, at, { peak: peak * 0.4, decay: 0.08, slideTo: 90, cutoff: 500 });
  hiss(at, { peak: peak * 0.5, decay: 0.07, cutoff: 850 });
}

export function bell({ tone }: Kit, at: number, pitch: number, peak: number, decay = 0.7) {
  tone('sine', pitch, at, { peak, attack: 0.002, decay });
  tone('sine', pitch * 2.76, at, { peak: peak * 0.35, attack: 0.002, decay: decay * 0.4, cutoff: 9000 });
  tone('sine', pitch * 5.4, at, { peak: peak * 0.12, attack: 0.002, decay: decay * 0.15, cutoff: 12000 });
}

export function gull({ tone }: Kit, at: number, peak: number, pitch: number) {
  for (let cry = 0; cry < 3; cry++) {
    const start = at + cry * 0.27;
    tone('sawtooth', pitch * 0.72, start, {
      peak: peak * 0.6,
      attack: 0.03,
      decay: 0.07,
      cutoff: 2600,
      slideTo: pitch,
    });
    tone('sawtooth', pitch, start + 0.08, { peak, attack: 0.02, decay: 0.2, cutoff: 2800, slideTo: pitch * 0.66 });
  }
}

export function shipHorn({ tone }: Kit, at: number, peak: number) {
  for (const [pitch, share] of [
    [98, 1],
    [147, 0.7],
    [98.7, 0.6],
  ]) {
    tone('sawtooth', pitch, at, { peak: peak * share, attack: 0.14, decay: 1.5, cutoff: 460 });
    tone('sawtooth', pitch, at + 0.55, { peak: peak * share * 0.22, attack: 0.2, decay: 1.5, cutoff: 300 });
  }
}

export function water(kit: Kit, at: number, level: number) {
  const swell = kit.bed(420);
  const spray = kit.bed(2100);
  for (let wave = 0; wave < 8; wave++) {
    glide(swell, at + wave * 0.85, level, 0.4);
    glide(swell, at + wave * 0.85 + 0.4, level * 0.4, 0.5);
    glide(spray, at + wave * 0.85 + 0.15, level * 0.35, 0.25);
    glide(spray, at + wave * 0.85 + 0.4, level * 0.07, 0.5);
  }
}
