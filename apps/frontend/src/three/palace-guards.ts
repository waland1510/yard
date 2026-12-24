import * as THREE from 'three';
import { PARADE_LENGTH, STEP_SECONDS } from '../core/guard-march';
import { footfall } from './figure-gait';
import { bearing, stretched, type Vec } from './figure-maths';
import { type Grain, hill, mix, Sculpt, smooth, type Tone } from './figure-sculpt';
import { footwear } from './figure-shoes';
import type { QualityTier } from './post-processing';
import { Mannequin } from './street-mannequin';
import { type Piece, type Prop, Puppets } from './street-puppets';
import { castAs, type Stance, strike } from './street-stance';

const STRIDE = 0.73;
const SPEED = STRIDE / STEP_SECONDS;
/** Where `footfall` has a foot just flat, which must meet the beat of the drum. */
const ON_THE_BEAT = 0.086;
const PAVING = 0.079;

const BRASS: Tone = [0.8, 0.56, 0.22];
const IVORY: Tone = [0.86, 0.84, 0.77];

const BEARSKIN: Prop = {
  name: 'bearskin',
  model: (grain) => {
    const near = grain === 'near';
    const rings = [
      [0.084, 0.088, 0.35],
      [0.08, 0.112, 0.7],
      [0.15, 0.124, 1],
      [0.23, 0.128, 1.1],
      [0.31, 0.127, 1],
      [0.38, 0.118, 1.12],
      [0.43, 0.095, 1.2],
      [0.462, 0.055, 1.25],
      [0.47, 0, 1.3],
    ].filter((_, r) => near || r % 2 === 0);
    const columns = near ? 26 : 12;
    const sculpt = new Sculpt().sheet(rings.length, columns, (r, c) => {
      const [y, wide, light] = rings[r];
      const angle = (c / columns) * Math.PI * 2;
      const tuft = r === 0 ? 0 : 0.006 * Math.sin(c * 2.4 + r * 2.1) + 0.004 * Math.sin(c * 4.7 - r * 1.3);
      const nape = 0.045 * Math.max(0, -Math.cos(angle)) * (1 - r / (rings.length - 1)) ** 2;
      const shine = light * (0.02 + 0.55 * tuft + 0.006 * Math.max(0, Math.cos(angle)));
      return {
        x: Math.sin(angle) * (wide + tuft * (wide > 0 ? 1 : 0)),
        y: y - nape + (r > 1 ? tuft * 0.7 : 0),
        z: Math.cos(angle) * (wide + tuft * (wide > 0 ? 1 : 0)) * 1.08 - 0.004,
        tone: [shine, shine * 0.94, shine * 0.93],
      };
    });
    sculpt.ball(0.126, 0.2, 0.016, 0.02, 0.078, 0.027, near ? 8 : 5, near ? 6 : 4, IVORY);
    if (!near) return sculpt.finish();
    const links = 11;
    return sculpt
      .sheet(links, 5, (r, c) => {
        const swing = (r / (links - 1) - 0.5) * 2;
        const [across, turn] = [swing * 1.5, (c / 5) * Math.PI * 2];
        const thick = 0.0042 + 0.0016 * (r % 2);
        const out = 1 + Math.cos(turn) * thick * 11;
        return {
          x: Math.sin(across) * 0.083 * out,
          y: 0.096 * Math.abs(swing) ** 2.2 - 0.011 + Math.sin(turn) * thick,
          z: 0.004 + Math.cos(across) * 0.103 * out,
          tone: BRASS,
        };
      })
      .finish();
  },
};

const BRASSWARE: Prop = {
  name: 'guard-brass',
  model: (grain) => {
    const sculpt = new Sculpt();
    const near = grain === 'near';
    const depth = (y: number) => mix(0.119, 0.141, smooth(1.02, 1.24, y)) - 0.03 * smooth(1.31, 1.43, y);
    const buttons = near ? 8 : 4;
    for (let i = 0; i < buttons; i++) {
      const y = mix(1.085, 1.42, i / (buttons - 1));
      sculpt.ball(-0.026, y, depth(y), 0.0105, 0.0105, 0.007, near ? 7 : 4, near ? 4 : 2);
    }
    sculpt.block([0, 0.998, 0.122], [0.075, 0.054, 0.012], { belly: 0.02 });
    for (const side of [1, -1]) sculpt.ball(side * 0.04, 1.492, 0.05, 0.014, 0.011, 0.008, 6, 4);
    return sculpt.finish();
  },
};

