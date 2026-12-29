import * as THREE from 'three';
import { underRoof } from './ground-cover';
import { patchesOn } from './material-patch';
import { paintedParts } from './painted-parts';
import type { Raised, SetKit } from './set-kit';
import { StreetKit } from './street-kit';
import { carvedWall, type WallRecipe } from './wall-relief';

export interface Indoors extends SetKit {
  settle: (raised: Raised, group: THREE.Group) => void;
}

const AXES = [
  [0, 0, 0],
  [1, 0, 0],
  [0, 1, 0],
  [0, 0, 1],
] as const;

export function frameOf(kit: StreetKit): THREE.Matrix4 {
  const [origin, x, y, z] = AXES.map(([right, up, out]) => kit.world(right, up, out));
  return new THREE.Matrix4().makeBasis(x.sub(origin), y.sub(origin), z.sub(origin)).setPosition(origin);
}

/** A clone would lose the edits of a shader, so those materials are made anew. */
function dried(wet: THREE.MeshStandardMaterial, layer: string, wall: WallRecipe): THREE.MeshStandardMaterial | null {
  if (patchesOn(wet).length === 0) return wet.clone();
  if (layer === 'set-wall') return carvedWall(wall);
  if (layer === 'set-leaf' || layer === 'set-bark') return null;
  return paintedParts(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: wet.roughness }));
}

export function sheltered(people: THREE.Object3D) {
  people.traverse((part) => {
    if (part instanceof THREE.Mesh && part.material instanceof THREE.MeshStandardMaterial) underRoof(part.material);
  });
}

export function indoors(set: SetKit, wall: WallRecipe): Indoors {
  const kit = new StreetKit(set.kit.fine, set.kit.extra);
  return {
    ...set,
    kit,
    glaze: (at, size) => set.kit.within(frameOf(kit), () => set.glaze(at, size)),
    settle({ join }, group) {
      const room = new THREE.Group();
      join(kit, room);
      const dry = new Map<THREE.Material, THREE.MeshStandardMaterial | null>();
      room.traverse((mesh) => {
        if (!(mesh instanceof THREE.Mesh) || !(mesh.material instanceof THREE.MeshStandardMaterial)) return;
        const wet: THREE.MeshStandardMaterial = mesh.material;
        if (!wet.fog || !mesh.name.startsWith('set-') || mesh.name === 'set-rooms') return;
        if (!dry.has(wet)) dry.set(wet, dried(wet, mesh.name, wall));
        const made = dry.get(wet);
        if (!made) return;
        made.userData.surface = wet.userData.surface;
        mesh.material = underRoof(made);
      });
      group.add(room);
    },
  };
}
