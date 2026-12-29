import * as THREE from 'three';
import { balustrade, urn } from './balustrade';
import { glazed } from './carved-front';
import { type Dressing, entablature, type Porch, pediment, pilaster, portico } from './classical-order';
import { beam, type Hole, pierced, RING, reveal, SPANDREL, wallSkin } from './front-shapes';
import { voussoir } from './low-relief';
import { block, course } from './masonry';
import { dome } from './rotunda';
import { paneTone, plainPane } from './set-fronts';
import { type StreetKit, shade } from './street-kit';

type Rng = () => number;

export const BAY = 3.42;
export const LEDGE = 5.7;
export const SNOW = 0xd9e2ef;

export const ASHLAR = shade(0xb9ae9e);
export const STONE = 0xc6bbaa;
export const TRIM = 0xd3c9b8;
const DRESS: Dressing = { stone: STONE, trim: TRIM, snow: SNOW };
const TIMBER = 0x20262a;
const SASH = 0xd8d2c6;
const LEAD = 0x54616a;
const GILT = 0xc79a48;
const FANLIGHT = new THREE.CircleGeometry(1, 12, 0, Math.PI);
const SPRING = 3.65;
const ARCH = { y: 0.3, w: 2.1, h: 4.4, arched: true };
const ARCH_STONE = voussoir(ARCH.w / 2, 0.45, 9);

export interface Range {
  bays: number;
  width: number;
}

const middles = ({ bays }: Range) => Array.from({ length: bays }, (_, i) => (i - (bays - 1) / 2) * BAY);
const piers = ({ bays }: Range) => Array.from({ length: bays + 1 }, (_, i) => (i - bays / 2) * BAY);

function archway(kit: StreetKit, arch: Hole, rng: Rng) {
  const { x, y, w, h } = arch;
  const [on, luck] = [rng() < 0.82, rng()];
  if (!kit.fine) {
    const tone = paneTone(on, luck);
    kit.sheet('glow', tone, [x - w / 2, y, 0.02], [w, 0, 0], [0, SPRING - y, 0]);
    kit.shape(FANLIGHT, 'glow', tone, [x, SPRING, 0.02], [w / 2, w / 2, 1]);
    kit.box('solid', TIMBER, [x, SPRING - 0.06, 0.05], [w, 0.12, 0.06]);
    for (const at of [-0.34, 0.34])
      kit.sheet('solid', TIMBER, [x + at * w - 0.045, y, 0.04], [0.09, 0, 0], [0, SPRING - y, 0]);
    kit.sheet('solid', TIMBER, [x - w / 2, y + 0.95, 0.04], [w, 0, 0], [0, 0.08, 0]);
    for (const angle of [0.25, 0.5, 0.75]) {
      const [out, up] = [Math.cos(angle * Math.PI) * w * 0.5, Math.sin(angle * Math.PI) * w * 0.5];
      const [dx, dy] = [(up / w) * 0.12, (out / w) * 0.12];
      kit.sheet('solid', TIMBER, [x - dx / 2, SPRING + dy / 2, 0.04], [dx, -dy, 0], [out, up, 0]);
    }
    return;
  }
  kit.shape(SPANDREL, 'wall', ASHLAR, [x, SPRING, 0], [w, w, 1]);
  reveal(kit, arch, 0.7, STONE, SNOW, 'wall');
  const light = on ? 1.15 + luck * 0.4 : 0;
  kit.room(
    { kind: 'home', room: [3.2, 4.8, 5, 0.3], panes: [4, 5], light, warmth: 1, drapes: 0 },
    [x, y, -0.68],
    [w, h],
    luck
  );
  for (const at of [-0.34, 0.34]) kit.box('solid', TIMBER, [x + at * w, y, -0.62], [0.09, SPRING - y, 0.1]);
  kit.box('solid', TIMBER, [x, y, -0.62], [0.06, SPRING - y, 0.08]);
  kit.box('solid', TIMBER, [x, SPRING - 0.08, -0.6], [w, 0.16, 0.14]);
  kit.box('solid', TIMBER, [x, y + 0.95, -0.62], [w, 0.07, 0.08]);
  for (const angle of [0.25, 0.5, 0.75]) {
    const [dx, dy] = [Math.cos(angle * Math.PI) * w * 0.5, Math.sin(angle * Math.PI) * w * 0.5];
    kit.rod('solid', TIMBER, [x, SPRING, -0.62], [x + dx, SPRING + dy, -0.62], 0.03);
  }
  for (let i = 0; i < 9; i++) {
    const angle = ((i + 0.5) / 9) * Math.PI;
    const at = [x + (Math.cos(angle) * w) / 2, SPRING + (Math.sin(angle) * w) / 2, 0] as const;
    const [key, out] = i === 4 ? [1.12, 0.19] : [1, 0.13];
    kit.shape(ARCH_STONE, 'trim', STONE, at, [1, key, out], [0, 0, angle - Math.PI / 2]);
  }
}

