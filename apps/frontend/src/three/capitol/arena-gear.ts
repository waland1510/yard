import type * as THREE from 'three';
import { Sculpt } from '../figure-sculpt';
import { DISC, DRUM, FINE_RING, RING } from '../front-shapes';
import type { Profile } from '../lathe';
import { bevelled, turned } from '../street-furniture';
import { BULB, lit, type Point, type StreetKit, tinted } from '../street-kit';
import { CRIMSON, GILT, SOOT, STEEL } from './pieces';

const WHOLE: Point = [1, 1, 1];
const [OLIVE, OAK, STRAP] = [0x69724f, 0x8a6a44, 0x3b2f26];
const PACKS = [0xe2553a, 0x4d6a3a, 0x33506e, 0xd9a521];

const HORN = { rings: 24, around: 22, long: 4.4 } as const;
const girth = (t: number) => 1.5 * (1 - t) ** 1.4 + 0.1;
const spine = (t: number): Point => [t * t * 1.4, girth(t) + t * t * 1.8, -t * HORN.long];

const horn = (() => {
  let known: THREE.BufferGeometry | undefined;
  return () => {
    if (known) return known;
    const { rings, around } = HORN;
    const ring = (t: number, turn: number, grow: number) => {
      const [x, y, z] = spine(t);
      const wide = girth(t) * grow;
      return { x: x + Math.sin(turn) * wide, y: y + Math.cos(turn) * wide, z };
    };
    const sculpt = new Sculpt().sheet(rings + 1, around, (r, c) => {
      const t = (r / rings) ** 1.15;
      const turn = (c / around) * Math.PI * 2;
      const rib = r % 2 ? 1.02 : 0.965;
      return { ...ring(Math.min(1, t), turn + t * 1.6, rib), tone: (r % 2 ? 1.06 : 0.74) * (c % 2 ? 1 : 0.93) };
    });
    sculpt.sheet(
      7,
      around + 1,
      (r, c) => {
        const t = (r / 6) * 0.5;
        const light = 0.62 * (1 - r / 6) ** 1.6;
        return {
          ...ring(t, (c / around) * Math.PI * 2, r === 6 ? 0.01 : 0.94),
          tone: [light, light * 0.8, light * 0.5],
        };
      },
      false
    );
    known = sculpt.finish();
    return known;
  };
})();

export function cornucopia(kit: StreetKit, [x, y, z]: Point, size = 1, yaw = 0) {
  kit.at(x, y, z, yaw, () => {
    kit.shape(horn(), 'solid', GILT, [0, 0, 0], [size, size, size]);
    const mouth = girth(0) * size;
    kit.shape(FINE_RING, 'solid', tinted(GILT, 1.12), [0, mouth, 0], [mouth, mouth, mouth]);
    const [tx, ty, tz] = spine(1);
    kit.ball('solid', GILT, [tx * size, ty * size, tz * size], [0.15 * size, 0.15 * size, 0.2 * size]);
  });
}

export function crate(kit: StreetKit, [x, y, z]: Point, [w, h, d]: Point, wood: number, yaw = 0) {
  kit.at(x, y, z, yaw, () => {
    if (!kit.fine) return kit.box('solid', wood, [0, 0, 0], [w, h, d], tinted(wood, 1.15));
    const [bar, proud] = [0.075, 0.018];
    const dark = tinted(wood, 0.72);
    kit.box('solid', tinted(wood, 0.94), [0, 0.02, 0], [w - proud * 2, h - 0.04, d - proud * 2]);
    for (const [turn, wide, out] of [
      [0, w, d / 2],
      [Math.PI / 2, d, w / 2],
      [Math.PI, w, d / 2],
      [-Math.PI / 2, d, w / 2],
    ])
      kit.at(0, 0, 0, turn, () => {
        const face = out - proud / 2;
        for (const level of [0, h - bar]) kit.box('solid', wood, [0, level, face], [wide - bar * 2, bar, proud]);
        for (const side of [-1, 1]) kit.box('solid', dark, [side * (wide / 2 - bar / 2), 0, face], [bar, h, proud]);
        const long = Math.hypot(wide - bar * 2, h - bar * 2);
        kit.slab(
          'solid',
          dark,
          [0, h / 2, out - proud * 0.75],
          [long, bar * 0.8, proud * 0.6],
          [0, 0, Math.atan2(h - bar * 2, wide - bar * 2)]
        );
      });
    const planks = Math.max(3, Math.round(d / 0.14));
    for (let i = 0; i < planks; i++)
      kit.box(
        'solid',
        tinted(wood, 1.02 + ((i * 3) % 4) * 0.05),
        [0, h - 0.02, (i - (planks - 1) / 2) * (d / planks)],
        [w, 0.032, d / planks - 0.008]
      );
  });
}

