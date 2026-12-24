import { bow, SWEETS } from '../confections';
import { bushInStreet } from '../foliage';
import { CONE } from '../front-shapes';
import { lathed } from '../lathe';
import { makeRng, pickFloat, pickFrom } from '../rng';
import { type StillLook, type StillPose, stillFigure } from '../still-figure';
import type { Point, StreetKit } from '../street-kit';
import { ROSE, ROSES } from './st-pauls-roses';

type Rng = () => number;

const LEAVES = [0x8fc07a, 0xa9d290, 0x77ab68];
const GOLD = 0xe9b85a;
const PINK = 0xff4f9e;

function rose(kit: StreetKit, [x, y, z]: Point, size: number, colour: number, tilt: Point) {
  kit.shape(ROSE, 'trim', colour, [x, y, z], [size, size, size], tilt);
}

export const FLOWER_ARCH = { z: -24, half: 3.1, height: 4.5 } as const;

export function flowerArch(kit: StreetKit, rng: Rng) {
  const { z, half, height } = FLOWER_ARCH;
  const own = makeRng(311);
  const spots = 21;
  const [leg, foot] = [0.14, 1.8];
  const along = (t: number): Point => {
    if (t < leg) return [-half, (t / leg) * foot, z];
    if (t > 1 - leg) return [half, ((1 - t) / leg) * foot, z];
    const a = (Math.PI * (t - leg)) / (1 - leg * 2);
    return [-Math.cos(a) * half, foot + Math.sin(a) * (height - foot), z];
  };
  for (let i = 0; i < spots; i++) {
    const [x, y] = along(i / (spots - 1));
    const size: Point = [0.56, 0.5, 0.46];
    bushInStreet(kit, own, { size, colours: LEAVES, spray: 'broad', cards: kit.fine ? 34 : 12, leaf: 0.5 }, [x, y, z]);
  }
  for (let i = 0; i < 64; i++) {
    const [x, y] = along(rng());
    const [dx, dy, tip, colour] = [
      pickFloat(rng, -0.48, 0.48),
      pickFloat(rng, -0.36, 0.42),
      pickFloat(rng, -0.6, 0.6),
      pickFrom(rng, ROSES),
    ];
    if (!kit.fine && i % 2) continue;
    const size = 0.62 + (i % 4) * 0.1;
    rose(kit, [x + dx, Math.max(0.4, y + dy), z + 0.42], size, colour, [tip * 0.6 - 0.1, tip, i]);
  }
  bow(kit, [0, height + 0.62, z + 0.5], 1.5, PINK);
}

/** Runs from the doors down eleven steps and out over the court. */
export function aisle(kit: StreetKit, rng: Rng) {
  const [half, edge] = [1.5, 0.14];
  const lay = (y: number, back: number, front: number) => {
    kit.sheet('trim', PINK, [-half, y, front], [half * 2, 0, 0], [0, 0, back - front]);
    for (const side of [-1, 1])
      kit.sheet('trim', GOLD, [side * half - edge / 2, y + 0.004, front], [edge, 0, 0], [0, 0, back - front]);
  };
  for (let i = 0; i < 11; i++) {
    const front = -24.985 - i * 0.436;
    const y = 0.185 + i * 0.145;
    lay(y, i === 10 ? -32 : front - 0.45, front);
    kit.sheet(
      'trim',
      0xe03f88,
      [-half, i ? y - 0.15 : 0.07, front + 0.004],
      [half * 2, 0, 0],
      [0, i ? 0.15 : 0.115, 0]
    );
  }
  lay(0.078, -24.99, -12.6);
  for (let i = 0; i < 46; i++) {
    const at: Point = [pickFloat(rng, -2.7, 2.7), 0.1, pickFloat(rng, -24, -13.4)];
    kit.slab('trim', pickFrom(rng, ROSES), at, [0.15, 0.01, 0.11], [0, rng() * 6, 0]);
  }
}

export function garlands(kit: StreetKit) {
  const [from, step, y, z] = [-6.2, 3.1, 11.55, -29.05];
  for (let i = 0; i < 4; i++) {
    const beads = kit.fine ? 13 : 7;
    for (let k = 0; k < beads; k++) {
      const t = (k + 0.5) / beads;
      const sag = 4 * t * (1 - t) * 0.95;
      const at: Point = [from + (i + t) * step, y - sag, z];
      if (k % 2) kit.bud('trim', LEAVES[k % 3], at, 0.2, k);
      else rose(kit, at, 0.62, ROSES[(i + k) % 5], [0.1, 0, k]);
    }
  }
  for (let i = 0; i <= 4; i++) bow(kit, [from + i * step, y + 0.05, z + 0.12], 0.8, PINK);
}

