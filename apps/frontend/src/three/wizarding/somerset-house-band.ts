import * as THREE from 'three';
import { FINE_RING } from '../front-shapes';
import { ICE_LEVEL } from '../ice-skaters';
import { lathed } from '../lathe';
import { markRestless } from '../mesh-flags';
import { modelled } from '../modelled';
import { clay, sculpt } from '../sculpture';
import { BULB, lit, type Point } from '../street-kit';
import { contactMaterial, SHAPES } from '../street-puppet-shapes';
import type { Stage } from '../world-set';

const SNOW = 0xeef3ff;
const COAL = 0x17141c;
const WOOD = 0x8a4a20;
const BRASS = 0xd9a441;
const MAESTRO: Point = [5.0, ICE_LEVEL, -9.7];
const CELLO: Point = [6.9, ICE_LEVEL + 0.12, -9.6];

const LANTERNS: readonly (readonly [x: number, y: number, z: number, size: number])[] = [
  [-3.1, 5.6, -9, 0.85],
  [3.9, 5.3, -10, 0.9],
  [-6.6, 4.1, -10.5, 1],
  [7.4, 4.9, -12, 1.05],
  [-9.6, 6.6, -14, 1.15],
  [10.8, 7.3, -15.5, 1.2],
  [-12.6, 4.4, -17, 1.15],
  [13.4, 4.3, -18.5, 1.2],
  [-7.9, 8.6, -19, 1.2],
  [8.2, 7.9, -20, 1.25],
  [-15.2, 7.9, -21, 1.3],
  [15.6, 8.1, -22, 1.3],
];

const snowman = (fine: boolean) =>
  modelled((kit) => {
    const round = new THREE.SphereGeometry(1, fine ? 22 : 11, fine ? 16 : 8);
    for (const [y, r] of [
      [0.5, 0.58],
      [1.22, 0.42],
      [1.78, 0.29],
    ])
      kit.shape(round, 'solid', SNOW, [0, y, 0], [r, r * 0.94, r]);
    kit.shape(
      new THREE.ConeGeometry(0.045, 0.36, 8),
      'solid',
      0xe8792b,
      [0, 1.79, 0.43],
      [1, 1, 1],
      [Math.PI / 2, 0, 0]
    );
    for (const side of [-1, 1]) {
      kit.ball('solid', COAL, [side * 0.1, 1.88, 0.25], [0.035, 0.04, 0.03]);
      kit.shape(
        new THREE.ConeGeometry(0.09, 0.2, 5),
        'solid',
        0xb31e35,
        [side * 0.09, 1.51, 0.34],
        [1, 1, 0.6],
        [0, 0, side * 1.57]
      );
      for (const z of [-0.42, -0.5])
        kit.shape(
          new THREE.ConeGeometry(0.17, 0.75, 4),
          'solid',
          COAL,
          [side * 0.17, 0.85, z],
          [1, 1, 0.3],
          [Math.PI - 0.25, 0, 0]
        );
    }
    for (let i = 0; i < 5; i++)
      kit.bud('solid', COAL, [(i - 2) * 0.05, 1.655 + Math.abs(i - 2) * 0.016, 0.265], 0.022, i);
    for (const y of [1.08, 1.28, 0.62]) kit.bud('solid', COAL, [0, y, y < 1 ? 0.57 : 0.42], 0.045, 0);
    kit.shape(
      lathed(
        [
          [0.4, 2.0],
          [0.4, 2.035],
          [0.23, 2.045],
          [0.25, 2.5],
          [0, 2.51],
        ],
        fine ? 24 : 12
      ),
      'solid',
      COAL,
      [0, 0, 0],
      [1, 1, 1],
      [-0.08, 0, 0.09]
    );
    kit.shape(FINE_RING, 'solid', 0xb31e35, [-0.18, 2.09, -0.16], [0.235, 0.235, 1], [Math.PI / 2 - 0.08, 0.09, 0]);
    kit.rod('solid', 0x4a3323, [-0.36, 1.3, 0.05], [-0.74, 1.62, 0.3], 0.028);
    kit.rod('solid', 0x4a3323, [-0.74, 1.62, 0.3], [-0.84, 1.78, 0.32], 0.016);
    kit.rod('solid', 0x4a3323, [-0.74, 1.62, 0.3], [-0.92, 1.66, 0.36], 0.016);
  });

