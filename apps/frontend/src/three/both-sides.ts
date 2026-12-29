import * as THREE from 'three';
import { patchMaterial } from './material-patch';

type Lit = THREE.MeshStandardMaterial | THREE.MeshBasicMaterial;

const isLit = (material: THREE.Material): material is Lit =>
  material instanceof THREE.MeshStandardMaterial || material instanceof THREE.MeshBasicMaterial;

const isSign = (material: Lit) =>
  material.alphaTest > 0 || (material instanceof THREE.MeshStandardMaterial && material.emissiveMap !== null);

const isPerson = (part: THREE.Mesh) => part.name.startsWith('life-');

/** 30 steps of the depth buffer: with fewer, a wall and a back in the same place would flicker. */
const BEHIND = 4e-6;

const letFrontsWin = (material: Lit) =>
  patchMaterial(material, 'backs', (shader) => {
    shader.vertexShader = shader.vertexShader.replace(
      '#include <project_vertex>',
      `#include <project_vertex>
      vec3 outwards = normal;
      #ifdef USE_INSTANCING
        outwards = mat3( instanceMatrix ) * outwards;
      #endif
      if ( dot( normalMatrix * outwards, mvPosition.xyz ) > 0.0 ) gl_Position.z += ${BEHIND} * gl_Position.w;`
    );
  });

export function showBacks(scenery: THREE.Object3D) {
  scenery.traverse((part) => {
    if (!(part instanceof THREE.Mesh) || isPerson(part)) return;
    const materials: THREE.Material[] = [part.material].flat();
    for (const material of materials) {
      if (!isLit(material) || material.side !== THREE.FrontSide || material.transparent || isSign(material)) continue;
      letFrontsWin(material);
      material.side = THREE.DoubleSide;
      // three.js would use both sides for the shadow, and walls would cast stripes on themselves.
      material.shadowSide ??= THREE.BackSide;
    }
  });
}
