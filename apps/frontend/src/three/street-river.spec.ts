// @vitest-environment jsdom
import type * as THREE from 'three';
import { neighbourhoodLook } from './street-look';
import { riverWater } from './street-river';
import type { WaterMaterial } from './water-surface';

it.each(['low', 'high'] as const)('riverWater_on%s_movesWithTheTimeItHandsOut', (quality) => {
  const { mesh, time } = riverWater(neighbourhoodLook('westminster', true), 'south', 0, quality);
  const { uniforms } = mesh.material as THREE.ShaderMaterial;
  expect(uniforms?.time).toBe(time);
});

it('riverWater_whereTwoRiversMeet_movesAsOne', () => {
  const look = neighbourhoodLook('westminster', true);
  const [one, other] = (['west', 'north'] as const).map((dir, i) => {
    const { mesh } = riverWater(look, dir, i * 0.003, 'high', { current: 'west' });
    mesh.updateMatrixWorld();
    mesh.geometry.computeBoundingBox();
    const { uniforms } = mesh.material as unknown as WaterMaterial;
    return { frame: mesh.matrixWorld.toArray(), flow: uniforms.waterShape.value, box: mesh.geometry.boundingBox };
  });
  expect(other.frame).toEqual(one.frame);
  expect(other.flow).toEqual(one.flow);
  expect(one.box?.max.x).toBeLessThan(0);
  expect(other.box?.max.z).toBeLessThan(0);
});
