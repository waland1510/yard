import type { UvRect } from './mesh-batch';
import { BANK } from './mile-end-canal';
import { bevelled, turned } from './street-furniture';
import { type Point, type StreetKit, tinted, wallUv } from './street-kit';

export const CHAMBER = 2.6;
export const LOCK_HEAD = -29.4;
export const QUAY = 0.6;
const HINGE = -31;
const MITRE = 1.3;
const WHOLE: Point = [1, 1, 1];
const TIMBER = 0x4b4238;
const TARRED = 0x1d1c1b;
const IRON = 0x202226;
const LIMESTONE = 0xa79f90;

const BOLLARD = [
  [0.13, 0],
  [0.1, 0.05],
  [0.085, 0.3],
  [0.14, 0.36],
  [0.14, 0.41],
  [0.07, 0.45],
  [0.001, 0.46],
] as const;

export function mooring(kit: StreetKit, x: number, z: number) {
  kit.shape(turned('mooring post', BOLLARD, 10), 'iron', IRON, [x, QUAY, z], WHOLE);
}

export function copings(kit: StreetKit, length: number, [width, height]: readonly [number, number]) {
  const rng = kit.extra;
  const count = Math.max(1, Math.round(length / 1.15));
  const each = length / count;
  for (let i = 0; i < count; i++) {
    const at: Point = [(i + 0.5) * each - length / 2, height / 2 + (rng() - 0.5) * 0.012, (rng() - 0.5) * 0.02];
    kit.shape(bevelled(1, 1, 1, 0.02), 'trim', tinted(LIMESTONE, 0.8 + rng() * 0.3), at, [each - 0.018, height, width]);
  }
}

function gate(kit: StreetKit, length: number, towpath: number) {
  const rng = kit.extra;
  const [foot, top] = [-0.4, 1.3];
  for (const [x, w] of [
    [0, 0.32],
    [length - 0.12, 0.26],
  ])
    kit.slab('trim', TIMBER, [x, (foot + top) / 2 + 0.05, 0], [w, top - foot + 0.1, 0.32]);
  for (const y of [0.02, 0.5, 0.94, top - 0.02]) {
    kit.slab('trim', tinted(TIMBER, 0.85 + rng() * 0.3), [length / 2, y, 0], [length - 0.2, 0.2, 0.28]);
    for (const z of [-0.15, 0.15]) {
      kit.slab('iron', IRON, [0.52, y, z], [1.1, 0.08, 0.02]);
      kit.slab('iron', IRON, [length - 0.4, y, z], [0.6, 0.08, 0.02]);
    }
  }
  const boards = Math.round(length / 0.22);
  for (let i = 0; i < boards; i++) {
    const damp = tinted(0x51483b, 0.62 + rng() * 0.42);
    kit.slab('solid', damp, [((i + 0.5) / boards) * length, 0.46, 0], [length / boards - 0.012, 1.7, 0.1]);
  }
  const tail = -5.1;
  kit.shape(bevelled(1, 1, 1, 0.03), 'trim', TARRED, [(length + tail) / 2, top + 0.26, 0], [length - tail, 0.34, 0.32]);
  kit.shape(bevelled(1, 1, 1, 0.03), 'trim', 0xd9d4c6, [tail + 0.24, top + 0.26, 0], [0.62, 0.36, 0.34]);
  kit.slab('trim', 0x6d6250, [length / 2, top + 0.02, towpath * 0.34], [length - 0.1, 0.05, 0.42]);
  for (const x of [0.2, length / 2, length - 0.25])
    kit.rod('iron', 0xc9c4b6, [x, top, towpath * 0.54], [x, top + 0.95, towpath * 0.54], 0.02);
  for (const y of [0.52, 0.95])
    kit.rod('iron', 0xc9c4b6, [0.2, top + y, towpath * 0.54], [length - 0.25, top + y, towpath * 0.54], 0.018);
  const x = length * 0.56;
  kit.slab('iron', IRON, [x, top + 0.62, 0], [0.24, 0.38, 0.22]);
  kit.slab('iron', 0x4a4c50, [x, top + 0.75, -towpath * 0.15], [0.055, 1.25, 0.04]);
  kit.shape(
    turned(
      'paddle wheel',
      [
        [0.001, -0.02],
        [0.13, -0.02],
        [0.13, 0.02],
        [0.001, 0.02],
      ],
      14
    ),
    'iron',
    0x3a3c40,
    [x, top + 0.66, -towpath * 0.13],
    WHOLE,
    [Math.PI / 2, 0, 0]
  );
  kit.post('iron', IRON, [0, top + 0.38, 0], 0.09, 0.14);
}

export function lock(kit: StreetKit, brick: number, name: UvRect) {
  const [deep, wide] = [13, BANK - CHAMBER];
  for (const side of [-1, 1]) {
    const middle = side * (CHAMBER + wide / 2);
    kit.box('wall', brick, [middle, -0.3, LOCK_HEAD - deep / 2], [wide, QUAY + 0.2, deep]);
    kit.sheet(
      'wall',
      0x5d5a50,
      [middle - wide / 2, -0.1, LOCK_HEAD + 0.012],
      [wide, 0, 0],
      [0, 0.34, 0],
      brick,
      wallUv(0, 0, wide, 0.33)
    );
    kit.at(middle, QUAY - 0.12, LOCK_HEAD - 0.3, 0, () => copings(kit, wide, [0.66, 0.14]));
    kit.at(side * (CHAMBER + 0.28), QUAY - 0.12, LOCK_HEAD - 0.63 - 5.8, Math.PI / 2, () =>
      copings(kit, 11.6, [0.62, 0.14])
    );
    const rng = kit.extra;
    for (let row = 0; row < 14; row++) {
      for (let i = 0; i < 4; i++) {
        const x = side * (CHAMBER + 0.6) + side * (i + 0.5) * 0.78;
        kit.slab(
          'trim',
          tinted(0x857c70, 0.72 + rng() * 0.36),
          [x, QUAY - 0.06, LOCK_HEAD - 0.9 - row * 0.6],
          [0.765, 0.1, 0.585]
        );
      }
    }
    mooring(kit, side * (CHAMBER + 0.9), LOCK_HEAD - 0.5);
    mooring(kit, side * (CHAMBER + 0.75), LOCK_HEAD - 4.4);
    const length = Math.hypot(CHAMBER, MITRE) - 0.02;
    kit.at(side * CHAMBER, 0, HINGE, Math.atan2(MITRE, -side * CHAMBER), () => gate(kit, length, side < 0 ? 1 : -1));
  }
  kit.at(-CHAMBER - 2.6, QUAY, LOCK_HEAD - 0.35, 0.22, () => {
    for (const x of [-0.72, 0.72]) kit.rod('iron', IRON, [x, 0, 0], [x, 1.02, 0], 0.03);
    kit.slab('trim', 0x141518, [0, 0.82, 0], [1.72, 0.36, 0.04]);
    kit.pane(name, 0, 0.66, 0.024, 1.66, 0.31);
  });
}
