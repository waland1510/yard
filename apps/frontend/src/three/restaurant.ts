import * as THREE from 'three';
import type { ChinatownArt } from './chinatown-art';
import { PAINTED } from './chinatown-windows';
import { diningRoom } from './dining-room';
import { DISC, ledge } from './front-shapes';
import type { Lamplight } from './hall-light';
import type { UvRect } from './mesh-batch';
import { paperLantern } from './paper-lanterns';
import { INDOORS, type SetKit } from './set-kit';
import { frameOf } from './station-indoors';
import { lit, type Shade, type StreetKit, shade, tinted } from './street-kit';

export type Table = 'roast' | 'tables' | 'shelves';

export interface Row {
  set: SetKit;
  dry: SetKit;
  lamplight: Lamplight;
  art: ChinatownArt;
}

export interface Eatery {
  width: number;
  sign: UvRect;
  lacquer: Shade;
  serves: Table;
  door: -1 | 1;
  menu: UvRect;
  tube: number;
}

const GILT = 0xb98a3a;
const STEEL = 0x9aa0a2;
const STONE = 0x8b8178;
const TILE = 0x1c5a4c;
const ROLL_END = new THREE.CircleGeometry(1, 6);
export const SHOP = 4.1;

function roastWindow(set: SetKit, x: number, w: number) {
  const { kit, glaze } = set;
  const [back, foot, top] = [-1.25, 0.7, 2.92];
  const [low, high] = [lit(0xd9954c, 0.26), lit(0xffc27c, 0.6)];
  kit.sheet(INDOORS, low, [x - w / 2, foot, back], [w, 0, 0], [0, top - foot, 0], high);
  for (let i = 1; i * 0.3 < w; i++) {
    kit.sheet(INDOORS, lit(0x9a6a3a, 0.5), [x - w / 2 + i * 0.3, foot, back + 0.01], [0.012, 0, 0], [0, top - foot, 0]);
  }
  for (const side of [-1, 1]) {
    const run = side < 0 ? back : -back;
    kit.sheet(INDOORS, low, [x + (side * w) / 2, foot, side < 0 ? 0 : back], [0, 0, run], [0, top - foot, 0], high);
  }
  kit.sheet(INDOORS, high, [x - w / 2, top, back], [w, 0, 0], [0, 0, -back]);
  kit.box('iron', STEEL, [x, foot, -0.45], [w, 0.16, 0.7]);
  const rail = 2.62;
  kit.rod('iron', STEEL, [x - w / 2, rail, -0.42], [x + w / 2, rail, -0.42], 0.018);
  const count = Math.floor(w / 0.31);
  for (let i = 0; i < count; i++) {
    const at = x - w / 2 + 0.2 + i * ((w - 0.4) / (count - 1));
    const kind = Math.floor(kit.extra() * 4);
    const swing = kit.extra() * 0.03;
    kit.rod('iron', STEEL, [at, rail - 0.16, -0.42], [at, rail + 0.03, -0.42], 0.008);
    if (kind === 3) {
      for (const dx of [-0.05, 0.05]) {
        kit.slab('solid', 0x8a1c14, [at + dx, rail - 0.43, -0.4], [0.055, 0.5, 0.05], [0, 0, swing * 2]);
      }
      continue;
    }
    const skin = [0x9a3d14, 0x7c2a10, 0xb5702c][kind];
    kit.rod('solid', skin, [at, rail - 0.36, -0.42], [at, rail - 0.12, -0.42], 0.03);
    kit.ball('solid', skin, [at, rail - 0.55, -0.41 + swing], [0.105, 0.21, 0.1]);
    for (const dx of [-0.07, 0.07])
      kit.rod('solid', skin, [at + dx, rail - 0.86, -0.4], [at + dx * 0.6, rail - 0.68, -0.4], 0.024);
  }
  for (let i = 0; i < 3; i++) {
    const at = x + (i - 1) * w * 0.31;
    kit.shape(DISC, INDOORS, lit(0xffb35a, 3.4), [at, top - 0.05, -0.62], [0.14, 0.14, 1], [1.2, 0, 0]);
    kit.box('iron', STEEL, [at, foot + 0.16, -0.36], [0.62, 0.05, 0.4]);
    kit.ball('solid', [0xb5702c, 0x8a3a1a, 0xc9a24a][i], [at, foot + 0.22, -0.36], [0.25, 0.09, 0.15]);
  }
  glaze([x, foot, 0.02], [w, top - foot]);
}

