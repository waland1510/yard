import type * as THREE from 'three';
import { raiseFronts } from './carved-front';
import { underLeaves } from './foliage';
import { RING } from './front-shapes';
import { markLamp } from './lamp-light';
import { metalFinishes, palaceLantern, raiseMetal } from './palace-ironwork';
import { onPlot, railedOff } from './park-plot';
import { makeRng } from './rng';
import { castBin, slattedBench } from './street-furniture';
import { StreetKit, tinted } from './street-kit';

const STONE = 0xc9b896;
const DRESSED = 0xd8c9aa;
const IRON = 0x1b3029;
const GILT = 0xc39444;
const DEPTH = -10;
const PIER = 3.92;
const LEAF = 3.4;
const AJAR = 1.16;
const WALKED = 41;

function spear(metal: StreetKit, x: number, y: number, z: number, size: number) {
  metal.slab(
    'solid',
    GILT,
    [x, y + size * 0.42, z],
    [size * 0.3, size * 0.3, size * 0.3],
    [0, Math.PI / 4, Math.PI / 4]
  );
  metal.rod('solid', GILT, [x, y + size * 0.4, z], [x, y + size, z], size * 0.09);
}

function roundel(metal: StreetKit, x: number, y: number, z: number) {
  metal.shape(RING, 'iron', IRON, [x, y, z], [0.24, 0.24, 0.16]);
  metal.shape(RING, 'solid', tinted(GILT, 0.8), [x, y, z + 0.01], [0.18, 0.18, 0.1]);
  for (let i = 0; i < 5; i++) {
    const angle = (i / 5) * Math.PI * 2 + Math.PI / 2;
    metal.ball('solid', GILT, [x + Math.cos(angle) * 0.075, y + Math.sin(angle) * 0.075, z], [0.058, 0.058, 0.03]);
  }
  metal.ball('solid', tinted(GILT, 0.7), [x, y, z + 0.02], [0.03, 0.03, 0.025]);
}

function pier(stone: StreetKit, metal: StreetKit, side: number) {
  const x = side * PIER;
  stone.box('solid', tinted(STONE, 0.8), [x + side * 0.11, 0, DEPTH], [1.2, 0.32, 1.42], STONE);
  stone.box('solid', DRESSED, [x + side * 0.065, 0.32, DEPTH], [1.11, 0.12, 1.24]);
  for (let i = 0; i < 8; i++) {
    stone.box('wall', tinted(STONE, 0.9 + (i % 3) * 0.05), [x, 0.44 + i * 0.4, DEPTH], [0.98, 0.385, 0.98]);
    stone.box('solid', tinted(STONE, 0.62), [x, 0.44 + i * 0.4 + 0.38, DEPTH], [0.93, 0.025, 0.93]);
  }
  for (const [y, wide, thick] of [
    [3.64, 1.08, 0.09],
    [3.73, 1.22, 0.1],
    [3.83, 1.38, 0.13],
    [3.96, 1.2, 0.1],
    [4.06, 0.86, 0.16],
  ])
    stone.slab('solid', DRESSED, [x, y + thick / 2, DEPTH], [wide, thick, wide]);
  roundel(metal, x, 2.38, DEPTH + 0.52);
  palaceLantern(metal, [x, 4.2, DEPTH], 0.92);
}

function leaf(metal: StreetKit) {
  const crest = (t: number) => 3.3 - 0.66 * Math.sin(t * Math.PI);
  for (const x of [0.04, LEAF - 0.04]) metal.slab('iron', IRON, [x, 1.72, 0], [0.075, 3.3, 0.075]);
  for (const y of [0.24, 0.58, 1.92, 2.34]) metal.slab('iron', IRON, [LEAF / 2, y, 0], [LEAF, 0.05, 0.045]);
  const bars = 22;
  for (let i = 1; i < bars; i++) {
    const t = i / bars;
    const x = t * LEAF;
    metal.rod('iron', IRON, [x, 0.12, 0], [x, crest(t) + 0.06, 0], 0.011);
    spear(metal, x, crest(t) + 0.04, 0, 0.15);
    const [a, b] = [crest((i - 1) / bars), crest(t)];
    metal.rod('iron', IRON, [x - LEAF / bars, a, 0], [x, b, 0], 0.016);
    if (i % 2) metal.shape(RING, 'iron', IRON, [x, 2.13, 0], [0.13, 0.17, 0.12]);
    if (i % 2 === 0) metal.shape(RING, 'iron', IRON, [x, 0.41, 0], [0.12, 0.14, 0.1]);
    if (i % 4 === 2) metal.ball('solid', GILT, [x, 2.13, 0], [0.032, 0.032, 0.02]);
  }
  metal.slab('iron', IRON, [LEAF - 0.14, 1.24, 0], [0.24, 0.32, 0.09]);
  for (const side of [-1, 1]) {
    metal.slab('solid', GILT, [LEAF - 0.1, 1.24, side * 0.05], [0.07, 0.2, 0.012]);
    metal.rod('solid', GILT, [LEAF - 0.1, 1.27, side * 0.05], [LEAF - 0.1, 1.27, side * 0.1], 0.014);
    metal.slab('solid', GILT, [LEAF - 0.15, 1.27, side * 0.105], [0.14, 0.026, 0.022]);
  }
  for (const y of [0.46, 1.7, 2.94]) metal.slab('iron', IRON, [0.01, y, 0], [0.11, 0.1, 0.11]);
}

