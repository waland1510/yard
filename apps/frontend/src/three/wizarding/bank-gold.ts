import * as THREE from 'three';
import { CONE, DRUM, FINE_RING } from '../front-shapes';
import { makeRng } from '../rng';
import { BULB, lit, type Point, type StreetKit, tinted } from '../street-kit';
import { leant } from './bank-crooked';

const GOLD = 0xe2a52e;
const GEMS = [0xff3a5c, 0x3affa0, 0x4aa8ff];
const COIN = new THREE.CylinderGeometry(1, 1, 0.22, 7);

const mound = (sides: number, rows: number) => {
  const shape = new THREE.SphereGeometry(1, sides, rows, 0, Math.PI * 2, 0, Math.PI / 2);
  const { position } = shape.attributes;
  for (let i = 0; i < position.count; i++) {
    const [x, y, z] = [position.getX(i), position.getY(i), position.getZ(i)];
    const reach = Math.hypot(x, z);
    const bump = 0.07 * Math.sin(x * 9 + z * 4) * Math.cos(z * 11 - x * 3);
    position.setY(i, y * (1 - reach * 0.55) + bump * y);
  }
  shape.computeVertexNormals();
  return shape;
};
const HEAPS = { fine: mound(18, 7), plain: mound(10, 4) };

const over = (reach: number) => Math.sqrt(1 - reach ** 2) * (1 - reach * 0.55);

function heap(
  kit: StreetKit,
  luck: () => number,
  [x, y, z]: Point,
  [wide, tall]: readonly [number, number],
  coins: number
) {
  kit.shape(kit.fine ? HEAPS.fine : HEAPS.plain, 'trim', tinted(GOLD, 0.52), [x, y, z], [wide, tall, wide * 0.8]);
  for (let i = 0; i < coins; i++) {
    const [angle, reach, tilt, tone] = [luck() * Math.PI * 2, Math.sqrt(luck()) * 0.97, luck() - 0.5, luck()];
    const at: Point = [
      x + Math.sin(angle) * reach * wide,
      y + over(reach) * tall + 0.07,
      z + Math.cos(angle) * reach * wide * 0.8,
    ];
    if (i % 13 === 5) kit.shape(BULB, 'glow', lit(GEMS[i % 3], 1.1), at, [0.12, 0.12, 0.12]);
    else
      kit.shape(
        COIN,
        'trim',
        tinted(GOLD, 0.8 + tone * 0.65),
        at,
        [0.15, 0.15, 0.15],
        [tilt * 1.1 + 0.25, angle, tilt * 0.7]
      );
    if (kit.fine && i % 9 === 0)
      kit.shape(BULB, 'glow', lit(0xffe08a, 1.8), [at[0], at[1] + 0.09, at[2]], [0.035, 0.07, 0.035]);
  }
}

function goblet(kit: StreetKit, [x, y, z]: Point, lean: number) {
  kit.within(new THREE.Matrix4().makeRotationZ(lean).setPosition(x, y, z), () => {
    kit.shape(CONE, 'trim', GOLD, [0, 0, 0], [0.2, 0.16, 0.2]);
    kit.rod('trim', GOLD, [0, 0.1, 0], [0, 0.34, 0], 0.045);
    kit.shape(CONE, 'trim', GOLD, [0, 0.66, 0], [0.24, -0.38, 0.24]);
    kit.shape(FINE_RING, 'trim', tinted(GOLD, 1.3), [0, 0.64, 0], [0.23, 0.23, 0.3], [Math.PI / 2, 0, 0]);
  });
}

function chest(kit: StreetKit, x: number, z: number, yaw: number) {
  kit.at(x, 0, z, yaw, () => {
    kit.box('trim', 0x5a3520, [0, 0, 0], [1.3, 0.66, 0.8]);
    for (const at of [-0.6, 0, 0.6]) kit.box('trim', 0x3a3540, [at, 0, 0], [0.1, 0.69, 0.84]);
    kit.shape(DRUM, 'trim', 0x6b4228, [0.65, 1, -0.5], [0.42, 1.3, 0.42], [0, 0, Math.PI / 2]);
    kit.ball('trim', GOLD, [0, 0.4, 0.42], [0.09, 0.12, 0.05]);
  });
}

