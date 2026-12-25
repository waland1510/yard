import type { Synth } from './synth';

export type Side = -1 | 1;

export interface Corner extends Pick<Synth, 'tone' | 'hiss'> {
  /** Sends whatever plays next from one side of the street to the other. */
  cross: (at: number, side: Side, seconds: number) => void;
  random: () => number;
}

export function cornerOf(synth: Synth, random: () => number, out: AudioNode = synth.master): Corner {
  const pavement = synth.audio.createStereoPanner();
  pavement.connect(out);
  return {
    random,
    tone: (type, pitch, at, shape) => synth.tone(type, pitch, at, { ...shape, out: pavement }),
    hiss: (at, shape) => synth.hiss(at, { ...shape, out: pavement }),
    cross: (at, side, seconds) => {
      pavement.pan.cancelScheduledValues(at);
      pavement.pan.setValueAtTime(side * 0.75, at);
      pavement.pan.linearRampToValueAtTime(seconds > 1 ? side * -0.75 : side * 0.75, at + seconds);
    },
  };
}