function doorway(set: SetKit, { kit, glaze }: SetKit, x: number, w: number, lacquer: Shade) {
  const [back, top] = [-0.95, 2.92];
  const dark = tinted(0xffffff, 0.62).multiply(shade(lacquer));
  for (const side of [-1, 1]) {
    const run = side < 0 ? back - 0.2 : 0.2 - back;
    kit.sheet('solid', dark, [x + (side * w) / 2, 0, side < 0 ? 0.2 : back], [0, 0, run], [0, top, 0], lacquer);
  }
  kit.sheet('solid', dark, [x - w / 2, top, back], [w, 0, 0], [0, 0, 0.2 - back]);
  kit.sheet('trim', 0x6b625a, [x - w / 2, 0.1, 0.2], [w, 0, 0], [0, 0, back - 0.2]);
  set.kit.box('trim', STONE, [x, 0, 0.32], [w + 0.1, 0.12, 0.34]);
  const deep = 1.1;
  const [low, high] = [lit(0xd08a48, 0.18), lit(0xffc07a, 0.5)];
  kit.sheet(INDOORS, low, [x - w / 2, 0.1, back - deep], [w, 0, 0], [0, top, 0], high);
  for (const side of [-1, 1]) {
    const run = side < 0 ? -deep : deep;
    const from = side < 0 ? back : back - deep;
    kit.sheet(
      INDOORS,
      lit(0xb87440, 0.14),
      [x + (side * w) / 2, 0.1, from],
      [0, 0, run],
      [0, top, 0],
      lit(0xe8a866, 0.4)
    );
  }
  kit.sheet(INDOORS, lit(0xffc07a, 0.34), [x - w / 2, top, back - deep], [w, 0, 0], [0, 0, deep]);
  kit.sheet(INDOORS, lit(0x5a2a1a, 0.3), [x - w / 2, 0.102, back], [w, 0, 0], [0, 0, -deep]);
  const leaf = w * 0.72;
  for (const dx of [-leaf / 2, leaf / 2]) kit.box('solid', lacquer, [x + dx, 0.1, back], [0.11, 2.1, 0.07]);
  for (const [y, h] of [
    [0.1, 0.5],
    [1.1, 0.1],
    [2.12, 0.12],
  ])
    kit.box('solid', lacquer, [x, y, back], [leaf, h, 0.07]);
  for (const side of [-1, 1])
    kit.box('solid', dark, [x + side * (w / 2 - 0.07), 0.1, back], [w * 0.14, top - 0.1, 0.06]);
  kit.box('iron', GILT, [x + leaf * 0.34, 1.02, back + 0.08], [0.03, 0.42, 0.04]);
  glaze([x, 0.1, back + 0.02], [w, top - 0.1]);
}

function pentRoof(kit: StreetKit, width: number) {
  const [foot, head, out] = [4.0, 4.46, 1.02];
  kit.sheet('solid', TILE, [-width / 2, foot, out], [width, 0, 0], [0, head - foot, -out], tinted(TILE, 0.7));
  kit.sheet('solid', 0x3c1512, [-width / 2, foot - 0.05, 0.3], [width, 0, 0], [0, 0.02, out - 0.32]);
  kit.box('iron', GILT, [0, foot - 0.07, out], [width, 0.07, 0.05]);
  const rolls = Math.round(width / 0.27);
  for (let i = 0; i <= rolls; i++) {
    const x = -width / 2 + (i / rolls) * width;
    kit.rod('solid', TILE, [x, foot + 0.03, out], [x, head + 0.02, 0.02], 0.045);
    kit.shape(ROLL_END, 'iron', GILT, [x, foot + 0.02, out + 0.02], [0.055, 0.055, 1]);
  }
  kit.box('solid', TILE, [0, head - 0.04, 0.06], [width, 0.13, 0.12]);
}

function part([u0, v0, u1, v1]: UvRect, share: number, side: -1 | 1): UvRect {
  const wide = (u1 - u0) * Math.min(1, share);
  return side < 0 ? [u0, v0, u0 + wide, v1] : [u1 - wide, v0, u1, v1];
}

