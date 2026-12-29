import { darker, peg, WHOLE } from './court-kit';
import { CONE, DISC } from './front-shapes';
import { CUP, JAR } from './goods-shapes';
import { bevelled, turned } from './street-furniture';
import { type Point, type StreetKit, tinted } from './street-kit';

export const HATCH = { left: -1.5, right: 0.35, sill: 1.3, head: 2.04 } as const;
export const [FLANK, SKIRT] = [0.945, 0.975];
export const GALLEY = { floor: 0.42, out: 0.24 } as const;

const ROOM = { left: -2.12, right: 0.5, head: 2.27, back: -0.87, front: 0.88 } as const;
const WORKTOP = { y: 1.24, front: -0.42 } as const;
const [STEEL, DARK, WAFER] = [0xb9c0c3, 0x3a4448, 0xc58a44];
const [WALL, PINK, MINT] = [0xf0e8d6, 0xd9808f, 0x8fc4b3];
const FLAVOURS = [0xf4e8d0, 0xe39aac, 0x6e4632, 0xb9d3a0, 0xf0c46a, 0xc85a6a] as const;
const SQUEEZER = [
  [0.036, 0],
  [0.038, 0.008],
  [0.038, 0.14],
  [0.03, 0.155],
  [0.012, 0.165],
  [0.004, 0.21],
  [0.001, 0.21],
] as const;

function lining(kit: StreetKit) {
  const { left, right, head, back, front } = ROOM;
  const { floor } = GALLEY;
  const [wide, deep, high] = [right - left, front - back, head - floor];
  kit.sheet('ware', darker(WALL, 0.8), [left, floor, back], [wide, 0, 0], [0, high, 0], WALL);
  kit.sheet('ware', darker(WALL, 0.7), [left, floor, front], [0, 0, -deep], [0, high, 0], darker(WALL, 0.92));
  kit.sheet('ware', darker(WALL, 0.7), [right, floor, back], [0, 0, deep], [0, high, 0], darker(WALL, 0.92));
  kit.sheet('ware', WALL, [left, head, back], [wide, 0, 0], [0, 0, deep]);
  kit.sheet('ware', 0x6b6f72, [left, floor, front], [wide, 0, 0], [0, 0, -deep]);
  const { left: l, right: r, sill, head: top } = HATCH;
  const mid = (l + r) / 2;
  for (const side of [-1, 1])
    kit.slab(
      'ware',
      darker(WALL, 0.9),
      [mid + side * ((r - l) / 2 + 0.03), (sill + top) / 2, 0.83],
      [0.06, top - sill, 0.13]
    );
  kit.slab('ware', darker(WALL, 0.8), [mid, top + 0.03, 0.83], [r - l + 0.12, 0.06, 0.13]);
}

function tiles(kit: StreetKit) {
  const { left, right, back } = ROOM;
  const across = 20;
  const each = (right - left) / across;
  for (let row = 0; row < 2; row++)
    for (let i = 0; i < across; i++) {
      const at: Point = [left + i * each + 0.004, WORKTOP.y + 0.02 + row * 0.13, back + 0.006];
      kit.sheet('ware', (i + row) % 2 ? 0xfaf5ea : MINT, at, [each - 0.008, 0, 0], [0, 0.122, 0]);
    }
}

function worktops(kit: StreetKit) {
  const { left, right, back } = ROOM;
  const { floor } = GALLEY;
  const { y, front } = WORKTOP;
  const [mid, wide] = [(left + right) / 2, right - left];
  kit.box('ware', 0xe4e0d4, [mid, floor, (back + front) / 2], [wide - 0.02, y - floor - 0.04, front - back]);
  kit.shape(
    bevelled(wide - 0.01, 0.04, front - back + 0.05, 0.01),
    'ware',
    STEEL,
    [mid, y - 0.02, (back + front) / 2 + 0.02],
    WHOLE
  );
  for (let i = 0; i < 5; i++) {
    const x = left + ((i + 0.5) * wide) / 5;
    kit.shape(bevelled(wide / 5 - 0.04, 0.68, 0.03, 0.01), 'ware', PINK, [x, 0.82, front + 0.006], WHOLE);
    peg(kit, 'ware', 0xd5d9db, [x - 0.08, 1.08, front + 0.045], [x + 0.08, 1.08, front + 0.045], 0.009);
  }
  const { left: l, right: r, sill } = HATCH;
  kit.shape(bevelled(r - l + 0.1, 0.045, 0.34, 0.01), 'ware', STEEL, [(l + r) / 2, sill - 0.0225, 0.76], WHOLE);
}

function softServe(kit: StreetKit, x: number) {
  const { y } = WORKTOP;
  const z = -0.62;
  kit.shape(bevelled(0.54, 0.66, 0.4, 0.03), 'ware', STEEL, [x, y + 0.33, z], WHOLE);
  kit.shape(bevelled(0.46, 0.24, 0.05, 0.015), 'ware', 0xe8ecec, [x, y + 0.5, z + 0.205], WHOLE);
  kit.shape(bevelled(0.5, 0.05, 0.2, 0.012), 'ware', DARK, [x, y + 0.03, z + 0.28], WHOLE);
  for (let i = 0; i < 6; i++) kit.box('ware', STEEL, [x - 0.2 + i * 0.08, y + 0.055, z + 0.28], [0.03, 0.006, 0.17]);
  for (const [i, dx] of [-0.15, 0, 0.15].entries()) {
    peg(kit, 'ware', 0xd5d9db, [x + dx, y + 0.4, z + 0.25], [x + dx, y + 0.28, z + 0.25], 0.026);
    peg(kit, 'ware', 0xd5d9db, [x + dx, y + 0.38, z + 0.2], [x + dx, y + 0.38, z + 0.27], 0.03);
    peg(kit, 'ware', DARK, [x + dx, y + 0.4, z + 0.27], [x + dx, y + 0.52, z + 0.33], 0.01);
    kit.ball('ware', FLAVOURS[i], [x + dx, y + 0.535, z + 0.337], [0.026, 0.026, 0.026]);
  }
  for (const dx of [-0.13, 0.13])
    kit.shape(bevelled(0.2, 0.05, 0.24, 0.015), 'ware', 0xe8ecec, [x + dx, y + 0.68, z - 0.03], WHOLE);
}