const RIFLE: Prop = {
  name: 'guard-rifle',
  model: (grain) => {
    const near = grain === 'near';
    const [wood, steel, bright]: Tone[] = [
      [0.13, 0.062, 0.032],
      [0.05, 0.052, 0.058],
      [0.62, 0.65, 0.7],
    ];
    const columns = near ? 8 : 5;
    const sculpt = new Sculpt()
      .tube(
        [
          { at: [0, 0, 0.012], rx: 0, ry: 0, tone: steel },
          { at: [0, 0, 0.012], rx: 0.021, ry: 0.062, tone: steel },
          { at: [0, 0.018, 0.012], rx: 0.021, ry: 0.061, tone: wood },
          { at: [0, 0.2, 0.004], rx: 0.02, ry: 0.044, tone: wood },
          { at: [0, 0.33, -0.012], rx: 0.017, ry: 0.024, tone: wood },
          { at: [0, 0.42, -0.004], rx: 0.02, ry: 0.032, tone: wood },
          { at: [0, 0.6, -0.004], rx: 0.02, ry: 0.031, tone: wood },
          { at: [0, 0.94, -0.006], rx: 0.016, ry: 0.022, tone: wood },
          { at: [0, 0.95, -0.006], rx: 0.0, ry: 0.0, tone: wood },
        ],
        columns
      )
      .bar([0, 0.44, -0.026], [0, 1.13, -0.018], 0.0105, 0.0085, columns, steel)
      .bar([0, 1.09, -0.004], [0, 1.4, -0.002], 0.0085, 0.001, 4, bright);
    if (!near) return sculpt.finish();
    return sculpt
      .block([0, 0.43, 0.045], [0.022, 0.075, 0.05], { tone: steel })
      .bar([0.012, 0.44, -0.026], [0.056, 0.4, -0.022], 0.005, 0.007, 5, bright)
      .bar([0, 0.78, 0.022], [0, 0.16, 0.052], 0.009, 0.009, 4, IVORY)
      .finish();
  },
};

const GLOVE: Prop = {
  name: 'guard-glove',
  model: (grain) => {
    const near = grain === 'near';
    const rows = [
      [0.092, 0.029, 0.034, 0.9],
      [0.07, 0.024, 0.031, 0.72],
      [0.04, 0.021, 0.041, 1],
      [0, 0.019, 0.045, 1.02],
      [-0.045, 0.015, 0.041, 1],
      [-0.085, 0.012, 0.034, 0.95],
      [-0.104, 0, 0.012, 0.9],
    ].filter((_, r) => near || r % 2 === 0);
    const columns = near ? 9 : 5;
    const sculpt = new Sculpt().sheet(rows.length, columns, (r, c) => {
      const [y, thick, wide, tone] = rows[r];
      const angle = (c / columns) * Math.PI * 2;
      const between = near && r > 3 ? 0.0025 * Math.cos(angle * 8) : 0;
      return { x: Math.sin(angle) * (thick + between), y, z: Math.cos(angle) * wide, tone };
    });
    return sculpt.bar([0, 0.035, 0.036], [0, -0.03, 0.055], 0.014, 0.01, near ? 6 : 4).finish();
  },
};

const BOOT = footwear('guard-boot');

const SKINS = [0xd7a27c, 0x8a5a3c, 0xc88f69, 0xe0b18f, 0x6b4430];

const guardsman = (i: number) =>
  castAs('man', {
    scale: 1.055 + 0.012 * Math.sin(i * 4.1),
    physique: { girth: 1.02 + 0.03 * Math.sin(i * 2.3), shoulders: 1.06, hips: 0.97, legs: 1.01, head: 1 },
    cut: 'tunic',
    skin: SKINS[(i * 3 + Math.floor(i / 5)) % SKINS.length],
    hair: 0x241a15,
    coat: 0x98161d,
    shirt: 0x171c33,
    trim: 0xd9d5c8,
    legs: 0x14151d,
    shoes: 0x101014,
    hat: { kind: BEARSKIN, colour: 0xffffff, look: 'hair' },
  });

interface Guard {
  post: THREE.Group;
  figure: Mannequin;
  brass: Piece;
  rifle: Piece;
  /** The right one first. */
  gloves: Piece[];
  boots: Piece[];
}

const SLOPE: Vec = [-0.05, 0.86, -0.51];

