import * as THREE from 'three';
import type { BakerArt } from './baker-art';
import { DISC, FINE_RING } from './front-shapes';
import { INDOORS } from './set-kit';
import { lit, type Point, type StreetKit } from './street-kit';

type Plan = readonly [towardsSquare: number, inwards: number];
type Side = -1 | 1;

const tone = (r: number, g: number, b: number) => new THREE.Color(r, g, b).multiplyScalar(0.55);

const [CREAM, SHADE] = [tone(0.72, 0.54, 0.32), tone(0.4, 0.28, 0.16)];
const [GREEN, DARK] = [tone(0.06, 0.17, 0.13), tone(0.03, 0.08, 0.06)];
const [BRASS, GILT] = [tone(0.62, 0.38, 0.13), tone(1, 0.66, 0.26)];
const [WOOD, BLACKENED] = [tone(0.34, 0.17, 0.08), tone(0.13, 0.06, 0.03)];
const [STONE, WORN] = [tone(0.62, 0.52, 0.38), tone(0.36, 0.28, 0.19)];
const BLACK = tone(0.03, 0.022, 0.02);

const [FLOOR, TOP, RAIL] = [0.15, 3.4, 1.32];
const DOOR = -0.4;
const ROOM: readonly Plan[] = [
  [-1.28, DOOR],
  [-1.28, -0.44],
  [1.2, -2.92],
  [1.45, -2.92],
  [1.45, DOOR],
];
const [OUTER, , , , INNER] = ROOM;
const STAIRS = { from: 0.52, to: 1.72, head: 2.2, steps: 5, rise: 0.17, going: 0.25 } as const;

function facing(kit: StreetKit, side: Side, from: Plan, to: Plan, draw: (long: number) => void) {
  const [a, b] = side < 0 ? [from, to] : [to, from];
  const [ax, bx] = [-side * a[0], -side * b[0]];
  const [dx, dz] = [bx - ax, b[1] - a[1]];
  kit.at((ax + bx) / 2, 0, (a[1] + b[1]) / 2, Math.atan2(-dz, dx), () => draw(Math.hypot(dx, dz)));
}

function relief(kit: StreetKit, colour: THREE.Color, at: Point, size: Point, lift = 1.5) {
  kit.box(INDOORS, colour, at, size, colour.clone().multiplyScalar(lift));
}

function plaster(kit: StreetKit, [l, r]: readonly [number, number], foot = RAIL) {
  const w = r - l;
  kit.sheet(INDOORS, CREAM, [l, foot, 0], [w, 0, 0], [0, TOP - foot, 0], tone(0.5, 0.35, 0.2));
  relief(kit, SHADE, [(l + r) / 2, TOP - 0.16, 0.05], [w, 0.16, 0.1]);
  relief(kit, tone(0.5, 0.36, 0.2), [(l + r) / 2, TOP - 0.24, 0.025], [w, 0.06, 0.05]);
}

function tiling(kit: StreetKit, [l, r]: readonly [number, number]) {
  const w = r - l;
  kit.sheet(INDOORS, DARK, [l, FLOOR, 0], [w, 0, 0], [0, RAIL - FLOOR, 0], GREEN);
  const [rows, long] = [6, 0.3];
  const tall = (RAIL - FLOOR - 0.14) / rows;
  for (let row = 0; row < rows; row++) {
    const y = FLOOR + 0.14 + row * tall;
    const [low, high] = [0.62 + row * 0.1, 0.72 + row * 0.1].map((by) => GREEN.clone().multiplyScalar(by * 1.25));
    for (let x = l - (row % 2) * long * 0.5; x < r - 0.01; x += long) {
      const [from, to] = [Math.max(l, x) + 0.006, Math.min(r, x + long) - 0.006];
      if (to - from < 0.02) continue;
      kit.sheet(INDOORS, low, [from, y + 0.006, 0.004], [to - from, 0, 0], [0, tall - 0.012, 0], high);
    }
  }
  relief(kit, BLACKENED, [(l + r) / 2, FLOOR, 0.02], [w, 0.14, 0.04]);
  relief(kit, BRASS, [(l + r) / 2, RAIL - 0.03, 0.025], [w, 0.06, 0.05]);
}

function clad(kit: StreetKit, span: readonly [number, number]) {
  tiling(kit, span);
  plaster(kit, span);
}

function framed(kit: StreetKit, [x, y]: readonly [number, number], [w, h]: readonly [number, number], bar = 0.07) {
  for (const side of [-1, 1]) {
    relief(kit, WOOD, [x + (side * (w + bar)) / 2, y - bar, 0.03], [bar, h + bar * 2, 0.06]);
    relief(kit, WOOD, [x, side < 0 ? y - bar : y + h, 0.03], [w, bar, 0.06]);
  }
}

