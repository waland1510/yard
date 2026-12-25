import * as THREE from 'three';
import { patchMaterial } from '../material-patch';

const FADE_OUT = `
  #ifdef USE_FOG
    #ifdef FOG_EXP2
      float away = length(vAirRay);
    #else
      float away = vFogDepth;
    #endif
    gl_FragColor.rgb *= 1.0 - smoothstep(fogNear, fogFar, away);
  #endif`;

/** Lamps are added to the picture. In a haze as bright as this one they would add the haze as well, once for each. */
export function dimDistantLamps(group: THREE.Group) {
  group.traverse((part) => {
    if (!(part instanceof THREE.Mesh || part instanceof THREE.Points)) return;
    for (const material of [part.material].flat() as THREE.Material[]) {
      if (material instanceof THREE.ShaderMaterial || material.blending !== THREE.AdditiveBlending) continue;
      patchMaterial(material, 'dream-lamps', (shader) => {
        shader.fragmentShader = shader.fragmentShader.replace('#include <fog_fragment>', FADE_OUT);
      });
    }
  });
}