function steelCase(kit: StreetKit, [x, y, z]: Point, yaw: number) {
  kit.at(x, y, z, yaw, () => {
    const [w, h, d] = [0.7, 0.46, 0.46];
    if (!kit.fine) return kit.box('solid', STEEL, [0, 0, 0], [w, h, d], 0xa9b6c0);
    const seam = h * 0.66;
    kit.box('solid', SOOT, [0, seam - 0.01, 0], [w - 0.03, 0.03, d - 0.03]);
    kit.shape(bevelled(w, seam - 0.006, d, 0.022), 'solid', STEEL, [0, (seam - 0.006) / 2, 0], WHOLE);
    kit.shape(
      bevelled(w, h - seam - 0.006, d, 0.022),
      'solid',
      tinted(STEEL, 1.12),
      [0, (h + seam + 0.006) / 2, 0],
      WHOLE
    );
    const rib = tinted(STEEL, 0.8);
    for (const x of [-0.29, -0.145, 0.145, 0.29]) {
      kit.box('solid', rib, [x, 0.03, 0], [0.03, seam - 0.06, d + 0.022]);
      kit.box('solid', rib, [x, seam + 0.024, 0], [0.03, h - seam - 0.046, d + 0.022]);
    }
    for (const face of [-1, 1]) {
      kit.box('solid', GILT, [0, seam - 0.07, face * (d / 2 + 0.006)], [0.11, 0.13, 0.02]);
      kit.shape(
        DISC,
        'solid',
        SOOT,
        [0, seam - 0.03, face * (d / 2 + 0.018)],
        [0.017, 0.017, 1],
        [0, face < 0 ? Math.PI : 0, 0]
      );
      kit.rod('solid', SOOT, [face * 0.1, h - 0.01, 0], [face * 0.075, h + 0.06, 0], 0.012);
      const flank = face * (w / 2 + 0.012);
      kit.rod('solid', SOOT, [flank, h * 0.4, -0.08], [flank, h * 0.4, 0.08], 0.014);
    }
    kit.rod('solid', SOOT, [-0.08, h + 0.06, 0], [0.08, h + 0.06, 0], 0.014);
  });
}

function rucksack(kit: StreetKit, [x, y, z]: Point, colour: number, yaw: number) {
  kit.at(x, y, z, yaw, () => {
    const dark = tinted(colour, 0.62);
    if (!kit.fine) {
      kit.ball('solid', colour, [0, 0.22, 0], [0.2, 0.24, 0.14]);
      kit.ball('solid', dark, [0, 0.42, 0], [0.19, 0.07, 0.13]);
      return;
    }
    kit.shape(bevelled(0.36, 0.42, 0.21, 0.06), 'solid', colour, [0, 0.21, 0], WHOLE);
    kit.shape(bevelled(0.38, 0.11, 0.25, 0.045), 'solid', dark, [0, 0.43, 0.01], WHOLE);
    kit.shape(bevelled(0.25, 0.2, 0.09, 0.03), 'solid', tinted(colour, 0.85), [0, 0.15, 0.125], WHOLE);
    for (const side of [-1, 1]) {
      kit.shape(bevelled(0.08, 0.24, 0.15, 0.03), 'solid', tinted(colour, 0.85), [side * 0.2, 0.15, 0], WHOLE);
      kit.slab('solid', STRAP, [side * 0.09, 0.33, 0.138], [0.026, 0.2, 0.012]);
      kit.box('solid', GILT, [side * 0.09, 0.27, 0.148], [0.036, 0.026, 0.008]);
      kit.rod('solid', STRAP, [side * 0.11, 0.44, -0.12], [side * 0.14, 0.22, -0.2], 0.016);
      kit.rod('solid', STRAP, [side * 0.14, 0.22, -0.2], [side * 0.12, 0.03, -0.11], 0.016);
    }
    const roll: Point = [0, 0, Math.PI / 2];
    kit.shape(DRUM, 'solid', 0xb9ad93, [0.23, 0.54, 0], [0.075, 0.46, 0.075], roll);
    for (const side of [-1, 1]) {
      kit.shape(DISC, 'solid', 0x8f8570, [side * 0.23, 0.54, 0], [0.075, 0.075, 1], [0, (side * Math.PI) / 2, 0]);
      kit.shape(DRUM, 'solid', STRAP, [side * 0.12 + 0.014, 0.54, 0], [0.08, 0.028, 0.08], roll);
    }
  });
}

const BARREL: Profile = [
  [0.17, 0],
  [0.2, 0.12],
  [0.215, 0.32],
  [0.2, 0.52],
  [0.18, 0.64],
  [0.16, 0.64],
  [0.16, 0.5],
  [0.001, 0.5],
];

function spears(kit: StreetKit, [x, y, z]: Point) {
  const sides = kit.fine ? 16 : 8;
  kit.shape(turned('spear barrel', BARREL, sides), 'solid', OAK, [x, y, z], WHOLE);
  for (const [level, r] of kit.fine
    ? [
        [0.1, 0.2],
        [0.5, 0.206],
      ]
    : [])
    kit.shape(DRUM, 'solid', 0x4a4e57, [x, y + level, z], [r, 0.045, r]);
  for (const [i, [lx, lz]] of [
    [-0.34, -0.12],
    [-0.04, -0.3],
    [0.3, -0.1],
    [0.12, 0.2],
  ].entries()) {
    const [foot, top]: readonly Point[] = [
      [x - lx * 0.16, y + 0.5, z - lz * 0.16],
      [x + lx, y + 1.95 - (i % 2) * 0.16, z + lz],
    ];
    kit.rod('solid', 0x6b4a2c, foot, top, 0.014);
    const lean: Point = [Math.atan2(lz * 1.16, 1.45), 0, -Math.atan2(lx * 1.16, 1.45)];
    kit.shape(
      BULB,
      'solid',
      0xc9d2da,
      [top[0] + lx * 0.08, top[1] + 0.1, top[2] + lz * 0.08],
      [0.045, 0.17, 0.014],
      lean
    );
    if (kit.fine) kit.shape(DRUM, 'solid', CRIMSON, [top[0], top[1] - 0.07, top[2]], [0.021, 0.08, 0.021], lean);
  }
}

