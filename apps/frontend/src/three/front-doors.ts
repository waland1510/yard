import { glazed } from './carved-front';
import { bushInStreet } from './foliage';
import { beam, type Hole, ledge, reveal } from './front-shapes';
import { bevelled, turned } from './street-furniture';
import { type Point, type Shade, type StreetKit, shade } from './street-kit';

const WHOLE: Point = [1, 1, 1];
const BRASS = 0xb58a3c;
const LEAF = 2.05;
const RISE = 0.34;

export function panels(
  kit: StreetKit,
  paint: Shade,
  [x, y, z]: Point,
  [w, h]: readonly [number, number],
  across: number,
  rows: readonly number[]
) {
  const total = rows.reduce((sum, row) => sum + row, 0);
  const deep = shade(paint).clone().multiplyScalar(0.62);
  const [gap, each] = [0.055, w / across];
  let foot = y;
  for (const row of rows) {
    const tall = (h * row) / total;
    for (let i = 0; i < across; i++) {
      const middle = x + (i + 0.5 - across / 2) * each;
      const [wide, high] = [each - gap * 1.5, tall - gap * 1.5];
      kit.sheet('trim', deep, [middle - wide / 2, foot + gap * 0.75, z + 0.002], [wide, 0, 0], [0, high, 0]);
      kit.shape(
        bevelled(1, 1, 0.024, 0.01),
        'trim',
        paint,
        [middle, foot + tall / 2, z + 0.004],
        [wide - 0.045, high - 0.045, 1]
      );
    }
    foot += tall;
  }
}

interface Doorway {
  width?: number;
  paint: Shade;
  trim: Shade;
  fan: number;
  light?: number;
  hood?: 'flat' | 'brackets';
}

export const doorHole = (x: number, { width = 0.98, fan }: Doorway) => ({
  x,
  y: 0,
  w: width,
  h: RISE + LEAF + (fan + 0.07),
});

/** Expects the wall to be pierced already, with the hole that `doorHole` gives. */
export function doorway(kit: StreetKit, x: number, door: Doorway) {
  const { width = 0.98, paint, trim, fan, light = 0, hood = 'brackets' } = door;
  const hole = doorHole(x, door);
  const back = 0.24;
  reveal(kit, hole, back, trim);
  kit.at(x, RISE, 0, 0, () => {
    kit.sheet('trim', shade(paint).clone().multiplyScalar(0.9), [-width / 2, 0, -back], [width, 0, 0], [0, LEAF, 0]);
    panels(kit, paint, [0, 0.12, -back], [width - 0.16, LEAF - 0.2], 2, [0.5, 1.05, 0.34]);
    for (const side of [-1, 1]) {
      const at = (side * width) / 2;
      beam(kit, 'trim', trim, [Math.min(at, at - side * 0.055), 0, Math.max(at, at - side * 0.055), LEAF], -back, 0.05);
    }
    beam(kit, 'trim', trim, [-width / 2, LEAF, width / 2, LEAF + 0.07], -back, 0.07);
    glazed(
      kit,
      { x: 0, y: LEAF + 0.07, w: width, h: fan },
      { kind: 'home', room: [1.8, 3, 4, LEAF + 0.07], panes: [3, 1], light, drapes: 0 },
      { back: back - 0.01, frame: trim, near: true, luck: 0.31 }
    );
    kit.shape(bevelled(0.24, 0.05, 0.02, 0.006), 'iron', BRASS, [0, 0.98, -back + 0.02], WHOLE);
    kit.sheet('iron', 0x14110d, [-0.095, 0.968, -back + 0.0312], [0.19, 0, 0], [0, 0.022, 0]);
    kit.ball('iron', BRASS, [width * 0.36, 1.02, -back + 0.055], [0.034, 0.034, 0.034]);
    kit.rod('iron', BRASS, [width * 0.36, 1.02, -back], [width * 0.36, 1.02, -back + 0.05], 0.014);
    kit.shape(bevelled(0.05, 0.11, 0.03, 0.012), 'iron', BRASS, [0, 1.5, -back + 0.022], WHOLE);
    kit.shape(bevelled(0.13, 0.075, 0.012, 0.004), 'iron', BRASS, [0, 1.74, -back + 0.02], WHOLE);
  });
  const top = hole.h;
  for (const side of [-1, 1]) {
    const at = x + side * (width / 2 + 0.1);
    beam(kit, 'trim', trim, [at - 0.1, 0.16, at + 0.1, top + 0.1], 0, 0.06);
    beam(kit, 'trim', trim, [at - 0.125, 0, at + 0.125, 0.3], 0, 0.09);
    beam(kit, 'trim', trim, [at - 0.125, top - 0.02, at + 0.125, top + 0.1], 0, 0.09);
    if (hood === 'brackets')
      kit.shape(bevelled(0.12, 0.3, 0.26, 0.02), 'trim', trim, [at, top + 0.2, 0.13], WHOLE, [0.24, 0, 0]);
  }
  ledge(kit, trim, [x, top + 0.1, 0], [width + 0.42, 0.24, 0.07]);
  const out = hood === 'brackets' ? 0.42 : 0.22;
  ledge(kit, trim, [x, top + 0.34, 0], [width + 0.62, 0.06, out - 0.06]);
  ledge(kit, trim, [x, top + 0.4, 0], [width + 0.72, 0.07, out]);
  const stone = 0xbdb5a5;
  kit.shape(bevelled(1, 1, 1, 0.014), 'trim', stone, [x, RISE * 0.25, 0.32], [width + 0.66, RISE * 0.5, 0.68]);
  kit.shape(bevelled(1, 1, 1, 0.014), 'trim', stone, [x, RISE * 0.5, 0.15], [width + 0.34, RISE, 0.34]);
}

