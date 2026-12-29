import * as THREE from 'three';
import { SKATE_BAR } from '../core/skating-waltz';
import { bearing, type Vec } from './figure-maths';
import { mix, Sculpt, smooth, type Tone } from './figure-sculpt';
import type { QualityTier } from './post-processing';
import { makeRng } from './rng';
import { createDresser, WARDROBES } from './street-cast';
import { Mannequin, type Outfit } from './street-mannequin';
import { type Piece, type Prop, Puppets } from './street-puppets';
import { castAs, type Stance, strike } from './street-stance';

export const ICE_LEVEL = 0.203;
export const CENTRE_POSE = 3;
const COUNT = 16;
const TAU = Math.PI * 2;
const BLADE = 0.055;
const SKATE = 0.09;
const REACH = 0.7;
const GRIP = 1.2;

const SKATE_BLADE: Prop = {
  name: 'skate-blade',
  model: (grain) => {
    const near = grain === 'near';
    const [steel, holder]: Tone[] = [
      [0.55, 0.58, 0.64],
      [0.06, 0.06, 0.07],
    ];
    const edge: readonly (readonly [number, number])[] = [
      [-0.115, -0.055],
      [0.13, -0.055],
      [0.165, -0.048],
      [0.187, -0.025],
      [0.18, -0.012],
      [-0.118, -0.012],
    ];
    const sculpt = new Sculpt().sheet(4, edge.length, (r, c) => {
      const [z, y] = edge[c];
      const [x, size] = [(r < 2 ? -1 : 1) * 0.0022, r === 0 || r === 3 ? 0 : 1];
      return { x, y: mix(-0.034, y, size), z: mix(0.03, z, size), tone: steel };
    });
    for (const z of near ? [-0.05, 0.11] : [0.03]) {
      sculpt.block([0, -0.016, z], [0.022, 0.05, near ? 0.06 : 0.2], { tone: holder, top: 2.1, belly: -0.2 });
    }
    return sculpt.finish();
  },
};

const MITTEN: Prop = {
  name: 'mitten',
  model: (grain) => {
    const near = grain === 'near';
    const rows = [
      [0.12, 0.034, 0.038, 0.8],
      [0.1, 0.038, 0.042, 1],
      [0.066, 0.036, 0.04, 0.9],
      [0.06, 0.027, 0.034, 0.72],
      [0.03, 0.026, 0.044, 1],
      [-0.03, 0.023, 0.049, 1.02],
      [-0.08, 0.019, 0.041, 1],
      [-0.108, 0.008, 0.018, 0.95],
      [-0.111, 0, 0, 0.95],
    ].filter((_, r) => near || r % 2 === 0);
    const columns = near ? 10 : 6;
    return new Sculpt()
      .sheet(rows.length, columns, (r, c) => {
        const [y, thick, wide, light] = rows[r];
        const angle = (c / columns) * TAU;
        const rib = near && y > 0.06 ? 1 - 0.12 * (c % 2) : 1;
        return { x: Math.sin(angle) * thick * rib, y, z: Math.cos(angle) * wide * rib, tone: light * rib };
      })
      .bar([0, 0.02, 0.036], [0, -0.03, 0.066], 0.019, 0.012, near ? 6 : 4)
      .finish();
  },
};

const LEADERS: readonly Outfit[] = [
  castAs('woman', {
    cut: 'skater',
    coat: 0x8e1830,
    trim: 0xd9d2c4,
    legs: 0x2a1c22,
    shoes: 0xd6d0c6,
    gloves: 0xd8cdb8,
    scarf: 0xd2c6ae,
    skin: 0xdba888,
    hair: 0x4a2a1a,
    hat: { kind: 'beanie', colour: 0xcfc2a8 },
  }),
  castAs('man', {
    cut: 'jacket',
    weave: 'plain',
    coat: 0x1c4146,
    shirt: 0xb9b2a2,
    trim: 0x2a2a30,
    legs: 0x1c2029,
    shoes: 0x17171b,
    gloves: 0xb8862c,
    scarf: 0xb8862c,
    skin: 0x7a4c34,
    hair: 0x14100e,
    beard: true,
    hat: { kind: 'beanie', colour: 0xb8862c },
  }),
];

type Manner = 'stride' | 'stroll' | 'lead' | 'follow' | 'wobble';

const COUPLES: ReadonlyMap<number, number> = new Map([
  [6, 4],
  [13, 11],
]);
const BEGINNER = 9;

const mannerOf = (i: number): Manner => {
  if (i === BEGINNER) return 'wobble';
  if (COUPLES.has(i)) return 'follow';
  if ([...COUPLES.values()].includes(i)) return 'lead';
  return i % 5 === 0 ? 'stroll' : 'stride';
};

interface Skater {
  figure: Mannequin;
  blades: Piece[];
  mittens: Piece[];
}

