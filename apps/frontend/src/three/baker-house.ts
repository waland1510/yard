import * as THREE from 'three';
import { ring } from './arch-work';
import type { BakerArt } from './baker-art';
import { bookshop, SHOP } from './baker-shop';
import { glazed } from './carved-front';
import { DISC, type Hole, ledge, pierced, reveal, wallSkin } from './front-shapes';
import { railings } from './ironwork';
import { gasLantern } from './market-lanterns';
import { raisedWord } from './raised-word';
import { LAMPLIT, plainWindow, UNLIT } from './set-fronts';
import { INDOORS, type SetKit } from './set-kit';
import { windowBox } from './street-furniture';
import { lit, type StreetKit, tinted, wallUv } from './street-kit';

const BRICK = 0x8c5a4a;
const STONE = 0xa2937f;
const IRON = 0x161d20;
const GILT = 0xa9803c;
const DOOR = 0x12302f;
const FRAME = 0x23201f;

const WIDE = 15;
const TOP = 10.86;
const FLOORS = [0, 4.12, 7.29] as const;
const PANE = { w: 1.36, h: 2 };
const PANES = [3, 4] as const;
const RECESS = 0.2;

const DOORWAY: Hole = { x: 0, y: 0.42, w: 1.9, h: 3.71, arched: true };
const SPRING = 3.18;
const SHOP_HOLE: Hole = { x: SHOP.x, y: 0.1, w: SHOP.wide - 0.3, h: 3.2 };

export const STUDY = { x: 3.35, foot: 4.72 };

interface Pane {
  x: number;
  foot: number;
  lamp: boolean;
}

const UPSTAIRS: readonly Pane[] = [
  { x: -5.95, foot: 4.72, lamp: true },
  { x: -3.35, foot: 4.72, lamp: false },
  { x: STUDY.x, foot: STUDY.foot, lamp: true },
  { x: 5.95, foot: 4.72, lamp: true },
  { x: -5.95, foot: 7.94, lamp: false },
  { x: -3.35, foot: 7.94, lamp: true },
  { x: 0, foot: 7.94, lamp: true },
  { x: 3.35, foot: 7.94, lamp: false },
  { x: 5.95, foot: 7.94, lamp: false },
];

const BLIND = (() => {
  const made = new THREE.PlaneGeometry(1, 1, 14, 18).translate(0, 0.5, 0);
  const { position } = made.attributes;
  const color = new Float32Array(position.count * 3);
  const [hot, dim, tone] = [new THREE.Color(1.5, 0.82, 0.32), new THREE.Color(0.3, 0.115, 0.04), new THREE.Color()];
  for (let i = 0; i < position.count; i++) {
    const away = Math.hypot((position.getX(i) - 0.12) * 0.9, position.getY(i) - 0.52);
    tone
      .copy(dim)
      .lerp(hot, Math.exp(-away * away * 7))
      .toArray(color, i * 3);
  }
  made.setAttribute('color', new THREE.BufferAttribute(color, 3));
  return made;
})();

function dressing(kit: StreetKit, { x, foot }: Pane, out: number) {
  const { w, h } = PANE;
  const stone = tinted(STONE, 0.94 + kit.extra() * 0.12);
  for (const side of [-1, 1]) kit.box('trim', stone, [x + side * (w / 2 + 0.1), foot, out + 0.03], [0.2, h, 0.1]);
  kit.box('trim', stone, [x, foot + h, out + 0.04], [w + 0.4, 0.24, 0.14]);
  ledge(kit, stone, [x, foot - 0.14, out], [w + 0.56, 0.14, 0.26]);
  kit.box('trim', stone, [x, foot + h - 0.03, out + 0.08], [0.25, 0.36, 0.16]);
  if (!kit.fine) return;
  ledge(kit, stone, [x, foot + h + 0.24, out], [w + 0.52, 0.09, 0.2]);
  for (const side of [-1, 1])
    kit.box('trim', stone, [x + side * (w / 2 + 0.05), foot - 0.32, out + 0.06], [0.14, 0.19, 0.12]);
}

function sashWindow(kit: StreetKit, pane: Pane, out = 0) {
  const { x, foot, lamp } = pane;
  const hole = { x, y: foot, ...PANE };
  dressing(kit, pane, out);
  if (!kit.fine) {
    const at = lamp ? LAMPLIT[0] : UNLIT;
    kit.at(0, 0, out, 0, () => plainWindow(kit, hole, { panes: PANES }, at, FRAME));
    return;
  }
  kit.at(0, 0, out, 0, () => {
    reveal(kit, hole, RECESS, STONE);
    const outlook = {
      kind: 'home',
      room: [3.2, 3.1, 4.6, 0.7],
      panes: PANES,
      light: lamp ? 0.68 : 0,
      drapes: 0.62,
    } as const;
    glazed(kit, hole, outlook, { back: RECESS - 0.03, frame: FRAME, near: true, luck: kit.extra() });
  });
}

