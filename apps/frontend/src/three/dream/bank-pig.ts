import * as THREE from 'three';
import { HEART } from '../confections';
import { CONE, DRUM } from '../front-shapes';
import { modelled } from '../modelled';
import { limb } from '../stagecraft/bank-limb';
import type { Point, Shade, StreetKit } from '../street-kit';
import { giftBow } from './westminster-clock';

const GOLD = 0xf2c04e;

interface Coat {
  hide: Shade;
  deep: Shade;
  blush: Shade;
  hearts: Shade;
}

const ROSY: Coat = { hide: 0xffa3cb, deep: 0xff74b1, blush: 0xff5c9e, hearts: 0xffe6f0 };
/** For the small ones, which are dyed one by one. */
const PALE: Coat = { hide: 0xffffff, deep: 0xe6c8d6, blush: 0xff9cc0, hearts: 0xf2dbe6 };

const curl = Array.from({ length: 12 }, (_, i) => {
  const share = i / 11;
  const angle = share * Math.PI * 3.4;
  return [
    Math.cos(angle) * 0.34 * share ** 0.4 - 0.05,
    3 + Math.sin(angle) * 0.34,
    -2.55 - share * 0.85,
    0.13 - share * 0.05,
  ] as const;
});

const [WIDE, TALL, LONG, MIDDLE] = [2.08, 2.02, 2.75, 2.5];

/** A heart that lies on her round flank. `along` is towards the snout. */
function brand(
  kit: StreetKit,
  colour: Shade,
  side: number,
  [y, along]: readonly [number, number],
  size: number,
  lean: number
) {
  const [rings, turns] = [4, 28];
  const patch = new THREE.PlaneGeometry(1, 1, turns, rings);
  const { position } = patch.attributes;
  const spot = new THREE.Vector3();
  for (let i = 0; i < position.count; i++) {
    const [turn, ring] = [((i % (turns + 1)) / turns) * Math.PI * 2, Math.floor(i / (turns + 1)) / rings];
    const x = (16 * Math.sin(turn) ** 3 * ring * size) / 34;
    const up =
      ((13 * Math.cos(turn) - 5 * Math.cos(2 * turn) - 2 * Math.cos(3 * turn) - Math.cos(4 * turn)) * ring * size) / 34;
    const [z, high] = [along + x * Math.cos(lean) - up * Math.sin(lean), y + up * Math.cos(lean) + x * Math.sin(lean)];
    const out = Math.sqrt(Math.max(0.02, 1 - ((high - MIDDLE) / TALL) ** 2 - (z / LONG) ** 2));
    spot.set(side * out * WIDE, high - MIDDLE, z).multiplyScalar(1.012);
    position.setXYZ(i, spot.x, spot.y + MIDDLE, spot.z);
  }
  const { index } = patch;
  if (side < 0 && index)
    for (let i = 0; i < index.count; i += 3) index.setXYZ(i, index.getX(i), index.getZ(i), index.getY(i));
  patch.computeVertexNormals();
  kit.shape(patch, 'solid', colour, [0, 0, 0], [1, 1, 1]);
  patch.dispose();
}

/** Drawn with the middle of the head at 0,0,0. */
function head(kit: StreetKit, { hide, deep, blush }: Coat, round: THREE.BufferGeometry, detail: 0 | 1 | 2) {
  const full = detail > 0;
  kit.shape(round, 'solid', hide, [0, 0, 0], [1.55, 1.46, 1.42]);
  kit.shape(
    new THREE.CylinderGeometry(0.6, 0.72, 0.62, [9, 14, 26][detail]),
    'solid',
    deep,
    [0, -0.12, 1.52],
    [1, 1, 0.84],
    [Math.PI / 2, 0, 0]
  );
  if (full)
    kit.shape(
      new THREE.TorusGeometry(0.54, 0.09, detail * 4, detail * 14),
      'solid',
      deep,
      [0, -0.12, 1.82],
      [1, 0.84, 1]
    );
  for (const side of [-1, 1]) {
    if (full) kit.shape(HEART, 'solid', 0xd13a7e, [side * 0.22, -0.32, 1.82], [0.32, 0.4, 0.3]);
    else kit.ball('solid', 0xd13a7e, [side * 0.22, -0.12, 1.82], [0.1, 0.14, 0.05]);
    kit.ball('solid', 0x2a1526, [side * 0.62, 0.38, 1.18], [0.25, 0.34, 0.18]);
    kit.shape(CONE, 'solid', hide, [side * 0.84, 0.98, 0.1], [0.56, 1.15, 0.2], [0.3, side * 0.2, side * -0.5]);
    if (!full) continue;
    kit.shape(CONE, 'solid', blush, [side * 0.85, 1, 0.24], [0.34, 0.86, 0.1], [0.3, side * 0.2, side * -0.5]);
    kit.ball('solid', 0xffffff, [side * 0.62 + 0.08, 0.51, 1.32], [0.09, 0.11, 0.05]);
    kit.shape(round, 'solid', blush, [side * 1.02, -0.22, 0.98], [0.3, 0.2, 0.12], [0, side * 0.8, 0]);
    for (let i = 0; i < 3; i++) {
      const angle = side * (0.5 + i * 0.42);
      const from: Point = [side * 0.68 + Math.sin(angle) * 0.18, 0.42 + Math.cos(angle) * 0.27, 1.2];
      kit.rod(
        'solid',
        0x2a1526,
        from,
        [from[0] + Math.sin(angle) * 0.26, from[1] + Math.cos(angle) * 0.22, 1.24],
        0.032
      );
    }
  }
  if (full)
    kit.shape(
      new THREE.TorusGeometry(0.62, 0.055, 5, detail * 9, Math.PI * 0.62),
      'solid',
      0xd13a7e,
      [0, -0.42, 1.36],
      [1, 0.8, 1],
      [0.35, 0, Math.PI * 1.19]
    );
}