export type Reach = 'near' | 'middle' | 'far';

export function eatery({ set, dry, lamplight, art }: Row, spec: Eatery, reach: Reach) {
  const { kit } = set;
  if (dry !== set) dry.kit.start(frameOf(kit));
  const { width, sign, lacquer, serves, door, menu, tube } = spec;
  const inner = width - 0.8;
  const [doorWide, pier] = [Math.min(1.5, inner * 0.27), 0.28];
  const w = inner - doorWide - pier * 2;
  const [windowAt, doorAt] = [-door * (inner / 2 - w / 2), door * (inner / 2 - pier - doorWide / 2)];
  const [sill, head] = [0.7, 2.92];
  const dark = tinted(0xffffff, 0.7).multiply(shade(lacquer));

  kit.box('solid', lacquer, [0, 3, 0.02], [width - 0.1, SHOP - 3.02, 0.8]);
  kit.sheet('pane', 0xffffff, [-inner / 2, 3.09, 0.46], [inner, 0, 0], [0, 0.84, 0.05], 0xffffff, sign);
  for (const y of [3.02, 3.94]) kit.box('iron', GILT, [0, y, 0.47], [inner + 0.12, 0.05, 0.09]);
  for (const side of [-1, 1]) {
    const x = side * (width / 2 - 0.21);
    kit.box('solid', lacquer, [x, 0, 0.18], [0.4, SHOP, 0.52]);
    kit.box('trim', STONE, [x, 0, 0.2], [0.48, 0.42, 0.6]);
    if (!kit.fine) continue;
    kit.box('iron', GILT, [x, 0.6, 0.45], [0.2, 2.2, 0.02]);
    kit.box('solid', dark, [x, 0.66, 0.465], [0.13, 2.08, 0.02]);
    for (let i = 0; i < 4; i++)
      kit.box(
        i % 2 ? 'solid' : 'iron',
        i % 2 ? TILE : GILT,
        [x, 2.88 + i * 0.13, 0.3 + i * 0.05],
        [0.44 + i * 0.05, 0.12, 0.44 + i * 0.08]
      );
  }
  if (art.painted) {
    const { wide, high } = PAINTED;
    const view = part(art.painted[serves], (w * high) / ((head - sill) * wide), door);
    kit.sheet('pane', 0xffffff, [windowAt - w / 2, sill, 0.24], [w, 0, 0], [0, head - sill, 0], 0xffffff, view);
    const leaf = [doorAt - doorWide / 2, 0.1, 0.24] as const;
    kit.sheet('pane', lacquer, leaf, [doorWide, 0, 0], [0, head - 0.1, 0], lacquer, art.painted.door);
    kit.box('solid', dark, [windowAt, 0, 0.14], [w, sill, 0.3]);
    for (let i = 0; i <= 4; i++)
      kit.box('solid', dark, [windowAt + (i / 4 - 0.5) * w, sill, 0.22], [0.07, head - sill, 0.1]);
    kit.box('solid', dark, [door * (inner / 2 - pier / 2), 0, 0.1], [pier, head, 0.3]);
    kit.box('solid', dark, [windowAt + door * (w / 2 + pier / 2), 0, 0.1], [pier, head, 0.3]);
    return;
  }
  kit.box('solid', dark, [windowAt, 0, 0.12], [w, sill - 0.08, 0.28]);
  kit.box('trim', STONE, [windowAt, 0, 0.16], [w, 0.14, 0.32]);
  ledge(kit, GILT, [windowAt, sill - 0.09, 0], [w + 0.06, 0.09, 0.36]);
  const panels = Math.max(2, Math.round(w / 0.95));
  for (let i = 0; i < panels; i++) {
    const x = windowAt + ((i + 0.5) / panels - 0.5) * w;
    kit.sheet(
      'cutout',
      GILT,
      [x - w / panels / 2 + 0.07, 0.17, 0.268],
      [w / panels - 0.14, 0, 0],
      [0, 0.4, 0],
      GILT,
      art.lattice
    );
  }
  const near = reach === 'near';
  if (serves === 'roast' && reach !== 'far') roastWindow(dry, windowAt, w);
  else if (serves === 'tables' && near)
    diningRoom(set, lamplight, { x: windowAt, w, foot: sill, top: head, fortune: art.fortune });
  else {
    const trade = serves === 'tables' ? ({ guest: 'coffee', stock: 'cafe' } as const) : {};
    kit.room(
      { kind: 'shop', room: [w + 0.4, 3.1, 6, sill], panes: [3, 1], light: 1, drapes: 0, ...trade },
      [windowAt, sill, 0],
      [w, head - sill]
    );
  }
  for (let i = 0; i <= 3; i++) {
    const x = windowAt + (i / 3 - 0.5) * w;
    kit.box('solid', lacquer, [x, sill, 0.08], [i % 3 ? 0.07 : 0.1, head - sill, 0.12]);
  }
  kit.box('solid', lacquer, [windowAt, 2.42, 0.08], [w, 0.07, 0.1]);
  for (const x of [door * (inner / 2 - pier / 2), windowAt + door * (w / 2 + pier / 2)]) {
    kit.box('solid', lacquer, [x, 0, 0.1], [pier, head + 0.1, 0.3]);
    dry.kit.box('solid', dark, [x, 0.5, 0.262], [pier - 0.1, 0.9, 0.02]);
  }
  kit.box('solid', lacquer, [0, head, 0.08], [inner, 0.12, 0.26]);
  doorway(set, dry, doorAt, doorWide, lacquer);
  const strip = lit(tube, 2.1);
  kit.rod('glow', strip, [-inner / 2, 2.99, 0.36], [inner / 2, 2.99, 0.36], 0.02);
  if (near) pentRoof(kit, width - 0.04);

  const caseAt = windowAt + door * (w / 2 + pier / 2);
  kit.box('iron', 0x1a1412, [caseAt, 1.42, 0.27], [0.34, 0.56, 0.05]);
  kit.pane(menu, caseAt, 1.45, 0.3, 0.29, 0.48);
  kit.pane(art.dishes, windowAt + w * 0.2, sill + 0.08, 0.03, Math.min(1.5, w * 0.38), 0.52);
  kit.pane(art.menus[1], windowAt - w * 0.42, 1.55, 0.03, 0.36, 0.52);
  kit.pane(art.menus[2], windowAt - w * 0.42, 0.95, 0.03, 0.36, 0.5);
  for (const x of [doorAt, windowAt - w * 0.22]) {
    kit.sheet(
      'pane',
      0xffffff,
      [x, x === doorAt ? 1.32 : 1.9, x === doorAt ? -0.85 : 0.035],
      [0.17, 0.17, 0],
      [-0.17, 0.17, 0],
      0xffffff,
      art.fortune
    );
  }
}

