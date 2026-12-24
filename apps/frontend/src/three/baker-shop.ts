import * as THREE from 'three';
import type { BakerArt } from './baker-art';
import { CONE, DISC, ledge, part } from './front-shapes';
import { raisedWord } from './raised-word';
import { INDOORS, type SetKit } from './set-kit';
import { lit, type StreetKit, tinted } from './street-kit';

const WOOD = 0x4a1720;
const GILT = 0xa9803c;
export const SHOP = { x: -4.67, wide: 4.87, sill: 0.62, head: 3.2 };
const GLASS = 0.36;
const DEEP = 3.4;

const tone = (r: number, g: number, b: number) => new THREE.Color(r, g, b).multiplyScalar(0.55);

const GLOBE = (() => {
  const made = new THREE.SphereGeometry(1, 18, 12);
  const { normal } = made.attributes;
  const color = new Float32Array(normal.count * 3);
  for (let i = 0; i < normal.count; i++) {
    const facing = Math.max(0, normal.getX(i) * -0.35 + normal.getY(i) * 0.8 + normal.getZ(i) * 0.45);
    color.fill(0.16 + 0.84 * facing, i * 3, i * 3 + 3);
  }
  made.setAttribute('color', new THREE.BufferAttribute(color, 3));
  return made;
})();
const MERIDIAN = new THREE.TorusGeometry(1, 0.045, 5, 28);

const CLOTHS = [
  [0.32, 0.07, 0.05],
  [0.08, 0.16, 0.13],
  [0.36, 0.23, 0.08],
  [0.07, 0.08, 0.17],
  [0.22, 0.1, 0.07],
  [0.5, 0.42, 0.28],
] as const;

function stack(kit: StreetKit, x: number, y: number, z: number, count: number) {
  let foot = y;
  for (let i = 0; i < count; i++) {
    const [r, g, b] = CLOTHS[Math.floor(kit.extra() * CLOTHS.length)];
    const thick = 0.035 + kit.extra() * 0.03;
    const [w, d] = [0.24 + kit.extra() * 0.1, 0.17 + kit.extra() * 0.05];
    kit.box(
      INDOORS,
      tone(r * 0.6, g * 0.6, b * 0.6),
      [x + (kit.extra() - 0.5) * 0.05, foot, z],
      [w, thick, d],
      tone(r, g, b)
    );
    foot += thick;
  }
}

function openBook(kit: StreetKit, x: number, y: number, z: number) {
  const page = tone(1.05, 0.86, 0.56);
  for (const side of [-1, 1]) {
    kit.shape(DISC4, INDOORS, page, [x + side * 0.1, y + 0.13, z], [0.19, 0.25, 1], [-0.75, side * 0.24, 0]);
  }
}
const DISC4 = new THREE.PlaneGeometry(1, 1);

function globe(kit: StreetKit, x: number, y: number, z: number, r: number) {
  const brass = tone(0.85, 0.5, 0.16);
  kit.rod(INDOORS, brass, [x, y, z], [x, y + r * 0.5, z], 0.025);
  kit.shape(DISC, INDOORS, brass, [x, y + 0.012, z], [r * 0.62, r * 0.62, 1], [-Math.PI / 2, 0, 0]);
  kit.shape(GLOBE, INDOORS, tone(0.36, 0.44, 0.34), [x, y + r * 1.5, z], [r, r, r]);
  kit.shape(MERIDIAN, INDOORS, brass, [x, y + r * 1.5, z], [r * 1.1, r * 1.1, r * 1.1], [0, 0.5, 0.4]);
  kit.shape(MERIDIAN, INDOORS, brass, [x, y + r * 1.5, z], [r * 1.14, r * 1.14, r * 1.14], [Math.PI / 2, 0, 0]);
}

