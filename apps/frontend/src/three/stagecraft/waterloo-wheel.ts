import * as THREE from 'three';
import { EYE } from '../london-eye';
import type { StreetKit } from '../street-kit';

type Gild = (colour: THREE.Color, at: THREE.Vector3, glows: boolean) => void;

const colour = new THREE.Color();
const spot = new THREE.Vector3();

export const CABINS = ['capsules', 'cradles', 'visitors', 'ceilings', 'windows', 'roofs', 'floors', 'frames'] as const;

export const onWheel = (kit: StreetKit, draw: () => void) => kit.at(EYE.x, EYE.y, -EYE.depth, EYE.yaw, draw);

/** A holder in the frame of the great wheel: its hub is at 0,0,0 and it faces z. */
export function wheelHolder(group: THREE.Group) {
  const holder = new THREE.Group();
  holder.position.set(EYE.x, EYE.y, -EYE.depth);
  holder.rotation.y = EYE.yaw;
  group.add(holder);
  return holder;
}

/** Colours London's wheel anew. The places are measured from the hub. */
export function regild(london: THREE.Group, gild: Gild, sheen: number) {
  const frame = london.getObjectByName('eye-rim')?.parent;
  frame?.traverse((mesh) => {
    if (!(mesh instanceof THREE.Mesh)) return;
    const { material, geometry }: { material: THREE.Material; geometry: THREE.BufferGeometry } = mesh;
    const glows = material instanceof THREE.MeshBasicMaterial;
    if (material instanceof THREE.MeshStandardMaterial) {
      material.emissive.set(sheen);
      material.emissiveIntensity = 1;
    }
    const colours = geometry.getAttribute('color');
    if (material.vertexColors && colours) {
      for (let i = 0; i < colours.count; i++) {
        colour.fromBufferAttribute(colours, i);
        gild(colour, spot.fromBufferAttribute(geometry.getAttribute('position'), i), glows);
        colours.setXYZ(i, colour.r, colour.g, colour.b);
      }
    } else if ((glows || material instanceof THREE.MeshStandardMaterial) && !material.userData.gilded) {
      material.userData.gilded = true;
      gild(material.color, spot.set(0, 0, 0), glows);
    }
  });
}

/** The river draws its boats' reflections itself, so when they leave they have to leave it too. */
export function calmRiver(london: THREE.Group) {
  const water = london.getObjectByName('thames');
  if (!(water instanceof THREE.Mesh) || !('uniforms' in water.material)) return () => undefined;
  const { ferry, launch } = water.material.uniforms as Record<string, THREE.IUniform<THREE.Vector4>>;
  return () => {
    ferry.value.x = 900;
    launch.value.x = 900;
  };
}
