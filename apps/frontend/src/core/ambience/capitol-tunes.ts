import {
  brass,
  cello,
  choir,
  churchBell,
  ePiano,
  fiddle,
  glass,
  harp,
  hat,
  kick,
  organ,
  pluck,
  snare,
  synthBass,
  synthPad,
  tick,
  upright,
} from './instruments';
import type { Tune } from './sound-scene';

const _ = null;

/** What the mansion plays over its lawns, whether or not anybody is listening. */
export const PRESIDENTS_ANTHEM: Tune = {
  bar: 2.6,
  parts: [
    {
      play: brass,
      level: 0.11,
      hold: 1.6,
      bars: [
        [62, _, _, 62, 66, _, 69, _],
        [71, _, 69, _, 66, _, _, _],
        [67, _, _, 67, 71, _, 74, _],
        [73, _, _, _, 69, _, _, _],
        [74, _, _, 73, 71, _, 69, _],
        [67, _, 66, _, 64, _, _, _],
        [66, _, _, 64, 62, _, 61, _],
        [62, _, _, _, _, _, _, _],
      ],
    },
    {
      play: choir,
      level: 0.07,
      hold: 4,
      bars: [
        [[50, 57, 62], _, _, _],
        [[47, 54, 59], _, _, _],
        [[43, 50, 55], _, _, _],
        [[45, 52, 57], _, _, _],
        [[47, 54, 62], _, _, _],
        [[43, 52, 55], _, _, _],
        [[45, 54, 57], _, [45, 52, 57], _],
        [[50, 57, 62], _, _, _],
      ],
    },
    { play: kick, level: 0.3, bars: [[1, _, _, _, _, _, 1, 1]] },
  ],
};

/** The house band of the interview show, vamping until the host has finished laughing. */
export const INTERVIEW_VAMP: Tune = {
  bar: 1.9,
  parts: [
    {
      play: upright,
      level: 0.36,
      hold: 0.9,
      bars: [
        [41, 45, 48, 50, 51, 50, 48, 45],
        [46, 50, 53, 55, 56, 55, 53, 50],
        [41, 45, 48, 50, 51, 50, 48, 45],
        [48, 52, 55, 58, 53, 52, 50, 48],
      ],
    },
    {
      play: ePiano,
      level: 0.1,
      hold: 0.6,
      bars: [
        [_, [63, 69, 72], _, _, [63, 69, 72], _, _, _],
        [_, [62, 68, 72], _, _, [62, 68, 72], _, [62, 68, 72], _],
        [_, [63, 69, 72], _, _, [63, 69, 72], _, _, _],
        [_, [64, 70, 74], _, _, [63, 69, 72], _, _, [63, 69, 72]],
      ],
    },
    {
      play: brass,
      level: 0.08,
      hold: 0.7,
      bars: [
        [_, _, _, _, _, _, 77, 79],
        [81, _, _, 77, _, _, _, _],
        [_, _, _, _, _, 79, 81, 84],
        [82, _, 79, _, 77, _, _, _],
        [_, _, _, _, _, _, 84, 82],
        [81, _, 77, 74, _, _, _, _],
        [_, _, 72, 74, 77, _, 81, _],
        [79, 77, _, 72, _, _, _, _],
      ],
    },
    { play: hat, level: 0.08, bars: [[1, _, 1, 1, 1, _, 1, 1]] },
    { play: snare, level: 0.05, bars: [[_, _, 1, _, _, _, 1, _]] },
  ],
};

/** The drum corps that walks in front of the chariots. */
export const PARADE_DRUMS: Tune = {
  bar: 2,
  parts: [
    { play: snare, level: 0.08, bars: [[1, _, 1, 1, 1, _, 1, 1, 1, _, 1, 1, 1, 1, 1, 1]] },
    { play: kick, level: 0.4, bars: [[1, _, _, _, 1, _, _, _, 1, _, _, _, 1, _, 1, _]] },
    {
      play: brass,
      level: 0.09,
      hold: 1.5,
      bars: [
        [55, _, 55, 62, _, _, 60, _],
        [58, _, 58, 60, _, _, 62, _],
        [55, _, 55, 62, _, _, 67, _],
        [65, _, 63, _, 62, _, _, _],
      ],
    },
    {
      play: synthBass,
      level: 0.2,
      hold: 0.8,
      bars: [
        [31, _, 31, _, 31, _, 31, 34],
        [34, _, 34, _, 34, _, 34, 36],
        [31, _, 31, _, 31, _, 31, 38],
        [41, _, 39, _, 38, _, 38, 36],
      ],
    },
  ],
};

/** A tune from the Seam, played quietly at the back of the market where the Peacekeepers pretend not to hear it. */
export const SEAM_REEL: Tune = {
  bar: 1.7,
  parts: [
    {
      play: fiddle,
      level: 0.1,
      bars: [
        [69, _, 72, 74, 76, _, 74, 72],
        [69, _, 67, 64, 67, _, 69, _],
        [72, _, 74, 76, 79, _, 76, 74],
        [72, 74, 72, 69, 67, _, _, _],
        [76, _, 79, 81, 79, _, 76, 74],
        [72, _, 74, 76, 74, _, 72, 69],
        [67, _, 69, 72, 74, _, 72, 67],
        [69, _, _, _, 69, _, _, _],
      ],
    },
    {
      play: pluck,
      level: 0.13,
      bars: [
        [45, 57, 52, 57, 45, 57, 52, 57],
        [45, 57, 52, 57, 43, 55, 50, 55],
        [48, 60, 55, 60, 48, 60, 55, 60],
        [41, 53, 48, 53, 43, 55, 50, 55],
      ],
    },
    { play: kick, level: 0.22, bars: [[1, _, _, _, 1, _, _, _]] },
  ],
};