export function shopLanterns(kit: StreetKit, at: number, y: number, out: number, r: number, reach: 'near' | 'middle') {
  for (const side of [-1, 1]) {
    const x = side * at;
    paperLantern(kit, [x, y, out], r, reach);
    if (kit.fine) kit.rod('iron', GILT, [x, y + r * 2, 0.4], [x, y + r * 2, out + 0.05], 0.018);
  }
}

export function bladeSign(kit: StreetKit, picture: UvRect, x: number, y: number, [w, h]: readonly [number, number]) {
  const [near, far, half] = [0.34, 0.34 + w, 0.075];
  if (kit.fine) {
    kit.slab('iron', 0x15121a, [x, y + h / 2, (near + far) / 2], [half * 2, h + 0.06, w + 0.06]);
    for (const level of [y + 0.12, y + h - 0.12]) kit.rod('iron', 0x1b1a20, [x, level, 0], [x, level, near], 0.028);
    for (const dx of [-0.35, 0.35])
      kit.rod('iron', 0x26252b, [x + dx, y + h + 0.75, 0], [x, y + h + 0.03, far - 0.1], 0.009);
    kit.rod('iron', 0x26252b, [x + half, y + h * 0.5, near], [x + 0.22, y + h * 0.42, 0], 0.013);
  }
  kit.sheet('pane', 0xffffff, [x + half + 0.004, y, far], [0, 0, -w], [0, h, 0], 0xffffff, picture);
  kit.sheet('pane', 0xffffff, [x - half - 0.004, y, near], [0, 0, w], [0, h, 0], 0xffffff, picture);
}

