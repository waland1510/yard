import { bearing, type Vec } from './figure-maths';
import { mix, Sculpt, smooth } from './figure-sculpt';
import type { Mannequin } from './street-mannequin';
import { wrapped } from './street-pose';
import type { Piece, Prop, Puppets } from './street-puppets';
import { type Stance, strike } from './street-stance';
import { tint } from './street-tint';

const TURN = Math.PI * 2;
const WHEEL = 0.036;

export const SKATE = 0.088;
export const SOLE = 0.08 + SKATE;

const ROLLER_SKATE: Prop = {
  name: 'roller-skate',
  model: (grain) => {
    const near = grain === 'near';
    const [boot, plate, wheel, hub, stop] = [0xffffff, 0xc4cbd6, 0xff8a2b, 0xfff0b0, 0xff3f96].map((hex) => tint(hex));
    const round = near ? 11 : 6;
    const sculpt = new Sculpt()
      .tube(
        [
          { at: [0, 0.115, -0.012], rx: 0.03, ry: 0.034, tone: stop },
          { at: [0, 0.118, -0.012], rx: 0.058, ry: 0.064, tone: stop },
          { at: [0, 0.09, -0.01], rx: 0.06, ry: 0.066, tone: stop },
          { at: [0, 0.085, -0.008], rx: 0.054, ry: 0.06, tone: boot },
          { at: [0, 0.02, 0], rx: 0.05, ry: 0.06, tone: boot },
          { at: [0, -0.03, 0.02], rx: 0.05, ry: 0.082, tone: boot },
          { at: [0, -0.06, 0.045], rx: 0.053, ry: 0.13, tone: boot },
          { at: [0, -0.084, 0.045], rx: 0.053, ry: 0.134, tone: boot },
          { at: [0, -0.086, 0.045], rx: 0, ry: 0, tone: boot },
        ],
        round
      )
      .block([0, -0.105, 0.04], [0.06, 0.022, 0.22], { belly: 0, tone: plate });
    for (const z of [-0.045, 0.125]) {
      for (const side of [-1, 1]) {
        const x = side * 0.042;
        const y = WHEEL - SOLE;
        const rim = [
          { at: [x - 0.015, y, z] as Vec, rx: WHEEL, ry: WHEEL, tone: wheel },
          { at: [x + 0.015, y, z] as Vec, rx: WHEEL, ry: WHEEL, tone: wheel },
        ];
        const outer = side * 0.018;
        const face = [
          { at: [x + outer, y, z] as Vec, rx: WHEEL * 0.5, ry: WHEEL * 0.5, tone: hub },
          { at: [x + outer, y, z] as Vec, rx: 0, ry: 0, tone: hub },
        ];
        sculpt.tube(side > 0 ? [...rim, ...face] : [...face.reverse(), ...rim], near ? 9 : 5, 'x');
      }
    }
    if (near) sculpt.ball(0, -0.125, 0.185, 0.022, 0.024, 0.022, 8, 5, stop);
    return sculpt.finish();
  },
};

export const PAW_SKATE: Prop = {
  name: 'paw-skate',
  model: (grain) => {
    const near = grain === 'near';
    const [plate, wheel] = [0xff5fa8, 0xffd23f].map((hex) => tint(hex));
    const sculpt = new Sculpt().block([0, 0.048, 0.012], [0.056, 0.024, 0.1], { belly: 0, tone: plate });
    for (const z of [-0.022, 0.05])
      sculpt.tube(
        [
          { at: [-0.034, 0.026, z], rx: 0, ry: 0, tone: wheel },
          { at: [-0.034, 0.026, z], rx: 0.026, ry: 0.026, tone: wheel },
          { at: [0.034, 0.026, z], rx: 0.026, ry: 0.026, tone: wheel },
          { at: [0.034, 0.026, z], rx: 0, ry: 0, tone: wheel },
        ],
        near ? 9 : 5,
        'x'
      );
    return sculpt.finish();
  },
};

