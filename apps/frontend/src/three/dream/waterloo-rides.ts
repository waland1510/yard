import * as THREE from 'three';
import { HEART } from '../confections';
import { CONE, DISC, DRUM } from '../front-shapes';
import { modelled } from '../modelled';
import { type Joint, limb } from '../stagecraft/bank-limb';
import { type Point, type Shade, type StreetKit, tinted } from '../street-kit';

const [PINK, ROSE, CREAM, MINT, GOLD] = [0xff8cc0, 0xff4f9e, 0xfff4ea, 0x9fe0d4, 0xf0c060];

export const vinyl = () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42 });

/** A wedge of a cone, for tents and parasols. Its rim is at y = 0 and it faces z. */
const gore = (rim: number, wide: number, top: number, high: number, bulge: number) => {
  const wedge = new THREE.LatheGeometry(
    [
      [rim, 0],
      [rim * 0.62 + bulge, high * 0.42],
      [top + (rim - top) * 0.2, high * 0.78],
      [top, high],
    ].map(([x, y]) => new THREE.Vector2(x, y)),
    2,
    -wide / 2,
    wide
  );
  return wedge;
};

function canopy(kit: StreetKit, y: number, rim: number, fine: boolean) {
  const count = 16;
  const each = (Math.PI * 2) / count;
  const wedge = gore(rim, each, 0.3, 2.3, 0.1);
  for (let i = 0; i < count; i++) {
    const colour = i % 2 ? CREAM : PINK;
    kit.shape(wedge, 'solid', colour, [0, y, 0], [1, 1, 1], [0, i * each, 0]);
    kit.at(0, y, 0, i * each, () => {
      const wide = rim * Math.tan(each / 2) * 2;
      kit.box('solid', i % 2 ? PINK : CREAM, [0, -0.72, rim * 0.985], [wide * 1.01, 0.74, 0.08]);
      kit.ball('solid', i % 2 ? PINK : CREAM, [0, -0.74, rim * 0.985], [wide * 0.42, 0.24, 0.05]);
      kit.box('solid', GOLD, [0, -0.04, rim * 0.985], [wide * 1.02, 0.09, 0.12]);
      if (fine) kit.shape(HEART, 'solid', i % 2 ? CREAM : ROSE, [0, -0.62, rim * 0.985 + 0.06], [0.46, 0.46, 0.3]);
    });
  }
  kit.shape(DISC, 'solid', tinted(PINK, 0.7), [0, y - 0.3, 0], [rim, rim, 1], [Math.PI / 2, 0, 0]);
  kit.ball('solid', GOLD, [0, y + 2.42, 0], [0.32, 0.32, 0.32]);
  kit.shape(HEART, 'solid', ROSE, [0, y + 2.6, 0], [1.1, 1.1, 1.1]);
}

