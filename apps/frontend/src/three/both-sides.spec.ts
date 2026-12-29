import * as THREE from 'three';
import { showBacks } from './both-sides';

const around = (material: THREE.Material | THREE.Material[], name = 'set-wall') => {
  const scenery = new THREE.Group();
  const part = new THREE.Mesh(new THREE.PlaneGeometry(), material);
  part.name = name;
  scenery.add(new THREE.Group().add(part));
  showBacks(scenery);
};

it.each([
  ['wall', () => new THREE.MeshStandardMaterial({ map: new THREE.Texture() })],
  ['litWall', () => new THREE.MeshBasicMaterial({ vertexColors: true })],
])('showBacks_%s_isSeenFromBehindAndCastsTheSameShadow', (_, paint) => {
  const material = paint();
  around(material);
  expect(material.side).toBe(THREE.DoubleSide);
  expect(material.shadowSide).toBe(THREE.BackSide);
});

it.each([
  ['wall', () => new THREE.MeshStandardMaterial(), THREE.ShaderLib.standard],
  ['litWall', () => new THREE.MeshBasicMaterial(), THREE.ShaderLib.basic],
])('showBacks_%s_isDrawnBehindWhateverFacesTheViewerInTheSamePlace', (_, paint, { vertexShader }) => {
  const material = paint();
  around(material);
  const shader = { vertexShader, fragmentShader: '', uniforms: {} } as THREE.WebGLProgramParametersWithUniforms;
  material.onBeforeCompile(shader, {} as THREE.WebGLRenderer);
  const [before, after] = shader.vertexShader.split('dot( normalMatrix * outwards, mvPosition.xyz ) > 0.0');
  expect(before).toContain('#include <project_vertex>');
  expect(after).toMatch(/^ \) gl_Position\.z \+= 0\.0+\d+ \* gl_Position\.w;/);
});

it('showBacks_severalMaterialsOnOneMesh_changesEach', () => {
  const materials = [new THREE.MeshStandardMaterial(), new THREE.MeshStandardMaterial()];
  around(materials);
  expect(materials.map(({ side }) => side)).toEqual([THREE.DoubleSide, THREE.DoubleSide]);
});

it.each([
  ['glass', () => new THREE.MeshStandardMaterial({ transparent: true })],
  ['sign', () => new THREE.MeshStandardMaterial({ emissiveMap: new THREE.Texture() })],
  ['cutout', () => new THREE.MeshStandardMaterial({ alphaTest: 0.5 })],
  ['sky', () => new THREE.ShaderMaterial()],
])('showBacks_%s_isLeftAlone', (_, paint) => {
  const material = paint();
  around(material);
  expect(material.side).toBe(THREE.FrontSide);
});

it('showBacks_insideOfADome_isLeftAlone', () => {
  const material = new THREE.MeshBasicMaterial({ side: THREE.BackSide });
  around(material);
  expect(material.side).toBe(THREE.BackSide);
});

it('showBacks_people_areLeftAlone', () => {
  const material = new THREE.MeshStandardMaterial();
  around(material, 'life-coat');
  expect(material.side).toBe(THREE.FrontSide);
});
