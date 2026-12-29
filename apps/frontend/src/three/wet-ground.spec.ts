import * as THREE from 'three';
import { patchesOn } from './material-patch';
import { hidePaintedReflections, wetGround, wetLandmark, wetUniforms } from './wet-ground';

const flat = (size: number, material: THREE.Material, y: number) => {
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(size, size), material);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = y;
  return mesh;
};

it('wetGround_standardShader_addsTheReflectionAndKeepsTheAnchors', () => {
  const material = new THREE.MeshStandardMaterial();
  const uniforms = wetUniforms();
  wetGround(material, uniforms, 0.6);
  const shader = { uniforms: {}, vertexShader: '', fragmentShader: THREE.ShaderLib.standard.fragmentShader };
  material.onBeforeCompile(shader as THREE.WebGLProgramParametersWithUniforms, {} as THREE.WebGLRenderer);
  expect(shader.fragmentShader).toContain('textureLod(mirror');
  expect(shader.fragmentShader).toContain('uniform samplerCube mirror');
  expect(shader.fragmentShader).toContain('#include <common>');
  expect(shader.fragmentShader).toContain('#include <opaque_fragment>');
  expect(shader.uniforms).toMatchObject({ wetness: { value: 0.6 } });
  expect((shader.uniforms as typeof uniforms).mirrorReady).toBe(uniforms.mirrorReady);
});

it('wetLandmark_set_soaksOnlyItsPaving', () => {
  const set = new THREE.Group();
  const paving = flat(30, new THREE.MeshStandardMaterial({ roughness: 0.4 }), 0.055);
  const wall = new THREE.Mesh(new THREE.BoxGeometry(9, 9, 9), new THREE.MeshStandardMaterial({ roughness: 0.4 }));
  const lawn = flat(30, new THREE.MeshStandardMaterial({ roughness: 1 }), 0.05);
  set.add(paving, wall, lawn);
  wetLandmark(set, wetUniforms(), 0.6);
  expect([paving, wall, lawn].map(({ material }) => patchesOn(material).length)).toEqual([1, 0, 0]);
});

it('hidePaintedReflections_set_losesTheBigPictureOfLightsAndKeepsItsWaterAndSmallGlows', () => {
  const set = new THREE.Group();
  const water = flat(60, new THREE.ShaderMaterial(), 0.05);
  const glow = () =>
    new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  const painted = flat(30, glow(), 0.076);
  const firelight = flat(10, glow(), 0.195);
  set.add(water, painted, firelight);
  hidePaintedReflections(set);
  expect([water, painted, firelight].map(({ visible }) => visible)).toEqual([true, false, true]);
});

it('wetUniforms_everyStop_hasPuddlesOfItsOwn', () => {
  const place = (stop: number) => wetUniforms(stop).wetPlace.value.toArray();
  expect(place(49)).toEqual(place(49));
  expect(place(49)).not.toEqual(place(100));
});
