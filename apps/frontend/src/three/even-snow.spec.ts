import * as THREE from 'three';
import { evenSnow } from './even-snow';
import './ground-cover';

it('evenSnow_onABank_thinsOutTowardsTheWater', () => {
  const material = evenSnow(new THREE.MeshStandardMaterial(), 0.05);
  const shader = { fragmentShader: '#include <metalnessmap_fragment>', vertexShader: '', uniforms: {} };
  material.onBeforeCompile(
    shader as unknown as THREE.WebGLProgramParametersWithUniforms,
    null as unknown as THREE.WebGLRenderer
  );
  expect(shader.fragmentShader).toContain('smoothstep( 0.050, 0.210, coverAt.y');
  expect(shader.fragmentShader).not.toContain('mix( .5, .93, standing )');
});
