import * as THREE from 'three';
import { patchMaterial } from './material-patch';

const LIES = 'float lies = smoothstep( mix( .5, .93, standing ), mix( .8, .985, standing ), coverRise );';

export function evenSnow<T extends THREE.Material>(ground: T, waterline: number): T {
  return patchMaterial(ground, `even-snow-${waterline}`, (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <metalnessmap_fragment>',
      THREE.ShaderChunk.metalnessmap_fragment.replace(
        LIES,
        `float lies = smoothstep( .66, .93, coverRise + ( coverWide - .5 ) * .34 );
          lies *= smoothstep( ${waterline.toFixed(3)}, ${(waterline + 0.16).toFixed(3)}, coverAt.y + ( coverWide - .5 ) * .2 );`
      )
    );
  });
}
