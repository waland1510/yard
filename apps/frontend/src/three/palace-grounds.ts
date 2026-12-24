import * as THREE from 'three';
import { raiseFronts } from './carved-front';
import { Grove } from './foliage';
import { groundMaterial } from './ground-surfaces';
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
import { StreetKit, tinted } from './street-kit';
import { victoriaMemorial } from './victoria-memorial';

const FENCE = -14.69;
const LEVEL = 0.073;
const PIERS = [5.402, 11.071, 18.64, 27.54] as const;
const SOIL = 0x2b2019;
const KERB = 0xb4ab9b;
const HEDGE = 0x3b5a30;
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

function flowerBeds(stone: StreetKit, grove: Grove, side: number) {
  const luck = makeRng(1840 + side);
  const [from, to, back, front] = [8.7, 17.5, -13.15, -11.45];
  const middle = (side * (from + to)) / 2;
  const deep = (back + front) / 2;
  stone.box('solid', KERB, [middle, 0, deep], [to - from + 0.5, 0.17, front - back + 0.5]);
  stone.box('solid', SOIL, [middle, 0.02, deep], [to - from + 0.2, 0.17, front - back + 0.2]);
  for (let i = 0; i < 5; i++) {
    const x = side * (from + ((i + 0.5) * (to - from)) / 5);
    for (const z of [back, front]) {
      stone.box('solid', 0x161d11, [x, 0.17, z], [1.7, 0.27, 0.16]);
      grove.hedge([x, 0.17, z], [1.76, 0.33, 0.26], HEDGE);
    }
  }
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
      stone.box('solid', 0x161d11, [x, 0, -19.8], [2.4, 1.02, 0.66]);
      grove.hedge([x, 0.02, -19.8], [2.44, 1.12, 0.84], HEDGE);
    }
    for (let i = 0; i < 7; i++) {
      const [x, z] = [side * (39 + ((i * 7.3) % 15) / 4), -10.5 - i * 3.9];
      grove.tree('plane', [x, 0, z], pickFloat(luck, 12, 16), pickFrom(luck, [0x587038, 0x4c6535, 0x657a3c]), 0.5);
    }
  }
}

export function palaceGrounds(group: THREE.Group, finishes: MetalFinishes): (time: number) => void {
  forecourt(group);
  const stone = palaceStone();
  const metal = new StreetKit(true);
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
    markLamp(group, { colour: 0xffbf65, intensity: 0.22, reach: 8, size: 0.4 }, { x: side * 4.6, y: 3.7, z: -12.6 });
  }
  planting(stone, grove);
  victoriaMemorial(stone, metal, 34, -15.2);
  stone.post('solid', 0xe6e2d8, [0, 19.4, -42], 0.075, 6.2);
  metal.ball('solid', 0xe0aa45, [0, 25.66, -42], [0.13, 0.13, 0.13]);
  for (const [x, z, strength] of [
    [0, -34.4, 3.4],
    [-17, -38.4, 3.2],
    [17, -38.4, 3.2],
    [-33, -37.4, 3.2],
    [33, -37.4, 3.2],
  ]) {
    stone.box('solid', tinted(0x2a2b2e, 1), [x, 0, z + 0.5], [0.7, 0.34, 0.4]);
    markLamp(group, { colour: 0xffc27a, intensity: strength, reach: 25, size: 1.4, key: true }, { x, y: 1.1, z });
  }
  markLamp(group, { colour: 0xfff0d6, intensity: 0.7, reach: 16, size: 1 }, { x: 28.5, y: 1.4, z: -7.6 });
  raiseFronts(stone, { recipe: { kind: 'stone', seed: 1703, wear: 0.55 }, shine: 1.5 }, group);
  raiseMetal(metal, finishes, group);
  return grove.addTo(group);
}
