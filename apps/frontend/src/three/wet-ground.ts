import * as THREE from 'three';
import type { Layer } from './street-kit';

const REFLECTED: readonly Layer[] = ['wall', 'pane', 'glow', 'pulse'];

export function wetGround(group: THREE.Group, meshes: ReadonlyMap<Layer, THREE.Mesh>, strength: number): void {
  for (const layer of REFLECTED) {
    const mesh = meshes.get(layer);
    if (!mesh) continue;
    const image = new THREE.Mesh(mesh.geometry, mesh.material);
    image.name = `reflected-${layer}`;
    image.scale.y = -1;
    group.add(image);
  }
  for (const layer of ['road', 'paving'] as const) {
    const material = meshes.get(layer)?.material;
    if (!(material instanceof THREE.MeshStandardMaterial)) continue;
    material.transparent = true;
    material.onBeforeCompile = (shader) => {
      shader.uniforms.wet = { value: strength };
      shader.fragmentShader = shader.fragmentShader
        .replace('void main() {', 'uniform float wet;\nvoid main() {')
        .replace(
          '#include <opaque_fragment>',
          `
          float graze = pow(1. - abs(dot(normalize(vViewPosition), normalize(vNormal))), 3.);
          float pool = smoothstep(.1, .3, sampledDiffuseColor.g + .16 * sin(vMapUv.x * 5.1) * sin(vMapUv.y * 4.3 + vMapUv.x));
          diffuseColor.a = 1. - wet * mix(.35, 1., graze) * mix(1., .55, pool);
          #include <opaque_fragment>`
        );
    };
    material.customProgramCacheKey = () => 'wet-ground';
  }
}