function bench(kit: StreetKit, x: number, wide: number) {
  for (const end of [-1, 1]) {
    relief(kit, BLACKENED, [x + end * (wide / 2 - 0.06), FLOOR, 0.22], [0.05, 0.42, 0.34]);
    relief(kit, BLACKENED, [x + end * (wide / 2 - 0.06), FLOOR + 0.42, 0.07], [0.05, 0.46, 0.04]);
  }
  for (let i = 0; i < 4; i++) relief(kit, WOOD, [x, FLOOR + 0.42, 0.1 + i * 0.092], [wide, 0.03, 0.078], 1.9);
  for (let i = 0; i < 3; i++) relief(kit, WOOD, [x, FLOOR + 0.56 + i * 0.12, 0.1], [wide, 0.09, 0.025], 1.9);
}

function ticketWindow(kit: StreetKit, art: BakerArt, x: number) {
  const [w, sill, high] = [0.92, 1.12, 1];
  const [l, head] = [x - w / 2, sill + high];
  kit.sheet(INDOORS, tone(0.9, 0.56, 0.24), [l, sill, 0.012], [w, 0, 0], [0, high, 0], lit(0xffcf8e, 1.1));
  for (let row = 0; row < 4; row++) {
    const y = sill + 0.32 + row * 0.16;
    relief(kit, WOOD, [x, y - 0.02, 0.02], [w - 0.1, 0.02, 0.02]);
    for (let i = 0; i < 9; i++) {
      const paper = [tone(1, 0.82, 0.55), tone(0.5, 0.62, 0.42), tone(0.86, 0.42, 0.34)][(i * 2 + row) % 3];
      kit.sheet(INDOORS, paper, [l + 0.08 + i * 0.087, y, 0.016], [0.058, 0, 0], [0, 0.1, 0]);
    }
  }
  for (const end of [-1, 1]) relief(kit, WOOD, [x + end * (w / 2 + 0.06), sill - 0.1, 0.05], [0.12, high + 0.14, 0.1]);
  relief(kit, WOOD, [x, head, 0.05], [w + 0.24, 0.26, 0.1]);
  relief(kit, BRASS, [x, head + 0.26, 0.07], [w + 0.34, 0.05, 0.14]);
  kit.pane(art.tickets, x, head + 0.015, 0.104, 0.88, 0.228);
  relief(kit, WOOD, [x, sill - 0.05, 0.14], [w + 0.3, 0.05, 0.28], 2);
  kit.sheet(INDOORS, BLACK, [x - 0.14, sill + 0.002, 0.02], [0.28, 0, 0], [0, 0, -0.001]);
  for (let i = 0; i <= 10; i++) {
    const bar = l + (i * w) / 10;
    const from = Math.abs(bar - x) < 0.15 ? sill + 0.2 : sill;
    kit.rod(INDOORS, i % 2 ? BRASS : GILT, [bar, from, 0.075], [bar, head, 0.075], 0.008);
  }
  for (const y of [sill + 0.2, head - 0.12]) kit.rod(INDOORS, GILT, [l, y, 0.075], [l + w, y, 0.075], 0.009);
}

function stairs(kit: StreetKit, art: BakerArt, [l, r]: readonly [number, number]) {
  const { head, steps, rise, going } = STAIRS;
  const [w, mid, deep] = [r - l, (l + r) / 2, steps * going];
  const above = FLOOR + steps * rise;
  for (let i = 0; i < steps; i++) {
    const [y, z] = [FLOOR + (i + 1) * rise, -i * going];
    const light = 0.75 + i * 0.16;
    kit.sheet(INDOORS, WORN.clone().multiplyScalar(light * 0.62), [l, y - rise, z], [w, 0, 0], [0, rise, 0]);
    kit.sheet(INDOORS, STONE.clone().multiplyScalar(light), [l, y, z], [w, 0, 0], [0, 0, -going]);
    kit.box(INDOORS, BRASS, [mid, y - 0.018, z - 0.004], [w, 0.022, 0.022], GILT);
  }
  const [low, high] = [tone(0.3, 0.21, 0.12), tone(0.7, 0.52, 0.31)];
  kit.sheet(INDOORS, low, [l, FLOOR, 0], [0, 0, -deep], [0, 3, 0], high);
  kit.sheet(INDOORS, low, [r, FLOOR, -deep], [0, 0, deep], [0, 3, 0], high);
  kit.sheet(INDOORS, tone(0.44, 0.32, 0.18), [l, above, -deep], [w, 0, 0], [0, 3.15 - above, 0], tone(0.95, 0.7, 0.4));
  kit.sheet(INDOORS, SHADE, [l, 3.15, -deep], [w, 0, 0], [0, head - 3.15, deep], tone(0.24, 0.17, 0.1));
  for (const x of [l + 0.05, r - 0.05])
    kit.rod(INDOORS, GILT, [x, FLOOR + rise + 0.75, 0], [x, above + 0.75, 0.05 - deep], 0.018);
  for (const end of [-1, 1]) relief(kit, WOOD, [mid + end * (w / 2 + 0.05), FLOOR, 0.03], [0.1, head - FLOOR, 0.07]);
  relief(kit, WOOD, [mid, head, 0.03], [w + 0.2, 0.36, 0.08]);
  relief(kit, BRASS, [mid, head + 0.36, 0.05], [w + 0.3, 0.05, 0.12]);
  kit.pane(art.trains, mid, head + 0.08, 0.072, w - 0.06, 0.2);
}