function stroke(beat: number, lean: number, manner: Manner): Stance {
  const calm = manner === 'stride' ? 1 : 0.72;
  const foot = (side: number) => {
    const push = Math.max(0, side * beat) * calm;
    const lifted = smooth(0.55, 1, push);
    const at: Vec = [
      side * (0.06 + 0.3 * push) - 0.03 * beat,
      0.08 + SKATE + 0.11 * lifted,
      0.07 - 0.36 * push - 0.05 * lifted,
    ];
    return { at, toe: 0.1 * push + 0.45 * lifted, out: 0.08 + 0.55 * push };
  };
  const arm = (side: number) => {
    if (manner === 'stroll') return { at: [side * 0.05, 1.02, -0.17] as Vec, pole: [side, -0.2, -0.4] as Vec };
    const inner = (manner === 'lead' && side > 0) || (manner === 'follow' && side < 0);
    if (inner) return { at: [side * 0.33, 0.95, 0.1] as Vec, curl: 0.7 };
    const swing = -side * beat * 0.75;
    return {
      at: [side * (0.29 - 0.12 * Math.max(0, swing)), 1.0 + 0.12 * Math.abs(swing), 0.05 + 0.3 * swing] as Vec,
      curl: 0.5,
    };
  };
  return {
    hips: [-0.055 * beat * calm, SKATE - 0.075 - 0.04 * Math.abs(beat), -0.05],
    pelvis: [0.16, 0.14 * beat, lean * 0.7 + 0.05 * beat],
    chest: [0.27 * calm, -0.17 * beat * calm, lean + 0.04 * beat],
    head: [-0.02, -0.03 * beat, lean * 0.3],
    feet: [foot(1), foot(-1)],
    hands: [arm(1), arm(-1)],
  };
}

function wobble(t: number): Stance {
  const [tip, sway] = [Math.sin(t * 2.3) + 0.5 * Math.sin(t * 3.7 + 1), Math.sin(t * 1.4)];
  const slip = 0.07 * Math.sin(t * 1.9);
  return {
    hips: [0.03 * sway, SKATE - 0.13, -0.06 - 0.03 * tip],
    pelvis: [0.3 + 0.05 * tip, 0.1 * sway, 0.05 * sway],
    chest: [0.42 + 0.13 * tip, -0.14 * sway, -0.09 * sway],
    head: [0.3, 0.12 * sway, 0.05 * sway],
    feet: [
      { at: [0.17, 0.08 + SKATE, 0.07 + slip], out: -0.22, pole: [-0.35, 0, 1] },
      { at: [-0.17, 0.08 + SKATE, 0.02 - slip], out: -0.22, pole: [0.35, 0, 1] },
    ],
    hands: [
      { at: [0.5, 1.2 + 0.13 * sway, 0.14 - 0.1 * tip], curl: 0.1, pole: [0.3, -1, -0.4] },
      { at: [-0.5, 1.2 - 0.15 * sway, 0.14 + 0.08 * tip], curl: 0.1, pole: [-0.3, -1, -0.4] },
    ],
  };
}

function waltz(turn: number, scale: number): Stance {
  const lift = 0.5 + 0.5 * Math.cos(turn);
  const bend = 0.035 * Math.cos(turn * 2) ** 2;
  const lean = 0.06 + 0.4 * lift;
  return {
    hips: [-0.03, SKATE - 0.05 - bend, -0.02 + 0.06 * lift],
    pelvis: [0.06 + 0.42 * lift, 0, 0.08 * lift],
    chest: [lean * 0.72, 0.12 * lift, 0.03],
    head: [-0.1 - 0.12 * lift, -0.05, 0.05],
    feet: [
      {
        at: [mix(0.11, 0.05, lift), 0.08 + SKATE + 0.66 * lift, -0.05 - 0.72 * lift],
        toe: 0.15 + 1.35 * lift,
        out: 0.35,
        pole: [0.45, -0.3, 1],
      },
      { at: [-0.045, 0.08 + SKATE, 0.015], out: 0.1 },
    ],
    hands: [
      { at: [0.52, 1.28 + 0.16 * lift, -0.02], curl: 0.15, pole: [0.2, -0.6, -1], twist: 0.6 },
      { at: [0, GRIP / scale - 0.012, REACH / scale - 0.092], still: true, curl: 0.9, pole: [-0.9, -0.6, 0] },
    ],
  };
}

