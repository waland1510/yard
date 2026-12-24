import * as THREE from 'three';
import { markRestless } from '../mesh-flags';
import { POT } from './battersea-cauldron';

/** Glassy bubbles that leave the brew, wander off and burst. */
export function bubbles(group: THREE.Group, fine: boolean, tones: readonly THREE.Color[]) {
  const count = fine ? 34 : 16;
  const film = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: `
      varying vec3 dye;
      varying vec3 face;
      void main(){
        dye=instanceColor;
        face=normalize(mat3(modelViewMatrix)*normal);
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
      }`,
    fragmentShader: `
      varying vec3 dye;
      varying vec3 face;
      void main(){
        vec3 n=normalize(face);
        float rim=pow(1.-abs(n.z),1.7);
        float shine=smoothstep(.955,.98,dot(n,normalize(vec3(-.5,.62,.6))));
        gl_FragColor=vec4(dye*(rim*1.5+.16)+vec3(1.4)*shine,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new THREE.InstancedMesh(new THREE.SphereGeometry(1, fine ? 20 : 12, fine ? 14 : 8), film, count);
  mesh.name = 'potion-bubbles';
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.frustumCulled = false;
  mesh.renderOrder = 4;
  for (let i = 0; i < count; i++) mesh.setColorAt(i, tones[i % tones.length]);
  markRestless(mesh);
  group.add(mesh);
  const bubble = new THREE.Object3D();
  return (t: number) => {
    for (let i = 0; i < count; i++) {
      const age = (t * (0.06 + (i % 4) * 0.012) + i * 0.618) % 1;
      const angle = i * 2.4;
      const out = 1.2 + (i % 5) * 0.75 + age * (2 + (i % 3) * 2.2);
      bubble.position.set(
        POT.x + Math.cos(angle) * out + Math.sin(t * 0.7 + i) * 0.5,
        POT.brim + 0.4 + age * (5 + (i % 4) * 1.1),
        POT.z + Math.sin(angle) * out * 0.5 + 2
      );
      const burst = age > 0.96 ? (1 - age) * 25 : 1;
      bubble.scale.setScalar(
        Math.min(1, age * 9) * (0.3 + ((i * 7) % 10) * 0.075) * (1 + (1 - burst) * 0.6) * (burst > 0.35 ? 1 : 0.001)
      );
      bubble.updateMatrix();
      mesh.setMatrixAt(i, bubble.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  };
}
