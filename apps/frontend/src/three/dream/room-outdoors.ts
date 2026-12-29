import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { CloseUp } from '../close-up';
import { markShared } from '../mesh-flags';
import { litPrints } from '../print-book';
import { TubeKit } from '../tube-light';
import { reflective } from '../vehicle-kit';
import { dreamPrints } from './room-prints';

interface Outdoors {
  key: string;
  reach: number;
  build: (kit: TubeKit, fine: boolean) => void;
  prints: () => THREE.BufferGeometry[];
}

interface Shapes {
  solid: THREE.BufferGeometry;
  shining: THREE.BufferGeometry;
  prints: THREE.BufferGeometry;
}

const built = new Map<string, Shapes>();

function shapesOf({ key, build, prints }: Outdoors, fine: boolean): Shapes {
  const known = built.get(`${key}-${fine}`);
  if (known) return known;
  const kit = new TubeKit(fine);
  build(kit, fine);
  const [solid, shining] = kit.geometries();
  const sheets = prints();
  const made = { solid, shining, prints: mergeGeometries(sheets) };
  for (const shape of Object.values(made)) markShared(shape);
  for (const sheet of sheets) sheet.dispose();
  built.set(`${key}-${fine}`, made);
  return made;
}

export const outdoors = (toys: Outdoors, fine: boolean) =>
  new CloseUp(toys.reach, () => {
    const { solid, shining, prints } = shapesOf(toys, fine);
    const sunny = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, side: THREE.DoubleSide });
    const things = new THREE.Mesh(solid, reflective(sunny, 0.6));
    things.castShadow = fine;
    things.receiveShadow = true;
    return [
      things,
      new THREE.Mesh(shining, new THREE.MeshBasicMaterial({ vertexColors: true })),
      new THREE.Mesh(prints, litPrints(dreamPrints.picture(), { night: 0.16, day: 0.04 })),
    ];
  });
