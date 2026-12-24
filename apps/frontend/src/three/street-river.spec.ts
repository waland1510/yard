// @vitest-environment jsdom
import type * as THREE from 'three';
import { neighbourhoodLook } from './street-look';
import { riverWater } from './street-river';

it.each(['low', 'high'] as const)('riverWater_on%s_movesWithTheTimeItHandsOut', (quality) => {
  const { mesh, time } = riverWater(neighbourhoodLook('westminster', true), 'south', 0, quality);
  const { uniforms } = mesh.material as THREE.ShaderMaterial;
  expect(uniforms?.time).toBe(time);
});