export function surround(kit: StreetKit, { x, y, w, h }: Hole, trim: Shade) {
  for (const side of [-1, 1]) {
    const at = x + side * (w / 2 + 0.075);
    beam(kit, 'trim', trim, [at - 0.075, y - 0.02, at + 0.075, y + h + 0.02], 0, 0.05);
  }
}

interface Casement {
  panes: readonly [across: number, up: number];
  trim: Shade;
  frame: Shade;
  light: number;
  luck: number;
}

export function frontWindow(kit: StreetKit, hole: Hole, { panes, trim, frame, light, luck }: Casement) {
  const { x, y, w, h } = hole;
  reveal(kit, hole, 0.2, trim);
  glazed(
    kit,
    hole,
    { kind: 'home', room: [Math.max(3, w + 1.2), 3.2, 3.6, y], panes, light, drapes: 1 },
    { back: 0.2, frame, near: true, luck }
  );
  surround(kit, hole, trim);
  ledge(kit, trim, [x, y - 0.11, 0], [w + 0.34, 0.11, 0.16]);
  ledge(kit, trim, [x, y + h, 0], [w + 0.34, 0.2, 0.07]);
  ledge(kit, trim, [x, y + h + 0.2, 0], [w + 0.44, 0.07, 0.17]);
}

const POT = [
  [0.105, 0],
  [0.15, 0.25],
  [0.172, 0.255],
  [0.172, 0.3],
  [0.15, 0.302],
  [0.14, 0.27],
  [0.001, 0.268],
] as const;

interface Potted {
  size?: number;
  green: readonly number[];
  blooms?: readonly number[];
  clay?: Shade;
}

export function pottedPlant(kit: StreetKit, [x, y, z]: Point, { size = 1, green, blooms, clay = 0xa9603f }: Potted) {
  const rng = kit.extra;
  kit.shape(turned('clay pot', POT, 12), 'solid', clay, [x, y, z], [size, size, size]);
  const middle: Point = [x, y + size * 0.44, z];
  bushInStreet(
    kit,
    rng,
    { size: [size * 0.2, size * 0.2, size * 0.2], colours: green, cards: 34, leaf: size * 0.19 },
    middle
  );
  if (!blooms) return;
  for (let i = 0; i < 4; i++) {
    const angle = i * 1.7 + rng() * 0.8;
    bushInStreet(
      kit,
      rng,
      {
        size: [size * 0.07, size * 0.055, size * 0.07],
        colours: blooms,
        spray: 'blossom',
        cards: 6,
        leaf: size * 0.11,
      },
      [x + Math.cos(angle) * size * 0.13, middle[1] + size * (0.1 + rng() * 0.09), z + Math.sin(angle) * size * 0.13]
    );
  }
}