export const skates = (puppets: Puppets, colour = 0xffffff): readonly Piece[] =>
  [0, 1].map(() => puppets.piece(ROLLER_SKATE, colour));

export function strap({ puppets }: Mannequin, pair: readonly Piece[], feet: NonNullable<Stance['feet']>) {
  for (const i of [0, 1] as const) {
    const { at, toe = 0, out = 0 } = feet[i];
    puppets.fix(pair[i], at, bearing(toe, (i ? -1 : 1) * out));
  }
}

export interface Ride {
  /** Two strokes, left and right, to every whole number. */
  beat: number;
  going: number;
  /** Leaning into a bend, positive to the right. */
  bank: number;
  cheer: number;
}

interface Stroke {
  push: number;
  lift: number;
}

const stroke = (beat: number): Stroke => {
  const p = wrapped(beat, 1);
  return {
    push: smooth(0.3, 0.56, p) * (1 - smooth(0.68, 0.96, p)),
    lift: smooth(0.55, 0.68, p) * (1 - smooth(0.82, 0.97, p)),
  };
};

export function stride({ beat, going, bank, cheer }: Ride): Stance & { feet: NonNullable<Stance['feet']> } {
  const sway = going * Math.cos((beat - 0.2) * TURN);
  const swing = going * Math.cos((beat - 0.56) * TURN);
  const tilt = Math.sin(bank);
  const sink = going * (0.075 + 0.03 * Math.cos(beat * TURN * 2 - 0.4));
  const foot = (i: 0 | 1) => {
    const side = i ? -1 : 1;
    const { push, lift } = stroke(beat + (i ? 0.5 : 0));
    return {
      at: [
        side * (0.095 - 0.03 * going + 0.27 * push * going) + 0.045 * sway + 0.06 * tilt,
        SOLE + going * (0.13 * lift + 0.015 * push),
        0.03 - going * 0.47 * push + going * 0.08 * (1 - push),
      ] as Vec,
      toe: going * (0.12 * push + 0.62 * lift),
      out: 0.1 + going * 0.62 * push * (1 - 0.4 * lift),
    };
  };
  const arm = (i: 0 | 1) => {
    const side = i ? -1 : 1;
    const ahead = side * swing;
    const forth = Math.max(0, ahead);
    const back = Math.max(0, -ahead);
    const [x, y, z] = [
      side * (0.3 - 0.2 * forth + 0.14 * back),
      0.98 + 0.27 * forth + 0.13 * back,
      0.06 + 0.36 * forth - 0.4 * back,
    ];
    const wave = 0.16 * Math.cos(beat * TURN);
    return {
      at: [mix(x, side * 0.3 + wave, cheer), mix(y, 1.86 - 0.05 * Math.abs(wave), cheer), mix(z, 0.08, cheer)] as Vec,
      curl: mix(0.5, 0.15, cheer),
      pole: [side * mix(0.75, 1, cheer), mix(-0.5, 0.1, cheer), mix(-0.8, -0.3, cheer)] as Vec,
    };
  };
  return {
    hips: [0.1 * sway - 0.72 * tilt, SKATE - sink, -0.02 - 0.09 * going],
    pelvis: [0.18 * going * (1 - 0.4 * cheer), 0.16 * sway, bank * 0.9 - 0.07 * sway],
    chest: [0.36 * going * (1 - 0.6 * cheer), -0.24 * swing, bank * 1.05 - 0.13 * sway],
    head: [0.02 * going, 0.05 * swing, bank * 0.45],
    feet: [foot(0), foot(1)],
    hands: [arm(0), arm(1)],
  };
}

export function skate(figure: Mannequin, pair: readonly Piece[], ride: Ride) {
  const stance = stride(ride);
  const palms = strike(figure, stance);
  strap(figure, pair, stance.feet);
  figure.darken(0, -0.05, 0.36, 0.44);
  return palms;
}