function studyWindow(kit: StreetKit) {
  const { x, foot } = STUDY;
  const { w, h } = PANE;
  dressing(kit, { x, foot, lamp: true }, 0);
  const hole = { x, y: foot, w, h };
  if (!kit.fine) {
    plainWindow(kit, hole, { panes: PANES }, LAMPLIT[0], FRAME);
    return;
  }
  reveal(kit, hole, RECESS + 0.12, STONE);
  kit.shape(BLIND, INDOORS, 0xffffff, [x, foot, -RECESS - 0.1], [w, h, 1]);
  kit.box(INDOORS, tinted(0x3a2416, 0.4), [x, foot + 0.16, -RECESS - 0.09], [w, 0.035, 0.01]);
  const back = RECESS - 0.03;
  kit.at(0, 0, 0, 0, () => sashOnly(kit, hole, back));
}

function sashOnly(kit: StreetKit, hole: Hole, back: number) {
  const { x, y, w, h } = hole;
  const bar = (at: readonly [number, number], size: readonly [number, number]) =>
    kit.box('trim', FRAME, [at[0], at[1], -back + 0.03], [size[0], size[1], 0.05]);
  for (const side of [-1, 1]) bar([x + side * (w / 2 - 0.03), y], [0.06, h]);
  for (const dy of [0, h / 2 - 0.03, h - 0.06]) bar([x, y + dy], [w, 0.06]);
  for (const dx of [-w / 6, w / 6]) bar([x + dx, y], [0.024, h]);
  for (const dy of [h * 0.25, h * 0.75]) bar([x, y + dy], [w, 0.024]);
}

function pilaster(kit: StreetKit, x: number) {
  kit.box('trim', STONE, [x, 0, 0.06], [0.3, TOP - 0.1, 0.14]);
  const count = kit.fine ? 26 : 9;
  const each = (TOP - 0.4) / count;
  for (let i = 0; i < count; i++) {
    const stone = tinted(STONE, 0.9 + kit.extra() * 0.18);
    kit.box('trim', stone, [x, 0.04 + i * each, 0.1], [i % 2 ? 0.36 : 0.52, each - 0.022, 0.2]);
  }
}

function crown(kit: StreetKit) {
  for (const y of [FLOORS[1], FLOORS[2]]) {
    ledge(kit, STONE, [0, y - 0.1, 0], [WIDE + 0.3, 0.2, 0.26]);
    if (kit.fine) ledge(kit, STONE, [0, y + 0.1, 0], [WIDE + 0.36, 0.07, 0.34]);
  }
  const blocks = kit.fine ? 41 : 13;
  for (let i = 0; i < blocks; i++) {
    kit.box('trim', STONE, [((i + 0.5) / blocks - 0.5) * WIDE, 10.17, 0.14], [0.2, 0.28, 0.34]);
  }
  ledge(kit, STONE, [0, 10.45, 0], [WIDE + 0.4, 0.16, 0.52]);
  ledge(kit, STONE, [0, 10.61, 0], [WIDE + 0.5, 0.1, 0.62]);
  kit.box('wall', BRICK, [0, 10.7, -0.15], [WIDE, 0.72, 0.3]);
  ledge(kit, STONE, [0, 11.42, -0.36], [WIDE + 0.1, 0.12, 0.46]);
  for (const side of [-1, 1]) {
    kit.box('wall', BRICK, [side * 5.1, 10.86, -1.4], [1.48, 2, 0.92]);
    kit.box('trim', STONE, [side * 5.1, 12.7, -1.4], [1.66, 0.16, 1.08]);
    for (const dx of [-0.46, 0, 0.46]) {
      const tall = 0.6 + kit.extra() * 0.14;
      kit.post('solid', 0x8f5238, [side * 5.1 + dx, 12.86, -1.4], 0.13, tall);
      kit.post('solid', 0x6e3e2a, [side * 5.1 + dx, 12.82 + tall, -1.4], 0.165, 0.09);
    }
  }
}

function panel(kit: StreetKit, x: number, y: number, z: number, w: number, h: number) {
  kit.box('solid', tinted(DOOR, 0.55), [x, y, z], [w, h, 0.012]);
  kit.box('solid', tinted(DOOR, 1.35), [x, y + 0.045, z + 0.006], [w - 0.09, h - 0.09, 0.03]);
}