export function arcade(kit: StreetKit, range: Range, rng: Rng): void {
  const { width } = range;
  const arches = middles(range).map((x): Hole => ({ x, ...ARCH }));
  const skin = wallSkin(kit, 0x8f8579, ASHLAR, 5.1);
  pierced(width, 5.1, kit.fine ? arches : [], skin);
  for (const arch of arches) archway(kit, arch, rng);
  const edges = [-width / 2, ...arches.flatMap(({ x, w }) => [x - w / 2, x + w / 2]), width / 2];
  for (let i = 0; i < edges.length; i += 2) {
    const [a, b] = [edges[i], edges[i + 1]];
    const x = (a + b) / 2;
    if (kit.fine)
      for (let k = 0; k < 6; k++) block(kit, 'trim', STONE, [x, 0.32 + k * 0.54, 0.05], [b - a - 0.05, 0.46, 0.13]);
    block(kit, 'trim', TRIM, [x, SPRING - 0.14, 0.09], [b - a + 0.08, 0.18, 0.18]);
  }
  ledgeBand(kit, width);
}

export function ledgeBand(kit: StreetKit, width: number, past = 0): void {
  const ends = [-width / 2 - past, width / 2 + past] as const;
  course(kit, TRIM, ends, 5.1, 0.24, 0.24);
  kit.box('trim', STONE, [0, 5.3, 0.04], [width, LEDGE - 5.5, 0.08]);
  course(kit, TRIM, ends, LEDGE - 0.2, 0.2, 0.34);
  kit.box('trim', SNOW, [0, LEDGE - 0.06, 0.15], [width + past * 2, 0.08, 0.3]);
}

export function surround(kit: StreetKit, { x, y, w, h }: Hole, wide: number) {
  beam(kit, 'trim', TRIM, [x - w / 2 - wide, y, x - w / 2, y + h], 0, 0.1);
  beam(kit, 'trim', TRIM, [x + w / 2, y, x + w / 2 + wide, y + h], 0, 0.1);
  block(kit, 'trim', TRIM, [x, y + h, 0.06], [w + wide * 2, wide, 0.12]);
  block(kit, 'trim', TRIM, [x, y - 0.16, 0.13], [w + wide * 2 + 0.2, 0.16, 0.26]);
  if (kit.fine) kit.box('trim', SNOW, [x, y, 0.17], [w + wide * 2 + 0.16, 0.05, 0.18]);
}

export function casement(kit: StreetKit, hole: Hole, up: number, near: boolean, rng: Rng) {
  const [on, luck, drapes] = [rng() < 0.36, rng(), rng()];
  const { x, y, w, h } = hole;
  if (!kit.fine) {
    plainPane(kit, hole, on, luck);
    kit.sheet('solid', SASH, [x - 0.03, y, 0.045], [0.06, 0, 0], [0, h, 0]);
    kit.sheet('solid', SASH, [x - w / 2, y + h / 2, 0.045], [w, 0, 0], [0, 0.07, 0]);
    return;
  }
  reveal(kit, hole, 0.3, STONE, TRIM, 'wall');
  const outlook = {
    kind: 'home',
    room: [3.2, up === 4 ? 4.2 : 3, 4.5, 0.7],
    panes: [3, up],
    light: on ? 0.95 + luck * 0.5 : 0,
    warmth: 1,
    drapes: drapes > 0.4 ? drapes : 0,
  } as const;
  glazed(kit, hole, outlook, { back: 0.28, frame: SASH, near, luck });
}