function interior({ kit }: SetKit, art: BakerArt) {
  const half = SHOP.wide / 2 - 0.2;
  const [foot, top, back] = [0.12, 3.3, GLASS - DEEP];
  const tall = top - foot;
  kit.sheet(
    INDOORS,
    tone(0.3, 0.15, 0.07),
    [-half, foot, GLASS - 0.1],
    [half * 2, 0, 0],
    [0, 0, -DEEP],
    tone(0.42, 0.2, 0.09)
  );
  kit.sheet(INDOORS, tone(0.34, 0.2, 0.11), [-half, top, back], [half * 2, 0, 0], [0, 0, DEEP], tone(0.2, 0.12, 0.07));
  kit.pane(art.books, 0, foot, back, half * 2, tall);
  const row = part(art.books, 0, 0, 0.6, 1);
  kit.sheet('pane', 0xffffff, [-half, foot, GLASS - 0.1], [0, 0, 0.1 - DEEP], [0, tall, 0], 0xffffff, row);
  kit.sheet('pane', 0xffffff, [half, foot, back], [0, 0, DEEP - 0.1], [0, tall, 0], 0xffffff, row);
  for (const x of [-1.45, 0, 1.45]) {
    const z = GLASS - 1.1;
    kit.rod(INDOORS, tone(0.02, 0.02, 0.02), [x, 2.75, z], [x, top, z], 0.012);
    kit.shape(CONE, INDOORS, tone(0.035, 0.15, 0.1), [x, 2.56, z], [0.27, 0.24, 0.27]);
    kit.shape(DISC, INDOORS, lit(0xffcf8a, 3.4), [x, 2.57, z], [0.23, 0.23, 1], [Math.PI / 2, 0, 0]);
    kit.shape(GLOBE, INDOORS, lit(0xffdca4, 4), [x, 2.54, z], [0.06, 0.07, 0.06]);
  }
  const [plank, near] = [SHOP.sill + 0.02, GLASS - 0.12];
  kit.sheet(
    INDOORS,
    tone(0.36, 0.17, 0.08),
    [-half, plank, near],
    [half * 2, 0, 0],
    [0, 0, -0.62],
    tone(0.5, 0.25, 0.11)
  );
  kit.sheet(INDOORS, tone(0.14, 0.065, 0.035), [-half, foot, near - 0.62], [half * 2, 0, 0], [0, plank - foot, 0]);
  globe(kit, 0.1, plank, near - 0.34, 0.25);
  for (const x of [-1.95, -1.5, -0.62, 0.72, 1.32, 1.98])
    stack(kit, x, plank, near - 0.3 - kit.extra() * 0.14, 3 + Math.floor(kit.extra() * 5));
  for (const x of [-1.08, 1.02, 1.66]) openBook(kit, x, plank, near - 0.16);
  for (const [x, w] of [
    [-1.42, 1.05],
    [1.4, 1],
  ]) {
    kit.pane(art.chart, x, 1.72, near - 0.42, w, w * 0.73);
    for (const y of [1.7, 1.72 + w * 0.73]) {
      kit.rod(
        INDOORS,
        tone(0.2, 0.1, 0.05),
        [x - w / 2 - 0.05, y, near - 0.41],
        [x + w / 2 + 0.05, y, near - 0.41],
        0.018
      );
    }
  }
}

function bookBarrow(kit: StreetKit) {
  const [x, z, long] = [-1.55, 1.05, 1.3];
  const wood = 0x3d2a1c;
  for (const [y, lean] of [
    [0.42, 0.05],
    [0.86, 0],
  ]) {
    kit.box('solid', wood, [x, y, z + lean], [long, 0.035, 0.34]);
    kit.box('solid', wood, [x, y, z + lean + 0.17], [long, 0.09, 0.02]);
    for (let at = x - long / 2 + 0.05; at < x + long / 2 - 0.05; ) {
      const thick = 0.025 + kit.extra() * 0.035;
      const [r, g, b] = CLOTHS[Math.floor(kit.extra() * CLOTHS.length)];
      const tall = 0.17 + kit.extra() * 0.09;
      kit.box('solid', new THREE.Color(r, g, b), [at + thick / 2, y + 0.035, z + lean], [thick * 0.92, tall, 0.17]);
      at += thick;
    }
  }
  for (const side of [-1, 1]) {
    kit.rod(
      'solid',
      wood,
      [x + side * (long / 2 - 0.03), 0, z - 0.12],
      [x + side * (long / 2 - 0.03), 1.05, z - 0.12],
      0.022
    );
    kit.rod(
      'solid',
      wood,
      [x + side * (long / 2 - 0.03), 0, z + 0.2],
      [x + side * (long / 2 - 0.03), 0.9, z + 0.14],
      0.022
    );
  }
}

