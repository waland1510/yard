import type { Vec } from '../figure-maths';
import { mix, smooth } from '../figure-sculpt';
import { modelled } from '../modelled';
import { GOLD } from '../panem-fire';
import { lit } from '../street-kit';
import { Mannequin, type Outfit } from '../street-mannequin';
import { type Prop, Puppets } from '../street-puppets';
import { castAs, type Stance, strike } from '../street-stance';
import type { Stage } from '../world-set';
import type { Moment } from './covent-garden-gown';
import { STAGE } from './covent-garden-stage';
import { WIGS } from './covent-garden-wigs';
import { POLES } from './covent-garden-wings';

const GROUND = 0.066;
const HANGING: Stance['hands'] = [
  { at: [0.235, 0.92, 0.05], curl: 0.5 },
  { at: [-0.235, 0.92, 0.05], curl: 0.5 },
];

const GLASSES: Prop = {
  name: 'opera-glasses',
  model: () =>
    modelled((kit) => {
      for (const side of [-1, 1]) {
        kit.rod('solid', GOLD, [side * 0.034, 0, 0], [side * 0.034, 0, 0.1], 0.027);
        kit.rod('solid', 0x17181d, [side * 0.034, 0, 0.1], [side * 0.034, 0, 0.12], 0.036);
        kit.ball('solid', 0x9fe6e0, [side * 0.034, 0, 0.118], [0.03, 0.03, 0.012]);
      }
      kit.slab('solid', GOLD, [0, 0, 0.05], [0.04, 0.016, 0.03]);
      kit.rod('solid', GOLD, [-0.06, 0, 0.04], [-0.1, -0.22, 0.02], 0.006);
    }),
};

/** Worn like a hat, by somebody who would never wear a hat. */
const GILT_EYES: Prop = {
  name: 'gilt-eyes',
  model: () =>
    modelled((kit) => {
      for (const side of [-1, 1]) {
        kit.ball('solid', 0xffd05a, [side * 0.0315, 0.079, 0.079], [0.018, 0.0055, 0.008]);
        kit.slab('solid', 0xffd05a, [side * 0.051, 0.079, 0.071], [0.018, 0.0045, 0.01], [0, side * 0.6, side * 0.4]);
      }
    }),
};

const PIN: Prop = {
  name: 'dress-pin',
  model: () =>
    modelled((kit) => {
      kit.rod('solid', 0xe8eef2, [0, 0, -0.12], [0, 0, 0.34], 0.007);
      kit.ball('solid', 0xf04e45, [0, 0, -0.13], [0.032, 0.032, 0.032]);
    }),
};

const GOWN_MODEL = castAs('woman', {
  cut: 'gown',
  coat: 0x15151d,
  trim: 0x15151d,
  skin: 0xc9997a,
  hair: 0x2a1a14,
  hairstyle: 'bun',
  hat: { kind: GILT_EYES, colour: 0xffffff, look: 'metal' },
});

const lady = (coat: number, hair: number, hairstyle: Prop, extra: Partial<Outfit> = {}) =>
  castAs('woman', { cut: 'dress', coat, hair, hairstyle, trim: 0xf0c667, shoes: 0xd2a03c, gloves: 0xf4efe4, ...extra });
const gentleman = (coat: number, hair: number, hairstyle: Prop, extra: Partial<Outfit> = {}) =>
  castAs('man', { cut: 'tails', coat, hair, hairstyle, shirt: 0xf7f3ea, legs: 0x1d1a24, trim: 0x17181d, ...extra });

type Habit = 'glasses' | 'card' | 'singed' | 'gasp';

interface Seat {
  x: number;
  z: number;
  habit: Habit;
  outfit: Outfit;
}

