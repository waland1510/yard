import * as THREE from 'three';
import { raiseFronts } from './carved-front';
import { Grove, underLeaves } from './foliage';
import { DRESSED, PORTLAND } from './giant-order';
import { groundMaterial } from './ground-surfaces';
import type { Steps } from './in-turns';
import { markLamp } from './lamp-light';
import {
  type MetalFinishes,
  palaceLantern,
  palacePier,
  palaceRailings,
  raiseMetal,
  sentryBox,
} from './palace-ironwork';
import { palaceStone } from './palace-stone';
import { makeRng, pickFloat, pickFrom } from './rng';
import { type Layer, type Point, type Shade, StreetKit, tinted } from './street-kit';
import { memorialAhead, victoriaMemorial } from './victoria-memorial';

const FENCE = -14.69;
const LEVEL = 0.073;
const PIERS = [5.402, 11.071, 18.64, 27.54] as const;
const SOIL = 0x2b2019;
const KERB = 0xb4ab9b;
const HEDGE = 0x3b5a30;
const GARDEN = { x: 48.9, from: -41.2, to: -18.35, high: 2.8, piers: 5 } as const;
const IRON = 0x191b1f;
const EDGING = 0.27;
const FLOODS = [
  [0, -33.9, 4.1],
  [-17, -37.9, 3.9],
  [17, -37.9, 3.9],
  [-33, -36.9, 3.9],
  [33, -36.9, 3.9],
] as const;
const GERANIUMS = [0xd2263a, 0xc21f35, 0xe0485a, 0xd98a3a] as const;

function forecourt(group: THREE.Group) {
  const ground = new StreetKit(true);
  ground.floor('paving', 0xb9b2a8, -62, -8.4, 62, -5.33, LEVEL);
  ground.floor('road', 0xffffff, -62, -54.3, 62, -8.4, LEVEL);
  const finishes = {
    paving: groundMaterial('paving', { quality: 'high', wet: true, vertexColors: true }),
    road: groundMaterial('asphalt', {
      quality: 'high',
      wet: true,
      vertexColors: true,
      tint: new THREE.Color(1.75, 0.74, 0.6),
    }),
  };
  for (const [layer, batch] of ground.layers) {
    const mesh = new THREE.Mesh(batch.geometry(), layer === 'paving' ? finishes.paving : finishes.road);
    mesh.receiveShadow = true;
    group.add(mesh);
  }
}

/** Box all the way round, so that no side of the bed ends in the open. */
function edging(grove: Grove, [x, z]: readonly [number, number], [wide, deep]: readonly [number, number]) {
  const [across, down] = [Math.round(wide / EDGING), Math.round(deep / EDGING)];
  const bush = (dx: number, dz: number, i: number) =>
    grove.bush([x + dx, 0.29 + (i % 3) * 0.012, z + dz], [0.36, 0.29, 0.34], HEDGE, { cards: 14 });
  for (const end of [-1, 1]) {
    for (let i = 0; i <= across; i++) bush((i / across - 0.5) * wide, (end * deep) / 2, i);
    for (let i = 1; i < down; i++) bush((end * wide) / 2, (i / down - 0.5) * deep, i);
  }
}

function floodlight(metal: StreetKit, x: number, z: number) {
  const [lean, hub] = [0.62, 0.3];
  const [up, away] = [Math.sin(lean), Math.cos(lean)];
  metal.at(x, LEVEL, z, 0, () => {
    const head = (off: number, size: Point, layer: Layer, colour: Shade) =>
      metal.slab(layer, colour, [0, hub + off * up, -off * away], size, [lean, 0, 0]);
    metal.box('iron', IRON, [0, 0, 0], [0.56, 0.045, 0.3]);
    for (const side of [-1, 1]) {
      metal.box('iron', IRON, [side * 0.3, 0, 0], [0.028, hub + 0.05, 0.055]);
      metal.rod('iron', IRON, [side * 0.32, hub, 0], [side * 0.24, hub, 0], 0.026);
    }
    head(0, [0.5, 0.33, 0.17], 'iron', IRON);
    head(-0.115, [0.36, 0.22, 0.07], 'iron', IRON);
    for (let i = -2; i <= 2; i++)
      metal.slab('iron', IRON, [i * 0.08, hub - 0.16 * up, 0.16 * away], [0.014, 0.2, 0.05], [lean, 0, 0]);
    head(0.092, [0.55, 0.38, 0.03], 'iron', IRON);
    head(0.1, [0.47, 0.3, 0.03], 'glow', tinted(0xffcf86, 1.7));
  });
}

function flowerBeds(stone: StreetKit, grove: Grove, side: number) {
  const luck = makeRng(1840 + side);
  const [from, to, back, front] = [8.7, 17.5, -13.15, -11.45];
  const middle = (side * (from + to)) / 2;
  const deep = (back + front) / 2;
  stone.box('solid', KERB, [middle, 0, deep], [to - from + 0.5, 0.17, front - back + 0.5]);
  stone.box('solid', SOIL, [middle, 0.02, deep], [to - from + 0.2, 0.17, front - back + 0.2]);
  edging(grove, [middle, deep], [to - from - 0.12, front - back - 0.12]);
  for (let i = 0; i < 88; i++) {
    const x = side * (from + 0.2 + ((i * 0.618034) % 1) * (to - from - 0.4));
    const z = back + 0.3 + ((i + 0.5) / 88) * (front - back - 0.6);
    const tall = pickFloat(luck, 0.2, 0.32);
    grove.bush([x, 0.17 + tall * 0.6, z], [0.24, tall, 0.24], 0x44702f, { cards: 14 });
    const colour = Math.abs(i / 88 - 0.5) < 0.12 ? 0xf0d9b8 : pickFrom(luck, GERANIUMS);
    for (let k = 0; k < 2; k++) {
      const [dx, dz] = [pickFloat(luck, -0.14, 0.14), pickFloat(luck, -0.12, 0.12)];
      grove.bush([x + dx, 0.24 + tall * 1.5, z + dz], [0.12, 0.09, 0.12], colour, { spray: 'blossom', cards: 8 });
    }
  }
}

