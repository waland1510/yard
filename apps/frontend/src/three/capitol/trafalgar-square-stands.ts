import * as THREE from 'three';
import { TRIANGLE } from '../front-shapes';
import type { Steps } from '../in-turns';
import { modelled } from '../modelled';
import type { StillLook, StillPose } from '../still-figure';
import { lit, type Point, type StreetKit, tinted } from '../street-kit';
import { person } from './trafalgar-square-people';
import { TIN } from './trafalgar-square-tin';

export const SILKS = [TIN.teal, TIN.saffron, TIN.coral, TIN.cream] as const;
const SEATS = { wide: 8.2, rows: 4, deep: 0.82, rise: 0.46 };
const STANDS = [-1, 1].map((side) => ({ x: side * 16.8, z: -30.4, yaw: side * -0.42 }));

const FANS: Partial<StillLook>[] = [
  { coat: TIN.teal, legs: TIN.ink, hairstyle: 'bun', hair: 0xb8482c, skin: 0xe2b592 },
  { coat: TIN.coral, legs: TIN.navy, hairstyle: 'curls', hair: 0x1d1512, skin: 0x7b4a30 },
  { coat: TIN.saffron, legs: TIN.ink, hairstyle: 'bob', hair: 0x2b1d18, skin: 0xc58a63, cut: 'dress' },
  { coat: TIN.cream, legs: TIN.navy, hairstyle: 'crop', hair: 0x8a8580, skin: 0xe8c3a4 },
  { coat: 0x5a3d7a, legs: TIN.ink, hairstyle: 'long', hair: 0xd9b36a, skin: 0xd7a27c, cut: 'dress' },
];
const CHEERS: { pose: Partial<StillPose>; fist?: Point }[] = [
  { pose: {}, fist: [0.36, 1.89, 0.11] },
  {
    pose: {
      hands: [
        [0.3, 1.92, 0.1],
        [-0.3, 1.92, 0.1],
      ],
    },
    fist: [0.24, 1.95, 0.09],
  },
  {
    pose: {
      nod: 0.1,
      hands: [
        [0.1, 1.28, 0.32],
        [-0.1, 1.28, 0.32],
      ],
    },
  },
  {
    pose: {
      turn: 0.3,
      hands: [
        [0.42, 1.75, 0.2],
        [-0.12, 1.05, 0.24],
      ],
    },
    fist: [0.37, 1.78, 0.19],
  },
];

interface Flagbearer {
  hand: THREE.Vector3;
  yaw: number;
}

function stand(kit: StreetKit, rng: () => number, facing: number) {
  const { wide, rows, deep, rise } = SEATS;
  const bearers: Flagbearer[] = [];
  for (let row = 0; row < rows; row++) {
    const [y, z] = [0.35 + row * rise, -row * deep];
    kit.box('trim', row % 2 ? 0xc9b48c : 0xb8a27a, [0, 0.06, z], [wide, y, deep]);
    kit.box('trim', TIN.coral, [0, y + 0.02, z + deep / 2 - 0.03], [wide, 0.05, 0.08]);
    for (let i = 0; i < 6; i++) {
      const [look, cheer, shift] = [Math.floor(rng() * 5), Math.floor(rng() * 4), (rng() - 0.5) * 0.5];
      if (kit.fine ? (i + row) % 5 === 4 : (i + row * 2) % 4 !== 0) continue;
      const at: Point = [(i - 2.5) * 1.3 + shift, y + 0.06, z + 0.05];
      const [{ pose, fist }, yaw] = [CHEERS[cheer], shift * 0.6];
      person(kit, false, FANS[look], pose, at, yaw, 1);
      if (fist) kit.at(...at, yaw, () => bearers.push({ hand: kit.world(...fist), yaw: facing + yaw }));
    }
  }
  const [front, back, eaves] = [deep * 0.7, -rows * deep + 0.3, 4.3];
  for (const side of [-1, 1]) {
    kit.post('trim', TIN.gold, [side * (wide / 2 + 0.05), 0.06, front], 0.08, eaves);
    kit.post('trim', TIN.gold, [side * (wide / 2 + 0.05), 0.06, back], 0.08, eaves + 0.9);
  }
  const strips = 12;
  for (let i = 0; i < strips; i++) {
    const x = -wide / 2 - 0.2 + (i * (wide + 0.4)) / strips;
    const span = (wide + 0.4) / strips;
    const tone = i % 2 ? TIN.cream : TIN.teal;
    kit.sheet('trim', tone, [x, eaves, front + 0.35], [span, 0, 0], [0, 0.95, back - front - 0.35], tinted(tone, 0.85));
    kit.shape(TRIANGLE, 'trim', tone, [x + span / 2, eaves + 0.02, front + 0.36], [span, -0.5, 1], [0, 0, 0]);
    if (kit.fine || i % 2) kit.bud('glow', lit(0xffd08a, 1.9), [x, eaves - 0.04, front + 0.42], 0.07, i);
  }
  return bearers;
}