function floorAndCeiling(kit: StreetKit, side: Side) {
  const plan = ROOM.map(([u, z]) => [-side * u, z] as const);
  const [floor, roof] = side < 0 ? [[...plan].reverse(), plan] : [plan, [...plan].reverse()];
  kit.ground(
    INDOORS,
    tone(0.3, 0.2, 0.12),
    floor.map(([x, z]) => [x, FLOOR, z] as const)
  );
  kit.ground(
    INDOORS,
    tone(0.5, 0.36, 0.2),
    roof.map(([x, z]) => [x, TOP, z] as const)
  );
  const each = 0.32;
  const inside = (u: number, z: number) => u >= OUTER[0] && u <= INNER[0] && z <= DOOR && z >= -u - 1.72 && z >= -2.92;
  for (let i = 0; i < 9; i++)
    for (let k = 0; k < 8; k++) {
      const [u0, z0] = [OUTER[0] + i * each, DOOR - k * each];
      const [u1, z1] = [Math.min(u0 + each, INNER[0]), Math.max(z0 - each, -2.92)];
      if ((i + k) % 2 || u1 - u0 < 0.05 || !inside(u0, z1)) continue;
      const [x0, x1] = [-side * u0, -side * u1].sort((a, b) => a - b);
      const near = 1 - 0.07 * k;
      kit.sheet(
        INDOORS,
        tone(0.66 * near, 0.5 * near, 0.31 * near),
        [x0, FLOOR + 0.004, z0],
        [x1 - x0, 0, 0],
        [0, 0, z1 - z0]
      );
    }
}

function lamp(kit: StreetKit, x: number, z: number) {
  const y = 2.82;
  kit.rod(INDOORS, BLACK, [x, y + 0.15, z], [x, TOP, z], 0.014);
  for (const [r, at] of [
    [0.09, TOP - 0.01],
    [0.075, y + 0.14],
  ])
    kit.shape(DISC, INDOORS, BRASS, [x, at, z], [r, r, 1], [Math.PI / 2, 0, 0]);
  kit.shape(FINE_RING, INDOORS, GILT, [x, y + 0.1, z], [0.1, 0.1, 0.16], [Math.PI / 2, 0, 0]);
  kit.ball(INDOORS, lit(0xffd9a0, 3.2), [x, y, z], [0.14, 0.145, 0.14]);
}

export function bookingHall(kit: StreetKit, art: BakerArt, side: Side, { w, spring }: { w: number; spring: number }) {
  floorAndCeiling(kit, side);
  const [outer, near, far, corner, inner] = ROOM;
  facing(kit, side, outer, near, (long) => clad(kit, [-long / 2, long / 2]));
  facing(kit, side, near, far, (long) => {
    clad(kit, [-long / 2, long / 2]);
    const along = (share: number) => -side * (share - 0.5) * long;
    kit.pane(art.chart, along(0.3), 1.62, 0.02, 0.94, 0.68);
    framed(kit, [along(0.3), 1.62], [0.94, 0.68]);
    bench(kit, along(0.3), 1.2);
    ticketWindow(kit, art, along(0.72));
  });
  facing(kit, side, far, corner, (long) => clad(kit, [-long / 2, long / 2]));
  facing(kit, side, corner, inner, (long) => {
    const [from, to] = [STAIRS.from, STAIRS.to].map((deep) => -side * (deep - long / 2));
    const [l, r] = [Math.min(from, to), Math.max(from, to)];
    clad(kit, [-long / 2, l]);
    clad(kit, [r, long / 2]);
    plaster(kit, [l, r], STAIRS.head);
    stairs(kit, art, [l, r]);
  });
  facing(kit, side, inner, outer, (long) => {
    const middle = (-side * (inner[0] + outer[0])) / 2;
    const [l, r] = [middle - w / 2, middle + w / 2];
    clad(kit, [-long / 2, l]);
    clad(kit, [r, long / 2]);
    const steps = 10;
    const arc = Array.from({ length: steps + 1 }, (_, i) => {
      const angle = Math.PI * (1 - i / steps);
      return [middle + (Math.cos(angle) * w) / 2, spring + (Math.sin(angle) * w) / 2] as const;
    });
    for (let i = 1; i < arc.length; i++) {
      const [from, to] = [arc[i - 1], arc[i]];
      kit.outline(INDOORS, CREAM, [from, to, [to[0], TOP], [from[0], TOP]]);
    }
  });
  lamp(kit, -side * 0.35, -1.15);
}
