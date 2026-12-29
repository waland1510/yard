import * as THREE from 'three';
import { WHOLE } from './court-kit';
import type { Profile } from './lathe';
import { patchMaterial } from './material-patch';
import { modelled } from './modelled';
import { posed } from './stagecraft/bank-limb';
import type { StillLook, StillPose } from './still-figure';
import { BULB, lit, type Point, type StreetKit } from './street-kit';
import { besom } from './wizard-besoms';
import { glazed, spun } from './wizard-lathe';
import { flyingOwl } from './wizard-owls';

/** A round trip through the air, seen from above. A negative speed flies the other way. */
export interface Flight {
  centre: Point;
  radius: number;
  /** Metres a second. */
  speed: number;
  from?: number;
}

function along({ centre: [x, y, z], radius, speed, from = 0 }: Flight, t: number, holder: THREE.Object3D) {
  const angle = from + (t * speed) / radius;
  const way = Math.sign(speed);
  holder.position.set(x + Math.cos(angle) * radius, y + Math.sin(t * 0.8 + from) * 0.45, z + Math.sin(angle) * radius);
  holder.rotation.set(0, Math.atan2(-Math.sin(angle) * way, Math.cos(angle) * way), 0.22 * way, 'YXZ');
}

const BEATING = `#include <begin_vertex>
float reach = abs(wing);
float swing = step(.001, reach) * (.16 + sin(beat * 6.5 + float(gl_InstanceID) * 2.1 - reach * .9) * .6);
float lift = swing * sign(wing);
transformed.xy = vec2(transformed.x * cos(lift) - transformed.y * sin(lift), transformed.x * sin(lift) + transformed.y * cos(lift));`;
const BEATEN = `#include <beginnormal_vertex>
float tilt = step(.001, abs(wing)) * sign(wing) * (.16 + sin(beat * 6.5 + float(gl_InstanceID) * 2.1 - abs(wing) * .9) * .6);
objectNormal.xy = vec2(objectNormal.x * cos(tilt) - objectNormal.y * sin(tilt), objectNormal.x * sin(tilt) + objectNormal.y * cos(tilt));`;

export function owls(group: THREE.Group, flights: readonly Flight[], fine = true) {
  const beat = { value: 0 };
  const plumage = patchMaterial(
    new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, side: THREE.DoubleSide }),
    'owls:beat',
    (shader) => {
      shader.uniforms.beat = beat;
      shader.vertexShader = shader.vertexShader
        .replace('void main() {', 'attribute float wing;\nuniform float beat;\nvoid main() {')
        .replace('#include <beginnormal_vertex>', BEATEN)
        .replace('#include <begin_vertex>', BEATING);
    }
  );
  const flock = new THREE.InstancedMesh(flyingOwl(0xa98f70, fine), plumage, flights.length);
  flock.name = 'post-owls';
  flock.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  flock.frustumCulled = false;
  group.add(flock);
  const owl = new THREE.Object3D();
  owl.scale.setScalar(1.5);
  return (t: number) => {
    beat.value = t;
    flights.forEach((flight, i) => {
      along(flight, t, owl);
      owl.updateMatrix();
      flock.setMatrixAt(i, owl.matrix);
    });
    flock.instanceMatrix.needsUpdate = true;
  };
}

const ASTRIDE: StillPose = {
  hips: 0.16,
  lean: 0.62,
  nod: -0.3,
  feet: [
    [0.15, -0.36, -0.5],
    [-0.15, -0.3, -0.62],
  ],
  hands: [
    [0.05, 0.1, 0.62],
    [-0.05, 0.1, 0.46],
  ],
  curl: 1.5,
};

function streaming(kit: StreetKit, [x, y, z]: Point, [wide, end, long]: Point, colour: number, folds: number) {
  const [rows, columns] = [8, 6];
  const at: number[] = [];
  const index: number[] = [];
  for (let i = 0; i <= rows; i++)
    for (let k = 0; k <= columns; k++) {
      const [v, u] = [i / rows, k / columns - 0.5];
      const ripple = Math.sin(v * 7 + u * folds) * 0.07 * v;
      at.push(u * (wide + (end - wide) * v ** 0.7), ripple - 0.16 * v ** 1.6 - Math.abs(u) * 0.24 * (1 - v), -v * long);
      if (i === rows || k === columns) continue;
      const [here, below] = [i * (columns + 1) + k, (i + 1) * (columns + 1) + k];
      index.push(here, here + 1, below, here + 1, below + 1, below);
    }
  const cloth = new THREE.BufferGeometry();
  cloth.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
  cloth.setIndex(index);
  cloth.computeVertexNormals();
  kit.shape(cloth, 'solid', colour, [x, y, z], WHOLE);
  cloth.dispose();
}

const flier = (robe: number, scarf: number): StillLook => ({
  skin: 0xd9a681,
  hair: 0x5a3420,
  hairstyle: 'long',
  hat: { kind: 'wizard', colour: robe },
  cut: 'coat',
  coat: robe,
  legs: 0x241f2c,
  shoes: 0x17141a,
  shirt: 0xe8dcc0,
  trim: scarf,
  scarf,
});