/** Strings of bulbs and pennants from the column's neck to the lamps, so that the square is a merry-go-round. */
function strings(kit: StreetKit) {
  const ends: Point[] = [-1, 1].flatMap((side): Point[] => [
    [side * 9.02, 5.85, -10.53],
    [side * 20.36, 6.1, -28.75],
    [side * 17.2, 8.6, -17.2],
    [side * 6.92, 5.7, -39.46],
  ]);
  const beads = kit.fine ? 22 : 9;
  for (const [n, [ex, ey, ez]] of ends.entries()) {
    const long = Math.hypot(ex, ez + 26);
    const start: Point = [(ex / long) * 1.35, 15.4, -26 + ((ez + 26) / long) * 1.35];
    const spot = (share: number): Point => [
      start[0] + (ex - start[0]) * share,
      start[1] + (ey - start[1]) * share - 2.1 * Math.sin(share * Math.PI),
      start[2] + (ez - start[2]) * share,
    ];
    for (let i = 0; i < beads; i++) {
      const [a, b] = [spot(i / beads), spot((i + 1) / beads)];
      kit.rod('trim', TIN.ink, a, b, 0.018);
      kit.bud('glow', lit(i % 2 ? 0xffb04e : 0xffe2b0, 2.3), [b[0], b[1] - 0.06, b[2]], 0.1, i);
      if (!kit.fine && i % 2) continue;
      const middle: Point = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
      const turn = Math.atan2(-(ez - start[2]), ex - start[0]);
      const facing = Math.cos(turn) < 0 ? turn + Math.PI : turn;
      kit.shape(TRIANGLE, 'trim', SILKS[(i + n) % 4], middle, [0.42, -0.6, 1], [0, facing, 0]);
    }
  }
}

function masts(kit: StreetKit) {
  for (const side of [-1, 1]) {
    const x = side * 17.2;
    kit.post('trim', 0xb8893a, [x, 0.06, -17.2], 0.1, 9);
    kit.ball('trim', TIN.gold, [x, 9.2, -17.2], [0.24, 0.24, 0.24]);
    for (let i = 0; i < 5; i++)
      kit.shape(
        new THREE.TorusGeometry(0.11, 0.03, 4, 8).rotateX(Math.PI / 2),
        'trim',
        TIN.coral,
        [x, 1.2 + i * 1.7, -17.2],
        [1, 1, 1]
      );
  }
}

export function* grandstands(kit: StreetKit, rng: () => number): Steps<Flagbearer[]> {
  const bearers: Flagbearer[] = [];
  for (const { x, z, yaw } of STANDS) {
    kit.at(x, 0, z, yaw, () => bearers.push(...stand(kit, rng, yaw)));
    yield;
  }
  strings(kit);
  masts(kit);
  return bearers;
}

export function wavers(group: THREE.Group, bearers: readonly Flagbearer[]) {
  const flag = modelled((kit) => {
    kit.rod('solid', 0x8a7a66, [0, -0.14, 0], [0, 0.7, 0], 0.011);
    kit.sheet('solid', 0xffffff, [0, 0.36, 0], [0.5, 0, 0], [0, 0.32, 0]);
  });
  const flags = new THREE.InstancedMesh(
    flag,
    new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, side: THREE.DoubleSide }),
    bearers.length
  );
  flags.name = 'waving-flags';
  flags.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  flags.frustumCulled = false;
  for (let i = 0; i < bearers.length; i++) flags.setColorAt(i, new THREE.Color(SILKS[i % 4]));
  group.add(flags);
  const flagpole = new THREE.Object3D();
  flagpole.rotation.order = 'YXZ';
  return (t: number) => {
    for (const [i, { hand, yaw }] of bearers.entries()) {
      flagpole.position.copy(hand);
      flagpole.rotation.set(0, yaw + 0.3 * Math.sin(t * 2.3 + i), 0.55 * Math.sin(t * 5 + i * 1.7));
      flagpole.updateMatrix();
      flags.setMatrixAt(i, flagpole.matrix);
    }
    flags.instanceMatrix.needsUpdate = true;
  };
}
