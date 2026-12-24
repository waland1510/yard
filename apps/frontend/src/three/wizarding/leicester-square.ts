import * as THREE from 'three';
import { CONE, RING } from '../front-shapes';
import { lathed } from '../lathe';
import { modelled } from '../modelled';
import { relit } from '../stagecraft/piccadilly-circus-plan';
import { lit, type Point, type StreetKit } from '../street-kit';
import type { Restyle } from '../world-set';
import { notice, pitchBoard, SWIFTS, scoreBoard, teamBanner, turf, WYVERNS } from './leicester-square-art';
import { HOOP_Z, HOOPS, match } from './leicester-square-match';
import { sparkle } from './oxford-circus-fireworks';

const [GOLD, BRIGHT, DARK] = [0xd9a035, 0xf3cc6a, 0x7a5320];
const HOOP = new THREE.TorusGeometry(1, 0.075, 8, 36);
const HALO = new THREE.TorusGeometry(1, 0.022, 5, 36);
const CUP = lathed(
  [
    [0, 0],
    [0.24, 0],
    [0.22, 0.06],
    [0.06, 0.14],
    [0.05, 0.3],
    [0.12, 0.36],
    [0.26, 0.5],
    [0.33, 0.72],
    [0.34, 0.94],
    [0.3, 0.94],
    [0.24, 0.6],
    [0, 0.5],
  ],
  18
);

function hoops(kit: StreetKit) {
  for (const { x, y, r } of HOOPS) {
    kit.shape(HOOP, 'trim', GOLD, [x, y, HOOP_Z], [r, r, r * 1.3]);
    kit.shape(HALO, 'glow', lit(0xffc25a, 2.2), [x, y, HOOP_Z + 0.02], [r * 0.93, r * 0.93, 1]);
    const foot = y - r;
    kit.rod('trim', GOLD, [x, 9.6, HOOP_Z], [x, foot, HOOP_Z], 0.13);
    for (const [down, size] of [
      [0, 0.26],
      [0.5, 0.2],
      [1, 0.17],
    ])
      kit.ball('trim', BRIGHT, [x, foot - down, HOOP_Z], [size, 0.13, size]);
  }
}

function trophy(kit: StreetKit, [x, y, z]: Point) {
  kit.box('trim', 0x3a2a30, [x, y, z], [0.72, 0.12, 0.72]);
  kit.box('trim', 0xe9dfcc, [x, y + 0.12, z], [0.52, 0.72, 0.52]);
  kit.box('trim', 0x3a2a30, [x, y + 0.84, z], [0.64, 0.08, 0.64]);
  kit.shape(CUP, 'trim', GOLD, [x, y + 0.92, z], [1, 1, 1]);
  for (const side of [-1, 1]) {
    kit.shape(RING, 'trim', GOLD, [x + side * 0.38, y + 1.62, z], [0.16, 0.22, 0.6]);
    kit.slab(
      'trim',
      side < 0 ? SWIFTS.field : WYVERNS.field,
      [x + side * 0.1, y + 1.1, z + 0.16],
      [0.07, 0.42, 0.02],
      [0, 0, side * 0.3]
    );
  }
}

/** Bowls of fire on the towers, each in its team's colour. */
function beacons(group: THREE.Group, kit: StreetKit, y: number) {
  const shape = modelled((flame) => {
    for (const [r, h, dx, dz] of [
      [0.42, 1.5, 0, 0],
      [0.27, 1, 0.3, 0.12],
      [0.25, 0.9, -0.3, 0.08],
    ])
      for (const [up, wide, tall] of [
        [0.22, 1, 0.24],
        [0.42, 0.82, 0.3],
      ])
        flame.ball('solid', 0xffffff, [dx, h * up, dz], [r * wide, h * tall, r * wide]);
    for (const [r, h, dx, dz] of [
      [0.34, 1, 0, 0],
      [0.21, 0.62, 0.3, 0.12],
      [0.19, 0.56, -0.3, 0.08],
    ])
      flame.shape(CONE, 'solid', 0xffffff, [dx * 1.05, h * 0.62, dz], [r, h * 1.05, r]);
  });
  const fire = new THREE.InstancedMesh(shape, new THREE.MeshBasicMaterial(), 2);
  fire.name = 'team-beacons';
  fire.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  fire.frustumCulled = false;
  group.add(fire);
  for (const [i, side] of [-1, 1].entries()) {
    const at: Point = [side * 9.66, y, -23];
    kit.shape(CUP, 'trim', DARK, at, [2.6, 1.1, 2.6]);
    fire.setColorAt(i, lit(side < 0 ? 0x18c8b4 : 0xff6a14, 1.5));
    kit.light({ colour: side < 0 ? 0x4fe0d0 : 0xff9a45, intensity: 1.1, reach: 9, size: 1.2 }, [at[0], y + 1.6, -21.5]);
  }
  const flame = new THREE.Object3D();
  return (t: number) => {
    for (const [i, side] of [-1, 1].entries()) {
      const lick = Math.sin(t * 7.1 + i * 2) * 0.12 + Math.sin(t * 11.7 + i) * 0.08;
      flame.position.set(side * 9.66, y + 0.8, -23);
      flame.rotation.set(0, t * 1.3 * side, lick * 0.5);
      flame.scale.set(1 - lick * 0.5, 1 + lick, 1 - lick * 0.5);
      flame.updateMatrix();
      fire.setMatrixAt(i, flame.matrix);
    }
    fire.instanceMatrix.needsUpdate = true;
  };
}