export const SEATS: readonly Seat[] = [
  { x: -3.72, z: -8.35, habit: 'card', outfit: gentleman(0x4a2a86, 0xe9e2f4, WIGS.whirl, { skin: 0xe6bd98 }) },
  { x: 3.72, z: -8.35, habit: 'singed', outfit: gentleman(0x1f8f88, 0xd8ccb4, WIGS.singed, { skin: 0xe0ac86 }) },
  { x: -3.98, z: -9.6, habit: 'glasses', outfit: lady(0xd8a63c, 0x1fa39a, WIGS.pouf, { skin: 0x8c5839 }) },
  { x: 3.98, z: -9.6, habit: 'glasses', outfit: lady(0xc33f2c, 0xf2ead8, WIGS.scrolls, { skin: 0xf0c9ae }) },
  { x: -3.85, z: -10.85, habit: 'gasp', outfit: lady(0x1b6e74, 0xe8a13a, WIGS.scrolls, { skin: 0xecc2a8 }) },
  { x: 3.85, z: -10.85, habit: 'glasses', outfit: lady(0x6b3aa0, 0xf0b83c, WIGS.pouf, { skin: 0xa86e4a }) },
];

export const CARD = { lift: 1.4, ahead: 0.36 };

function sitting(t: number, i: number, habit: Habit, moment: Moment): Stance {
  const look = 0.12 * Math.sin(t * 0.5 + i * 2);
  const thrill = moment.heat * (0.5 + 0.5 * Math.sin(t * 2.4 + i));
  const hands: Record<Habit, Stance['hands']> = {
    glasses: [
      { at: [0.09, 0.62, 0.32], still: true, curl: 0.5 },
      { at: [-0.12, 1.42 + 0.01 * Math.sin(t + i), 0.21], curl: 1.1, pole: [-1, -0.7, 0.1] },
    ],
    card: [
      { at: [0.33, CARD.lift + 0.06, 0.3], still: true, curl: 1.2, pole: [1, -0.6, 0] },
      { at: [-0.33, CARD.lift + 0.06, 0.3], still: true, curl: 1.2, pole: [-1, -0.6, 0] },
    ],
    singed: [
      { at: [0.17, 0.62, 0.3], still: true, curl: 0.9 },
      { at: [-0.17, 0.62, 0.3], still: true, curl: 0.9 },
    ],
    gasp: [
      { at: [mix(0.16, 0.09, thrill), mix(1.18, 1.4, thrill), 0.24], curl: 0.2, pole: [1, -0.5, 0.2] },
      { at: [-0.1, 0.63, 0.3], still: true, curl: 0.5 },
    ],
  };
  return {
    hips: [0, -0.4, -0.02],
    pelvis: [-0.02, 0, 0],
    chest: [0.04 - 0.1 * thrill * Number(habit === 'gasp'), look * 0.3, 0],
    head: [-0.14, look, habit === 'singed' ? 0.1 * Math.sin(t * 0.8) : 0.03 * Math.sin(t + i)],
    feet: [
      { at: [0.08, 0.08, 0.42], out: 0.1 },
      { at: [i % 2 ? 0.02 : -0.08, 0.08, i % 2 ? 0.5 : 0.38], out: 0.1 },
    ],
    hands: hands[habit],
  };
}

function kneeling(t: number): Stance {
  const poke = smooth(0.3, 0.9, Math.sin(t * 1.4));
  return {
    hips: [0, -0.42, -0.06],
    pelvis: [0.14, 0, 0],
    chest: [0.2, 0.05 * Math.sin(t * 0.7), 0],
    head: [0.02 + 0.06 * Math.sin(t * 1.4), 0.1, 0.06],
    feet: [
      { at: [0.15, 0.08, 0.3], out: 0.2 },
      { at: [-0.13, 0.12, -0.42], toe: 1.05, pole: [-0.25, -0.6, 1] },
    ],
    hands: [
      { at: [0.12, 1.22, 0.3], curl: 0.8, pole: [0.9, -0.8, 0] },
      { at: [-0.12, 1.24, 0.3 + 0.1 * poke], curl: 0.9, pole: [-0.9, -0.8, 0] },
    ],
  };
}

const DESIGNER = castAs('man', {
  cut: 'jacket',
  coat: 0x1a1a20,
  legs: 0x141418,
  shirt: 0x26262e,
  trim: 0x9a7a3a,
  skin: 0x7a4c30,
  hair: 0x1a1210,
  hat: { kind: GILT_EYES, colour: 0xffffff, look: 'metal' },
});
const STYLISTS = [
  {
    x: 2.55,
    z: -6.78,
    outfit: lady(0xe9e4da, 0x1fa39a, WIGS.scrolls, { cut: 'jacket', legs: 0x5b3a8c, gloves: undefined }),
  },
  { x: -6.05, z: -9.95, outfit: gentleman(0xd8a63c, 0xf04e45, WIGS.whirl, { cut: 'jacket' }) },
];

