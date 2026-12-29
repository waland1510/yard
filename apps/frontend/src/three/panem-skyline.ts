import * as THREE from 'three';
import { DISC, DRUM } from './front-shapes';
import { gateBird } from './panem-gate-bird';
import type { PanemArt } from './panem-houses-parts';
import { GOLD, METAL } from './panem-houses-parts';
import { domeFor } from './panem-houses-shapes';
import { makeRng, pickFloat, pickFrom } from './rng';
import { lit, type StreetKit, tinted } from './street-kit';

type Rng = () => number;

const TOWERS = [0xf2e8d8, 0xe6d3b4, 0xefe0c8, 0xd8cbbd, 0xf6ecdc];
const [ROCK, SNOW] = [0x7b8794, 0xf4f6fa];

/** A crag one unit high, with ridges that a cone does not have. */
function crag(sides: number) {
  const rng = makeRng(83);
  const ring = (r: number, y: number) =>
    Array.from({ length: sides }, (_, i) => {
      const turn = (i / sides) * Math.PI * 2;
      const reach = r * (i % 2 ? 0.66 : 1) * pickFloat(rng, 0.86, 1.14);
      return new THREE.Vector3(Math.cos(turn) * reach, y + pickFloat(rng, -0.05, 0.05), Math.sin(turn) * reach);
    });
  const rings = [ring(1, 0), ring(0.62, 0.34), ring(0.3, 0.68)];
  const peak = new THREE.Vector3(0.03, 1, 0);
  const at: number[] = [];
  const add = (...points: THREE.Vector3[]) => {
    for (const { x, y, z } of points) at.push(x, y, z);
  };
  for (let i = 0; i < sides; i++) {
    const next = (i + 1) % sides;
    for (let k = 0; k < 2; k++) {
      const [low, high] = [rings[k], rings[k + 1]];
      add(low[next], low[i], high[i]);
      add(low[next], high[i], high[next]);
    }
    add(rings[2][next], rings[2][i], peak);
  }
  const rock = new THREE.BufferGeometry();
  rock.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
  rock.computeVertexNormals();
  return rock;
}
const [CRAG, ROUGH_CRAG] = [crag(9), crag(5)];

function mountains(kit: StreetKit, rng: Rng) {
  const rock = kit.fine ? CRAG : ROUGH_CRAG;
  for (const [z, count, reach, tall] of [
    [178, 7, 88, 62],
    [152, 6, 74, 36],
  ])
    for (let i = 0; i < count; i++) {
      const x = ((i + 0.5) / count - 0.5) * reach * 2 + pickFloat(rng, -6, 6);
      const h = tall * pickFloat(rng, 0.66, 1.12);
      const wide = h * pickFloat(rng, 0.62, 0.82);
      const spin = pickFloat(rng, 0, 6);
      kit.shape(rock, 'trim', ROCK, [x, -2, z], [wide, h, wide], [0, spin, 0]);
      if (z > 160)
        kit.shape(rock, 'trim', SNOW, [x, -2 + h * 0.52, z], [wide * 0.5, h * 0.485, wide * 0.5], [0, spin, 0]);
    }
}

function ribbons(kit: StreetKit, w: number, d: number, from: number, to: number) {
  const step = 5.4;
  for (let y = from + 2; y < to - 3; y += step) {
    kit.sheet('trim', 0x4a5a68, [-w / 2 + w * 0.09, y, d / 2 + 0.06], [w * 0.82, 0, 0], [0, 1.9, 0]);
    kit.box('trim', 0xfaf3e6, [0, y + 1.95, 0], [w + 0.5, 0.5, d + 0.5]);
  }
}

function setbackTower(kit: StreetKit, wall: number, w: number, h: number) {
  let [wide, foot] = [w, 0];
  for (const share of [0.52, 0.28, 0.2]) {
    const tall = h * share;
    kit.box('trim', wall, [0, foot, 0], [wide, tall, wide * 0.8]);
    for (const x of [-0.32, 0, 0.32])
      kit.box('trim', tinted(wall, 1.12), [x * wide, foot, 0], [wide * 0.09, tall + 1.4, wide * 0.8 + 0.9]);
    for (const x of [-0.16, 0.16])
      kit.sheet(
        'trim',
        0x56656f,
        [x * wide - wide * 0.07, foot + 2, wide * 0.4 + 0.1],
        [wide * 0.14, 0, 0],
        [0, tall - 4, 0]
      );
    foot += tall;
    wide *= 0.68;
  }
  kit.box(METAL, GOLD, [0, foot, 0], [wide * 0.6, 1.4, wide * 0.6]);
  kit.rod(METAL, GOLD, [0, foot, 0], [0, foot + h * 0.2, 0], 0.3);
}

