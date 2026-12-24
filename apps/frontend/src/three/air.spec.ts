import * as THREE from 'three';
import { AIR_UNIFORMS, createAir, fillAir } from './air';
import { atmosphereNamed } from './atmospheres';
import { AIR_HEIGHTS, skyPalette } from './sky-palette';

const { ShaderChunk, ShaderLib, UniformsUtils } = THREE;
const air = AIR_UNIFORMS.skyAir.value;

it('air_materialUniforms_shareOneArrayAfterCloning', () => {
  for (const name of ['basic', 'standard', 'physical', 'lambert', 'sprite', 'points']) {
    expect(UniformsUtils.clone(ShaderLib[name].uniforms).skyAir.value).toBe(air);
  }
});

it('air_shaderChunks_keepPlainLinearFogBesideTheAir', () => {
  expect(ShaderChunk.fog_fragment).toContain('hazeTowards');
  expect(ShaderChunk.fog_fragment).toContain('smoothstep( fogNear, fogFar, vFogDepth )');
  expect(ShaderChunk.fog_vertex).toContain('vAirRay');
  expect(ShaderChunk.fog_vertex).toContain('vFogDepth = - mvPosition.z');
});

it('createAir_forAStreet_isLinearFogWithProgramsOfItsOwn', () => {
  const fog = createAir(new THREE.Color(0xffffff), 10, 90);
  expect(fog).toBeInstanceOf(THREE.Fog);
  expect(fog).toMatchObject({ isFog: true, isFogExp2: true, near: 10, far: 90 });
});

it('fillAir_withoutASky_leavesTheFogItsOwnColour', () => {
  fillAir(skyPalette(atmosphereNamed('city')), 100);
  expect(air[3]).toBe(1);
  fillAir(null, 100);
  expect([...air].every((value) => value === 0)).toBe(true);
});

it('fillAir_withASky_knowsItsColourAtEachHeight', () => {
  const sky = skyPalette(atmosphereNamed('tower-hill'));
  fillAir(sky, 65);
  const known = AIR_HEIGHTS.map((_, i) => new THREE.Color().fromArray(air, 12 + i * 4).getHexString());
  expect(known).toEqual(AIR_HEIGHTS.map((height) => sky.ramp(height).getHexString()));
  expect(new Set(known).size).toBe(AIR_HEIGHTS.length);
});