function horse(fine: boolean) {
  return modelled((kit) => {
    const part = (joints: readonly Joint[], colour: Shade) => {
      const made = limb(joints, { sides: fine ? 7 : 5, steps: joints.length * (fine ? 3 : 2) });
      kit.shape(made, 'solid', colour, [0, 0, 0], [1, 1, 1]);
      made.dispose();
    };
    const coat = 0xffffff;
    part(
      [
        [0, 0.98, -0.62, 0.06],
        [0, 1, -0.5, 0.24],
        [0, 0.95, 0, 0.25],
        [0, 1.02, 0.42, 0.25],
        [0, 1.08, 0.6, 0.12],
      ],
      coat
    );
    part(
      [
        [0, 1.05, 0.42, 0.21],
        [0, 1.4, 0.68, 0.14],
        [0, 1.66, 0.76, 0.12],
        [0, 1.68, 0.96, 0.1],
        [0, 1.5, 1.16, 0.07],
        [0, 1.46, 1.2, 0.02],
      ],
      coat
    );
    for (const side of [-1, 1]) {
      part(
        [
          [side * 0.13, 0.92, 0.42, 0.12],
          [side * 0.14, 0.62, 0.72, 0.07],
          [side * 0.14, 0.42, 0.52, 0.055],
          [side * 0.14, 0.36, 0.46, 0.07],
        ],
        coat
      );
      part(
        [
          [side * 0.13, 0.9, -0.46, 0.13],
          [side * 0.14, 0.6, -0.36, 0.075],
          [side * 0.14, 0.4, -0.72, 0.055],
          [side * 0.14, 0.3, -0.84, 0.07],
        ],
        coat
      );
      kit.shape(CONE, 'solid', coat, [side * 0.07, 1.74, 0.78], [0.04, 0.14, 0.04]);
      kit.ball('solid', 0x3a2430, [side * 0.09, 1.62, 0.96], [0.03, 0.04, 0.03]);
    }
    part(
      [
        [0, 1.74, 0.84, 0.05],
        [0, 1.72, 0.62, 0.1],
        [0, 1.44, 0.5, 0.1],
        [0, 1.2, 0.34, 0.04],
      ],
      ROSE
    );
    part(
      [
        [0, 1.1, -0.6, 0.05],
        [0, 1.16, -0.86, 0.11],
        [0, 0.86, -1.06, 0.1],
        [0, 0.6, -1.02, 0.02],
      ],
      ROSE
    );
    kit.ball('solid', MINT, [0, 1.17, 0], [0.28, 0.1, 0.27]);
    kit.box('solid', GOLD, [0, 0.72, 0.02], [0.53, 0.42, 0.06]);
    kit.rod('solid', GOLD, [0, 0, 0.02], [0, 3.5, 0.02], 0.035);
  });
}

const HORSE_TINTS = [0xffffff, 0xffd6e6, 0xd6f2ec, 0xffeccb, 0xe4d8fb];

/** It stands on y = 0 of the place given, 8.4 m across. */
export function carousel(group: THREE.Group, [x, y, z]: Point, fine: boolean) {
  const holder = new THREE.Group();
  holder.position.set(x, y, z);
  group.add(holder);
  const count = fine ? 12 : 8;
  const machine = new THREE.Mesh(
    modelled((kit) => {
      for (const [r, foot, high, colour] of [
        [4.1, 0, 0.22, ROSE],
        [3.95, 0.22, 0.16, CREAM],
      ])
        kit.shape(DRUM, 'solid', colour, [0, foot, 0], [r, high, r]);
      kit.shape(new THREE.CircleGeometry(3.95, 32), 'solid', 0xffd9e8, [0, 0.38, 0], [1, 1, 1], [-Math.PI / 2, 0, 0]);
      for (let i = 0; i < 8; i++)
        kit.at(0, 0.38, 0, (i * Math.PI) / 4, () => {
          kit.sheet('solid', i % 2 ? MINT : CREAM, [-0.5, 0, 1.2], [1, 0, 0], [0, 4.4, 0]);
          kit.box('solid', GOLD, [0.5, 0, 1.17], [0.12, 4.4, 0.12]);
          kit.shape(HEART, 'solid', i % 2 ? CREAM : PINK, [0, 1.7, 1.22], [0.8, 0.8, 0.3]);
        });
      canopy(kit, 5.1, 4.2, fine);
    }),
    Object.assign(vinyl(), { side: THREE.DoubleSide })
  );
  machine.name = 'carousel';
  const horses = new THREE.InstancedMesh(horse(fine), vinyl(), count);
  horses.name = 'carousel-horses';
  horses.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  horses.frustumCulled = false;
  for (let i = 0; i < count; i++) horses.setColorAt(i, new THREE.Color(HORSE_TINTS[i % HORSE_TINTS.length]));
  holder.add(machine, horses);
  const mount = new THREE.Object3D();
  return (t: number) => {
    machine.rotation.y = t * 0.24;
    for (let i = 0; i < count; i++) {
      const angle = t * 0.24 + (i / count) * Math.PI * 2;
      const reach = i % 2 ? 2.35 : 3.3;
      mount.position.set(Math.sin(angle) * reach, 0.62 + Math.sin(t * 1.5 + i * 2.1) * 0.24, Math.cos(angle) * reach);
      mount.rotation.y = angle + Math.PI / 2;
      mount.scale.setScalar(1.12);
      mount.updateMatrix();
      horses.setMatrixAt(i, mount.matrix);
    }
    horses.instanceMatrix.needsUpdate = true;
  };
}