function railings(stone: StreetKit, metal: StreetKit, side: number) {
  const [from, to] = [4.42, 60];
  for (const [near, far] of railedOff(side, from, to)) {
    stone.box('solid', tinted(STONE, 0.72), [side * ((near + far) / 2), 0, DEPTH], [far - near, 0.2, 0.3], STONE);
    for (const y of [0.34, 1.78, 2.02])
      metal.slab('iron', IRON, [side * ((near + far) / 2), y, DEPTH], [far - near, 0.035, 0.045]);
    for (const end of [near + 0.05, far - 0.05])
      if (end > 5 && end < WALKED) {
        metal.slab('iron', IRON, [side * end, 1.22, DEPTH], [0.075, 2.1, 0.075]);
        metal.ball('iron', IRON, [side * end, 2.36, DEPTH], [0.07, 0.08, 0.07]);
      }
  }
  for (let i = 0; from + i * 0.145 < to; i++) {
    const out = from + 0.08 + i * 0.145;
    const x = side * out;
    if ((out > WALKED && i % 2) || onPlot(side, out, 0.12)) continue;
    const post = i % 20 === 19;
    if (post) {
      metal.slab('iron', IRON, [x, 1.22, DEPTH], [0.075, 2.1, 0.075]);
      metal.ball('iron', IRON, [x, 2.36, DEPTH], [0.07, 0.08, 0.07]);
      metal.rod('iron', IRON, [x, 1.5, DEPTH], [x, 0.1, DEPTH - 0.7], 0.018);
      continue;
    }
    metal.slab('iron', IRON, [x, 1.21, DEPTH], [0.021, 2.04, 0.021], [0, Math.PI / 4, 0]);
    if (out < WALKED) spear(metal, x, 2.2, DEPTH, 0.13);
    if (out < 15) metal.slab('iron', IRON, [x + side * 0.0725, 0.55, DEPTH], [0.014, 0.7, 0.014]);
    if (out < 12 && i % 2) metal.shape(RING, 'iron', IRON, [x, 1.9, DEPTH], [0.1, 0.1, 0.09]);
  }
}

function overthrow(metal: StreetKit, rise: (x: number) => number) {
  const steps = 28;
  const spot = (i: number, up: number): [number, number, number] => {
    const x = (i / steps - 0.5) * 6.96;
    return [x, rise(x) + up, DEPTH];
  };
  for (let i = 0; i < steps; i++) {
    for (const up of [-0.45, 0.45, 0.72])
      metal.rod('iron', IRON, spot(i, up), spot(i + 1, up), up === 0.72 ? 0.014 : 0.026);
    const [x, y] = spot(i + 0.5, 0.585);
    metal.shape(RING, 'iron', IRON, [x, y, DEPTH], [0.11, 0.12, 0.1]);
    if (i % 2) metal.ball('solid', tinted(GILT, 0.85), [x, y, DEPTH], [0.03, 0.03, 0.02]);
    const [tip, top] = spot(i, 0.72);
    spear(metal, tip, top, DEPTH, i % 4 === 2 ? 0.22 : 0.13);
  }
  const crown = rise(0) + 0.8;
  for (const [dx, tall] of [
    [-0.2, 0.2],
    [-0.1, 0.3],
    [0, 0.42],
    [0.1, 0.3],
    [0.2, 0.2],
  ]) {
    metal.rod('solid', GILT, [dx, crown, DEPTH], [dx * 1.5, crown + tall, DEPTH], 0.018);
    metal.ball('solid', GILT, [dx * 1.5, crown + tall, DEPTH], [0.034, 0.034, 0.034]);
  }
}

export function parkIronwork(group: THREE.Group, rise: (x: number) => number): void {
  const stone = new StreetKit(true, makeRng(1811));
  const metal = new StreetKit(true, makeRng(1812));
  for (const side of [-1, 1]) {
    pier(stone, metal, side);
    railings(stone, metal, side);
    metal.at(side * LEAF, 0, DEPTH, side > 0 ? Math.PI - AJAR : AJAR, () => leaf(metal));
    stone.box('solid', underLeaves(0x4b6430), [side * 2.52, 0.08, -15.25], [0.16, 0.34, 3.86]);
    slattedBench(stone, side * 6.5, -8.05, 0x6b4a30);
    markLamp(group, { colour: 0xffb752, intensity: 0.1, reach: 4 }, { x: side * PIER, y: 4.65, z: DEPTH + 0.63 });
  }
  castBin(stone, -9.1, -8.2);
  overthrow(metal, rise);
  raiseFronts(stone, { recipe: { kind: 'stone', seed: 1811, wear: 0.9 }, shine: 0.35 }, group);
  raiseMetal(metal, metalFinishes(), group);
}
