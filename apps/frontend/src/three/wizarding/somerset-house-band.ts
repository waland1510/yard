import * as THREE from 'three';
import { FINE_RING } from '../front-shapes';
import { ICE_LEVEL } from '../ice-skaters';
import { lathed, type Profile } from '../lathe';
import { markRestless } from '../mesh-flags';
import { modelled } from '../modelled';
import { BULB, lit, type Point } from '../street-kit';
import { contactMaterial, SHAPES } from '../street-puppet-shapes';
import { solidly } from '../throng';
import { fiddle, fiddleBow } from '../wizard-fiddles';
import type { Stage } from '../world-set';

const SNOW = 0xeef3ff;
const COAL = 0x17141c;
const BRASS = 0xd9a441;
const MAESTRO: Point = [5.0, ICE_LEVEL, -9.7];
const CELLO: Point = [6.9, ICE_LEVEL + 0.12, -9.6];
const CELLIST = { long: 1.12, varnish: 0x9a5226, deep: 0.085, spike: 0.15 };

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

function draped(
  [y, radius]: readonly [number, number],
  [middle, wide]: readonly [number, number],
  [top, hem]: readonly [number, number],
  taper: number,
  [across, down]: readonly [number, number]
) {
  const spots: number[] = [];
  const faces: number[] = [];
  for (let row = 0; row <= down; row++)
    for (let i = 0; i <= across; i++) {
      const [u, v] = [i / across - 0.5, row / down];
      const [polar, turn] = [top + (hem - top) * v, middle + u * wide * (1 - taper * v)];
      const out = radius * (1 + 0.012 * Math.cos(u * Math.PI * 6) * v);
      spots.push(
        Math.sin(turn) * Math.sin(polar) * out,
        y + Math.cos(polar) * out * 0.94,
        -Math.cos(turn) * Math.sin(polar) * out
      );
      if (row === down || i === across) continue;
      const a = row * (across + 1) + i;
      faces.push(a, a + across + 1, a + 1, a + 1, a + across + 1, a + across + 2);
    }
  const made = new THREE.BufferGeometry();
  made.setAttribute('position', new THREE.Float32BufferAttribute(spots, 3));
  made.setIndex(faces);
  made.computeVertexNormals();
  return made;
}

const HAT: Profile = [
  [0, 1.98],
  [0.28, 1.985],
  [0.39, 2.012],
  [0.425, 2.045],
  [0.405, 2.055],
  [0.28, 2.028],
  [0.232, 2.045],
  [0.226, 2.24],
  [0.252, 2.5],
  [0.24, 2.52],
  [0, 2.51],
];
const BAND: Profile = [
  [0.226, 2.045],
  [0.247, 2.052],
  [0.246, 2.16],
  [0.224, 2.168],
];

const snowman = (fine: boolean) =>
  modelled((kit) => {
    const grid = fine ? ([16, 9] as const) : ([7, 5] as const);
    kit.shape(draped([1.22, 0.436], [0, 2.7], [0.62, 2.35], 0.12, grid), 'solid', COAL, [0, 0, 0], [1, 1, 1]);
    for (const side of [-1, 1]) {
      const tail = draped([0.5, 0.605], [side * 0.3, 0.56], [0.42, 1.62], 0.55, [Math.ceil(grid[0] / 3), grid[1]]);
      kit.shape(tail, 'solid', COAL, [0, 0, 0], [1, 1, 1]);
      kit.ball('solid', BRASS, [side * 0.11, 0.985, -0.415], [0.028, 0.028, 0.016]);
    }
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
    }
    for (let i = 0; i < 5; i++)
      kit.bud('solid', COAL, [(i - 2) * 0.05, 1.655 + Math.abs(i - 2) * 0.016, 0.265], 0.022, i);
    for (const y of [1.08, 1.28, 0.62]) kit.bud('solid', COAL, [0, y, y < 1 ? 0.57 : 0.42], 0.045, 0);
    kit.within(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(-0.08, 0, 0.09)), () => {
      const sides = fine ? 28 : 12;
      kit.shape(lathed(HAT, sides), 'solid', COAL, [0, 0, 0], [1, 1, 1]);
      kit.shape(lathed(BAND, sides), 'solid', 0xb31e35, [0, 0, 0], [1, 1, 1]);
      if (fine) kit.shape(BULB, 'solid', 0xb31e35, [0.252, 2.11, 0], [0.02, 0.055, 0.075]);
    });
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
  const strings = raise(
    modelled((kit) => fiddle(kit, CELLIST, fine)),
    'cello',
    [0, 0.6, 0],
    0
  );
  const bow = raise(
    modelled((kit) => fiddleBow(kit, 1.1, fine)),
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
  const inTheWay = solidly(group, [{ of: player, wide: 0.36, tall: 1.8 }]);
  onTick((t) => {
    const beat = t * 2.1;
    arm.rotation.z = 0.25 + 0.42 * Math.sin(beat);
    arm.rotation.y = -0.55 + 0.35 * Math.sin(beat * 0.5);
    player.rotation.z = 0.07 * Math.sin(beat * 0.5);
    player.position.y = CELLO[1] + 0.05 + 0.04 * Math.sin(beat);
    bow.position.set(0.34 * Math.sin(beat), 0.585, 0.221);
    bow.rotation.set(Math.PI / 2, 0.1 * Math.sin(beat * 0.25), 0);
    inTheWay();
  });
}
