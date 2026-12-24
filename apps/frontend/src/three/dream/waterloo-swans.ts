import * as THREE from 'three';
import { bow } from '../confections';
import { CONE, DRUM } from '../front-shapes';
import { modelled } from '../modelled';
import { type Joint, limb } from '../stagecraft/bank-limb';
import { StreetKit, tinted } from '../street-kit';
import { vinyl } from './waterloo-rides';

const WHITE = 0xfffafa;
const SHELL = new THREE.SphereGeometry(1, 14, 8);

const swan = (fine: boolean) =>
  modelled((kit) => {
    const part = (joints: readonly Joint[], colour: number) => {
      const made = limb(joints, { sides: fine ? 9 : 6, steps: joints.length * (fine ? 3 : 2) });
      kit.shape(made, 'solid', colour, [0, 0, 0], [1, 1, 1]);
      made.dispose();
    };
    kit.shape(SHELL, 'solid', WHITE, [0, 0.28, 0], [0.85, 0.5, 1.5]);
    kit.shape(SHELL, 'solid', 0xffb3d1, [0, 0.66, -0.1], [0.62, 0.16, 0.9]);
    part(
      [
        [0, 0.4, 1, 0.34],
        [0, 0.9, 1.42, 0.24],
        [0, 1.6, 1.3, 0.16],
        [0, 2.2, 1.12, 0.14],
        [0, 2.62, 1.32, 0.17],
        [0, 2.62, 1.66, 0.18],
        [0, 2.52, 1.86, 0.1],
      ],
      WHITE
    );
    kit.shape(CONE, 'solid', 0xffa23e, [0, 2.54, 1.82], [0.11, 0.42, 0.08], [1.85, 0, 0]);
    kit.shape(DRUM, 'solid', 0xf0c060, [0, 2.77, 1.5], [0.15, 0.16, 0.15]);
    for (let i = 0; i < 5; i++) {
      const angle = (i / 5) * Math.PI * 2;
      kit.shape(
        CONE,
        'solid',
        0xf0c060,
        [Math.sin(angle) * 0.13, 2.9, 1.5 + Math.cos(angle) * 0.13],
        [0.05, 0.16, 0.05]
      );
    }
    for (const side of [-1, 1]) {
      kit.ball('solid', 0x2a2030, [side * 0.15, 2.7, 1.68], [0.035, 0.05, 0.05]);
      for (const [y, z, size, tone] of [
        [0.62, -0.1, 1.05, 1],
        [0.84, -0.35, 0.85, 0.94],
        [1.02, -0.6, 0.62, 0.9],
      ])
        kit.shape(
          SHELL,
          'solid',
          tinted(WHITE, tone),
          [side * 0.74, y, z],
          [0.13, size * 0.42, size],
          [0.32, 0, side * -0.24]
        );
    }
    kit.shape(CONE, 'solid', WHITE, [0, 0.5, -1.2], [0.4, 0.8, 0.2], [-0.9, 0, 0]);
    const ribbon = new StreetKit(fine);
    bow(ribbon, [0, 0, 0], 0.7, 0xff5fa8);
    kit.shape(ribbon.layer('trim').geometry(), 'solid', 0xffffff, [0, 1.05, 1.66], [1, 1, 1]);
  });

/** Pedal boats out for a turn. One drawing call. */
export function swanBoats(group: THREE.Group, count: number, fine: boolean) {
  const swans = new THREE.InstancedMesh(swan(fine), Object.assign(vinyl(), { side: THREE.DoubleSide }), count);
  swans.name = 'swan-boats';
  swans.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  swans.frustumCulled = false;
  group.add(swans);
  const craft = new THREE.Object3D();
  return (t: number) => {
    for (let i = 0; i < count; i++) {
      const angle = t * 0.04 + (i / count) * Math.PI * 2 + 0.5;
      const [wide, deep] = [6.4 + (i % 2) * 0.8, 3.3];
      craft.position.set(
        1.4 + Math.sin(angle) * wide,
        0.05 + Math.sin(t * 1.3 + i) * 0.04,
        -24.6 + Math.cos(angle) * deep
      );
      craft.rotation.set(
        0,
        Math.atan2(Math.cos(angle) * wide, -Math.sin(angle) * deep),
        Math.sin(t * 1.1 + i) * 0.03,
        'YXZ'
      );
      craft.scale.setScalar(1.1);
      craft.updateMatrix();
      swans.setMatrixAt(i, craft.matrix);
    }
    swans.instanceMatrix.needsUpdate = true;
  };
}