function doorway(kit: StreetKit, art: BakerArt) {
  const deep = 0.44;
  const [back, foot] = [-deep, DOORWAY.y];
  for (let i = 0; i < 3; i++) {
    const wide = 2.9 - i * 0.22;
    kit.box('trim', tinted(STONE, 0.9 + i * 0.06), [0, i * 0.14, 0.78 - i * 0.18], [wide, 0.14, 1.56 - i * 0.36]);
  }
  const r = DOORWAY.w / 2;
  for (const side of [-1, 1]) {
    kit.box('trim', STONE, [side * (r + 0.16), 0.42, 0.14], [0.32, SPRING - 0.42, 0.28]);
    kit.box('trim', STONE, [side * (r + 0.17), 0.42, 0.16], [0.42, 0.3, 0.36]);
    ledge(kit, STONE, [side * (r + 0.17), SPRING - 0.08, 0], [0.46, 0.18, 0.4]);
  }
  ring(kit, 'trim', STONE, [0, SPRING, 0.24], [r, r + 0.32], {
    steps: kit.fine ? 28 : 14,
    soffit: kit.fine ? 0.3 : 0,
    rim: 0.24,
  });
  kit.box('trim', tinted(STONE, 1.06), [0, SPRING + r - 0.04, 0.2], [0.27, 0.46, 0.22]);
  if (kit.fine) reveal(kit, DOORWAY, deep, STONE);
  const z = kit.fine ? back : 0.02;
  kit.box('solid', tinted(DOOR, 0.6), [0, foot, z - 0.05], [DOORWAY.w, SPRING - foot, 0.1]);
  kit.box('solid', DOOR, [0, foot, z + 0.01], [1.24, 2.16, 0.07]);
  for (const side of [-1, 1]) {
    for (const [y, h] of [
      [0.62, 0.62],
      [1.6, 0.8],
    ]) {
      panel(kit, side * 0.29, y, z + 0.05, 0.42, h);
    }
    const [low, high] = [lit(0xd98a3e, 0.5), lit(0xffc27e, 1.05)];
    kit.sheet(INDOORS, low, [side * 0.79 - 0.085, foot + 0.72, z + 0.012], [0.17, 0, 0], [0, 1.4, 0], high);
    for (let i = 1; i < 4; i++)
      kit.box('solid', DOOR, [side * 0.79, foot + 0.72 + i * 0.35, z + 0.02], [0.17, 0.025, 0.02]);
  }
  kit.box('solid', tinted(DOOR, 1.2), [0, 2.6, z + 0.03], [DOORWAY.w, 0.09, 0.12]);
  raisedWord(kit, art.number, [0, 2.69, z + 0.04], [0.98, 0.41], 0.025, 0x4a2c12);
  kit.box('solid', tinted(DOOR, 1.2), [0, SPRING - 0.06, z + 0.03], [DOORWAY.w, 0.08, 0.12]);
  kit.shape(BLIND, INDOORS, tinted(0xffffff, 0.92), [0, SPRING, z + 0.005], [r * 2, r, 1]);
  for (const at of [r * 0.42, r * 0.97])
    ring(kit, 'solid', DOOR, [0, SPRING, z + 0.05], [at - 0.03, at + 0.03], { steps: 20 });
  for (let i = 1; i < 8; i++) {
    const a = (i * Math.PI) / 8;
    kit.rod(
      'solid',
      DOOR,
      [Math.cos(a) * r * 0.4, SPRING + Math.sin(a) * r * 0.4, z + 0.04],
      [Math.cos(a) * r, SPRING + Math.sin(a) * r, z + 0.04],
      0.019
    );
  }
  const brass = 0xc0924a;
  kit.box('iron', brass, [0, 1.36, z + 0.1], [0.3, 0.075, 0.02]);
  kit.ball('iron', brass, [0, 2.24, z + 0.12], [0.06, 0.06, 0.05]);
  ring(kit, 'iron', brass, [0, 2.13, z + 0.13], [0.07, 0.1], { to: Math.PI * 2, steps: 16 });
  kit.ball('iron', brass, [0.5, 1.4, z + 0.13], [0.045, 0.045, 0.045]);
  for (const side of [-1, 1]) {
    const x = side * 1.66;
    kit.rod('iron', IRON, [x, 3.1, 0.24], [x, 3.1, 0.6], 0.02);
    gasLantern(kit, [x, 2.7, 0.6], 0.62, 0.08);
  }
  kit.light({ colour: 0xffb761, intensity: 0.42, reach: 7, size: 0.8 }, [0, 2.8, 1.2]);
}