/** The training floor keeps time for its tributes, and does not slow down for any of them. */
export const TRAINING_PULSE: Tune = {
  bar: 1.6,
  parts: [
    {
      play: synthBass,
      level: 0.24,
      hold: 0.6,
      bars: [
        [38, 38, _, 38, 41, _, 38, _],
        [38, 38, _, 38, 43, _, 41, _],
        [36, 36, _, 36, 39, _, 36, _],
        [36, 36, _, 36, 41, _, 43, 45],
      ],
    },
    {
      play: synthPad,
      level: 0.04,
      hold: 7,
      bars: [
        [[62, 65, 69], _, _, _, _, _, _, _],
        [[62, 65, 70], _, _, _, _, _, _, _],
        [[60, 63, 67], _, _, _, _, _, _, _],
        [[60, 65, 69], _, _, _, _, _, _, _],
      ],
    },
    { play: tick, level: 0.1, bars: [[62, 30, 46, 30, 62, 30, 46, 30]] },
    { play: kick, level: 0.36, bars: [[1, _, _, _, 1, _, _, 1]] },
  ],
};

/** A minuet for the fitting rooms, played on whatever the stylists think a harpsichord was. */
export const FITTING_ROOM_MINUET: Tune = {
  bar: 1.8,
  parts: [
    {
      play: pluck,
      level: 0.14,
      bars: [
        [79, 78, 79, 83, 81, 79],
        [78, 76, 78, 81, 74, _],
        [76, 74, 76, 79, 78, 76],
        [74, 73, 74, _, 69, _],
        [83, 81, 83, 86, 84, 83],
        [81, 79, 81, 84, 78, _],
        [79, 76, 74, 73, 76, 73],
        [74, _, 78, _, 74, _],
      ],
    },
    {
      play: harp,
      level: 0.1,
      hold: 2,
      bars: [
        [55, _, [62, 67], _, [62, 67], _],
        [50, _, [57, 62], _, [57, 62], _],
        [52, _, [59, 64], _, [59, 64], _],
        [45, _, [57, 61], _, [57, 61], _],
        [55, _, [62, 67], _, [62, 67], _],
        [50, _, [57, 66], _, [57, 66], _],
        [52, _, [55, 64], _, [57, 61], _],
        [50, _, [57, 62], _, 50, _],
      ],
    },
    {
      play: glass,
      level: 0.03,
      hold: 6,
      bars: [
        [86, _, _, _, _, _],
        [81, _, _, _, _, _],
        [83, _, _, _, _, _],
        [81, _, _, _, _, _],
      ],
    },
  ],
};

/** The hall where the victors stand in gold, and the organ that reminds visitors to keep their voices down. */
export const HALL_OF_VICTORS: Tune = {
  bar: 3.4,
  parts: [
    {
      play: organ,
      level: 0.05,
      hold: 2,
      bars: [
        [[48, 55, 60, 64], _, [48, 55, 59, 64]],
        [[45, 52, 57, 64], _, [45, 52, 57, 60]],
        [[41, 53, 57, 60], _, [41, 53, 57, 62]],
        [[43, 55, 59, 62], _, [43, 50, 59, 67]],
      ],
    },
    {
      play: cello,
      level: 0.09,
      hold: 1.8,
      bars: [
        [_, _, 67, _, 72, _],
        [71, _, 69, _, _, 64],
        [65, _, _, 69, 72, _],
        [74, _, 71, _, 67, _],
        [_, _, 76, _, 72, _],
        [69, _, 72, _, _, 76],
        [77, _, 76, _, 74, 72],
        [71, _, _, _, _, _],
      ],
    },
    {
      play: choir,
      level: 0.04,
      hold: 3,
      bars: [
        [72, _, _],
        [69, _, _],
        [69, _, _],
        [71, _, 74],
      ],
    },
  ],
};

/** Twelve strokes round the arena's clock, with something waiting behind each of them. */
export const ARENA_CLOCK: Tune = {
  bar: 2.4,
  parts: [
    { play: tick, level: 0.12, bars: [[66, 30, 30, 30, 48, 30, 30, 30, 48, 30, 30, 30]] },
    {
      play: churchBell,
      level: 0.1,
      bars: [
        [50, _, _, _],
        [_, _, 57, _],
        [53, _, _, _],
        [_, _, 56, _],
        [50, _, _, _],
        [_, _, 58, _],
        [55, _, _, 53],
        [49, _, _, _],
      ],
    },
    {
      play: cello,
      level: 0.08,
      hold: 5,
      bars: [
        [38, _, _, _, _, _],
        [38, _, _, 45, _, _],
        [41, _, _, _, _, _],
        [41, _, _, 44, _, _],
        [38, _, _, _, _, _],
        [38, _, _, 46, _, _],
        [43, _, _, 41, _, _],
        [37, _, _, _, _, _],
      ],
    },
    {
      play: glass,
      level: 0.035,
      hold: 3,
      bars: [
        [_, _, _, _],
        [_, 81, _, 77],
        [_, _, _, _],
        [_, 80, _, 77],
        [_, _, _, _],
        [_, 82, _, 77],
        [_, 79, _, 77],
        [_, 76, _, _],
      ],
    },
  ],
};
