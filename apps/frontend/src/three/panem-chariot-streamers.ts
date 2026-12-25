import * as THREE from 'three';
import { patchMaterial } from './material-patch';
import { MeshBatch } from './mesh-batch';

export interface Streamer {
  from: readonly [number, number, number];
  long: number;
  wide: number;
  colour: number;
}

const FLUTTER = /* glsl */ `
#include <begin_vertex>
float loose = uv.x * uv.x;
float beat = position.x * 5.0 + position.y * 2.0;
transformed.x += sin(uv.x * 7.0 - breeze * 4.2 + beat) * 0.13 * loose;
transformed.y += sin(uv.x * 5.2 - breeze * 3.4 + beat * 1.7) * 0.1 * loose - 0.34 * loose;
transformed.z += sin(uv.x * 6.1 - breeze * 3.9 + beat) * 0.05 * loose;`;

/** Silk that hangs from its near end and flies towards -Z. */
export function streamers(all: readonly Streamer[], fine: boolean) {
  const breeze = { value: 0.8 };
  const batch = new MeshBatch();
  const hue = new THREE.Color();
  for (const { from, long, wide, colour } of all) {
    const silk = new THREE.PlaneGeometry(long, wide, fine ? 14 : 6, 1);
    const { position } = silk.attributes;
    for (let i = 0; i < position.count; i++) {
      const along = position.getX(i) / long + 0.5;
      const taper = 1 - 0.45 * along;
      position.setXYZ(i, position.getY(i) * 0.35 * taper, position.getY(i) * taper, -along * long);
    }
    silk.computeVertexNormals();
    batch.add(silk, new THREE.Matrix4().setPosition(...from), hue.set(colour));
    silk.dispose();
  }
  const cloth = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.5,
    side: THREE.DoubleSide,
    emissive: 0x2a1408,
    emissiveIntensity: 0.5,
  });
  patchMaterial(cloth, 'panem-streamers', (shader) => {
    shader.uniforms.breeze = breeze;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float breeze;')
      .replace('#include <begin_vertex>', FLUTTER);
  });
  const mesh = new THREE.Mesh(batch.geometry(), cloth);
  mesh.name = 'streamers';
  mesh.frustumCulled = false;
  return {
    mesh,
    blow: (seconds: number) => {
      breeze.value = seconds;
    },
  };
}
