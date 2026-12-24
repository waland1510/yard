import * as THREE from 'three';
import { modelled } from '../modelled';
import { type Joint, limb, posed } from '../stagecraft/bank-limb';
import type { StillLook } from '../still-figure';
import { type Point, type StreetKit, tinted } from '../street-kit';

const PINK = 0xff6fae;
const TUBE = new THREE.TorusGeometry(1, 0.42, 9, 22);
const WING = new THREE.SphereGeometry(1, 8, 6);

/** An air bed with a neck, 3.2 m tall, that looks along x. */
const flamingo = (fine: boolean) =>
  modelled((kit) => {
    const [sides, steps] = fine ? [10, 22] : [6, 11];
    const part = (joints: readonly Joint[], colour: number, more = {}) => {
      const made = limb(joints, { sides, steps, ...more });
      kit.shape(made, 'solid', colour, [0, 0, 0], [1, 1, 1]);
      made.dispose();
    };
    kit.shape(TUBE, 'solid', PINK, [0, 0.24, 0], [1.05, 0.85, 1], [Math.PI / 2, 0, 0]);
    part(
      [
        [0.75, 0.3, 0, 0.4],
        [1.2, 0.7, 0, 0.34],
        [1.32, 1.3, 0, 0.25],
        [1.02, 1.95, 0, 0.21],
        [0.86, 2.5, 0, 0.21],
        [1.12, 2.95, 0, 0.25],
        [1.5, 2.98, 0, 0.27],
        [1.78, 2.8, 0, 0.18],
        [1.86, 2.7, 0, 0.1],
      ],
      PINK
    );
    part(
      [
        [1.66, 2.9, 0, 0.17],
        [1.9, 2.7, 0, 0.15],
        [2, 2.46, 0, 0.09],
        [1.95, 2.28, 0, 0.02],
      ],
      0xfff4e8,
      { steps: 6 }
    );
    kit.ball('solid', 0x2a2030, [1.98, 2.36, 0], [0.07, 0.13, 0.08]);
    for (const side of [-1, 1]) {
      kit.ball('solid', 0xffffff, [1.5, 3.08, side * 0.22], [0.09, 0.1, 0.05]);
      kit.ball('solid', 0x2a2030, [1.53, 3.08, side * 0.255], [0.05, 0.06, 0.03]);
      for (const [x, y, size, tone] of [
        [-0.1, 0.62, 0.72, 1.06],
        [-0.42, 0.72, 0.52, 0.92],
      ])
        kit.shape(
          WING,
          'solid',
          tinted(PINK, tone),
          [x, y, side * 1.02],
          [size, size * 0.42, 0.16],
          [side * -0.3, 0, -0.4]
        );
    }
    for (const lean of [-0.5, 0, 0.5])
      kit.shape(WING, 'solid', tinted(PINK, 1.08), [-1.42, 0.72, lean * 0.34], [0.2, 0.52, 0.13], [lean, 0, 0.7]);
  });

export interface Afloat {
  at: readonly [x: number, z: number];
  size: number;
  yaw: number;
}

/** They bob, and turn a little with the tide. One drawing call. */
export function flamingos(group: THREE.Group, flock: readonly Afloat[], fine: boolean) {
  const vinyl = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.26 });
  const birds = new THREE.InstancedMesh(flamingo(fine), vinyl, flock.length);
  birds.name = 'air-flamingos';
  birds.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  birds.frustumCulled = false;
  group.add(birds);
  const bird = new THREE.Object3D();
  return (t: number) => {
    flock.forEach(({ at: [x, z], size, yaw }, i) => {
      const own = i * 1.7;
      bird.position.set(
        x + Math.sin(t * 0.21 + own) * 0.8,
        0.05 + Math.sin(t * 1.1 + own) * 0.07 * size,
        z + Math.cos(t * 0.17 + own) * 0.5
      );
      bird.rotation.set(
        Math.sin(t * 0.9 + own) * 0.05,
        yaw + Math.sin(t * 0.23 + own) * 0.3,
        Math.sin(t * 1.2 + own) * 0.05
      );
      bird.scale.setScalar(size);
      bird.updateMatrix();
      birds.setMatrixAt(i, bird.matrix);
    });
    birds.instanceMatrix.needsUpdate = true;
  };
}