export function supplies(kit: StreetKit, [x, y, z]: Point, spread = 1.6, yaw = 0) {
  kit.at(x, y, z, yaw, () => {
    crate(kit, [-0.5 * spread, 0, 0], [0.8, 0.5, 0.6], OLIVE, 0.12);
    crate(kit, [0.38 * spread, 0, -0.22 * spread], [0.74, 0.6, 0.66], OAK, -0.1);
    steelCase(kit, [0.36 * spread, 0.612, -0.22 * spread], 0.28);
    spears(kit, [-0.02 * spread, 0, -0.34 * spread]);
    for (const [i, [px, pz, turn]] of [
      [0.78, 0.36, -0.4],
      [0.16, 0.42, 0.3],
      [-0.42, 0.44, -0.2],
      [-1.0, 0.18, 0.7],
    ].entries())
      rucksack(kit, [px * spread, 0, pz * spread], PACKS[i], turn);
  });
}

const POD: Profile = [
  [0.001, 0],
  [0.09, 0.004],
  [0.13, 0.03],
  [0.15, 0.08],
  [0.152, 0.2],
  [0.158, 0.205],
  [0.158, 0.235],
  [0.152, 0.24],
  [0.148, 0.3],
  [0.12, 0.36],
  [0.07, 0.39],
  [0.045, 0.395],
  [0.045, 0.43],
  [0.001, 0.432],
];

const canopy = (() => {
  const known = new Map<boolean, THREE.BufferGeometry>();
  return (fine: boolean) => {
    const made = known.get(fine);
    if (made) return made;
    const [rows, gores, each] = fine ? [8, 12, 3] : [4, 8, 1];
    const columns = gores * each;
    const fallen = new Sculpt()
      .sheet(rows, columns, (r, c) => {
        const out = 1 - r / (rows - 1);
        const turn = (c / columns) * Math.PI * 2;
        const slack = Math.sin(((c % each) / each) * Math.PI);
        const rim = 1 + 0.12 * Math.sin(turn * 2 + 0.6) + 0.07 * Math.sin(turn * 5 + 1.7) + 0.05 * slack * out;
        const fold = 0.5 + 0.28 * Math.sin(turn * 3 + 0.4) + 0.22 * Math.sin(turn * 4 - out * 5);
        const puff = Math.sin(Math.PI * Math.min(1, out * 1.02) ** 1.4);
        const bright = Math.floor(c / each) % 2 ? 0.95 : 0.66;
        return {
          x: Math.sin(turn) * out * rim,
          y: 0.02 + puff * fold * 0.3 + (1 - out) * 0.06,
          z: Math.cos(turn) * out * rim,
          tone: bright * (0.8 + 0.2 * slack),
        };
      })
      .finish();
    known.set(fine, fallen);
    return fallen;
  };
})();

export function landedGift(kit: StreetKit, [x, y, z]: Point, turn = 0) {
  kit.at(x, y, z, -turn, () => {
    const lean: Point = [0, 0, -0.14];
    kit.shape(turned('sponsor pod', POD, kit.fine ? 18 : 8), 'solid', 0xdfe6ea, [0, 0.012, 0], WHOLE, lean);
    if (kit.fine) {
      kit.shape(RING, 'solid', 0x9aa5ad, [0.075, 0.47, 0], [0.045, 0.045, 0.045]);
      kit.shape(FINE_RING, 'glow', lit(0xff5a3a, 1.5), [0.022, 0.16, 0], [0.15, 0.15, 0.05], [Math.PI / 2, 0.14, 0]);
    }
    const [middle, wide] = [0.98, 0.68];
    kit.shape(canopy(kit.fine), 'solid', 0xe6eaee, [middle, 0, 0], [wide, 1, wide * 0.86]);
    const cords = kit.fine ? 7 : 3;
    for (let i = 0; i < cords; i++) {
      const spread = (i / (cords - 1) - 0.5) * 2.2;
      const rim: Point = [middle - Math.cos(spread) * wide * 0.96, 0.03, Math.sin(spread) * wide * 0.86];
      const slack: Point = [(rim[0] + 0.07) / 2, 0.11, rim[2] * 0.55];
      kit.rod('solid', 0xbfc6cc, [0.07, 0.46, 0], slack, 0.0045);
      kit.rod('solid', 0xbfc6cc, slack, rim, 0.0045);
    }
  });
}