/** Where the coins go in, when she stands on y = 0 and looks along z. */
export const SLOT: Point = [0, 4.55, -0.45];

/** `detail` is 2 for the big one close to, 1 for her on the low tier and 0 for the small ones. */
export function piggyShape(detail: 0 | 1 | 2): THREE.BufferGeometry {
  const coat = detail ? ROSY : PALE;
  const round = new THREE.SphereGeometry(1, [13, 18, 36][detail], [8, 11, 24][detail]);
  return modelled((kit) => {
    kit.shape(round, 'solid', coat.hide, [0, MIDDLE, 0], [WIDE, TALL, LONG]);
    const nod = new THREE.Matrix4().makeRotationX(0.3).setPosition(0, 3.1, 2.2);
    kit.within(nod, () => head(kit, coat, round, detail));
    for (const side of [-1, 1]) {
      for (const z of [-1.3, 1.3]) {
        kit.shape(
          new THREE.CylinderGeometry(0.62, 0.5, 1.2, 7 + detail * 6),
          'solid',
          coat.hide,
          [side * 1.08, 0.72, z],
          [1, 1, 1]
        );
        if (detail) kit.shape(DRUM, 'solid', coat.deep, [side * 1.08, 0, z], [0.54, 0.32, 0.54]);
      }
      if (!detail) continue;
      brand(kit, coat.hearts, side, [2.75, -0.35], 1.75, 0.12);
      brand(kit, coat.hearts, side, [3.3, -1.55], 0.7, -0.35);
      brand(kit, coat.hearts, side, [1.75, 1], 0.62, 0.4);
      brand(kit, coat.hearts, side, [1.75, -1.5], 0.55, -0.2);
    }
    if (!detail) return;
    const tail = limb(curl, { sides: detail * 4, steps: detail * 22 });
    kit.shape(tail, 'solid', coat.deep, [0, 0, 0], [1, 1, 1]);
    kit.box('solid', GOLD, [SLOT[0], SLOT[1] - 0.14, SLOT[2]], [0.62, 0.14, 2.1]);
    kit.box('solid', 0x3a1428, [SLOT[0], SLOT[1] - 0.02, SLOT[2]], [0.26, 0.04, 1.7]);
    const pinned = new THREE.Matrix4()
      .makeRotationFromEuler(new THREE.Euler(0.1, 0.15, -0.5))
      .setPosition(1.05, 4.5, 2.75);
    kit.within(pinned, () => giftBow(kit, [0, 0, 0], 1.15, 0xff2f8c, 'solid'));
  });
}

const glossy = () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.26, emissive: 0x2c0c1a });

export const PERCH: Point = [0.2, 16.42, -27.3];
export const TURN = 0.55;
export const SIZE = 0.93;

/** Gives a little wriggle whenever a coin goes in. One drawing call. */
export function piggyBank(group: THREE.Group, fine: boolean, every: number) {
  const pig = new THREE.Mesh(piggyShape(fine ? 2 : 1), glossy());
  pig.name = 'piggy-bank';
  pig.position.set(...PERCH);
  group.add(pig);
  return (t: number) => {
    const since = (t % every) / every;
    const wriggle = Math.exp(-since * 4) * Math.sin(since * Math.PI * 4);
    pig.scale.set(1 + wriggle * 0.022, 1 - wriggle * 0.035, 1 + wriggle * 0.022).multiplyScalar(SIZE);
    pig.rotation.set(0, TURN + Math.sin(t * 0.7) * 0.05, Math.sin(t * 1.4) * 0.018);
  };
}

const LITTER = [
  [-13.4, 0xffd36e],
  [-11, 0xa8e6dc],
  [-8.6, 0xff9cc8],
  [8.8, 0xc6b2f2],
  [11.2, 0xffa8cf],
  [13.6, 0xa8e6dc],
] as const;

/** Her savings, in a row on the roof. One drawing call. */
export function piglets(group: THREE.Group, fine: boolean) {
  const roof = fine ? 10.66 : 11.36;
  const litter = new THREE.InstancedMesh(piggyShape(0), glossy(), LITTER.length);
  litter.name = 'piglets';
  litter.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  litter.frustumCulled = false;
  LITTER.forEach(([, colour], i) => {
    litter.setColorAt(i, new THREE.Color(colour));
  });
  group.add(litter);
  const piglet = new THREE.Object3D();
  return (t: number) => {
    LITTER.forEach(([x], i) => {
      const hop = Math.max(0, Math.sin(t * 2.4 - i * 0.9)) ** 3;
      piglet.position.set(x, roof + hop * 0.55, -27.3);
      piglet.rotation.set(-hop * 0.25, Math.sin(t * 0.5 + i * 1.7) * 0.5 + Math.sign(-x) * 0.35, 0);
      piglet.scale.setScalar(0.34);
      piglet.updateMatrix();
      litter.setMatrixAt(i, piglet.matrix);
    });
    litter.instanceMatrix.needsUpdate = true;
  };
}