const LANDINGS = [
  { x: -8.1, z: -22.6, size: [1.7, 1.5] },
  { x: 8.1, z: -22.6, size: [1.9, 1.75] },
] as const;

/** Gold under the dragon, and what has slid off the roof so far. */
export function hoard(kit: StreetKit) {
  const luck = kit.fine ? kit.extra : makeRng(17);
  const coins = (count: number) => (kit.fine ? count : Math.round(count / 5));
  for (const [x, y, wide, tall] of [
    [-1.75, 15.4, 1.2, 0.75],
    [1.65, 15.4, 1, 0.65],
  ]) {
    const { x: at, y: up, z } = leant(x, y, -24.5);
    heap(kit, luck, [at, up, z], [wide, tall], coins(46));
  }
  for (const { x, z, size } of LANDINGS) heap(kit, luck, [x, 0.02, z], size, coins(150));
  heap(kit, luck, [10.4, 0.02, -23.4], [1.1, 0.8], coins(34));
  heap(kit, luck, [6.4, 0.02, -20.3], [0.6, 0.3], coins(16));
  chest(kit, 9.9, -22, -0.35);
  heap(kit, luck, [9.9, 0.52, -22], [0.58, 0.42], coins(20));
  goblet(kit, [7.4, 1.5, -21.9], 0.45);
  goblet(kit, [-8.4, 1.25, -21.8], -0.5);
}

/** Coins that slide down the gable and drop on the heaps. One drawing call. */
export function goldSlide(group: THREE.Group, fine: boolean) {
  const count = fine ? 90 : 30;
  const coins = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.17, 0.17, 0.045, fine ? 10 : 6),
    new THREE.MeshStandardMaterial({ color: 0xffc24a, metalness: 0.35, roughness: 0.3, emissive: 0x8a4a08 }),
    count
  );
  coins.name = 'gold-slide';
  coins.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  coins.frustumCulled = false;
  group.add(coins);
  const rng = makeRng(493);
  const lots = Array.from({ length: count }, (_, i) => ({
    side: i % 2,
    from: rng(),
    pace: 0.8 + rng() * 0.4,
    off: rng() - 0.5,
  }));
  const coin = new THREE.Object3D();
  const [SLIDE, DROP] = [0.62, 1.55];
  return (t: number) => {
    lots.forEach(({ side, from, pace, off }, i) => {
      const { x: landing, z: out, size } = LANDINGS[side];
      const way = Math.sign(landing);
      const share = (from + (t * pace) / 5.2) % 1;
      const roof = leant(way * 7.35, 13.62, -24.1);
      if (share < SLIDE) {
        const down = (share / SLIDE) ** 1.5;
        coin.position.copy(leant(way * (1.2 + down * 6.15), 15.84 - down * 2.2, -24.1 + off * 0.5));
        coin.position.y += Math.abs(Math.sin(share * 60 + i)) * 0.12;
      } else {
        const fall = (share - SLIDE) / (1 - SLIDE);
        const drop = Math.min(1, (fall * DROP) ** 2);
        coin.position.set(
          roof.x + (landing + off * 1.6 - roof.x) * Math.min(1, fall * DROP),
          roof.y + (size[1] * 0.9 - roof.y) * drop,
          roof.z + (out + off * 0.6 - roof.z) * Math.min(1, fall * DROP)
        );
      }
      coin.rotation.set(share * 40 + i, i * 1.3, share * 27);
      coin.updateMatrix();
      coins.setMatrixAt(i, coin.matrix);
    });
    coins.instanceMatrix.needsUpdate = true;
  };
}
