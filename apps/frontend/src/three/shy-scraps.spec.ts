import * as THREE from 'three';
import { shyOfTheEye } from './shy-scraps';

it('shyOfTheEye_paperInAnyMaterial_shrinksInTheVertexShaderWithoutANewUniform', () => {
  const material = shyOfTheEye(new THREE.MeshBasicMaterial());
  const shader = { vertexShader: THREE.ShaderLib.basic.vertexShader, fragmentShader: '', uniforms: {} };
  material.onBeforeCompile(shader as never, undefined as never);
  expect(shader.vertexShader).not.toBe(THREE.ShaderLib.basic.vertexShader);
  expect(Object.keys(shader.uniforms)).toEqual([]);
});
