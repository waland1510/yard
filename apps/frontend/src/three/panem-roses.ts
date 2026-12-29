import * as THREE from 'three';
import { bushInStreet } from './foliage';
import { CONE, DRUM, FINE_RING } from './front-shapes';
import { lathed, type Profile } from './lathe';
import { GOLD } from './panem-fire';
import { LAUREL } from './panem-houses-shapes';
import { bevelled, turned } from './street-furniture';
import { type Layer, type Point, type Shade, type StreetKit, shade, tinted } from './street-kit';

export const ROSE = 0xf7f3ea;
const LEAVES = [0x3d6a34, 0x4e7c40, 0x33572d];
const [STEM, EARTH] = [0x456534, 0x4a3b30];
const [CREAM, GRANITE] = [0xf1ebdf, 0x25262b];
const UP = new THREE.Vector3(0, 1, 0);

const CUT = [
  [0.52, -0.34, 0.66, 0],
  [0.96, 0.05, 0.94, 0],
  [0.96, 0.23, 1.03, 0],
  [0.66, 0.05, 0.56, 1],
  [0.74, 0.36, 1, 1],
  [0.46, 0.2, 0.55, 2],
  [0.45, 0.5, 1, 2],
  [0.2, 0.34, 0.58, 3],
  [0, 0.58, 0.98, 3],
] as const;

function bloom(sides: number) {
  const made = lathed(
    CUT.map(([radius, y]) => [radius, y] as const),
    sides
  );
  const { position } = made.attributes;
  const tones = new Float32Array(position.count * 3);
  for (let i = 0; i < position.count; i++) {
    const [, , light, ring] = CUT[i % CUT.length];
    const around = (Math.floor(i / CUT.length) / sides) * Math.PI * 2;
    const wave = Math.cos(around * (ring < 2 ? 5 : 3) + ring * 1.4);
    const wide = 1 + wave * 0.09;
    position.setXYZ(i, position.getX(i) * wide, position.getY(i) + wave * 0.05, position.getZ(i) * wide);
    tones.fill(light + wave * 0.03, i * 3, i * 3 + 3);
  }
  made.setAttribute('color', new THREE.BufferAttribute(tones, 3));
  made.computeVertexNormals();
  return made;
}

const BLOOM = bloom(8);
const aim = new THREE.Quaternion();
const roll = new THREE.Quaternion();
const tilt = new THREE.Euler();

function rose(kit: StreetKit, layer: Layer, colour: Shade, at: Point, way: THREE.Vector3, size: number, spin: number) {
  if (!kit.fine) return kit.bud(layer, colour, at, size * 1.3, spin);
  tilt.setFromQuaternion(aim.setFromUnitVectors(UP, way.normalize()).multiply(roll.setFromAxisAngle(UP, spin)));
  kit.shape(BLOOM, layer, colour, at, [size, size, size], [tilt.x, tilt.y, tilt.z]);
}

interface Finish {
  stone?: Layer;
  metal?: Layer;
}

export function blooms(kit: StreetKit, [x, y, z]: Point, size: number, colour: Shade = ROSE, layer: Layer = 'trim') {
  const [wide, high] = [size * 0.46, size * 0.37];
  const count = kit.fine ? 21 : 9;
  for (let i = 0; i < count; i++) {
    const [lean, spin] = [Math.acos(1 - (1.5 * (i + 0.5)) / count), i * 2.4 + x];
    const way = new THREE.Vector3(Math.sin(lean) * Math.cos(spin), Math.cos(lean), Math.sin(lean) * Math.sin(spin));
    const reach = 0.94 + ((i * 5) % 7) * 0.02;
    const at: Point = [x + way.x * wide * reach, y + way.y * high * reach, z + way.z * wide * reach];
    const tone = shade(colour)
      .clone()
      .multiplyScalar(0.93 + (i % 3) * 0.035);
    rose(kit, layer, tone, at, way, size * (0.072 + (i % 4) * 0.006), spin);
  }
}

export function roses(kit: StreetKit, at: Point, size: number, colour: Shade = ROSE, layer: Layer = 'trim') {
  const [x, y, z] = at;
  const [wide, high] = [size * 0.46, size * 0.37];
  const core = kit.fine ? 0.64 : 0.9;
  kit.clump(layer, kit.fine ? STEM : LEAVES[0], [x, y, z], [wide * core, high * core, wide * core], x + z);
  if (kit.fine)
    bushInStreet(
      kit,
      kit.extra,
      { size: [wide, high, wide], colours: LEAVES, spray: 'broad', cards: 96, leaf: size * 0.3 },
      at
    );
  blooms(kit, at, size, colour, layer);
}

const URN: Profile = [
  [0.23, 0.46],
  [0.24, 0.485],
  [0.2, 0.505],
  [0.12, 0.53],
  [0.1, 0.56],
  [0.13, 0.585],
  [0.13, 0.605],
  [0.11, 0.62],
  [0.24, 0.68],
  [0.36, 0.78],
  [0.44, 0.9],
  [0.475, 1.02],
  [0.5, 1.07],
  [0.545, 1.09],
  [0.555, 1.12],
  [0.545, 1.145],
  [0.5, 1.15],
  [0.47, 1.12],
  [0.001, 1.06],
];

