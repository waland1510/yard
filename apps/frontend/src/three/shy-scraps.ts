import type * as THREE from 'three';
import { patchMaterial } from './material-patch';

/** Drifting scraps dwindle before they fill the view. Each instance must have its origin in its middle. */
export const shyOfTheEye = <T extends THREE.Material>(material: T): T =>
  patchMaterial(material, 'shy-of-the-eye', (shader) => {
    shader.vertexShader = shader.vertexShader.replace(
      '#include <project_vertex>',
      `#ifdef USE_INSTANCING
        transformed *= smoothstep( .4, 1.3, length( ( modelViewMatrix * instanceMatrix[3] ).xyz ) );
      #endif
      #include <project_vertex>`
    );
  });
