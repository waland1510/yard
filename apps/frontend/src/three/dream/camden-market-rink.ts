import * as THREE from 'three';
import { heart } from '../confections';
import { bearing, type Vec } from '../figure-maths';
import { smooth } from '../figure-sculpt';
import { DISC, DRUM, FINE_RING } from '../front-shapes';
import { modelled } from '../modelled';
import { makeRng } from '../rng';
import { createDresser, WARDROBES } from '../street-cast';
import { lit, type Point, type StreetKit } from '../street-kit';
import { Mannequin } from '../street-mannequin';
import { type Piece, type Prop, Puppets } from '../street-puppets';
import { type Stance, strike } from '../street-stance';
import type { Stage } from '../world-set';
import { rinkFloor } from './camden-market-signs';

const RINK = { z: -7.35, wide: 4.55, deep: 1.72 };
const FLOOR = 0.1;
const LIFT = 0.1;
const TURN = Math.PI * 2;
const OVAL = new THREE.CircleGeometry(1, 56);

const SKATE: Prop = {
  name: 'roller-skate',
  model: () =>
    modelled((kit) => {
      kit.slab('solid', 0xffffff, [0, 0.015, 0.045], [0.085, 0.022, 0.27]);
      for (const z of [-0.055, 0.14])
        for (const side of [-1, 1])
          kit.shape(
            DRUM,
            'solid',
            0xffd23f,
            [side * 0.045 - 0.017, -0.033, z],
            [0.036, 0.034, 0.036],
            [0, 0, -Math.PI / 2]
          );
      kit.ball('solid', 0xffd23f, [0, -0.01, 0.2], [0.024, 0.026, 0.024]);
    }),
};

function glide(beat: number, lean: number, flourish: number): Stance {
  const foot = (side: number) => {
    const push = Math.max(0, side * beat);
    const lifted = smooth(0.55, 1, push);
    const at: Vec = [side * (0.07 + 0.24 * push), 0.08 + LIFT + 0.12 * lifted, 0.06 - 0.32 * push - 0.05 * lifted];
    return { at, toe: 0.1 * push + 0.5 * lifted, out: 0.1 + 0.5 * push };
  };
  const arm = (side: number) => {
    const swing = -side * beat * 0.7;
    const at: Vec = [
      side * (0.34 + 0.2 * flourish),
      1.02 + 0.32 * flourish + 0.1 * Math.abs(swing),
      0.06 + 0.24 * swing * (1 - flourish * 0.6),
    ];
    return { at, curl: 0.35 };
  };
  return {
    hips: [-0.05 * beat, LIFT - 0.05 - 0.035 * Math.abs(beat), -0.04],
    pelvis: [0.12, 0.12 * beat, lean * 0.7 + 0.04 * beat],
    chest: [0.16, -0.14 * beat, lean + 0.03 * beat],
    head: [-0.06, -0.05 * beat, lean * 0.3],
    feet: [foot(1), foot(-1)],
    hands: [arm(1), arm(-1)],
  };
}

const OUTFITS = [
  { coat: 0xff3f94, trim: 0xffffff, legs: 0xffffff, cut: 'skater' },
  { coat: 0x7fd8ff, shirt: 0xffffff, trim: 0xff5fa8, legs: 0xff86bd, cut: 'jacket' },
  { coat: 0xffe27a, trim: 0xff5fa8, legs: 0xff9fcb, cut: 'skater' },
  { coat: 0xb48cff, shirt: 0xffe27a, trim: 0xffffff, legs: 0xffffff, cut: 'jacket' },
  { coat: 0xffffff, trim: 0xff3f94, legs: 0xb48cff, cut: 'skater' },
] as const;