export function lathedUrn(kit: StreetKit, size: number, { stone = 'trim', metal = 'iron' }: Finish = {}) {
  kit.shape(bevelled(0.72, 0.16, 0.72, 0.02), stone, GRANITE, [0, 0.08 * size, 0], [size, size, size]);
  kit.shape(bevelled(0.56, 0.3, 0.56, 0.025), stone, CREAM, [0, 0.31 * size, 0], [size, size, size]);
  kit.shape(turned('rose urn', URN, 34), stone, CREAM, [0, 0, 0], [size, size, size]);
  kit.shape(FINE_RING, metal, GOLD, [0, 0.95 * size, 0], [0.468 * size, 0.468 * size, 0.2 * size], [Math.PI / 2, 0, 0]);
  for (let i = 0; i < 12; i++) {
    const turn = (i / 12) * Math.PI * 2;
    kit.at(0, 0, 0, turn, () =>
      kit.shape(
        LAUREL,
        metal,
        tinted(GOLD, i % 2 ? 0.85 : 1),
        [0, 0.66 * size, 0.22 * size],
        [0.3 * size, 0.27 * size, 0.3 * size],
        [0.72, 0, 0]
      )
    );
  }
}

export function plainUrn(kit: StreetKit, size: number, { stone = 'trim', metal = 'iron' }: Finish = {}) {
  kit.box(stone, GRANITE, [0, 0, 0], [0.72 * size, 0.16 * size, 0.72 * size]);
  kit.box(stone, CREAM, [0, 0.16 * size, 0], [0.56 * size, 0.3 * size, 0.56 * size]);
  kit.shape(CONE, stone, CREAM, [0, 1.12 * size, 0], [0.5 * size, -0.72 * size, 0.5 * size]);
  kit.shape(DRUM, stone, CREAM, [0, 1.06 * size, 0], [0.54 * size, 0.1 * size, 0.54 * size]);
  kit.shape(DRUM, metal, GOLD, [0, 0.98 * size, 0], [0.5 * size, 0.05 * size, 0.5 * size]);
}

export function roseUrn(kit: StreetKit, [x, y, z]: Point, size = 1, { stone = 'trim', metal = stone }: Finish = {}) {
  kit.at(x, y, z, 0, () => {
    (kit.fine ? lathedUrn : plainUrn)(kit, size, { stone, metal });
    roses(kit, [0, 1.3 * size, 0], 1.2 * size, ROSE, stone);
  });
}

export function roseBed(kit: StreetKit, [x, y, z]: Point, [w, d]: readonly [number, number], layer: Layer = 'solid') {
  const [kerb, high] = [0.13, 0.26];
  for (const side of [-1, 1]) {
    kit.box(layer, CREAM, [x, y, z + side * (d / 2 - kerb / 2)], [w, high, kerb]);
    kit.box(layer, CREAM, [x + side * (w / 2 - kerb / 2), y, z], [kerb, high, d - kerb * 2]);
  }
  kit.floor(layer, EARTH, x - w / 2 + kerb, z - d / 2 + kerb, x + w / 2 - kerb, z + d / 2 - kerb, y + high * 0.7);
  const bushes = Math.max(1, Math.round((w - 0.3) / 0.86));
  const each = (w - 0.3) / bushes;
  for (let i = 0; i < bushes; i++) {
    const [bx, tall] = [x + (i - (bushes - 1) / 2) * each, 0.3 + ((i * 3) % 4) * 0.03];
    const [wide, deep] = [each * 0.5, d * 0.4];
    kit.clump(
      layer,
      kit.fine ? STEM : LEAVES[i % 3],
      [bx, y + high + tall * 0.6, z],
      kit.fine ? [wide * 0.72, tall * 0.8, deep * 0.72] : [wide * 0.96, tall, deep * 0.92],
      i
    );
    if (kit.fine)
      bushInStreet(
        kit,
        kit.extra,
        { size: [wide, tall, deep], colours: LEAVES, spray: 'broad', cards: 84, leaf: 0.3 },
        [bx, y + high + tall * 0.8, z]
      );
    const count = kit.fine ? 9 : 3;
    for (let k = 0; k < count; k++) {
      const spin = k * 2.4 + i * 1.1;
      const out = Math.sqrt((k + 0.4) / count) * 0.92;
      const way = new THREE.Vector3(Math.cos(spin) * out, Math.sqrt(1 - out ** 2) + 0.12, Math.sin(spin) * out);
      const at: Point = [bx + way.x * wide * 0.96, y + high + tall * (0.8 + way.y * 0.86), z + way.z * deep * 0.96];
      const blush = (i + k) % 7 === 6 ? 0xf3dcdc : ROSE;
      rose(kit, layer, blush, at, way, 0.082 + (k % 3) * 0.007, spin);
    }
  }
}
