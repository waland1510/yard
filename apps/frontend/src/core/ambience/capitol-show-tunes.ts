import {
  bassoon,
  clap,
  ePiano,
  fairOrgan,
  hat,
  type Instrument,
  kick,
  musicBox,
  pluck,
  snare,
  synthBass,
  synthPad,
  tick,
} from './instruments';
import type { Tune } from './sound-scene';

const _ = null;

/** Like the drums, this ignores the key it is given. */
const flame: Instrument = ({ synth, out, at, seconds, level }) => {
  synth.hiss(at, { peak: level, attack: seconds * 0.4, decay: seconds * 0.6, cutoff: 420, out });
  synth.hiss(at, { peak: level * 0.4, attack: seconds * 0.45, decay: seconds * 0.4, cutoff: 1900, out });
};

/** What the model walks to. Every fourth bar the dress goes up again. */
export const RUNWAY_BEAT: Tune = {
  bar: 2.06,
  parts: [
    { play: kick, level: 0.44, bars: [[1, 1, 1, 1]] },
    { play: clap, level: 0.07, bars: [[_, 1, _, 1]] },
    { play: hat, level: 0.075, bars: [[_, _, 1, _, _, _, 1, 1, _, _, 1, _, _, 1, 1, _]] },
    { play: flame, level: 0.13, hold: 0.9, bars: [[_], [_], [_], [_, 1]] },
    {
      play: synthBass,
      level: 0.26,
      hold: 0.8,
      bars: [
        [37, _, 37, _, _, 37, _, 40],
        [33, _, 33, _, _, 33, _, 35],
        [42, _, 42, _, _, 42, _, 44],
        [44, _, 44, _, _, 44, _, 36],
      ],
    },
    { play: synthPad, level: 0.03, hold: 0.95, bars: [[[61, 64, 68]], [[61, 64, 69]], [[61, 66, 69]], [[60, 63, 66]]] },
    {
      play: ePiano,
      level: 0.13,
      hold: 1.6,
      bars: [
        [_, _, 80, _, 76, _, 75, 73],
        [_, _, _, _, 76, _, _, _],
        [_, _, 81, _, 78, _, 76, 73],
        [_, _, _, _, 75, _, 72, _],
        [_, _, 80, _, 85, _, 83, 80],
        [_, 81, _, 80, 76, _, _, _],
        [_, _, 78, _, 81, _, 80, 78],
        [76, _, 75, _, 72, _, _, _],
      ],
    },
  ],
};

/** The steam organ that the tin floats go round to, with their own clockwork keeping time. */
export const TIN_PARADE: Tune = {
  bar: 2,
  parts: [
    {
      play: fairOrgan,
      level: 0.085,
      hold: 0.9,
      bars: [
        [76, _, 79, 76, 72, _, 79, _],
        [77, _, 81, 77, 74, _, 81, _],
        [79, 81, 79, 77, 76, _, 72, _],
        [74, _, 77, 76, 74, _, _, _],
        [76, _, 79, 76, 72, _, 84, _],
        [83, _, 81, 79, 77, _, 81, _],
        [79, 77, 76, 74, 72, _, 76, _],
        [74, 71, 72, _, 72, _, _, _],
      ],
    },
    {
      play: musicBox,
      level: 0.05,
      bars: [[_], [_], [_], [_, _, _, _, _, 91, 93, 95], [_], [_], [_], [_, _, _, _, _, 96, 91, 88]],
    },
    {
      play: pluck,
      level: 0.07,
      hold: 0.6,
      bars: [
        [_, [64, 67], _, [64, 67], _, [64, 67], _, [64, 67]],
        [_, [65, 69], _, [65, 69], _, [65, 69], _, [65, 69]],
        [_, [64, 67], _, [64, 67], _, [64, 67], _, [64, 67]],
        [_, [62, 67], _, [62, 67], _, [62, 67], _, [62, 65]],
        [_, [64, 67], _, [64, 67], _, [64, 67], _, [64, 67]],
        [_, [62, 65], _, [62, 65], _, [62, 65], _, [62, 65]],
        [_, [64, 67], _, [64, 67], _, [64, 67], _, [64, 67]],
        [_, [62, 65], _, [64, 67], _, [64, 67], _, _],
      ],
    },
    {
      play: bassoon,
      level: 0.15,
      hold: 0.8,
      bars: [
        [48, _, 43, _, 48, _, 43, _],
        [50, _, 45, _, 50, _, 45, _],
        [48, _, 43, _, 48, _, 43, _],
        [43, _, 38, _, 43, _, 47, _],
        [48, _, 43, _, 48, _, 43, _],
        [43, _, 38, _, 43, _, 47, _],
        [48, _, 43, _, 48, _, 45, _],
        [43, _, 48, _, 36, _, _, _],
      ],
    },
    { play: tick, level: 0.05, bars: [[40, 62, 40, 62, 40, 62, 40, 62, 40, 62, 40, 62, 40, 62, 40, 62]] },
    { play: snare, level: 0.045, bars: [[_, _, 1, _, _, _, 1, 1]] },
    { play: kick, level: 0.3, bars: [[1, _, _, _, 1, _, _, _]] },
  ],
};