function planting(stone: StreetKit, grove: Grove) {
  const luck = makeRng(1911);
  for (const side of [-1, 1]) {
    flowerBeds(stone, grove, side);
    for (let i = 0; i < 12; i++) {
      const x = side * (11.4 + i * 2.4);
      stone.box('solid', underLeaves(HEDGE), [x, 0, -19.8], [2.4, 1.02, 0.66]);
      grove.hedge([x, 0.02, -19.8], [2.44, 1.12, 0.84], HEDGE);
    }
    for (let i = 0; i < 7; i++) {
      const [x, z] = [side * (39 + ((i * 7.3) % 15) / 4), -10.5 - i * 3.9];
      grove.tree('plane', [x, 0, z], pickFloat(luck, 12, 16), pickFrom(luck, [0x587038, 0x4c6535, 0x657a3c]), 0.5);
    }
  }
}

function gardenWalls(stone: StreetKit, grove: Grove) {
  const { x, from, to, high, piers } = GARDEN;
  const run = to - from;
  const shaded = tinted(PORTLAND, 0.84);
  for (const side of [-1, 1])
    stone.at(side * x, 0, (from + to) / 2, (-side * Math.PI) / 2, () => {
      stone.box('wall', shaded, [0, 0, 0], [run, high, 0.42], PORTLAND);
      stone.box('solid', tinted(PORTLAND, 0.8), [0, 0, 0], [run, 0.4, 0.56], DRESSED);
      stone.box('solid', DRESSED, [0, high, 0], [run, 0.14, 0.62]);
      stone.box('solid', DRESSED, [0, high + 0.14, 0], [run, 0.1, 0.4]);
      for (let i = 0; i <= piers; i++) {
        const at = (i / piers - 0.5) * (run - 0.8);
        stone.box('wall', shaded, [at, 0, 0], [0.76, high + 0.34, 0.76], PORTLAND);
        stone.box('solid', tinted(PORTLAND, 0.8), [at, 0, 0], [0.92, 0.46, 0.92], DRESSED);
        stone.box('solid', DRESSED, [at, high + 0.34, 0], [1, 0.16, 1]);
        stone.box('solid', DRESSED, [at, high + 0.5, 0], [0.6, 0.12, 0.6]);
        stone.ball('solid', DRESSED, [at, high + 0.86, 0], [0.29, 0.29, 0.29]);
      }
    });
  const evergreens = 11;
  for (const side of [-1, 1])
    for (let i = 0; i < evergreens; i++) {
      const z = from + 0.8 + ((i + 0.5) / evergreens) * (run - 1.6);
      const tall = 1.5 + ((i * 5) % 7) * 0.13;
      grove.bush([side * (x + 1.9 + (i % 2) * 0.7), high + 0.1, z], [1.5, tall, 1.5], i % 3 ? 0x2f4a2a : 0x3b5a30, {
        cards: 90,
      });
    }
}

export function* palaceGrounds(group: THREE.Group, finishes: MetalFinishes): Steps<(time: number) => void> {
  forecourt(group);
  const metal = new StreetKit(true);
  const stone = palaceStone(metal);
  yield;
  const grove = new Grove(makeRng(1837), 2);
  for (const side of [-1, 1]) {
    PIERS.forEach((offset, i) => {
      const height = i === 0 ? 5.431 : 4.171;
      const x = side * offset;
      palacePier(stone, metal, [x, FENCE], height);
      palaceLantern(metal, [x, height, FENCE], i === 0 ? 1.15 : 0.95);
      if (i < 3)
        markLamp(group, { colour: 0xffc070, intensity: 0.62, reach: 11, size: 0.4 }, { x, y: height + 0.7, z: FENCE });
      const next = PIERS[i + 1];
      if (next) palaceRailings(stone, metal, side * (offset + 0.7), side * (next - 0.7), FENCE);
    });
    sentryBox(stone, side * 7.399, -13.109);
    yield;
    markLamp(group, { colour: 0xffbf65, intensity: 0.22, reach: 8, size: 0.4 }, { x: side * 4.6, y: 3.7, z: -12.6 });
  }
  planting(stone, grove);
  gardenWalls(stone, grove);
  yield* memorialAhead();
  victoriaMemorial(stone, metal, 34, -15.2);
  stone.post('solid', 0xe6e2d8, [0, 19.4, -42], 0.075, 6.2);
  metal.ball('solid', 0xe0aa45, [0, 25.66, -42], [0.13, 0.13, 0.13]);
  for (const [x, z, intensity] of FLOODS) {
    floodlight(metal, x, z);
    markLamp(group, { colour: 0xffc27a, intensity, reach: 25, size: 3, key: true }, { x, y: 0.45, z: z - 0.5 });
  }
  markLamp(group, { colour: 0xfff0d6, intensity: 0.7, reach: 16, size: 1 }, { x: 28.5, y: 1.4, z: -7.6 });
  raiseFronts(stone, { recipe: { kind: 'stone', seed: 1703, wear: 0.55 }, shine: 1.5 }, group);
  raiseMetal(metal, finishes, group);
  return grove.addTo(group);
}
