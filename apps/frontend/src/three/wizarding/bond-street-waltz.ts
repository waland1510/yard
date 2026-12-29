import * as THREE from 'three';
import { patchMaterial } from '../material-patch';
import type { Point } from '../street-kit';
import { gather, Throng } from '../throng';
import { couple, HERS, HIS } from './bond-street-couple';

export interface Dancers {
  at: Point;
  size: number;
  /** Seconds a turn takes. */
  round: number;
  from: number;
}

/** Every pair is one more copy, whatever its size. */
export function waltz(group: THREE.Group, pairs: readonly Dancers[], fine: boolean) {
  const time = { value: 0 };
  const cloth = patchMaterial(
    new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.66 }),
    'bond:waltz',
    (shader) => {
      shader.uniforms.time = time;
      shader.vertexShader = shader.vertexShader.replace('void main() {', 'uniform float time;\nvoid main() {').replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        float low = max(0., 1.65 - transformed.y);
        vec2 hub = vec2(transformed.x < -.15 ? ${HIS.toFixed(2)} : ${HERS.toFixed(2)}, 0.);
        vec2 hem = transformed.xz - hub;
        float swirl = low * (.13 + .1 * sin(time * 1.9 + low * 1.4));
        hem = mat2(cos(swirl), sin(swirl), -sin(swirl), cos(swirl)) * hem;
        transformed.xz = hub + hem * (1. + .05 * low * sin(time * 3.8 + atan(hem.y, hem.x) * 2.));
        transformed.y += .05 * low * sin(time * 3.8 + atan(hem.y, hem.x) * 3.);`
      );
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <emissivemap_fragment>',
        '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * .26;'
      );
    }
  );
  const floor = new THREE.InstancedMesh(couple(fine), cloth, pairs.length);
  floor.name = 'waltzing-robes';
  floor.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  floor.frustumCulled = false;
  group.add(floor);
  const dancers = new Throng();
  gather(group, dancers);
  const pair = new THREE.Object3D();
  return (t: number) => {
    time.value = t;
    pairs.forEach(({ at: [x, y, z], size, round, from }, i) => {
      const turn = from + (t / round) * Math.PI * 2;
      const step = (t * 1.9 + i) % Math.PI;
      pair.position.set(
        x + Math.sin(turn * 0.5) * 0.16 * size,
        y + Math.sin(step) * 0.13 * size,
        z + Math.cos(turn * 0.5) * 0.12 * size
      );
      pair.rotation.set(Math.sin(t * 0.95 + i) * 0.04, -turn, Math.cos(t * 0.95 + i) * 0.05);
      pair.scale.setScalar(size);
      pair.updateMatrix();
      floor.setMatrixAt(i, pair.matrix);
      dancers.stands(x, y, z, 0.7 * size, 2 * size);
    });
    dancers.settle();
    floor.instanceMatrix.needsUpdate = true;
  };
}