function icesOnShow(kit: StreetKit, x: number) {
  const { y } = WORKTOP;
  const [wide, deep, z] = [0.86, 0.36, -0.62];
  kit.shape(bevelled(wide, 0.16, deep, 0.015), 'ware', 0xf6f1e6, [x, y + 0.08, z], WHOLE);
  kit.box('ware', PINK, [x, y + 0.04, z + deep / 2], [wide - 0.06, 0.06, 0.012]);
  for (const [i, tone] of FLAVOURS.entries()) {
    const [dx, dz] = [((i % 3) - 1) * 0.27, i < 3 ? 0.085 : -0.085];
    kit.box('ware', STEEL, [x + dx, y + 0.155, z + dz], [0.25, 0.02, 0.155]);
    for (const [lx, size] of [
      [-0.06, 0.062],
      [0.05, 0.068],
    ])
      kit.clump('ware', tone, [x + dx + lx, y + 0.172, z + dz], [size, size * 0.75, size], i + lx * 9);
  }
  const post = 0xcfd6d8;
  for (const side of [-1, 1]) {
    peg(kit, 'ware', post, [x + side * 0.42, y + 0.16, z + 0.16], [x + side * 0.42, y + 0.34, z + 0.08], 0.008);
    peg(kit, 'ware', post, [x + side * 0.42, y + 0.34, z + 0.08], [x + side * 0.42, y + 0.34, z - 0.15], 0.008);
  }
  peg(kit, 'ware', post, [x - 0.42, y + 0.34, z + 0.08], [x + 0.42, y + 0.34, z + 0.08], 0.008);
}

function shelves(kit: StreetKit) {
  const { back } = ROOM;
  const z = back + 0.12;
  for (const [row, y] of [1.72, 2.0].entries()) {
    kit.shape(bevelled(1.72, 0.026, 0.22, 0.008), 'ware', 0xb58c5b, [-0.4, y, z], WHOLE);
    for (const x of [-1.16, -0.4, 0.36]) kit.box('ware', STEEL, [x, y - 0.1, back + 0.05], [0.02, 0.1, 0.1]);
    for (let i = 0; i < 9; i++) {
      const at: Point = [-1.16 + i * 0.19, y + 0.013, z];
      const kind = (i * 2 + row) % 5;
      if (kind < 2) {
        kit.shape(JAR, 'ware', 0xdfe4dc, at, [0.06, 0.2, 0.06]);
        kit.shape(JAR, 'ware', FLAVOURS[(i + row) % 6], at, [0.062, 0.15, 0.062]);
        kit.post('ware', kind ? PINK : MINT, [at[0], at[1] + 0.176, at[2]], 0.052, 0.026);
      } else if (kind === 2) {
        for (let k = 0; k < 3; k++)
          kit.shape(
            CONE,
            'ware',
            tinted(WAFER, 1 - k * 0.08),
            [at[0], at[1] + 0.2 + k * 0.035, z],
            [0.05, 0.2, 0.05],
            [Math.PI, 0, 0]
          );
      } else if (kind === 3) {
        for (let k = 0; k < 2; k++)
          kit.box('ware', k ? 0xf2d9a8 : 0xe8b9a4, [at[0], at[1] + k * 0.09, z], [0.16, 0.085, 0.17]);
        kit.shape(DISC, 'ware', PINK, [at[0], at[1] + 0.045, z + 0.0865], [0.03, 0.03, 1]);
      } else
        for (let k = 0; k < 5; k++) kit.shape(CUP, 'ware', 0xf6f1e6, [at[0], at[1] + k * 0.022, z], [0.05, 0.08, 0.05]);
    }
  }
}

function sauces(kit: StreetKit, x: number) {
  for (const [i, tone] of [0xc3364a, 0x6e4632, 0xe8a83a].entries())
    kit.shape(turned('sauce bottle', SQUEEZER, 12), 'ware', tone, [x + i * 0.1, WORKTOP.y, -0.56], WHOLE);
  const tap = x + 0.3;
  peg(kit, 'ware', 0xd5d9db, [tap, WORKTOP.y, -0.8], [tap, WORKTOP.y + 0.26, -0.8], 0.012);
  peg(kit, 'ware', 0xd5d9db, [tap, WORKTOP.y + 0.255, -0.8], [tap, WORKTOP.y + 0.235, -0.64], 0.012);
  kit.sheet('ware', 0x5a6266, [tap - 0.13, WORKTOP.y + 0.002, -0.5], [0.26, 0, 0], [0, 0, -0.26]);
}

export function vanGalley(kit: StreetKit) {
  lining(kit);
  tiles(kit);
  worktops(kit);
  softServe(kit, -1.3);
  icesOnShow(kit, -0.52);
  sauces(kit, 0.04);
  shelves(kit);
  const middle = (HATCH.left + HATCH.right) / 2;
  kit.box('ware', 0xd5d9db, [middle, ROOM.head - 0.035, 0.1], [1.4, 0.03, 0.12]);
  kit.box('glow', 0xfff3d6, [middle, ROOM.head - 0.06, 0.1], [1.3, 0.028, 0.06]);
}
