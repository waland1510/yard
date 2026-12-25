import { entablature, pediment, pilaster, portico } from '../classical-order';
import { block, course } from '../masonry';
import type { UvRect } from '../mesh-batch';
import type { Painter } from '../street-atlas';
import { lit, type StreetKit, tinted } from '../street-kit';

const SIDES = [-1, 1] as const;
const [STONE, TRIM, YELLOW_BRICK, OAK] = [0xe6dcc4, 0xf4ecd8, 0xdcbf90, 0x4a2c1e];
const DRESSING = { stone: STONE, trim: TRIM };
const [FLOOR, NOBLE] = [0.75, 5.1];

export const sash =
  (home: boolean): Painter =>
  (ctx, glow, w, h) => {
    ctx.fillStyle = '#efe6d2';
    ctx.fillRect(0, 0, w, h);
    const [columns, rows] = [3, 5];
    for (let row = 0; row < rows; row++)
      for (let column = 0; column < columns; column++) {
        const pane = [
          w * (0.07 + (column * 0.88) / columns),
          h * (0.04 + (row * 0.93) / rows),
          (w * 0.86) / columns - w * 0.03,
          (h * 0.92) / rows - h * 0.02,
        ] as const;
        const tone = home ? (row < 2 ? '#ffc777' : '#ffdc9c') : '#26334a';
        ctx.fillStyle = tone;
        ctx.fillRect(...pane);
        glow.fillStyle = home ? tone : '#0c1424';
        glow.globalAlpha = home ? 0.8 : 1;
        glow.fillRect(...pane);
      }
  };

export const carvedName: Painter = (ctx, glow, w, h) => {
  ctx.fillStyle = '#eee4cd';
  ctx.fillRect(0, 0, w, h);
  glow.globalAlpha = 0.16;
  glow.fillStyle = '#eee4cd';
  glow.fillRect(0, 0, w, h);
  ctx.fillStyle = '#4a3a28';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `700 ${h * 0.74}px Georgia, serif`;
  ctx.fillText('O S G O O D E   H A L L', w / 2, h * 0.55, w * 0.94);
};

type Windows = readonly [light: UvRect, dark: UvRect];

function tallWindow(kit: StreetKit, picture: UvRect, x: number, y: number, [w, h]: readonly [number, number]) {
  kit.pane(picture, x, y, 0.05, w, h);
  for (const side of SIDES) kit.box('trim', TRIM, [x + side * (w / 2 + 0.09), y - 0.05, 0.08], [0.2, h + 0.1, 0.16]);
  block(kit, 'trim', TRIM, [x, y - 0.24, 0.14], [w + 0.7, 0.2, 0.28]);
  block(kit, 'trim', TRIM, [x, y + h, 0.12], [w + 0.6, 0.3, 0.24]);
}

function doorway(kit: StreetKit, x: number) {
  const [half, spring] = [0.95, 2.6];
  const curve = (r: number) =>
    Array.from({ length: 11 }, (_, i) => {
      const turn = (i / 10) * Math.PI;
      return [Math.cos(turn) * r, Math.sin(turn) * r] as const;
    });
  kit.at(x, FLOOR, 0, 0, () => {
    kit.at(0, spring, 0.03, 0, () => kit.outline('trim', TRIM, curve(half + 0.32)));
    kit.at(0, spring, 0.06, 0, () => kit.outline('glow', lit(0xffce86, 0.95), curve(half)));
    for (const side of SIDES) {
      kit.box('trim', TRIM, [side * (half + 0.16), 0, 0], [0.32, spring, 0.1]);
      kit.box('solid', OAK, [side * half * 0.5, 0, 0.01], [half * 0.97, spring, 0.08]);
      for (const at of [0.3, 1.4]) kit.slab('solid', 0x64402c, [side * half * 0.5, at + 0.45, 0.06], [0.6, 0.86, 0.02]);
      kit.ball('solid', 0xd9a441, [side * 0.1, 1.15, 0.09], [0.05, 0.05, 0.05]);
    }
    for (const turn of [0.6, 1.2, 1.94, 2.54])
      kit.rod('trim', TRIM, [0, spring, 0.08], [Math.cos(turn) * half, spring + Math.sin(turn) * half, 0.08], 0.03);
  });
}