const HOLD: Vec[] = [
  [0.29, 0.98, 0.1],
  [-0.29, 0.98, 0.1],
];

export const MODEL_SIZE = 2.06;

/** Everybody at the show, in one troupe: the model, the designer, the front row and two people with pins. */
export function showCast({ london, fine, onTick }: Stage, moment: Moment) {
  const puppets = new Puppets();
  const model = new Mannequin(puppets, GOWN_MODEL);
  const designer = new Mannequin(puppets, DESIGNER);
  const row = SEATS.slice(0, fine ? 6 : 4).map((seat) => ({
    ...seat,
    figure: new Mannequin(puppets, seat.outfit),
    glasses: seat.habit === 'glasses' ? puppets.piece(GLASSES, 0xffffff, 'metal') : undefined,
  }));
  const stylists = STYLISTS.slice(0, fine ? 2 : 1).map((stylist) => ({
    ...stylist,
    figure: new Mannequin(puppets, stylist.outfit),
    pin: puppets.piece(PIN, 0xffffff, 'metal'),
  }));
  puppets.raise(london, fine ? 'near' : 'far', { mixed: true });

  const raised = (i: 0 | 1): Vec => {
    const { open } = moment;
    const side = i ? -1 : 1;
    return [mix(HOLD[i][0], side * 0.64, open), mix(HOLD[i][1], 1.7, open), mix(HOLD[i][2], -0.05, open)];
  };
  onTick((t) => {
    model.stand(0, STAGE.top + 0.01, STAGE.z, moment.yaw, MODEL_SIZE);
    strike(model, {
      hips: [0, 0, 0],
      pelvis: [0, 0, 0],
      chest: [0, 0, 0],
      head: [-0.05 - 0.12 * moment.open, 0.12 * Math.sin(t * 0.5), 0],
      hands: [
        { at: raised(0), still: true, curl: 0.2, pole: POLES[0] },
        { at: raised(1), still: true, curl: 0.2, pole: POLES[1] },
      ],
    });
    model.darken(0, 0, 0, 0);

    designer.stand(-2.72, GROUND, -12.72, 0.62);
    strike(designer, {
      head: [-0.12, 0.12 + 0.04 * Math.sin(t * 0.4), 0],
      chest: [-0.02 + 0.006 * Math.sin(t * 1.5), 0, 0],
      hands: [
        { at: [-0.09, 1.16, 0.2], curl: 0.5, pole: [0.8, -0.6, 0.1] },
        { at: [0.1, 1.21, 0.225], curl: 0.4, pole: [-0.8, -0.6, 0.1] },
      ],
    });
    designer.darken(0, 0, 0.36, 0.36);

    row.forEach(({ figure, glasses, x, z, habit }, i) => {
      figure.stand(x, GROUND, z, Math.atan2(-x, STAGE.z - z));
      strike(figure, sitting(t, i, habit, moment));
      if (glasses) puppets.fix(glasses, figure.rig.onChest(0, 1.62, 0.1), figure.rig.back.way);
      figure.darken(0, 0.05, 0.36, 0.42);
    });
    stylists.forEach(({ figure, pin, x, z }, i) => {
      figure.stand(x, GROUND, z, i ? -1.9 : Math.atan2(-x, STAGE.z - z));
      if (i)
        strike(figure, {
          chest: [0.06, 0.1 * Math.sin(t * 0.6), 0],
          head: [0.1, 0.1, 0],
          hands: [HANGING[0], { at: [-0.16, 1.34, 0.34], curl: 0.8 }],
        });
      else strike(figure, kneeling(t));
      puppets.fix(pin, figure.rig.hands[1].at, figure.rig.back.way);
      figure.darken(0, -0.05, 0.4, 0.46);
    });
    puppets.commit();
  });
  return model.rig;
}

export const SMOKE_GLOW = lit(0xff8a2a, 1.6);