export function bookshop(set: SetKit, art: BakerArt) {
  const { kit } = set;
  const { wide, sill, head } = SHOP;
  const half = wide / 2;
  const paint = tinted(WOOD, 1);
  kit.box('solid', paint, [0, 0, GLASS / 2], [wide - 0.1, sill, GLASS + 0.1]);
  kit.box('solid', paint, [0, head, GLASS / 2], [wide, 0.74, GLASS + 0.14]);
  raisedWord(kit, art.shop, [0, head + 0.06, GLASS + 0.075], [4.4, 0.58], 0.05, 0x4a2c12);
  ledge(kit, paint, [0, head + 0.72, 0], [wide + 0.2, 0.12, GLASS + 0.34]);
  for (const y of [head, head + 0.67]) kit.box('iron', GILT, [0, y, GLASS + 0.08], [wide, 0.03, 0.03]);
  if (!kit.fine) {
    kit.pane(art.books, 0, sill, 0.38, wide - 0.4, head - sill);
    for (const dx of [-1.17, 0, 1.17]) kit.box('solid', paint, [dx, sill, 0.42], [0.085, head - sill, 0.06]);
    return;
  }
  interior(set, art);
  for (let i = 0; i < 4; i++) {
    const x = ((i + 0.5) / 4 - 0.5) * (wide - 0.5);
    kit.box('solid', tinted(WOOD, 0.75), [x, 0.14, GLASS + 0.05], [0.98, 0.36, 0.012]);
    kit.box('solid', tinted(WOOD, 1.25), [x, 0.19, GLASS + 0.055], [0.86, 0.26, 0.03]);
  }
  kit.box('solid', tinted(WOOD, 1.3), [0, sill - 0.04, GLASS + 0.02], [wide - 0.2, 0.07, 0.2]);
  for (let i = 0; i <= 4; i++) {
    const x = (i / 4 - 0.5) * (wide - 0.36);
    kit.box('solid', paint, [x, sill, GLASS], [0.055, head - sill, 0.09]);
  }
  kit.box('solid', paint, [0, 2.62, GLASS], [wide - 0.36, 0.055, 0.08]);
  for (let i = 0; i < 16; i++)
    kit.box('solid', paint, [((i + 0.5) / 16 - 0.5) * (wide - 0.36), 2.66, GLASS], [0.025, head - 2.66, 0.05]);
  for (const side of [-1, 1]) {
    const x = side * (half - 0.09);
    kit.box('solid', paint, [x, 0, GLASS / 2 + 0.04], [0.24, head, GLASS + 0.12]);
    kit.box('solid', tinted(WOOD, 1.25), [x, 0, GLASS / 2 + 0.06], [0.3, 0.42, GLASS + 0.14]);
    kit.box('solid', tinted(WOOD, 1.25), [x, head - 0.1, GLASS / 2 + 0.06], [0.3, 0.1, GLASS + 0.16]);
    kit.box('solid', tinted(WOOD, 1.2), [x, head, GLASS + 0.12], [0.26, 0.76, 0.16]);
    kit.ball('iron', GILT, [x, head + 0.36, GLASS + 0.21], [0.07, 0.07, 0.03]);
  }
  set.glaze([0, sill, GLASS + 0.01], [wide - 0.4, head - sill]);
  bookBarrow(kit);
  kit.light({ colour: 0xffb872, intensity: 0.5, reach: 8, size: 1.6 }, [0, 2.3, GLASS + 0.5]);
}