const FANS = [
  [-6.4, -16.9],
  [-5.2, -19],
  [-6.5, -20.2],
  [-4.4, -20.6],
  [5.2, -19],
  [6.4, -16.9],
  [6.5, -20.2],
  [4.4, -20.6],
] as const;

const PALE = new THREE.Color(1.9, 1.9, 1.9);

/** Held up by people in the crowd, who will not sit down. */
function flags(group: THREE.Group) {
  const shape = modelled((kit) => {
    kit.rod('solid', 0xffffff, [0, 1, 0], [0, 3.5, 0], 0.03);
    for (let i = 0; i < 6; i++)
      kit.slab(
        'solid',
        i % 2 ? 0xffffff : PALE,
        [0.14 + i * 0.24, 2.98, Math.sin(i * 1.1) * 0.07],
        [0.27, 0.98 - i * 0.12, 0.03],
        [0, 0, 0]
      );
  });
  const paint = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 });
  const flock = new THREE.InstancedMesh(shape, paint, FANS.length);
  flock.name = 'supporters-flags';
  flock.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  flock.frustumCulled = false;
  for (const [i, [x]] of FANS.entries())
    flock.setColorAt(i, new THREE.Color(x < 0 ? SWIFTS.field : WYVERNS.field).multiplyScalar(1.5));
  group.add(flock);
  const pole = new THREE.Object3D();
  return (t: number) => {
    for (const [i, [x, z]] of FANS.entries()) {
      pole.position.set(x, 0, z);
      pole.rotation.set(0.08 * Math.sin(t * 2.1 + i), x < 0 ? 0 : Math.PI, 0.16 * Math.sin(t * 2.6 + i * 1.7));
      pole.updateMatrix();
      flock.setMatrixAt(i, pole.matrix);
    }
    flock.instanceMatrix.needsUpdate = true;
  };
}

export const leicesterSquare: Restyle = {
  paint: (colour, { glows }) => {
    if (glows && colour.r > colour.g * 6) colour.copy(lit(0xffb04a, 2.2));
  },
  without: [
    'premiere-name',
    'premiere-sign',
    'premiere-poster',
    'premiere-bills',
    'premiere-searchlight',
    'marquee-reflection',
  ],
  atlas: [1040, 860],
  add: ({ kit, atlas, group, london, fine, onTick, keep }) => {
    relit(london, [0xffb866]);
    const carpet = london.getObjectByName('red-carpet');
    if (carpet instanceof THREE.Mesh) {
      carpet.material = new THREE.MeshStandardMaterial({ map: keep(turf()), roughness: 0.95 });
      carpet.material.userData.surface = 'none';
    }
    const name = atlas.cell('name', 1000, 134, pitchBoard('LEICESTER SQUARE', 0.74));
    const score = atlas.cell('score', 1000, 156, scoreBoard);
    const banners = [
      atlas.cell('swifts', 270, 480, teamBanner('swifts')),
      atlas.cell('wyverns', 270, 480, teamBanner('wyverns')),
    ];
    const notices = [
      atlas.cell('referee', 130, 196, notice('LOST', ['one referee.', 'Last seen', 'going up'])),
      atlas.cell('pies', 130, 196, notice('PIES', ['Hot. Some', 'of them', 'are beef'])),
      atlas.cell('duck', 130, 196, notice('DUCK!', ['This is not', 'a menu.', 'Really: duck'])),
    ];
    kit.pane(name, 0, 7.435, fine ? -22.56 : -22.21, 13.18, 1.75);
    kit.pane(score, 0, 4.265, fine ? -19.58 : -19.44, 13.42, 2.09);
    for (const [i, side] of [-1, 1].entries()) {
      kit.pane(banners[i], side * 9.66, 2.75, fine ? -22.04 : -21.56, 3.84, 6.84);
      if (fine)
        for (let k = -1; k <= 1; k++)
          kit.pane(notices[(k + 1 + i) % 3], side * 9.66 + k * 1.24, 1.12, -22.03, 0.86, 1.29);
    }
    hoops(kit);
    trophy(kit, [1.3, 0.22, -12.7]);
    onTick(beacons(group, kit, fine ? 12.4 : 11.7));
    onTick(flags(group));
    onTick(match(group, keep(sparkle()), fine));
    kit.light({ colour: 0xffdca0, intensity: 1.6, reach: 16, size: 1.5 }, [0, 17.5, -20]);
  },
};