export function upperFloors(kit: StreetKit, range: Range, near: boolean, rng: Rng): void {
  const { width } = range;
  const [foot, split, head] = [5.1, 10.2, 13.45];
  const skin = wallSkin(kit, ASHLAR, 0xb2a797, 9);
  const row = (hole: Omit<Hole, 'x'>) => middles(range).map((x): Hole => ({ x, ...hole }));
  const storey = (y: number, high: number, holes: Hole[], up: number) =>
    kit.at(0, y, 0, 0, () => {
      pierced(width, high, kit.fine ? holes : [], skin);
      for (const hole of holes) {
        casement(kit, hole, up, near, rng);
        surround(kit, hole, 0.17);
      }
    });
  storey(foot, split - foot, row({ y: 1.55, w: 1.44, h: 2.7 }), 4);
  storey(split, head - split, row({ y: 0.95, w: 1.3, h: 1.45 }), 2);
  middles(range).forEach((x, i) => {
    const top = foot + 4.25;
    block(kit, 'trim', TRIM, [x, top + 0.34, 0.17], [2.14, 0.13, 0.34]);
    if (!kit.fine) return;
    for (const side of [-1, 1]) block(kit, 'trim', TRIM, [x + side * 0.92, top + 0.02, 0.12], [0.15, 0.34, 0.22]);
    pediment(kit, i % 2 ? 'bow' : 'gable', DRESS, [x, top + 0.47, 0], [2.1, 0.42, 0.34]);
    kit.box('trim', STONE, [x, foot + 0.72, 0.04], [1.5, 0.56, 0.08]);
  });
  for (const x of piers(range)) pilaster(kit, STONE, x, LEDGE, [0.56, head - LEDGE]);
  entablature(kit, DRESS, [-width / 2, width / 2], head, 1.15);
  balustrade(kit, DRESS, [-width / 2, width / 2], head + 1.15, 1, piers(range), 0.1);
  piers(range).forEach((x, i) => {
    if (i % 2 === 0) urn(kit, TRIM, [x, head + 2.2, 0.1], 1.15);
  });
  kit.box('solid', 0x2c323c, [0, 14.4, -2.4], [width, 0.5, 3.6]);
  for (let x = -width / 2 + 5; x < width / 2; x += 10) {
    kit.box('wall', 0x8d7768, [x, 14.5, -3.4], [2.3, 4.2, 1]);
    block(kit, 'trim', STONE, [x, 18.7, -3.4], [2.5, 0.2, 1.2]);
    kit.box('trim', SNOW, [x, 18.9, -3.4], [2.4, 0.09, 1.1]);
    for (let i = 0; i < 4; i++) kit.post('solid', 0x7c4f3c, [x - 0.8 + i * 0.53, 18.95, -3.4], 0.14, 0.62);
  }
}

export function clockDome(kit: StreetKit, y: number): void {
  dome(kit, DRESS, y, {
    r: 3.42,
    drum: 5,
    rise: 2.75,
    bays: 12,
    roof: LEAD,
    glass: (bay) => paneTone(bay % 5 === 2, 0.5),
  });
  block(kit, 'trim', TRIM, [0, y + 1.2, 3.3], [2.9, 3.2, 0.5]);
  pediment(kit, 'bow', DRESS, [0, y + 4.4, 3.1], [3.1, 0.6, 0.6]);
  kit.shape(RING, 'solid', GILT, [0, y + 2.78, 3.58], [1.27, 1.27, 1]);
}

const PORCH: Porch = { columns: 6, spacing: BAY, foot: LEDGE, head: 13.45, out: 1.65, r: 0.43, rise: 2.35 };

export function frontispiece(kit: StreetKit): void {
  portico(kit, DRESS, PORCH);
  if (!kit.fine) return;
  kit.at(0, PORCH.head + 1.2, 1.9, 0, () => {
    kit.ball('trim', TRIM, [0, 0.85, 0], [0.56, 0.7, 0.2]);
    kit.ball('trim', STONE, [0, 0.85, 0.1], [0.38, 0.5, 0.18]);
    for (const side of [-1, 1]) {
      for (let i = 0; i < 6; i++) {
        const x = side * (1 + i * 0.62);
        kit.ball('trim', TRIM, [x, 0.5 - i * 0.05 + (i % 2) * 0.1, 0], [0.4, 0.3 - i * 0.03, 0.16]);
      }
    }
  });
}