function drawingRoom(kit: StreetKit) {
  const [wide, tall, out] = [4.2, 3.72, 0.78];
  const windows: Pane[] = [-1.17, 1.17].map((x) => ({ x, foot: 1.17, lamp: true }));
  kit.at(4.7, 0, 0, 0, () => {
    if (kit.fine) {
      const holes = windows.map(({ x, foot }) => ({ x, y: foot, ...PANE }));
      pierced(wide, tall, holes, (x0, y0, x1, y1) =>
        kit.sheet('trim', tinted(STONE, 0.78), [x0, y0, out], [x1 - x0, 0, 0], [0, y1 - y0, 0], STONE)
      );
      for (const side of [-1, 1]) {
        const from = side < 0 ? 0 : out;
        kit.sheet(
          'trim',
          tinted(STONE, 0.6),
          [(side * wide) / 2, 0, from],
          [0, 0, side < 0 ? out : -out],
          [0, tall, 0],
          tinted(STONE, 0.8)
        );
      }
      for (let i = 1; i < 6; i++) kit.box('trim', tinted(STONE, 0.5), [0, i * 0.19, out + 0.001], [wide, 0.014, 0.004]);
    } else kit.box('trim', STONE, [0, 0, out / 2], [wide, tall, out]);
    for (const pane of windows) sashWindow(kit, pane, out);
    ledge(kit, STONE, [0, 3.6, 0], [wide + 0.16, 0.16, out + 0.14]);
    ledge(kit, 0x3c4146, [0, 3.76, 0], [wide + 0.3, 0.12, out + 0.26]);
    if (!kit.fine) return;
    for (const x of [-1.17, 1.17]) windowBox(kit, kit.extra, [x, 1.17, out + 0.18], 1.3, [0xb8323c, 0xd7cdb6]);
    for (let i = 0; i <= 30; i++)
      kit.rod('iron', IRON, [(i / 30 - 0.5) * wide, 3.88, out + 0.14], [(i / 30 - 0.5) * wide, 4.5, out + 0.14], 0.012);
    kit.box('iron', IRON, [0, 4.5, out + 0.14], [wide + 0.05, 0.04, 0.05]);
  });
}

function areaRailings(kit: StreetKit) {
  const [from, to, z] = [2.05, 7.3, 1.78];
  kit.box('trim', tinted(STONE, 0.72), [(from + to) / 2, 0, z], [to - from + 0.2, 0.2, 0.26]);
  kit.at(0, 0.2, 0, 0, () => railings(kit, [from, z], [to, z], 1.15, IRON));
  for (const x of [from, 4.15, 6.25, to]) {
    kit.rod('iron', IRON, [x, 0.2, z], [x, 1.42, z], 0.032);
    if (kit.fine) kit.ball('iron', GILT, [x, 1.47, z], [0.055, 0.07, 0.055]);
    else kit.bud('iron', GILT, [x, 1.47, z], 0.06, 0);
  }
}

export function bakerHouse(set: SetKit, art: BakerArt) {
  const { kit } = set;
  if (kit.fine) {
    const heights = [FLOORS[1], FLOORS[2] - FLOORS[1], TOP - FLOORS[2]];
    FLOORS.forEach((base, floor) => {
      const holes = floor
        ? UPSTAIRS.filter(({ foot }) => foot > base && foot < base + heights[floor]).map(({ x, foot }) => ({
            x,
            y: foot - base,
            ...PANE,
          }))
        : [SHOP_HOLE, DOORWAY];
      const skin = wallSkin(kit, tinted(BRICK, 0.82 + floor * 0.09), tinted(BRICK, 0.9 + floor * 0.09), heights[floor]);
      kit.at(0, base, 0, 0, () => pierced(WIDE, heights[floor], holes, skin));
    });
    for (const side of [-1, 1]) {
      const from = side < 0 ? -8 : 0;
      kit.sheet(
        'wall',
        tinted(BRICK, 0.7),
        [(side * WIDE) / 2, 0, from],
        [0, 0, side < 0 ? 8 : -8],
        [0, 11.4, 0],
        tinted(BRICK, 0.85),
        wallUv(0, 0, 8, 11.4)
      );
    }
    const r = DOORWAY.w / 2;
    ring(kit, 'wall', tinted(BRICK, 0.9), [0, SPRING, 0.004], [r + 0.05, r * 1.42], { steps: 28 });
  } else kit.box('wall', BRICK, [0, 0, -4], [WIDE, TOP, 8]);
  for (const x of [-7.28, -1.98, 1.98, 7.28]) pilaster(kit, x);
  crown(kit);
  for (const pane of UPSTAIRS) {
    if (pane.x === STUDY.x && pane.foot === STUDY.foot) studyWindow(kit);
    else sashWindow(kit, pane);
  }
  kit.at(SHOP.x, 0, 0, 0, () => bookshop(set, art));
  doorway(kit, art);
  drawingRoom(kit);
  areaRailings(kit);
  kit.box('iron', IRON, [0, 5.41, 0.13], [3.96, 0.83, 0.26]);
  kit.pane(art.plate, 0, 5.46, 0.265, 3.85, 0.73);
  if (kit.fine) {
    kit.rod('iron', 0x2b2d30, [-1.68, 0.3, 0.1], [-1.68, 10.1, 0.1], 0.05);
    kit.shape(DISC, 'iron', IRON, [6.6, 3.98, 0.02], [0.12, 0.12, 1]);
  }
}
