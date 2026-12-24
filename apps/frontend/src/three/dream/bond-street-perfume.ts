import * as THREE from 'three';
import { HEART } from '../confections';
import { FINE_RING, RING } from '../front-shapes';
import { lathed, type Profile } from '../lathe';
import { modelled } from '../modelled';
import { makeRng, pickFloat } from '../rng';
import type { Point, StreetKit } from '../street-kit';
import { pipe } from './holborn-teapot';

const GOLD = 0xf2c25c;
const LEVEL: Point = [-Math.PI / 2, 0, 0];
const WHITE = new THREE.Color(1, 1, 1);

const FLASK: Profile = [
  [1.45, 0],
  [1.72, 0.14],
  [2.02, 0.7],
  [2.2, 1.5],
  [2.22, 2.3],
  [2.08, 3.1],
  [2, 3.3],
  [1.98, 3.34],
  [1.72, 3.9],
  [1.2, 4.42],
  [0.74, 4.66],
];
const FULL = 3.32;

function flask(sides: number) {
  const shape = lathed(FLASK, sides);
  const { position } = shape.attributes;
  const color = new Float32Array(position.count * 3);
  const [deep, blush, clear] = [0xff2f8a, 0xff8fc0, 0xffeaf3].map((hex) => new THREE.Color(hex));
  const dye = new THREE.Color();
  for (let i = 0; i < position.count; i++) {
    const [x, y, z] = [position.getX(i), position.getY(i), position.getZ(i)];
    const flute = Math.abs(Math.cos(Math.atan2(x, z) * 7));
    const cut = 1 + 0.055 * flute * Math.min(1, y * 2, (4.66 - y) * 1.4);
    position.setXYZ(i, x * cut, y, z * cut);
    if (y < FULL) dye.copy(deep).lerp(blush, (y / FULL) * 0.85);
    else dye.copy(clear);
    dye.lerp(clear, flute ** 6 * 0.4).toArray(color, i * 3);
  }
  shape.setAttribute('color', new THREE.BufferAttribute(color, 3));
  shape.computeVertexNormals();
  return shape;
}

const GEM = new THREE.IcosahedronGeometry(1, 0);

/** Glass, for the glossy mesh. Stands on y = 0, eight metres tall. */
export function perfume(kit: StreetKit, fine: boolean) {
  kit.shape(flask(fine ? 84 : 42), 'solid', WHITE, [0, 0, 0], [1, 1, 1]);
  const ring = fine ? FINE_RING : RING;
  for (const [y, r, thick] of [
    [0.06, 1.62, 1.4],
    [4.7, 0.86, 1.6],
    [5.5, 0.86, 1.6],
  ])
    kit.shape(ring, 'solid', GOLD, [0, y, 0], [r, r, thick], LEVEL);
  kit.shape(
    lathed(
      [
        [0.8, 4.66],
        [0.8, 5.52],
        [0.4, 5.6],
      ],
      fine ? 28 : 14
    ),
    'solid',
    GOLD,
    [0, 0, 0],
    [1, 1, 1]
  );
  kit.shape(GEM, 'solid', 0xffe3f0, [0, 6.72, 0], [1.22, 1.3, 1.22], [0.2, 0.4, 0]);
  kit.shape(GEM, 'solid', 0xffa8d0, [0, 6.72, 0.1], [0.8, 0.85, 1.2], [0.7, 0, 0.3]);
  pipe(
    kit,
    'solid',
    GOLD,
    [
      [-0.7, 5.1, 0.2],
      [-1.5, 5.2, 0.35],
    ],
    [0.2, 0.26],
    2
  );
  pipe(
    kit,
    'solid',
    0xffd9e8,
    [
      [0.7, 5.1, 0.2],
      [1.7, 5.3, 0.7],
      [2.5, 4.4, 1.2],
      [2.55, 3.3, 1.35],
    ],
    [0.15, 0.13]
  );
}

/** The bulb of the atomiser, hung by its neck from its own origin. */
export const bulb = (fine: boolean) =>
  modelled((kit) => {
    const round: Profile = [
      [0.06, -1.5],
      [0.42, -1.4],
      [0.72, -1.05],
      [0.8, -0.7],
      [0.66, -0.3],
      [0.3, -0.04],
      [0.18, 0.06],
    ];
    kit.shape(lathed(round, fine ? 24 : 12), 'solid', 0xff5aa6, [0, 0, 0], [1, 1, 1]);
    for (const [y, r] of [
      [-0.02, 0.3],
      [-0.7, 0.81],
    ])
      kit.shape(RING, 'solid', GOLD, [0, y, 0], [r, r, 0.8], LEVEL);
    kit.ball('solid', GOLD, [0, -1.56, 0], [0.16, 0.14, 0.16]);
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2;
      kit.rod('solid', i % 2 ? 0xffd9e8 : GOLD, [0, -1.6, 0], [Math.sin(a) * 0.2, -2.35, Math.cos(a) * 0.2], 0.04);
    }
  });

const PUFF = 5;

/** Every five seconds somebody we cannot see gives the bulb a squeeze. */
export function scent(group: THREE.Group, squeezed: THREE.Object3D, [x, y, z]: Point, count: number) {
  const mist = new THREE.InstancedMesh(
    HEART.clone(),
    new THREE.MeshStandardMaterial({ roughness: 0.45, emissive: 0xff5fa8, emissiveIntensity: 0.4 }),
    count
  );
  mist.name = 'scent-hearts';
  mist.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mist.frustumCulled = false;
  const rng = makeRng(505);
  const shades = [0xff8fbf, 0xffc6dd, 0xfff0f6, 0xff5fa8].map((hex) => new THREE.Color(hex));
  const flights = Array.from({ length: count }, (_, i) => {
    mist.setColorAt(i, shades[i % shades.length]);
    return {
      late: rng() * 0.7,
      up: pickFloat(rng, -0.5, 2.6),
      out: pickFloat(rng, 3.4, 7.6),
      near: pickFloat(rng, 0, 4),
    };
  });
  group.add(mist);
  const heart = new THREE.Object3D();
  return (t: number) => {
    const at = (t + 2.2) % PUFF;
    const press = Math.max(0, Math.sin(Math.min(1, at / 0.55) * Math.PI));
    squeezed.scale.set(1 - press * 0.3, 1 + press * 0.08, 1 - press * 0.3);
    flights.forEach(({ late, up, out, near }, i) => {
      const life = Math.max(0, Math.min(1, (at - 0.15 - late * 0.4) / 4.2));
      const gone = 1 - (1 - life) ** 2.4;
      heart.position.set(x - gone * out, y + gone * up + life * 0.9, z + gone * near);
      heart.rotation.set(0, Math.sin(t + i) * 0.5, Math.sin(t * 1.3 + i * 2) * 0.35);
      heart.scale.setScalar(Math.max(0.0001, (0.28 + gone * 0.62) * Math.min(1, life * 10, (1 - life) * 4)));
      heart.updateMatrix();
      mist.setMatrixAt(i, heart.matrix);
    });
    mist.instanceMatrix.needsUpdate = true;
  };
}
