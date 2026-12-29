import { createSynth, type Synth } from './synth';

export type Ground = 'stone' | 'snow' | 'wood' | 'metal' | 'tile';

interface Sole {
  thud: readonly [pitch: number, peak: number];
  scuffs: readonly (readonly [after: number, cutoff: number, peak: number, decay: number])[];
  ring?: readonly [pitch: number, peak: number, decay: number];
}

const SOLES: Record<Ground, Sole> = {
  stone: {
    thud: [165, 0.3],
    scuffs: [
      [0, 1650, 0.34, 0.03],
      [0.07, 900, 0.12, 0.04],
    ],
  },
  snow: {
    thud: [95, 0.2],
    scuffs: [
      [0, 2600, 0.2, 0.09],
      [0.05, 1500, 0.26, 0.11],
    ],
  },
  wood: { thud: [120, 0.42], scuffs: [[0, 1100, 0.2, 0.03]], ring: [214, 0.14, 0.12] },
  metal: { thud: [140, 0.34], scuffs: [[0, 1900, 0.18, 0.03]], ring: [312, 0.1, 0.2] },
  tile: {
    thud: [185, 0.26],
    scuffs: [
      [0, 2500, 0.3, 0.025],
      [0.09, 2100, 0.1, 0.1],
    ],
  },
};

const VOLUME = 0.075;

export interface Footsteps {
  fall: (ground: Ground, force: number, landing?: boolean) => void;
  stop: () => void;
}

export function createFootsteps(
  make: () => Synth | null = () => createSynth(VOLUME, 'effects', 'location')
): Footsteps {
  let synth: Synth | null | undefined;
  let left = false;
  return {
    fall(ground, force, landing = false) {
      if (synth === undefined) synth = make();
      if (!synth) return;
      const { audio, tone, hiss } = synth;
      const { thud, scuffs, ring } = SOLES[ground];
      const at = audio.currentTime + 0.005;
      left = !left;
      const detune = (left ? 1 : 0.92) * (0.97 + Math.random() * 0.06);
      const [pitch, peak] = thud;
      const heavy = force * (landing ? 1.5 : 1);
      tone('sine', pitch * detune, at, { peak: peak * heavy, decay: landing ? 0.11 : 0.055, slideTo: pitch * 0.6 });
      for (const [after, cutoff, loud, decay] of scuffs)
        hiss(at + after, { peak: loud * force, decay, cutoff: cutoff * detune });
      if (ring) tone('triangle', ring[0] * detune, at, { peak: ring[1] * heavy, decay: ring[2] });
      if (landing) hiss(at + 0.03, { peak: 0.2 * force, decay: 0.08, cutoff: 700 });
    },
    stop() {
      synth?.close(0.2);
      synth = null;
    },
  };
}
