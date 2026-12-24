import * as THREE from 'three';
import { DISC, DRUM } from '../front-shapes';
import { modelled } from '../modelled';
import { type Joint, limb } from '../stagecraft/bank-limb';
import { type StreetKit, tinted } from '../street-kit';

const HIDE = 0x8d4a6e;
const PALE = 0xe2b4bd;

const ARMS: readonly (readonly Joint[])[] = [
  [
    [0, -0.6, 0, 0.62],
    [-0.2, 1.3, 0.1, 0.5],
    [0.5, 2.9, 0.2, 0.38],
    [0.2, 4.3, 0.1, 0.28],
    [-0.75, 4.9, 0, 0.21],
    [-1.35, 4.3, 0.1, 0.15],
    [-1.05, 3.7, 0.2, 0.1],
    [-0.65, 3.95, 0.25, 0.03],
  ],
  [
    [2.3, -0.5, 0.7, 0.42],
    [2.7, 0.9, 0.7, 0.34],
    [2.3, 1.9, 0.8, 0.24],
    [2.7, 2.6, 0.8, 0.16],
    [3.3, 2.4, 0.8, 0.1],
    [3.15, 2, 0.85, 0.03],
  ],
  [
    [-2.4, -0.5, 0.4, 0.4],
    [-2.2, 0.7, 0.5, 0.32],
    [-2.9, 1.5, 0.6, 0.22],
    [-3.5, 1.4, 0.7, 0.14],
    [-3.6, 0.95, 0.75, 0.04],
  ],
];

const HAT = new THREE.Matrix4().makeScale(1.7, 1.7, 1.7).setPosition(-0.75, 5.05, 0);

function suckers(kit: StreetKit, arm: readonly Joint[], size: number) {
  const line = new THREE.CatmullRomCurve3(arm.map(([x, y, z]) => new THREE.Vector3(x, y, z)));
  const count = 11;
  for (let i = 2; i < count; i++) {
    const { x, y, z } = line.getPointAt(i / count);
    const thick = size * (1 - i / count) + 0.05;
    for (const side of [-0.42, 0.42])
      kit.ball('solid', PALE, [x + side * thick, y, z + thick * 0.86], [thick * 0.26, thick * 0.26, thick * 0.2]);
  }
}

/** The river's oldest resident hands back a hat that somebody dropped. */
export function politeSquid(group: THREE.Group, [x, y, z]: readonly [number, number, number], fine: boolean) {
  const shape = modelled((kit) => {
    ARMS.forEach((arm, i) => {
      const skin = limb(arm, { sides: fine ? 9 : 6, steps: arm.length * (fine ? 5 : 3) });
      kit.shape(skin, 'solid', tinted(HIDE, 1 - i * 0.08), [0, 0, 0], [1, 1, 1]);
      if (fine) suckers(kit, arm, i ? 0.34 : 0.5);
    });
    kit.within(HAT, () => {
      kit.shape(DRUM, 'solid', 0x17141c, [0, 0.02, 0], [0.52, 0.05, 0.52], [0, 0, 0.16]);
      kit.shape(DISC, 'solid', 0x17141c, [0, 0.07, 0], [0.52, 0.52, 1], [-Math.PI / 2, 0.16, 0]);
      kit.shape(DRUM, 'solid', 0x5a2f92, [-0.01, 0.06, 0], [0.34, 0.1, 0.34], [0, 0, 0.16]);
      kit.ball('solid', 0x17141c, [-0.05, 0.22, 0], [0.33, 0.32, 0.33]);
    });
  });
  const squid = new THREE.Mesh(shape, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.34 }));
  squid.name = 'polite-squid';
  squid.position.set(x, y, z);
  group.add(squid);
  return (t: number) => {
    squid.rotation.set(Math.sin(t * 0.5) * 0.03, Math.sin(t * 0.37) * 0.16, Math.sin(t * 0.7) * 0.05);
    squid.position.y = y + Math.sin(t * 0.45) * 0.18;
  };
}
