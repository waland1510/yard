import * as THREE from 'three';
import { WHOLE } from '../court-kit';
import { CONE } from '../front-shapes';
import { gunwale, type Hull, hull } from '../river-craft';
import { posed } from '../stagecraft/bank-limb';
import { coat, coats, lampCoat } from '../stagecraft/tower-bridge-craft';
import { type StillLook, type StillPose, seated } from '../still-figure';
import { bevelled } from '../street-furniture';
import { lit, type Point, type StreetKit } from '../street-kit';
import { RIVER_LEVEL } from '../tower-bridge-ships';
import { stormLantern } from '../wizard-lamps';
import { carpetBag, hatBox, LEATHERS, trunk } from '../wizard-luggage';

const PUNT: Hull = { beam: 0.72, stern: -1.7, bow: 1.9, keel: -0.2, deck: 0.42, sheer: 0.55 };
const [TAR, POLE, BRASS] = [0x3a2a1c, 0xa9824c, 0xb98a4a];

const FERRYMAN: StillLook = {
  skin: 0xc98f6a,
  hair: 0xb9b4b0,
  hairstyle: 'crop',
  beard: true,
  hat: { kind: 'wizard', colour: 0x2a3b34 },
  scarf: 0xd2a13c,
  cut: 'robe',
  coat: 0x2f463c,
  legs: 0x1a1a1c,
  shoes: 0x17130f,
  shirt: 0xd8d0c0,
};
const POLING: StillPose = {
  hips: 0.9,
  lean: 0.1,
  turn: 0.3,
  feet: [
    [0.13, 0.08, 0.16],
    [-0.12, 0.08, -0.14],
  ],
  hands: [
    [0.46, 1.02, 0.2],
    [0.3, 1.36, 0.3],
  ],
  curl: 1.3,
};
const FARES: readonly (readonly [StillLook, StillLook])[] = [
  [
    {
      skin: 0xe2b592,
      hair: 0x8a4526,
      hairstyle: 'long',
      hat: { kind: 'wizard', colour: 0x4a2b52 },
      scarf: 0x3c6fae,
      cut: 'robe',
      coat: 0x4a2b52,
      legs: 0x1a1620,
      shoes: 0x1a1518,
      shirt: 0xe8e0d0,
    },
    {
      skin: 0x8d5a3c,
      hair: 0xd9d4cc,
      hairstyle: 'crop',
      beard: true,
      hat: { kind: 'bowler', colour: 0x2a211c },
      cut: 'robe',
      coat: 0x5a3a22,
      legs: 0x1a1620,
      shoes: 0x1a1518,
      shirt: 0xe8e0d0,
    },
  ],
  [
    {
      skin: 0xf0c8a4,
      hair: 0x2a1c16,
      hairstyle: 'bun',
      scarf: 0xb23a34,
      cut: 'robe',
      coat: 0x2c3a5c,
      legs: 0x1a1620,
      shoes: 0x1a1518,
      shirt: 0xe8e0d0,
    },
    {
      skin: 0xdcb092,
      hair: 0x3a2618,
      hairstyle: 'curls',
      hat: { kind: 'wizard', colour: 0x5c1f28 },
      scarf: 0x3f8a5b,
      cut: 'robe',
      coat: 0x3b2430,
      legs: 0x1a1620,
      shoes: 0x1a1518,
      shirt: 0xe8e0d0,
    },
  ],
];

export function punter(kit: StreetKit, look: StillLook, at: Point, reach: number, size = 1) {
  posed(kit, look, POLING, { at, size });
  const on = (y: number): Point => [(0.834 - y * 0.418) * size, y * size, (0.142 + y * 0.105) * size];
  kit.at(...at, 0, () => {
    kit.rod('solid', POLE, on(-reach), on(2.28), 0.026 * size);
    kit.ball('solid', BRASS, on(2.28), [0.034 * size, 0.05 * size, 0.034 * size]);
  });
}

function plainFare(kit: StreetKit, { skin, coat: robe, scarf = robe }: StillLook, [x, y, z]: Point, tall: number) {
  kit.shape(CONE, 'solid', robe, [x, y, z], [0.3, tall, 0.3]);
  kit.ball('solid', scarf, [x, y + tall * 0.78, z], [0.16, 0.07, 0.16]);
  kit.ball('solid', skin, [x, y + tall * 0.9, z], [0.12, 0.14, 0.12]);
  kit.shape(CONE, 'solid', robe, [x, y + tall * 0.96, z], [0.24, 0.05, 0.24]);
  kit.shape(CONE, 'solid', robe, [x, y + tall * 0.97, z], [0.12, 0.38, 0.12], [-0.2, 0, 0.08]);
}