function person(kit: StreetKit, look: StillLook, pose: StillPose, [x, y, z]: Point, yaw: number) {
  const { body, head } = stillFigure(look, pose, 'far');
  kit.at(x, y, z, yaw, () => {
    for (const part of [body, ...head]) {
      kit.shape(part, 'solid', 0xffffff, [0, 0, 0], [1, 1, 1]);
      part.dispose();
    }
  });
}

const FEET = { hips: 0.95, feet: [[0.1, 0.08, 0.02] as const, [-0.1, 0.08, 0] as const] } as const;
const GOWN = lathed(
  [
    [0.78, 0],
    [0.8, 0.06],
    [0.56, 0.42],
    [0.3, 0.86],
    [0.17, 1.12],
  ],
  16
);

export function newlyweds(kit: StreetKit) {
  const [y, z] = [0.09, -21.6];
  const white = 0xfffdfb;
  kit.at(-0.46, y, z, 0.12, () => {
    const bride: StillLook = {
      skin: 0xf0c3a2,
      hair: 0xf2cf7c,
      hairstyle: 'bun',
      cut: 'dress',
      coat: white,
      legs: white,
      shoes: white,
      shirt: white,
    };
    const hands: StillPose['hands'] = [
      [0.42, 1.95, 0.24],
      [-0.2, 1.06, 0.26],
    ];
    person(kit, bride, { ...FEET, hands }, [0, 0, 0], 0);
    kit.shape(GOWN, 'solid', white, [0, 0, 0], [1, 1, 1]);
    kit.shape(CONE, 'solid', 0xfff1f6, [0, 0.72, -0.2], [0.34, 1.04, 0.2]);
    for (let i = 0; i < 9; i++)
      kit.ball('trim', 0xffe7b8, [Math.sin(i) * 0.62, 0.3, Math.cos(i) * 0.62], [0.04, 0.04, 0.04]);
  });
  const groom: StillLook = {
    skin: 0x9a6a4a,
    hair: 0x2a1c18,
    hairstyle: 'crop',
    cut: 'jacket',
    coat: 0xffa9cf,
    legs: 0xfff4ea,
    shoes: 0xffffff,
    shirt: 0xffffff,
  };
  const hands: StillPose['hands'] = [
    [0.24, 1.05, 0.22],
    [-0.44, 1.9, 0.2],
  ];
  person(kit, groom, { ...FEET, hands }, [0.5, y, z], -0.12);
}

export const GUESTS: readonly (readonly [x: number, z: number, yaw: number])[] = [
  [-3.1, -20.4, 1.2],
  [3.2, -20, -1.2],
  [-3.6, -18, 1],
  [3.7, -17.4, -1.3],
  [-4.4, -21.7, 0.8],
  [4.6, -21.2, -0.9],
];

export function guests(kit: StreetKit) {
  GUESTS.forEach(([x, z, yaw], i) => {
    if (!kit.fine && i > 1) return;
    const look: StillLook = {
      skin: [0xe8b48c, 0x8a5a3c, 0xd9a681, 0x6e4630, 0xf0c3a2, 0xc08a62][i],
      hair: [0x4a2c1c, 0x1c1512, 0xe0b060, 0x241812, 0xb0522c, 0x2c1e18][i],
      hairstyle: i % 2 ? 'crop' : 'long',
      hat: i % 3 === 0 ? { kind: 'brim', colour: SWEETS[(i + 2) % 6] } : undefined,
      cut: i % 2 ? 'jacket' : 'dress',
      coat: [0xc6b2f2, 0xa8e6dc, 0xffd36e, 0x9fd4ff, 0xff8fbd, 0xffe6a8][i],
      legs: 0xfff4ea,
      shoes: 0xffffff,
      shirt: 0xffffff,
    };
    const hands: StillPose['hands'] = [
      [0.34, 1.98, 0.3],
      [-0.34, i % 2 ? 1.94 : 1.1, 0.28],
    ];
    person(kit, look, { ...FEET, hands, nod: -0.25 }, [x, 0.06, z], yaw);
  });
}