function middle(kit: StreetKit, [light]: Windows, name: UvRect) {
  const [half, out] = [7.6, 3.4];
  kit.box('trim', STONE, [0, 0, -3], [half * 2, 13.4, 6]);
  for (let i = 0; i < 5; i++)
    kit.box(
      'trim',
      tinted(STONE, 0.9),
      [0, 0, out + 0.7 - i * 0.12],
      [9.4 - i * 0.5, FLOOR * (i / 5 + 0.2), 2.4 - i * 0.5]
    );
  kit.at(0, 0, out, 0, () => {
    kit.box('trim', STONE, [0, 0, -out / 2], [half * 2, NOBLE - 0.2, out]);
    for (let y = 1.1; y < NOBLE - 0.6; y += 0.62)
      for (const [from, to] of [
        [-half, -5.3],
        [-2.9, -1.4],
        [1.4, 2.9],
        [5.3, half],
      ])
        kit.box('trim', tinted(STONE, 0.74), [(from + to) / 2, y, 0.005], [to - from, 0.06, 0.01]);
    for (const x of [-4.1, 0, 4.1]) doorway(kit, x);
    course(kit, TRIM, [-half - 0.1, half + 0.1], NOBLE - 0.35, 0.35, 0.22);
  });
  portico(kit, DRESSING, { columns: 6, spacing: 2.62, foot: NOBLE, head: 11.5, out: out - 0.7, r: 0.46, rise: 2.7 });
  kit.pane(name, 0, 11.68, out + 0.28, 9.4, 0.8);
  for (let i = 0; i < 5; i++) tallWindow(kit, light, (i - 2) * 2.62, NOBLE + 0.9, [1.4, 3.9]);
  for (const side of SIDES)
    kit.light({ colour: 0xffc98a, intensity: 0.45, reach: 11 }, [side * 3.9, NOBLE + 0.5, out - 1.6]);
  kit.light({ colour: 0xffc98a, intensity: 0.4, reach: 12 }, [0, 3.6, out + 1.6]);
}

function wing(kit: StreetKit, windows: Windows, from: number, to: number, luck: number) {
  const [mid, wide, high] = [(from + to) / 2, Math.abs(to - from), 10.2];
  const [left, right] = [Math.min(from, to), Math.max(from, to)];
  kit.box('wall', YELLOW_BRICK, [mid, 0, -3], [wide, high, 6]);
  kit.box('trim', STONE, [mid, 0, 0.04], [wide, 1, 0.16]);
  course(kit, TRIM, [left, right], NOBLE - 0.35, 0.35, 0.2);
  entablature(kit, DRESSING, [left, right], high, 1.1);
  kit.box('trim', STONE, [mid, high + 1.1, -0.1], [wide, 0.75, 0.3], TRIM);
  const bays = 4;
  for (let i = 0; i < bays; i++) {
    const x = left + ((i + 0.5) / bays) * wide;
    tallWindow(kit, windows[(i + luck) % 3 ? 1 : 0], x, 1.5, [1.35, 2.7]);
    tallWindow(kit, windows[(i * 2 + luck) % 5 ? 0 : 1], x, NOBLE + 0.9, [1.35, 3.2]);
    if (kit.fine) pediment(kit, 'gable', DRESSING, [x, NOBLE + 4.4, 0.1], [2.1, 0.6, 0.3]);
  }
}

function pavilion(kit: StreetKit, windows: Windows, x: number) {
  const [half, high] = [4.2, 10.9];
  kit.at(x, 0, 1.6, 0, () => {
    kit.box('trim', STONE, [0, 0, -4], [half * 2, high, 8]);
    course(kit, TRIM, [-half, half], NOBLE - 0.35, 0.35, 0.22);
    for (const at of [-3.7, -1.35, 1.35, 3.7]) pilaster(kit, TRIM, at, NOBLE, [0.6, high - NOBLE]);
    entablature(kit, DRESSING, [-half, half], high, 1.2);
    pediment(kit, 'broad', DRESSING, [0, high + 1.15, -0.4], [half * 2 + 1, 2.1, 1.1]);
    for (const [i, at] of [-2.5, 0, 2.5].entries()) {
      tallWindow(kit, windows[i === 1 ? 0 : 1], at, 1.5, [1.3, 2.7]);
      tallWindow(kit, windows[0], at, NOBLE + 0.9, [1.3, 3.4]);
    }
  });
}

/** `z` is the wall behind the columns, not the columns. */
export function osgoodeHall(kit: StreetKit, z: number, windows: Windows, name: UvRect) {
  kit.at(0, 0, z, 0, () => {
    middle(kit, windows, name);
    for (const side of SIDES) {
      wing(kit, windows, side * 7.6, side * 18.8, side > 0 ? 1 : 2);
      pavilion(kit, windows, side * 23);
    }
  });
}
