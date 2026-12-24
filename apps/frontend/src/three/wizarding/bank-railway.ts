import * as THREE from 'three';
import { CONE, DISC, DRUM } from '../front-shapes';
import { modelled } from '../modelled';
import { BULB, lit, type Point, type StreetKit, tinted } from '../street-kit';
import { leant } from './bank-crooked';
import { goblin } from './bank-goblins';

const [WOOD, RAIL] = [0x6b4326, 0x5a5662];

/** Round the roofs, and out of sight behind the gable. */
const LINE = new THREE.CatmullRomCurve3(
  (
    [
      [-14.4, 12.3, -28],
      [-11, 11.7, -27.6],
      [-7.9, 13.3, -28.6],
      [-5.2, 15.2, -31],
      [0, 14.6, -33.6],
      [5, 15.6, -31.2],
      [8.3, 13.7, -28.4],
      [11, 11.8, -27.5],
      [13.4, 12.6, -27.6],
      [15, 13.2, -29.4],
      [13.6, 12.6, -33],
      [8, 12.4, -35.4],
      [0, 12.4, -36],
      [-8, 12.2, -35.4],
      [-13.8, 12.4, -33],
      [-15.3, 12.8, -30],
    ] satisfies Point[]
  ).map(([x, y, z]) => leant(x, y, z)),
  true
);
const ROOF = 10.7;
const GAUGE = 0.42;
const UP = new THREE.Vector3(0, 1, 0);

function frameAt(share: number, holder: THREE.Object3D) {
  LINE.getPointAt(share % 1, holder.position);
  const way = LINE.getTangentAt(share % 1);
  holder.rotation.set(-Math.asin(way.y), Math.atan2(way.x, way.z), 0, 'YXZ');
  holder.updateMatrix();
  return way;
}

export function rooftopRailway(kit: StreetKit) {
  const count = kit.fine ? 110 : 40;
  const spot = new THREE.Object3D();
  const rails = Array.from({ length: count + 1 }, (_, i) => {
    const way = frameAt(i / count, spot);
    const across = way.clone().cross(UP).normalize().multiplyScalar(GAUGE);
    return { at: spot.position.clone(), across, frame: spot.matrix.clone() };
  });
  rails.slice(1).forEach(({ at, across, frame }, i) => {
    const before = rails[i];
    for (const side of [-1, 1]) {
      const from = before.at.clone().addScaledVector(before.across, side);
      const to = at.clone().addScaledVector(across, side);
      kit.rod('trim', RAIL, from.toArray(), to.toArray(), 0.05);
    }
    kit.within(frame, () =>
      kit.slab('trim', tinted(WOOD, 0.85 + ((i * 0.37) % 1) * 0.3), [0, -0.1, 0], [1.25, 0.1, 0.2])
    );
    if (i % (kit.fine ? 5 : 3)) return;
    const foot = ROOF + at.x * 0.055;
    if (at.y - foot < 0.4) return;
    for (const side of [-1, 1]) {
      const head = at.clone().addScaledVector(across, side);
      kit.rod(
        'trim',
        WOOD,
        [head.x + across.x * side * 0.5, foot, head.z + across.z * side * 0.5],
        [head.x, head.y - 0.12, head.z],
        0.07
      );
    }
  });
}

const cart = (fine: boolean) =>
  modelled((kit) => {
    kit.box('solid', WOOD, [0, 0.3, 0], [1, 0.62, 1.6]);
    for (const z of [-0.72, 0, 0.72]) kit.box('solid', 0x2c2a32, [0, 0.28, z], [1.06, 0.68, 0.1]);
    for (const side of [-1, 1])
      for (const z of [-0.5, 0.5]) {
        kit.shape(DRUM, 'solid', 0x2c2a32, [side * GAUGE - 0.05, 0.2, z], [0.22, 0.1, 0.22], [0, 0, -Math.PI / 2]);
        kit.shape(
          DISC,
          'solid',
          0xb98a3a,
          [side * (GAUGE + 0.06), 0.2, z],
          [0.2, 0.2, 1],
          [0, (side * Math.PI) / 2, 0]
        );
      }
    kit.ball('solid', 0xe2a52e, [0, 0.9, -0.32], [0.46, 0.32, 0.45]);
    for (let i = 0; i < 7; i++)
      kit.ball(
        'solid',
        lit(0xffc850, 1.1),
        [Math.sin(i * 2.4) * 0.3, 1.06 + Math.cos(i * 1.7) * 0.06, -0.3 + Math.cos(i * 2.4) * 0.28],
        [0.1, 0.05, 0.1]
      );
    kit.rod('solid', 0x2c2a32, [0.42, 0.9, 0.72], [0.42, 1.65, 0.86], 0.03);
    kit.shape(CONE, 'solid', 0x2c2a32, [0.42, 1.6, 0.88], [0.15, 0.13, 0.15]);
    kit.shape(BULB, 'solid', lit(0xffb040, 3), [0.42, 1.48, 0.88], [0.13, 0.17, 0.13]);
    if (fine)
      goblin(kit, 'solid', {
        at: [-0.1, 0.62, 0.36],
        size: 1.1,
        hands: [
          [-0.5, 0.66, 0.1],
          [0.42, 0.95, 0.2],
        ],
        nod: -0.15,
      });
    else {
      kit.ball('solid', 0x7a1f2c, [-0.1, 1.2, 0.36], [0.2, 0.35, 0.18]);
      kit.ball('solid', 0xb7a06c, [-0.1, 1.68, 0.4], [0.18, 0.18, 0.18]);
    }
  });

/** Vault carts with the brakes off. One drawing call. */
export function vaultCarts(group: THREE.Group, fine: boolean) {
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, emissive: 0x1a1008 });
  const carts = new THREE.InstancedMesh(cart(fine), material, 3);
  carts.name = 'vault-carts';
  carts.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  carts.frustumCulled = false;
  group.add(carts);
  const place = new THREE.Object3D();
  return (t: number) => {
    for (let i = 0; i < carts.count; i++) {
      frameAt(0.36 + i / 3 + t * 0.055 + Math.sin(t * 0.8 + i * 2) * 0.012, place);
      carts.setMatrixAt(i, place.matrix);
    }
    carts.instanceMatrix.needsUpdate = true;
  };
}