const baton = () =>
  modelled((kit) => {
    kit.rod('solid', 0x4a3323, [0, 0, 0], [0.4, 0.24, 0.24], 0.028);
    kit.rod('solid', 0x4a3323, [0.4, 0.24, 0.24], [0.46, 0.4, 0.26], 0.016);
    kit.rod('solid', 0xfff2d6, [0.36, 0.2, 0.22], [0.5, 0.66, 0.5], 0.013);
    kit.shape(BULB, 'solid', lit(0xffd58a, 5), [0.505, 0.68, 0.51], [0.04, 0.04, 0.04]);
  });

const CASE = clay(
  [
    { at: [0, 0.42, 0], size: [0.33, 0.34, 0.3] },
    { at: [0, 0.92, 0], size: [0.26, 0.26, 0.27] },
    { at: [0, 0.68, 0], size: [0.19, 0.3, 0.25] },
  ],
  0.1
);

const cello = (fine: boolean) =>
  modelled((kit) => {
    const body = sculpt(CASE, {
      low: [-0.5, -0.04, -0.46],
      high: [0.5, 1.34, 0.46],
      cell: fine ? 0.045 : 0.09,
      colour: new THREE.Color(WOOD),
      patina: new THREE.Color(0x3c1a0c),
    });
    kit.shape(body, 'solid', 0xffffff, [0, 0, 0], [1, 1, 0.4]);
    kit.box('solid', COAL, [0, 0.78, 0.13], [0.075, 0.98, 0.03]);
    kit.box('solid', 0x5e2f14, [0, 1.12, 0.06], [0.08, 0.72, 0.07]);
    kit.shape(FINE_RING, 'solid', 0x5e2f14, [0, 1.9, 0.1], [0.05, 0.07, 1.4], [0, Math.PI / 2, 0]);
    kit.box('solid', 0xd9b27a, [0, 0.55, 0.12], [0.2, 0.1, 0.03]);
    kit.rod('solid', BRASS, [0, 0.1, 0], [0, -0.12, 0], 0.014);
    for (const side of [-1, 1]) {
      for (const y of [1.76, 1.84]) kit.rod('solid', COAL, [0, y, 0.06], [side * 0.13, y, 0.06], 0.014);
      kit.rod('solid', COAL, [side * 0.15, 0.48, 0.122], [side * 0.13, 0.72, 0.112], 0.012);
      kit.rod('solid', 0xf4ead2, [side * 0.02, 0.24, 0.165], [side * 0.012, 1.86, 0.13], 0.004);
    }
  });

/** Hung on nothing, with snow on its roof. */
const lantern = (fine: boolean) =>
  modelled((kit) => {
    const corners = Array.from({ length: 6 }, (_, i) => (i / 6) * Math.PI * 2);
    for (const turn of corners) {
      const [x, z] = [Math.sin(turn), Math.cos(turn)];
      kit.rod('solid', BRASS, [x * 0.17, 0, z * 0.17], [x * 0.24, 0.5, z * 0.24], 0.018);
      if (fine)
        kit.shape(
          new THREE.ConeGeometry(0.03, 0.17, 4),
          'solid',
          0xcfe6ff,
          [x * 0.29, 0.44, z * 0.29],
          [1, 1, 1],
          [Math.PI, 0, 0]
        );
    }
    kit.shape(new THREE.CylinderGeometry(0.2, 0.13, 0.07, 6), 'solid', BRASS, [0, -0.03, 0], [1, 1, 1]);
    kit.shape(new THREE.ConeGeometry(0.34, 0.24, 6), 'solid', 0x4a3a6a, [0, 0.62, 0], [1, 1, 1]);
    kit.shape(
      new THREE.SphereGeometry(1, fine ? 14 : 8, fine ? 8 : 5),
      'solid',
      SNOW,
      [0, 0.62, 0],
      [0.31, 0.15, 0.31]
    );
    kit.shape(FINE_RING, 'solid', BRASS, [0, 0.84, 0], [0.075, 0.075, 1]);
  });

