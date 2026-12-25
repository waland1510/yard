import * as THREE from 'three';
import { DISC, DRUM } from '../front-shapes';
import { puppet } from '../stagecraft/camden-market-tools';
import { type StreetKit, tinted } from '../street-kit';
import { CAR_RED, CREAM, DARK, raccoon } from './pieces';

const BLUE = 0x2467ac;
const SIDES = [-1, 1] as const;

function body(kit: StreetKit) {
  kit.box('solid', DARK, [0, 0.22, 0], [1.7, 0.34, 3.7]);
  kit.box('solid', CREAM, [0, 0.5, -0.1], [1.9, 0.78, 3.8]);
  kit.box('solid', CAR_RED, [0, 0.5, -0.1], [1.93, 0.2, 3.83]);
  kit.box('solid', BLUE, [0, 1.28, 0.95], [1.88, 0.86, 1.7]);
  kit.slab('solid', BLUE, [0, 1.5, 1.92], [1.86, 1.05, 0.12], [-0.3, 0, 0]);
  kit.box('solid', tinted(0xf4f8fb, 0.95), [0, 2.1, 0.95], [1.6, 0.12, 1.45]);
  kit.box('solid', DARK, [0, 1.28, -0.9], [1.3, 0.34, 1]);
  kit.slab('solid', DARK, [0, 1.72, -1.4], [0.8, 0.5, 0.14], [0.15, 0, 0]);
  kit.rod('solid', DARK, [0, 1.3, 0], [0, 2.02, -0.24], 0.05);
  kit.slab('solid', DARK, [0, 2.05, -0.25], [0.55, 0.05, 0.4], [0.5, 0, 0]);
  kit.box('solid', 0x8b98a4, [0, 0.1, -2.35], [2.3, 0.55, 0.85]);
  kit.box('solid', CAR_RED, [0, 0.65, -2.35], [2.3, 0.1, 0.85]);
  for (const side of SIDES)
    for (const z of [-1.1, 1.15]) {
      kit.shape(DRUM, 'solid', DARK, [side * 0.98 - 0.13, 0.42, z], [0.42, 0.26, 0.42], [0, 0, -Math.PI / 2]);
      kit.shape(DISC, 'solid', DARK, [side * 1.11, 0.42, z], [0.42, 0.42, 1], [0, (side * Math.PI) / 2, 0]);
      kit.shape(DISC, 'solid', 0xc9d0d5, [side * 1.12, 0.42, z], [0.2, 0.2, 1], [0, (side * Math.PI) / 2, 0]);
    }
  for (const side of SIDES) kit.ball('solid', 0xfff2c4, [side * 0.62, 0.86, 1.83], [0.13, 0.13, 0.06]);
  raccoon(kit, [0, 1.62, -0.92], { size: 1.5 });
  kit.box('solid', BLUE, [0, 2.76, -0.84], [0.44, 0.16, 0.44]);
  kit.box('solid', BLUE, [0, 2.76, -0.52], [0.4, 0.05, 0.3]);
}

/** The ice resurfacer. Nose to +z. */
export function resurfacer(parent: THREE.Object3D, picture: THREE.Texture) {
  const machine = puppet(parent, 'ice-machine', body, 'gloss');
  const sides = new THREE.InstancedMesh(
    new THREE.PlaneGeometry(1.66, 0.62),
    new THREE.MeshBasicMaterial({ map: picture }),
    2
  );
  sides.name = 'ice-machine-sign';
  const place = new THREE.Object3D();
  for (const [i, side] of SIDES.entries()) {
    place.position.set(side * 0.955, 1.72, 0.95);
    place.rotation.y = (side * Math.PI) / 2;
    place.updateMatrix();
    sides.setMatrixAt(i, place.matrix);
  }
  machine.add(sides);
  return machine;
}

const [WIDE, DEEP, SECONDS] = [2.2, 1.4, 22];

/** Round and round its own corner of the rink, and never late. */
export function onItsRounds(machine: THREE.Object3D, [x, y, z]: readonly [number, number, number]) {
  return (time: number) => {
    const turn = (time / SECONDS + 0.42) * Math.PI * 2;
    machine.position.set(x + Math.sin(turn) * WIDE, y, z + Math.cos(turn) * DEEP);
    machine.rotation.y = Math.atan2(Math.cos(turn) * WIDE, -Math.sin(turn) * DEEP);
  };
}