function domed(kit: StreetKit, wall: number, r: number, h: number) {
  kit.shape(DRUM, 'trim', wall, [0, 0, 0], [r, h, r]);
  for (let i = 0; i < 11; i++) {
    const turn = ((i - 5) / 11) * Math.PI;
    kit.at(0, 0, 0, turn, () => {
      kit.box('trim', 0xfaf3e6, [0, h * 0.45, r], [r * 0.11, h * 0.5, 1.2]);
      kit.sheet('trim', 0x56656f, [r * 0.09, h * 0.48, r * 0.985], [r * 0.12, 0, 0], [0, h * 0.42, 0]);
    });
  }
  kit.shape(DRUM, 'trim', 0xfaf3e6, [0, h * 0.94, 0], [r * 1.09, h * 0.08, r * 1.09]);
  kit.shape(domeFor(kit), METAL, GOLD, [0, h * 1.02, 0], [r * 0.98, r * 0.92, r * 0.98]);
  kit.shape(DRUM, 'trim', 0xfaf3e6, [0, h * 1.02 + r * 0.86, 0], [r * 0.2, r * 0.34, r * 0.2]);
  kit.shape(domeFor(kit), METAL, GOLD, [0, h * 1.02 + r * 1.2, 0], [r * 0.22, r * 0.22, r * 0.22]);
  kit.rod(METAL, GOLD, [0, h + r * 1.3, 0], [0, h + r * 1.9, 0], 0.25);
}

function birdGate(kit: StreetKit, wall: number, h: number) {
  for (const side of [-1, 1]) {
    kit.box('trim', wall, [side * 8, 0, 0], [6, h, 6]);
    for (const x of [-1.7, 0, 1.7]) kit.box('trim', 0xfaf3e6, [side * 8 + x, 0, 0], [0.7, h, 7]);
  }
  kit.box('trim', wall, [0, h, 0], [23, h * 0.22, 7]);
  kit.box('trim', 0xfaf3e6, [0, h * 1.22, 0], [24, 1.2, 8]);
  kit.shape(gateBird(kit), METAL, GOLD, [0, h * 1.22 + 2.3, 0], [11.5, 11.5, 11.5]);
}

function hovercraft(kit: StreetKit, size: number) {
  const hull = 0x8d99a4;
  kit.ball('trim', hull, [0, 0, 0], [size, size * 0.15, size * 0.42]);
  kit.ball('trim', tinted(hull, 0.72), [size * 0.36, size * 0.09, 0], [size * 0.34, size * 0.12, size * 0.2]);
  for (const side of [-1, 1]) {
    kit.slab(
      'trim',
      tinted(hull, 0.84),
      [-size * 0.3, 0, side * size * 0.5],
      [size * 0.66, size * 0.05, size * 0.46],
      [side * 0.24, side * 0.3, 0]
    );
    kit.shape(
      DRUM,
      'trim',
      tinted(hull, 0.6),
      [-size * 0.34, -size * 0.11, side * size * 0.6],
      [size * 0.17, size * 0.1, size * 0.17]
    );
    kit.shape(
      DISC,
      'glow',
      lit(0x8ff6ee, 1.3),
      [-size * 0.34, -size * 0.112, side * size * 0.6],
      [size * 0.14, size * 0.14, 1],
      [Math.PI / 2, 0, 0]
    );
  }
  kit.slab(
    'trim',
    tinted(hull, 0.66),
    [-size * 0.8, size * 0.16, 0],
    [size * 0.3, size * 0.3, size * 0.03],
    [0, 0, 0.4]
  );
  kit.shape(
    DISC,
    'glow',
    lit(0x8ff6ee, 1.2),
    [size * 0.1, -size * 0.152, 0],
    [size * 0.2, size * 0.2, 1],
    [Math.PI / 2, 0, 0]
  );
}

/** What a dark thread of stone in pale paving leads to: the Capitol, and the mountains that hide it. */
export function capitolSkyline(kit: StreetKit, rng: Rng, arm: number, art: PanemArt) {
  mountains(kit, rng);
  kit.at(pickFloat(rng, -4, 4), 0, 120, Math.PI, () => {
    const lots = [-50, -35, -20, 20, 35, 50];
    for (const [i, x] of lots.entries())
      kit.at(x + pickFloat(rng, -3, 3), 0, pickFloat(rng, -8, 4), 0, () => {
        const [wall, luck] = [pickFrom(rng, TOWERS), rng()];
        const near = Math.abs(x) < 25;
        if (luck < 0.3 && !near) return domed(kit, wall, pickFloat(rng, 6, 8), pickFloat(rng, 20, 28));
        const [w, h] = [pickFloat(rng, 10, 13), pickFloat(rng, near ? 30 : 38, near ? 44 : 62)];
        if (i % 2) {
          kit.box('trim', wall, [0, 0, 0], [w, h, w * 0.7]);
          ribbons(kit, w, w * 0.7, 0, h);
          kit.shape(domeFor(kit), METAL, GOLD, [0, h, 0], [w * 0.34, w * 0.3, w * 0.34]);
        } else setbackTower(kit, wall, w, h);
      });
    if (arm % 2) domed(kit, 0xf6ecdc, 11, 24);
    else birdGate(kit, 0xf2e8d8, 22);
  });
  if (arm % 3 !== 1)
    kit.at(
      pickFloat(rng, 10, 20) * (rng() < 0.5 ? -1 : 1),
      pickFloat(rng, 40, 50),
      pickFloat(rng, 88, 104),
      pickFloat(rng, -0.5, 0.5),
      () => hovercraft(kit, 8)
    );
  if (arm === 0) kit.sheet('cutout', 0xffffff, [-3.4, 0.012, 3.4], [6.8, 0, 0], [0, 0, -6.8], 0xffffff, art.seal);
}
