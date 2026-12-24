import type * as THREE from 'three';
import { ring } from './arch-work';
import { type CarvedFront, carvedFront, type Opening } from './carved-front';
import { type Hole, ledge } from './front-shapes';
import { lit, type Shade, type StreetKit, shade, tinted, wallUv } from './street-kit';

type Rng = () => number;

export interface Body {
  depth: number;
  base?: number;
  roof?: Shade;
}

const heightOf = ({ storeys }: CarvedFront) => storeys.reduce((sum, { height }) => sum + height, 0);

export const LAMPLIT = [lit(0xffb768, 0.72), lit(0xffcf8c, 0.62), lit(0xf0a25e, 0.5)];
export const UNLIT = lit(0x141722, 0.8);
const EVENING = [lit(0xffbf78, 0.95), lit(0xffd09a, 0.85), lit(0xffb068, 0.8)];

export const paneTone = (on: boolean, luck: number): Shade => (on ? EVENING[Math.floor(luck * 3)] : 0x1a1e2a);

export function plainPane(kit: StreetKit, { x, y, w, h }: Hole, on: boolean, luck: number) {
  kit.sheet('glow', paneTone(on, luck), [x - w / 2, y, 0.02], [w, 0, 0], [0, h, 0]);
}

export function plainWindow(
  kit: StreetKit,
  { x, y, w, h }: Hole,
  { arched, panes }: Pick<Opening, 'arched' | 'panes'>,
  colour: THREE.Color,
  frame: Shade
) {
  const straight = arched ? h - w / 2 : h;
  const low = tinted(0xffffff, 0.7).multiply(colour);
  kit.sheet('glow', low, [x - w / 2, y, 0.03], [w, 0, 0], [0, straight, 0], colour);
  if (arched) ring(kit, 'glow', colour, [x, y + straight, 0.03], [0, w / 2], { steps: 8 });
  for (let i = 1; i < panes[0]; i++) {
    kit.sheet('trim', frame, [x - w / 2 + (i * w) / panes[0] - 0.02, y, 0.05], [0.04, 0, 0], [0, h - 0.02, 0]);
  }
  for (let i = 1; i < panes[1]; i++) {
    kit.sheet('trim', frame, [x - w / 2, y + (i * h) / panes[1] - 0.02, 0.05], [w, 0, 0], [0, 0.04, 0]);
  }
}

function plainFront(kit: StreetKit, front: CarvedFront, base: number, rng: Rng) {
  const { width, storeys, trim, home } = front;
  let foot = base;
  for (const { height, columns, opening, blind = [], course } of storeys) {
    if (course) ledge(kit, trim, [0, foot - 0.09, 0], [width, 0.18, 0.1]);
    for (let i = 0; opening && i < columns; i++) {
      if (blind.includes(i)) continue;
      const lamp = rng() < home;
      const luck = rng();
      const colour = lamp ? LAMPLIT[Math.floor(luck * LAMPLIT.length)] : UNLIT;
      const x = ((i + 0.5) / columns - 0.5) * width;
      const [w, h, y] = [opening.width, opening.height, foot + opening.sill];
      plainWindow(kit, { x, y, w, h }, opening, colour, front.frame);
      ledge(kit, trim, [x, y - 0.12, 0], [w + 0.2, 0.12, 0.12]);
      if (!opening.arched) ledge(kit, trim, [x, y + h, 0], [w + 0.2, 0.16, 0.08]);
    }
    foot += height;
  }
  if (front.cornice !== 'none') ledge(kit, trim, [0, foot - 0.2, 0], [width, 0.28, 0.4]);
}

export function houseFront(kit: StreetKit, front: CarvedFront, { depth, base = 0, roof = 0x23222a }: Body, rng: Rng) {
  const { width, wall } = front;
  const top = base + heightOf(front);
  const dark = tinted(0xffffff, 0.8).multiply(shade(wall));
  if (kit.fine) {
    kit.at(0, base, 0, 0, () => carvedFront(kit, front, rng));
    for (const side of [-1, 1]) {
      const x = (side * width) / 2;
      const run = side < 0 ? depth : -depth;
      const from = side < 0 ? -depth : 0;
      kit.sheet('wall', dark, [x, 0, from], [0, 0, run], [0, top, 0], wall, wallUv(0, 0, depth, top));
    }
    kit.box('wall', wall, [0, top, -0.18], [width, 0.5, 0.36]);
    ledge(kit, front.trim, [0, top + 0.5, -0.4], [width + 0.06, 0.09, 0.46]);
  } else {
    kit.box('wall', wall, [0, 0, -depth / 2], [width, top, depth]);
    plainFront(kit, front, base, rng);
  }
  kit.floor('solid', roof, -width / 2, -depth, width / 2, 0, top + 0.02);
}

export function chimneyStack(kit: StreetKit, wall: Shade, [x, y, z]: readonly [number, number, number], pots = 3) {
  kit.box('wall', wall, [x, y, z], [0.36 + pots * 0.32, 1.7, 0.62]);
  kit.box('trim', 0x8d8274, [x, y + 1.5, z], [0.46 + pots * 0.32, 0.12, 0.74]);
  for (let i = 0; kit.fine && i < pots; i++) {
    const px = x + (i - (pots - 1) / 2) * 0.32;
    kit.post('solid', 0x8f5238, [px, y + 1.7, z], 0.105, 0.52);
    kit.post('solid', 0x7a452f, [px, y + 2.18, z], 0.13, 0.07);
  }
}
