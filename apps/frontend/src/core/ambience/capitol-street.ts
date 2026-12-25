import { midi } from '../synth';
import { babble, clapping, ding, hoof, type Sound } from './capitol-parts';

export type CapitolStreetSound = 'applause' | 'drone' | 'hooves' | 'loudspeaker' | 'songbird';

type Phrase = readonly (readonly [when: number, key: number, length: number])[];

/** The songbirds' tune. It must never come to resemble the four-note whistle of the films. */
const CALL: Phrase = [
  [0, 84, 0.1],
  [0.13, 86, 0.1],
  [0.26, 91, 0.34],
  [0.66, 82, 0.1],
  [0.8, 86, 0.36],
];
const IN_A_HURRY: Phrase = [
  [0, 84, 0.07],
  [0.09, 86, 0.07],
  [0.18, 91, 0.2],
  [0.45, 86, 0.07],
  [0.54, 91, 0.34],
];
const UPSIDE_DOWN: Phrase = [
  [0, 86, 0.1],
  [0.13, 84, 0.1],
  [0.26, 79, 0.34],
  [0.66, 88, 0.1],
  [0.8, 84, 0.36],
];

function whistle({ tone }: Parameters<Sound>[0], at: number, phrase: Phrase, peak: number, up: number, pace: number) {
  for (const [when, key, length] of phrase) {
    const pitch = midi(key + up);
    const decay = length * pace * 1.7;
    tone('sine', pitch * 0.975, at + when * pace, { peak, attack: 0.018, decay, slideTo: pitch * 1.006 });
    tone('sine', pitch * 1.95, at + when * pace, { peak: peak * 0.14, attack: 0.018, decay, slideTo: pitch * 2.012 });
  }
}

export const CAPITOL_STREET: Record<CapitolStreetSound, Sound> = {
  applause: (corner, at, side) => {
    corner.cross(at, side, 0.1);
    clapping(corner, at, 2.3, 0.3);
    corner.hiss(at + 2.95, { peak: 0.24, decay: 0.05, cutoff: 1300 });
  },
  loudspeaker: (corner, at, side) => {
    corner.cross(at, side, 0.1);
    corner.hiss(at, { peak: 0.16, decay: 0.05, cutoff: 2400 });
    [77, 84, 80].forEach((key, i) => {
      ding(corner, at + 0.15 + i * 0.36, key, 0.15, 1.1);
    });
    babble(corner, at + 1.5, 210, [0, 2, 0, 5, 3, null, 2, 0, -2, null, 0, 7], { peak: 0.1, cutoff: 1500 });
    corner.hiss(at + 3.45, { peak: 0.14, decay: 0.08, cutoff: 2400 });
  },
  songbird: (corner, at, side) => {
    corner.cross(at, side, 2.9);
    whistle(corner, at, CALL, 0.13, 10, 0.85);
    whistle(corner, at + 1.45, IN_A_HURRY, 0.08, 14, 0.95);
    whistle(corner, at + 2.5, UPSIDE_DOWN, 0.1, 9, 0.8);
  },
  drone: ({ tone, hiss, cross }, at, side) => {
    cross(at, side, 4);
    for (const [pitch, peak] of [
      [196, 0.1],
      [203, 0.08],
      [398, 0.045],
    ])
      tone('sawtooth', pitch, at, { peak, attack: 1.9, decay: 2.3, cutoff: 1300, slideTo: pitch * 0.82 });
    hiss(at + 0.3, { peak: 0.12, attack: 1.6, decay: 1.7, cutoff: 3600 });
    for (const beep of [1.7, 1.86]) tone('sine', 2350, at + beep, { peak: 0.05, attack: 0.003, decay: 0.09 });
  },
  hooves: (corner, at, side) => {
    corner.cross(at, side, 3.8);
    corner.hiss(at, { peak: 0.22, attack: 1.9, decay: 1.9, cutoff: 260 });
    for (let i = 0; i < 20; i++) {
      const near = Math.sin(((i + 1) / 21) * Math.PI);
      hoof(corner, at + i * 0.18 + (i % 2) * 0.03, 0.32 * near, i % 2 ? 560 : 690);
      if (i % 4 === 1) corner.tone('sine', 3400, at + i * 0.18, { peak: 0.035 * near, attack: 0.002, decay: 0.16 });
    }
  },
};