export function palaceGuards(parent: THREE.Group, quality: QualityTier = 'high') {
  const puppets = new Puppets();
  const guards = Array.from({ length: 12 }, (_, i): Guard => {
    const post = new THREE.Group();
    post.name = i < 2 ? 'palace-sentry' : 'marching-guard';
    parent.add(post);
    const pair = (thing: Prop, colour: number, look?: 'gloss') => [0, 1].map(() => puppets.piece(thing, colour, look));
    return {
      post,
      figure: new Mannequin(puppets, guardsman(i)),
      brass: puppets.piece(BRASSWARE, 0xd9a441, 'metal'),
      rifle: puppets.piece(RIFLE, 0xffffff, 'gloss'),
      gloves: pair(GLOVE, 0xd9d6cc),
      boots: pair(BOOT, 0x141418, 'gloss'),
    };
  });
  const grain: Grain = quality === 'high' ? 'near' : 'far';
  puppets.raise(parent, grain, { names: { [GLOVE.name]: 'guard-gloves', [BOOT.name]: 'guard-boots' } });

  function pose({ post, figure, brass, rifle, gloves, boots }: Guard, i: number, stance: Stance) {
    const { rig, outfit } = figure;
    figure.stand(post.position.x, post.position.y, post.position.z, post.rotation.y);
    const [butt] = strike(figure, stance);
    for (const [leg, { at, toe = 0, out = 0 }] of (stance.feet ?? []).entries()) {
      puppets.fix(boots[1 - leg], at, bearing(toe, (leg ? -1 : 1) * out));
    }
    const { at, way } = rig.back;
    puppets.fix(brass, at, way);
    for (const [arm, hand] of rig.hands.entries()) {
      const flat = arm === 1 && stance.hands[1].twist !== undefined;
      puppets.fix(gloves[1 - arm], hand.at, flat ? hand.way : stretched(hand.way, 1.7, 0.62, 0.94));
    }
    const long = Math.hypot(...SLOPE);
    const up: Vec = [SLOPE[0] / long, SLOPE[1] / long, SLOPE[2] / long];
    const flank = Math.hypot(up[1], up[2]);
    const front: Vec = [0, -up[2] / flank, up[1] / flank];
    const left: Vec = [flank, (-up[0] * up[1]) / flank, (-up[0] * up[2]) / flank];
    puppets.fix(rifle, [butt[0] - 0.004, butt[1] - 0.012, butt[2]], [left, up, front]);
    figure.darken(0, 0, 0.3, i < 2 ? 0.3 : 0.44, (post.position.y - PAVING) / outfit.scale);
  }

  return function tick(seconds: number) {
    const t = seconds % PARADE_LENGTH;
    const reverse = Math.floor(seconds / PARADE_LENGTH) % 2 === 1;
    const salute = THREE.MathUtils.smoothstep(t, 2, 2.59) - THREE.MathUtils.smoothstep(t, 18.63, 19.26);
    const turn = THREE.MathUtils.smoothstep(t, PARADE_LENGTH - 0.87, PARADE_LENGTH);
    guards.forEach((guard, i) => {
      const s = i % 2 ? 1 : -1;
      const { position, rotation } = guard.post;
      if (i < 2) {
        position.set(1.845 * s, PAVING, -9.25);
        rotation.y = -s * 0.106;
        pose(guard, i, atEase(seconds, i, salute));
      } else {
        position.set(
          (reverse ? -1 : 1) * (t - 12) * SPEED + (Math.floor(i / 2) - 3) * 1.34,
          PAVING - 0.002,
          -23.28 + s * 0.631
        );
        rotation.y = Math.PI * (0.5 + Number(reverse) + turn);
        pose(guard, i, marching(t / STEP_SECONDS / 2 + ON_THE_BEAT, guard.figure.outfit.scale));
      }
    });
    puppets.commit();
  };
}

function atEase(seconds: number, i: number, salute: number): Stance {
  const breath = 0.004 * Math.sin(seconds * 1.5 + i * 2);
  const sway = 0.006 * Math.sin(seconds * 0.4 + i * 3);
  const lifted = hill(salute, 0.5, 0.3) * 0.1;
  const hand: Vec = [
    mix(-0.225, -0.262, salute) - lifted,
    mix(0.89, 1.592, salute),
    mix(0.02, 0.075, salute) + lifted * 1.6,
  ];
  return {
    hips: [sway, breath * 0.4, 0],
    pelvis: [-0.02, 0, -sway],
    chest: [-0.035 + breath, 0, -sway],
    head: [-0.05 - 0.02 * salute, 0.03 * Math.sin(seconds * 0.23 + i * 5), 0],
    feet: [
      { at: [0.062, 0.08, 0], out: 0.3 },
      { at: [-0.062, 0.08, 0], out: 0.3 },
    ],
    hands: [
      { at: [0.15, 1.06, 0.23], curl: 1.2, pole: [0.35, -0.8, -0.5] },
      {
        at: hand,
        curl: 0.12,
        pole: [mix(-0.4, -1, salute), mix(-0.5, -0.3, salute), mix(-0.8, 0.05, salute)],
        twist: salute * -1.4,
      },
    ],
  };
}

function marching(cycle: number, scale: number): Stance {
  const swing = Math.cos(cycle * Math.PI * 2);
  const bounce = 0.015 * Math.cos((cycle - 0.3) * Math.PI * 4);
  const reach = 0.42 * swing;
  const angle = -reach * mix(1, 1.6, smooth(0, -0.4, reach)) + 0.05;
  const step = STRIDE / scale;
  const foot = (offset: number, side: number) => {
    const { ahead, up, tilt } = footfall((cycle + offset) % 1, step, false);
    return { at: [side * 0.062, up, ahead] as Vec, toe: tilt, out: 0.05 };
  };
  return {
    hips: [0.012 * Math.sin(cycle * Math.PI * 2), bounce - 0.024, 0],
    pelvis: [0.01, 0.1 * swing, 0.04 * Math.sin(cycle * Math.PI * 2)],
    chest: [-0.02, -0.07 * swing, 0],
    head: [-0.04, 0, 0],
    feet: [foot(0.5, 1), foot(0, -1)],
    hands: [
      { at: [0.15, 1.06, 0.23], curl: 1.2, pole: [0.35, -0.8, -0.5] },
      { at: [-0.235, 1.4 - 0.52 * Math.cos(angle), 0.52 * Math.sin(angle)], curl: 1.3, pole: [-0.2, -0.4, -1] },
    ],
  };
}
