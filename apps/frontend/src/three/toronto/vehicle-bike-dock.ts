import * as THREE from 'three';
import { mount, type ShowKit, showPaints, showpiece } from '../panem-vehicles';
import { eveningLamp, type Mat } from '../vehicle-kit';
import { DOCKS, TERMINAL } from './room-bike-plan';
import { type BikeLook, CREAM, cityBike, TEAL } from './vehicle-bike-frame';
import { Prints, placed } from './vehicle-prints';

const STEEL = 0x8b98a4;
const DARK = 0x23292e;
const SLATE = 0x3d474e;

const DOCKED: readonly BikeLook['pedals'][] = [1, 0, 1, 1];
const PLATE = { x: 0.77, wide: 0.86, over: 0.45 } as const;

function rack(kit: ShowKit) {
  const { stands, x, bikes, turn } = DOCKS;
  const [from, to] = [stands[0] - PLATE.over, stands[stands.length - 1] + PLATE.over];
  kit.box('satin', SLATE, [PLATE.wide, 0.05, to - from], [PLATE.x, 0.045, (from + to) / 2], undefined, 0.02);
  stands.forEach((z, i) => {
    kit.box('lacquer', TEAL, [0.2, 0.74, 0.2], [x + 0.16, 0.42, z + 0.2], [0, 0, 0.12], 0.05);
    kit.box('lacquer', CREAM, [0.21, 0.08, 0.21], [x + 0.13, 0.73, z + 0.2], [0, 0, 0.12], 0.03);
    kit.ball('lacquer', i === 1 ? 0xe02a1c : 0x35c46a, [x + 0.02, 0.62, z + 0.2], [0.03, 0.035, 0.035]);
    placed(kit, [bikes, 0.07, z - 0.16], [0, turn, 0], (own) => cityBike(own, { pedals: DOCKED[i] }));
  });
}

function terminal(kit: ShowKit) {
  const { x, z } = TERMINAL;
  kit.box('satin', SLATE, [0.62, 0.06, 0.5], [x, 0.05, z]);
  kit.box('lacquer', TEAL, [0.46, 1.5, 0.2], [x, 0.82, z], undefined, 0.05);
  kit.box('satin', DARK, [0.4, 0.58, 0.03], [x, 1.18, z - 0.1], undefined, 0.012);
  kit.box('metal', STEEL, [0.24, 0.05, 0.05], [x, 0.76, z - 0.11]);
  kit.box('satin', DARK, [0.16, 0.012, 0.04], [x, 0.765, z - 0.137], undefined, 0);
  for (let i = 0; i < 6; i++)
    kit.box('satin', CREAM, [0.045, 0.035, 0.02], [x - 0.06 + (i % 3) * 0.06, 0.66 - (i > 2 ? 0.05 : 0), z - 0.1]);
  kit.rod('metal', STEEL, [x, 1.55, z], [x, 2.11, z], 0.032);
  kit.box('satin', DARK, [1.08, 0.4, 0.05], [x + 0.2, 2.3, z], undefined, 0.02);
}

export interface Dock {
  tint: Mat;
  glow: readonly Mat[];
  leave: (gone: boolean) => void;
  scrap: () => void;
}

const isMesh = (part: THREE.Object3D): part is THREE.Mesh<THREE.BufferGeometry, THREE.Material> =>
  part instanceof THREE.Mesh;

export function bikeDock(group: THREE.Group, fine: boolean): Dock {
  const paints = showPaints(0xffe0a8, 1.6, 0.8);
  mount(
    group,
    showpiece('city-bike-dock', fine, (kit) => {
      rack(kit);
      terminal(kit);
    }),
    paints
  );
  const { x, z } = TERMINAL;
  const lit = new Prints()
    .hang('dock', 'lit', [0.36, 0.54], [x, 1.18, z - 0.118], [0, Math.PI, 0])
    .hang('bikes', 'lit', [1.02, 0.357], [x + 0.2, 2.3, z - 0.028], [0, Math.PI, 0])
    .hang('bikes', 'lit', [1.02, 0.357], [x + 0.2, 2.3, z + 0.028])
    .mount(group);
  const lamp = new THREE.Object3D();
  eveningLamp(lamp, { colour: 0xbdf5e6, intensity: 0.06, reach: 3.4, size: 0.4 }, { x, y: 1.3, z: z - 0.6 });
  group.add(lamp);

  const own = new Set<THREE.Material>([...Object.values(paints), ...lit]);
  // `mergeStatic` has replaced its meshes by now, and only their materials are still the same.
  const isOfDock = (part: THREE.Object3D) =>
    part === lamp || (isMesh(part) && (own.has(part.material) || part.material.defines?.WHEELS !== undefined));
  const left = new THREE.Group();
  left.name = 'bike-dock';

  return {
    tint: paints.lacquer,
    glow: [paints.glow, ...lit],
    leave(gone) {
      if (gone === (left.parent !== null)) return;
      if (!gone) {
        group.add(...left.children);
        left.removeFromParent();
        return;
      }
      if (!group.parent) return;
      left.position.copy(group.position);
      left.rotation.y = group.rotation.y;
      left.add(...group.children.filter(isOfDock));
      group.parent.add(left);
    },
    scrap() {
      left.removeFromParent();
      for (const part of left.children)
        if (isMesh(part)) {
          part.geometry.dispose();
          part.material.dispose();
        }
    },
  };
}