const punt = (kind: number) => (kit: StreetKit) => {
  hull(
    kit,
    PUNT,
    [
      { to: 0.86, paint: kind ? 0x3d4a52 : 0x5a3c2a },
      { to: 1, paint: 0xa07a3c },
    ],
    0x39281f
  );
  const [front, back] = FARES[kind];
  const crook: Point[] = [
    [0, 0.8, 1.7],
    [0, 1.62, 1.84],
    [0, 1.98, 1.96],
    [0, 2.06, 2.16],
    [0, 1.96, 2.3],
  ];
  if (!kit.fine) {
    plainFare(kit, FERRYMAN, [0, 0.36, -1.2], 1.62);
    plainFare(kit, front, [-0.1, 0.36, -0.2], 1.05);
    plainFare(kit, back, [0.1, 0.36, 0.72], 1.05);
    kit.rod('solid', POLE, [1.16, -0.4, -1.14], [-0.12, 2.66, -0.82], 0.03);
    kit.rod('solid', TAR, crook[0], crook[2], 0.035);
    kit.rod('solid', TAR, crook[2], crook[4], 0.03);
    kit.ball('glow', lit(0xffbe62, 3), [0, 1.62, 2.3], [0.12, 0.16, 0.12]);
    kit.shape(CONE, 'solid', 0x241d22, [0, 1.76, 2.3], [0.18, 0.18, 0.18]);
    return;
  }
  for (const side of [-1, 1]) {
    const line = gunwale(PUNT, side, 0.02);
    for (let i = 1; i < line.length; i++) kit.rod('solid', BRASS, line[i - 1], line[i], 0.034);
  }
  for (const z of [-0.2, 0.72]) kit.shape(bevelled(1.24, 0.06, 0.3, 0.012), 'solid', 0x7d5636, [0, 0.47, z], WHOLE);
  punter(kit, FERRYMAN, [0, 0.38, -1.2], 0.78);
  posed(kit, front, seated(0.4, { nod: -0.08, glance: 0.3 }), { at: [-0.12, 0.1, -0.2] });
  posed(kit, back, seated(0.4, { nod: 0.06, glance: -0.4 }), { at: [0.12, 0.1, 0.72], yaw: Math.PI });
  if (kind) {
    trunk(kit, [0.02, 0.46, 1.22], [0.66, 0.34, 0.36], LEATHERS[1], 0.12);
    hatBox(kit, [0.06, 0.8, 1.22], 0.3, LEATHERS[4]);
  } else {
    carpetBag(kit, [0.02, 0.46, 1.24], [0.56, 0.36, 0.28], 0.2);
    trunk(kit, [0.3, 0.38, -0.6], [0.5, 0.3, 0.32], LEATHERS[2], -0.3);
  }
  for (let i = 1; i < crook.length; i++) kit.rod('solid', TAR, crook[i - 1], crook[i], 0.036);
  for (const at of [crook[0], crook[4]]) kit.ball('solid', TAR, at, [0.05, 0.05, 0.05]);
  kit.at(0, 1.96, 2.3, 0, () => {
    kit.within(new THREE.Matrix4().makeScale(0.8, 0.8, 0.8), () => stormLantern(kit, 8));
    const glass = new THREE.CylinderGeometry(0.084, 0.1, 0.24, 8);
    kit.shape(glass, 'glow', lit(0xffbe62, 2.6), [0, -0.35, 0], WHOLE);
    glass.dispose();
  });
};

export interface Lane {
  z: number;
  /** Metres a second, to the left when negative. */
  speed: number;
  from: number;
}

const REACH = 42;

export function flotilla(group: THREE.Group, fine: boolean, lanes: readonly Lane[]) {
  const [wood, light] = [coat(0.16, { side: THREE.DoubleSide }), lampCoat()];
  const kinds = fine ? FARES.length : 1;
  const fleets = Array.from({ length: kinds }, (_, kind) => {
    const { body, lamps } = coats(fine, punt(kind));
    const count = Math.ceil((lanes.length - kind) / kinds);
    return [new THREE.InstancedMesh(body, wood, count), new THREE.InstancedMesh(lamps, light, count)];
  });
  const meshes = fleets.flat();
  for (const mesh of meshes) {
    mesh.name = 'lantern-boats';
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.frustumCulled = false;
    group.add(mesh);
  }
  const boat = new THREE.Object3D();
  return (t: number) => {
    lanes.forEach(({ z, speed, from }, i) => {
      const x = THREE.MathUtils.euclideanModulo(from + REACH + speed * t, REACH * 2) - REACH;
      boat.position.set(x, RIVER_LEVEL + 0.05 * Math.sin(t * 1.3 + i * 2), -z + 0.5 * Math.sin(t * 0.2 + i));
      boat.rotation.set(0.03 * Math.sin(t * 1.1 + i), (Math.sign(speed) * Math.PI) / 2, 0.05 * Math.sin(t * 0.9 + i));
      boat.scale.setScalar(1.15 * (1 - THREE.MathUtils.smoothstep(Math.abs(x), REACH - 4, REACH)));
      boat.updateMatrix();
      for (const mesh of fleets[i % kinds]) mesh.setMatrixAt(Math.floor(i / kinds), boat.matrix);
    });
    for (const mesh of meshes) mesh.instanceMatrix.needsUpdate = true;
  };
}