export function snowLanterns({ group, fine, onTick }: Stage) {
  const [snow, flame] = [
    new THREE.InstancedMesh(
      lantern(fine),
      new THREE.MeshStandardMaterial({ vertexColors: true, emissive: 0xff8a30, emissiveIntensity: 0.12 }),
      LANTERNS.length
    ),
    new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.215, 0.15, 0.47, 6).translate(0, 0.25, 0),
      new THREE.MeshBasicMaterial({ color: lit(0xffa347, 2.6) }),
      LANTERNS.length
    ),
  ];
  snow.material.userData.surface = 'none';
  const place = new THREE.Object3D();
  for (const [mesh, name] of [
    [snow, 'snow-lanterns'],
    [flame, 'lantern-flames'],
  ] as const) {
    mesh.name = name;
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.frustumCulled = false;
    group.add(mesh);
  }
  onTick((t) => {
    LANTERNS.forEach(([x, y, z, size], i) => {
      place.position.set(x + 0.25 * Math.sin(t * 0.31 + i * 2), y + 0.28 * Math.sin(t * 0.55 + i * 1.3), z);
      place.rotation.set(0.05 * Math.sin(t * 0.7 + i), t * 0.2 + i, 0);
      place.scale.setScalar(size * 1.2);
      place.updateMatrix();
      snow.setMatrixAt(i, place.matrix);
      flame.setMatrixAt(i, place.matrix);
    });
    snow.instanceMatrix.needsUpdate = true;
    flame.instanceMatrix.needsUpdate = true;
  });
}

/** A snowman leads, and the cello plays itself. */
export function winterBand({ group, fine, onTick }: Stage) {
  const paint = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, side: THREE.DoubleSide });
  paint.userData.surface = 'none';
  const raise = (shape: THREE.BufferGeometry, name: string, [x, y, z]: Point, yaw: number) => {
    const mesh = new THREE.Mesh(shape, paint);
    mesh.name = name;
    mesh.position.set(x, y, z);
    mesh.rotation.y = yaw;
    mesh.castShadow = fine;
    mesh.receiveShadow = fine;
    group.add(mesh);
    return mesh;
  };
  raise(snowman(fine), 'snowman', MAESTRO, -0.55);
  const arm = raise(baton(), 'snowman-baton', [MAESTRO[0] + 0.3, MAESTRO[1] + 1.32, MAESTRO[2] + 0.2], -0.55);
  const shades = new THREE.InstancedMesh(SHAPES.shade('far'), contactMaterial(), 2);
  shades.name = 'band-shade';
  [MAESTRO, CELLO].forEach(([x, , z], i) => {
    const flat = new THREE.Object3D();
    flat.position.set(x, ICE_LEVEL + 0.012, z);
    flat.scale.setScalar(i ? 0.5 : 0.95);
    flat.updateMatrix();
    shades.setMatrixAt(i, flat.matrix);
  });
  group.add(shades);
  const strings = raise(cello(fine), 'cello', [0, 0, 0], 0);
  const bow = raise(
    modelled((kit) => {
      kit.rod('solid', 0x5e2f14, [-0.55, 0.03, 0], [0.55, 0.03, 0], 0.014);
      kit.rod('solid', 0xf4ead2, [-0.53, 0, 0], [0.53, 0, 0], 0.009);
      kit.box('solid', COAL, [0.5, -0.01, 0], [0.09, 0.05, 0.03]);
    }),
    'cello-bow',
    [0, 0, 0],
    0
  );
  const player = new THREE.Group();
  player.add(strings, bow);
  player.position.set(...CELLO);
  player.rotation.y = -0.5;
  group.add(player);
  for (const mesh of [arm, strings, bow]) markRestless(mesh);
  onTick((t) => {
    const beat = t * 2.1;
    arm.rotation.z = 0.25 + 0.42 * Math.sin(beat);
    arm.rotation.y = -0.55 + 0.35 * Math.sin(beat * 0.5);
    player.rotation.z = 0.07 * Math.sin(beat * 0.5);
    player.position.y = CELLO[1] + 0.05 + 0.04 * Math.sin(beat);
    bow.position.set(0.4 * Math.sin(beat), 0.42 + 0.03 * Math.sin(beat * 0.5), 0.175);
    bow.rotation.z = 0.12 * Math.sin(beat * 0.25);
  });
}