export function* iceSkaters(group: THREE.Group, quality: QualityTier = 'high') {
  const rng = makeRng(1816);
  const dresser = createDresser(rng, WARDROBES.kensington);
  const puppets = new Puppets();
  const skaters = Array.from({ length: COUNT }, (_, i): Skater => {
    const child = i === 7 || i === 12;
    const plain: Partial<Outfit> = {
      cowl: undefined,
      umbrella: undefined,
      phone: false,
      bag: undefined,
      rucksack: undefined,
      balloon: undefined,
      hat: { kind: 'beanie', colour: [0x8a2a34, 0x2d4a63, 0xb8862c, 0xcfc6b4, 0x2f5a4a][i % 5] },
      scarf: [0xb8862c, 0xcfc6b4, 0x8a2a34][i % 3],
      cut: i % 2 ? 'jacket' : i % 4 ? 'skater' : 'parka',
      weave: i % 2 || i % 4 ? 'plain' : 'quilt',
    };
    const outfit =
      LEADERS[i] ?? (child ? dresser.child({ ...plain, cut: 'parka' }) : dresser.dress(plain, i % 2 === 0));
    const knitted = outfit.gloves ?? outfit.scarf ?? 0xcfc6b4;
    return {
      figure: new Mannequin(puppets, { ...outfit, gloves: knitted }),
      blades: [0, 1].map(() => puppets.piece(SKATE_BLADE, 0xffffff, 'metal')),
      mittens: [0, 1].map(() => puppets.piece(MITTEN, knitted)),
    };
  });
  yield* puppets.raiseInTurns(group, quality === 'high' ? 'near' : 'far', {
    mixed: true,
    shadowless: quality === 'low',
    names: { [SKATE_BLADE.name]: 'skate-blades', [MITTEN.name]: 'mittens' },
  });

  function pose({ figure, blades, mittens }: Skater, stance: Stance, joined = false) {
    const { rig, outfit } = figure;
    strike(figure, stance);
    for (const [i, { at, toe = 0, out = 0 }] of (stance.feet ?? []).entries()) {
      const way = bearing(toe, (i ? -1 : 1) * out);
      const [, up, front] = way;
      const drop = 0.08 + SKATE - BLADE / outfit.scale;
      const sole: Vec = [at[0] - up[0] * drop, at[1] - up[1] * drop, at[2] - up[2] * drop + front[2] * 0.02];
      puppets.fix(blades[i], sole, way);
    }
    for (const [i, { at, way }] of rig.hands.entries()) {
      const palm: Vec = joined && i === 1 ? [0, GRIP / outfit.scale, REACH / outfit.scale] : at;
      puppets.fix(mittens[i], palm, way);
    }
    figure.darken(0, -0.02, 0.36, 0.42);
  }

  return (t: number) => {
    const turn = ((t - CENTRE_POSE) * Math.PI) / SKATE_BAR;
    // On portrait screens tighten the path without shrinking either partner.
    const width = THREE.MathUtils.smoothstep(window.innerWidth / window.innerHeight, 0.41, 0.82);
    const centre = (0.234 + 1.466 * width) * Math.sin(turn * 0.5);
    const depth = -9.763 - 0.64 * (1 - width) - 0.481 * Math.sin(turn);
    for (const [i, skater] of skaters.entries()) {
      const { figure } = skater;
      if (i < 2) {
        const a = turn + Math.PI * i;
        figure.stand(centre - REACH * Math.cos(a), ICE_LEVEL, depth + REACH * Math.sin(a), a + Math.PI / 2);
        pose(skater, waltz(turn, figure.outfit.scale), true);
        continue;
      }
      if (i === BEGINNER) {
        const along = Math.sin(t * 0.21);
        figure.stand(-5.6 + 1.3 * along, ICE_LEVEL, -11.9 + 0.35 * Math.cos(t * 0.21), 0.35 + 0.5 * along);
        pose(skater, wobble(t));
        continue;
      }
      const leader = COUPLES.get(i);
      const at = leader ?? i;
      const lane = at % 2;
      const a = ((at - 1.5) / (COUNT - 2)) * TAU + (t - CENTRE_POSE) * (lane ? 0.272 : 0.332);
      const [dx, dz] = lane ? [14.31, 5.211] : [11.42, 3.146];
      const yaw = Math.atan2(dx * Math.cos(a), -dz * Math.sin(a));
      const inwards = leader === undefined ? 0 : 0.66;
      const speed = Math.hypot(dx * Math.cos(a), dz * Math.sin(a)) * (lane ? 0.272 : 0.332);
      const bend = (dx * dz) / Math.hypot(dx * Math.cos(a), dz * Math.sin(a)) ** 3;
      const manner = mannerOf(i);
      const lean = Math.min(0.24, (speed * speed * bend) / 9.8);
      const beat = Math.sin((manner === 'stroll' ? 2.3 : 3.571) * t + at * 1.842);
      figure.stand(
        dx * Math.sin(a) + inwards * Math.cos(yaw),
        ICE_LEVEL,
        -18 + dz * Math.cos(a) - inwards * Math.sin(yaw),
        yaw
      );
      pose(skater, stroke(beat, -lean, manner));
    }
    puppets.commit();
  };
}