const MERMAID: StillLook = {
  skin: 0xf6cbaa,
  hair: 0xff5f9f,
  hairstyle: 'long',
  cut: 'tee',
  coat: 0xb48ae0,
  legs: 0x46c8b8,
  shoes: 0x46c8b8,
  shirt: 0xb48ae0,
};
const SCALES = 0x3fc6b4;

function shell(kit: StreetKit, [x, y, z]: Point, size: number) {
  const ribs = kit.fine ? 13 : 9;
  for (let i = 0; i < ribs; i++) {
    const angle = ((i / (ribs - 1)) * 2 - 1) * 1.18;
    const long = size * (1 - 0.16 * Math.abs(angle) ** 2);
    const at = (r: number, lift: number, thick = 0.02 + r * 0.108): Joint => [
      Math.sin(angle) * r * long,
      Math.cos(angle) * r * long,
      lift * size,
      thick * size,
    ];
    const rib = limb([at(0, 0), at(0.4, -0.1), at(0.76, -0.08), at(0.97, 0.05), at(1.02, 0.07, 0.02)], {
      sides: kit.fine ? 7 : 5,
      steps: kit.fine ? 9 : 5,
    });
    kit.shape(rib, 'solid', i % 2 ? 0xffc4dd : 0xff9cc6, [x, y, z], [1, 1, 1]);
    rib.dispose();
  }
}

export function mermaidRock(kit: StreetKit, [x, y, z]: Point, yaw: number) {
  kit.at(x, y, z, yaw, () => {
    for (const [dx, dy, dz, w, h, d, tone] of [
      [0, 0.2, 0, 2.5, 1.3, 1.7, 1],
      [-1.8, 0, 0.3, 1.1, 0.7, 0.9, 0.92],
      [1.9, -0.05, 0.35, 1.2, 0.6, 0.9, 1.05],
      [0.7, -0.1, 1.2, 1, 0.5, 0.7, 0.96],
    ])
      kit.clump('solid', tinted(0xe9b9d2, tone), [dx, dy, dz], [w, h, d], dx * 2.1 + 0.4);
    shell(kit, [0, 1.1, -0.75], 3.5);
    const seat = 1.42;
    kit.within(new THREE.Matrix4().makeScale(1.95, 1.95, 1.95).setPosition(0, seat, 0), () => {
      posed(
        kit,
        MERMAID,
        {
          hips: 0.14,
          lean: -0.1,
          turn: -0.25,
          glance: 0.25,
          feet: [
            [0.34, 0.02, 0.62],
            [0.26, 0, 0.6],
          ],
          hands: [
            [0.42, 0.98, 0.22],
            [-0.36, 0.06, 0.1],
          ],
        },
        { at: [0, 0, 0], grain: kit.fine ? 'near' : 'far' }
      );
      const tail = limb(
        [
          [0, 0.2, -0.05, 0.17],
          [0.04, 0.15, 0.16, 0.2],
          [0.16, 0.13, 0.42, 0.165],
          [0.32, 0.02, 0.62, 0.125],
          [0.54, -0.18, 0.74, 0.09],
          [0.8, -0.2, 0.8, 0.06],
          [0.96, -0.02, 0.82, 0.045],
        ],
        { sides: 10, steps: kit.fine ? 18 : 10 }
      );
      kit.shape(tail, 'solid', SCALES, [0, 0, 0], [1, 1, 1]);
      tail.dispose();
      for (const side of [-1, 1])
        kit.shape(
          WING,
          'solid',
          tinted(SCALES, 1.2),
          [0.98 + side * 0.13, 0.14, 0.83],
          [0.1, 0.24, 0.03],
          [0, 0, side * -0.7]
        );
    });
  });
}