function skaters({ london, quality, fine, onTick }: Stage) {
  const dresser = createDresser(makeRng(1979), WARDROBES.barbie);
  const puppets = new Puppets();
  const cast = OUTFITS.slice(0, fine ? 5 : 3).map((wears, i) => {
    const plain = {
      umbrella: undefined,
      bag: undefined,
      phone: false,
      scarf: undefined,
      hat: undefined,
      weave: 'plain',
    } as const;
    const figure = new Mannequin(puppets, dresser.dress({ ...plain, ...wears, shoes: 0xfff6fa }, i % 2 === 0));
    return { figure, skates: [0, 1].map((): Piece => puppets.piece(SKATE, 0xffffff, 'gloss')) };
  });
  puppets.raise(london, quality === 'high' ? 'near' : 'far', { mixed: true });
  onTick((t) => {
    cast.forEach(({ figure, skates }, i) => {
      const a = (i / cast.length) * TURN + t * 0.42 + 0.9;
      const [dx, dz] = [3.65, 1.0];
      const yaw = Math.atan2(dx * Math.cos(a), -dz * Math.sin(a));
      figure.stand(dx * Math.sin(a), FLOOR, RINK.z + dz * Math.cos(a), yaw);
      const flourish = smooth(0.2, 0.9, Math.sin(t * 0.5 + i * 1.9));
      const stance = glide(Math.sin(3.1 * t + i * 1.84), -0.1, flourish);
      strike(figure, stance);
      for (const [k, { at, toe = 0, out = 0 }] of (stance.feet ?? []).entries()) {
        const way = bearing(toe, (k ? -1 : 1) * out);
        const [, up] = way;
        const drop = 0.075;
        puppets.fix(skates[k], [at[0] - up[0] * drop, at[1] - up[1] * drop, at[2] - up[2] * drop], way);
      }
      figure.darken(0, -0.02, 0.36, 0.42);
    });
    puppets.commit();
  });
}

function decks(kit: StreetKit) {
  const flat: Point = [-Math.PI / 2, 0, 0];
  kit.at(0, 0.069, -11.15, 0, () => {
    kit.box('solid', 0xff7db8, [0, 0, 0], [2.3, 0.98, 0.7]);
    kit.box('trim', 0xffffff, [0, 0.98, 0], [2.5, 0.07, 0.86]);
    for (const x of [-0.72, 0, 0.72]) heart(kit, [x, 0.2, 0.38], x ? 0.5 : 0.66, x ? 0xffd0e4 : 0xffffff);
    for (const side of [-1, 1]) {
      kit.slab('trim', 0xffe6f1, [side * 0.62, 1.08, 0.05], [0.86, 0.07, 0.62]);
      kit.shape(DISC, 'trim', 0xc6b2f2, [side * 0.62, 1.122, 0.05], [0.27, 0.27, 1], flat);
      kit.shape(DISC, 'trim', 0xff3f94, [side * 0.62, 1.126, 0.05], [0.1, 0.1, 1], flat);
      kit.box('solid', 0xb48cff, [side * 1.72, 0, -0.1], [0.72, 1.5, 0.6]);
      for (const [y, r] of [
        [0.48, 0.27],
        [1.08, 0.17],
      ]) {
        kit.shape(DISC, 'trim', 0x7a55b8, [side * 1.72, y, 0.205], [r, r, 1]);
        kit.shape(DISC, 'trim', 0xffe27a, [side * 1.72, y, 0.212], [r * 0.4, r * 0.4, 1]);
        kit.shape(FINE_RING, 'trim', 0xffffff, [side * 1.72, y, 0.21], [r, r, 0.4]);
      }
    }
    if (kit.fine)
      for (let i = 0; i < 7; i++)
        kit.slab(
          'glow',
          lit([0xff5fa8, 0x7fd8ff, 0xffe27a][i % 3], 1.5),
          [-0.18 + i * 0.06, 1.13, 0.12],
          [0.03, 0.03, 0.1]
        );
  });
}

export function rollerRink(stage: Stage) {
  const { kit, atlas } = stage;
  const { z, wide, deep } = RINK;
  const flat: Point = [-Math.PI / 2, 0, 0];
  kit.shape(OVAL, 'pane', 0xffffff, [0, FLOOR, z], [wide, deep, 1], flat, atlas.cell('rink', 700, 270, rinkFloor));
  const bulbs = kit.fine ? 54 : 26;
  for (let i = 0; i < bulbs; i++) {
    const angle = (i / bulbs) * TURN;
    const at: Point = [Math.cos(angle) * wide, FLOOR + 0.005, z + Math.sin(angle) * deep];
    kit.shape(DISC, 'glow', lit(i % 2 ? 0xff8cc8 : 0xfff0c0, 1.6), at, [0.055, 0.055, 1], flat);
  }
  decks(kit);
  skaters(stage);
}