export function kitchenDuct(kit: StreetKit, x: number, from: number, to: number, plain = false) {
  const zinc = 0x6d7478;
  kit.rod('iron', zinc, [x, from, -0.1], [x, from, 0.24], 0.13);
  kit.ball('iron', zinc, [x, from, 0.24], [0.14, 0.14, 0.14]);
  kit.post('iron', zinc, [x, from, 0.24], 0.13, to - from);
  for (let y = from + 1.1; y < to && !plain; y += 1.45) {
    kit.post('iron', zinc, [x, y, 0.24], 0.15, 0.04);
    kit.box('iron', 0x33363a, [x, y - 0.02, 0.07], [0.36, 0.03, 0.18]);
  }
  kit.post('iron', zinc, [x, to, 0.24], 0.19, 0.04);
  kit.post('iron', zinc, [x, to + 0.14, 0.24], 0.23, 0.03);
  for (const dx of [-0.1, 0.1]) kit.rod('iron', zinc, [x + dx, to, 0.24], [x + dx, to + 0.15, 0.24], 0.013);
}

export function coolingUnit(kit: StreetKit, x: number, y: number) {
  kit.box('trim', 0xa9a69b, [x, y, 0.26], [0.82, 0.58, 0.34]);
  kit.shape(DISC, 'iron', 0x1d1f22, [x - 0.12, y + 0.3, 0.435], [0.22, 0.22, 1]);
  kit.shape(DISC, 'iron', 0x575c60, [x - 0.12, y + 0.3, 0.44], [0.06, 0.06, 1]);
  for (let i = 0; i < 4; i++)
    kit.slab('iron', 0x575c60, [x - 0.12, y + 0.3, 0.445], [0.46, 0.012, 0.006], [0, 0, (i * Math.PI) / 4]);
  for (const dx of [-0.3, 0.3]) kit.rod('iron', 0x2a2b2e, [x + dx, y - 0.02, 0], [x + dx, y - 0.02, 0.42], 0.018);
  kit.rod('iron', 0xb9b5a8, [x + 0.44, y + 0.1, 0.05], [x + 0.44, y - 0.9, 0.05], 0.02);
}

export function balcony(kit: StreetKit, art: ChinatownArt, width: number, y: number) {
  const [out, high] = [0.95, 0.92];
  kit.slab('solid', 0x4a1614, [0, y - 0.06, out / 2], [width, 0.12, out]);
  kit.box('iron', GILT, [0, y - 0.07, out + 0.01], [width + 0.04, 0.05, 0.04]);
  const screens = Math.max(1, Math.round(width / 2.1));
  const lacquer = 0xa01a1e;
  for (let i = 0; i < screens; i++) {
    const x = (i / screens - 0.5) * width;
    kit.sheet(
      'cutout',
      lacquer,
      [x, y + 0.06, out],
      [width / screens, 0, 0],
      [0, high - 0.12, 0],
      lacquer,
      art.lattice
    );
  }
  for (let i = 0; i <= screens; i++)
    kit.box('solid', lacquer, [(i / screens - 0.5) * width, y, out], [0.09, high + 0.06, 0.09]);
  kit.box('solid', lacquer, [0, y + high - 0.05, out], [width, 0.07, 0.1]);
  for (const side of [-1, 1]) {
    kit.box('solid', lacquer, [(side * width) / 2, y + high - 0.05, out / 2], [0.07, 0.06, out]);
    for (let i = 0; i < 5; i++)
      kit.rod('solid', lacquer, [(side * width) / 2, y, i * 0.19], [(side * width) / 2, y + high, i * 0.19], 0.018);
  }
  const brackets = Math.round(width / 1.4) + 1;
  for (let i = 0; i < brackets; i++) {
    const x = (i / (brackets - 1) - 0.5) * (width - 0.4);
    for (let k = 0; k < 3; k++) {
      kit.box(
        k % 2 ? 'iron' : 'solid',
        k % 2 ? GILT : 0x6d1514,
        [x, y - 0.48 + k * 0.12, 0.14 + k * 0.12],
        [0.13, 0.12, 0.28 + k * 0.24]
      );
    }
  }
}