const [GOWN, CROWN] = [
  spun(
    [
      [0, 0],
      [0.27, 0.02],
      [0.2, 0.4],
      [0.09, 0.72],
      [0, 0.74],
    ],
    7
  ),
  spun(
    [
      [0, 0],
      [0.27, 0.01],
      [0.13, 0.06],
      [0, 0.5],
    ],
    7
  ),
];

function sketched(kit: StreetKit, robe: number, scarf: number) {
  kit.shape(GOWN, 'solid', robe, [0, 0.02, -0.3], WHOLE, [0.55, 0, 0]);
  for (const side of [-1, 1]) {
    kit.rod('solid', robe, [side * 0.16, 0.56, 0.04], [side * 0.05, 0.08, 0.56], 0.06);
    kit.rod('solid', 0x241f2c, [side * 0.12, 0.06, -0.2], [side * 0.15, -0.34, -0.56], 0.06);
  }
  kit.ball('solid', scarf, [0, 0.65, 0.1], [0.12, 0.06, 0.12]);
  kit.ball('solid', 0xd9a681, [0, 0.79, 0.15], [0.105, 0.13, 0.11]);
  kit.shape(CROWN, 'solid', robe, [0, 0.86, 0.13], WHOLE, [-0.3, 0, 0]);
}

export function broomRider(group: THREE.Group, flight: Flight, robe: number, scarf: number, fine = true) {
  const shape = modelled((kit) => {
    kit.shape(
      besom({ wood: 0x7a4f2e, straw: 0xb98a4a, tie: scarf }, fine ? 9 : 5),
      'solid',
      0xffffff,
      [0, 0, -1.35],
      [1.5, 1.5, 1.5],
      [Math.PI / 2, 0, 0]
    );
    if (fine) posed(kit, flier(robe, scarf), ASTRIDE, { at: [0, 0.02, -0.28] });
    else sketched(kit, robe, scarf);
    streaming(kit, [0, 0.55, -0.16], [0.44, 0.98, 1.15], robe, 9);
    streaming(kit, [0.09, 0.64, -0.12], [0.13, 0.17, 0.95], scarf, 3);
  });
  const rider = new THREE.Mesh(
    shape,
    new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side: THREE.DoubleSide })
  );
  rider.name = 'broom-rider';
  group.add(rider);
  return (t: number) => along(flight, t, rider);
}

const WAX: Profile = [
  [0, 0],
  [0.042, 0],
  [0.05, 0.03],
  [0.048, 0.8],
  [0.053, 0.94],
  [0.044, 1],
  [0, 0.97],
];
const candle = (sides: number) =>
  glazed(WAX, sides, (up, turn) => {
    const warm = up ** 3;
    const drip = 1 - 0.14 * Math.max(0, Math.sin(turn * 3 + 0.6)) * up;
    return new THREE.Color(1 + warm * 0.5, (0.94 + warm * 0.12) * drip, (0.84 - warm * 0.24) * drip);
  });
const [NEAR_CANDLE, FAR_CANDLE] = [candle(9), candle(4)];
const BURNING = glazed(
  [
    [0, 0],
    [0.62, 0.1],
    [0.95, 0.27],
    [0.86, 0.42],
    [0.44, 0.7],
    [0.12, 0.92],
    [0, 1],
  ],
  7,
  (up) => new THREE.Color(1, 0.62 + 0.38 * (1 - Math.abs(up - 0.3)), 0.3 + 0.9 * Math.max(0, 0.45 - up))
);

function flame(kit: StreetKit, [x, y, z]: Point, tall: number, strength = 3) {
  if (!kit.fine) {
    kit.shape(BULB, 'glow', lit(0xffb84e, strength), [x, y + tall * 0.55, z], [tall * 0.2, tall * 0.5, tall * 0.2]);
    return;
  }
  kit.shape(BURNING, 'glow', lit(0xffc46a, strength), [x, y + tall * 0.1, z], [tall * 0.2, tall * 0.9, tall * 0.2]);
  kit.rod('trim', 0x1a1412, [x, y - tall * 0.05, z], [x, y + tall * 0.14, z], tall * 0.026);
}

function waxCandle(kit: StreetKit, [x, y, z]: Point, wide: number, tall: number, wax = 0xf4ead0) {
  const across = wide / 0.1;
  kit.shape(kit.fine ? NEAR_CANDLE : FAR_CANDLE, 'trim', wax, [x, y, z], [across, tall, across]);
}

/** Candles that hang in the air. */
export function candles(kit: StreetKit, spots: readonly Point[]) {
  for (const [x, y, z] of spots) {
    const tall = 0.3 + ((x * 7.3 + z * 3.1) % 1) * 0.12;
    waxCandle(kit, [x, y, z], 0.1, tall);
    flame(kit, [x, y + tall * 0.99, z], 0.22);
  }
}
