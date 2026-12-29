import * as THREE from 'three';
import { markRestless } from './mesh-flags';
import { createShelter } from './shelter';

const named = <T extends THREE.Object3D>(name: string, object: T): T => Object.assign(object, { name });
const roof = (name: string, material: THREE.Material = new THREE.MeshStandardMaterial()) =>
  named(name, new THREE.Mesh(new THREE.BoxGeometry(4, 0.2, 4), material));

function setting() {
  const drawn: string[][] = [];
  let bound: THREE.WebGLRenderTarget | null = null;
  let eye: THREE.Camera | null = null;
  const renderer = {
    getRenderTarget: () => bound,
    setRenderTarget: (target: THREE.WebGLRenderTarget | null) => {
      bound = target;
    },
    render: (root: THREE.Object3D, camera: THREE.Camera) => {
      eye = camera;
      const seen: string[] = [];
      root.traverseVisible((part) => {
        if (part.name && part.layers.test(camera.layers)) seen.push(part.name);
      });
      drawn.push(seen);
    },
  } as unknown as THREE.WebGLRenderer;
  const scene = new THREE.Scene();
  const street = new THREE.Group();
  scene.add(street);
  const shelter = createShelter(renderer);
  onTestFinished(shelter.dispose);
  return { drawn, renderer, scene, street, shelter, eye: () => eye };
}

it('shelter_overAStreet_isMadeOfWhatStaysAndKeepsSnowOut', () => {
  const { drawn, renderer, street, shelter } = setting();
  const clear = new THREE.MeshStandardMaterial({ roughness: 0.06, transparent: true, depthWrite: false });
  const beam = new THREE.MeshBasicMaterial({ blending: THREE.AdditiveBlending, transparent: true, depthWrite: false });
  const crowd = named('crowd', new THREE.Group()).add(roof('umbrella'));
  markRestless(crowd);
  const bus = named('bus', new THREE.Group()).add(roof('bus-top'));
  const closeUp = named('close-up', new THREE.LOD()).add(roof('awning'));
  const flies = named('flies', new THREE.Points());
  street.add(roof('hall'), roof('skylight', clear), roof('beam', beam), crowd, bus, closeUp, flies);
  shelter.under(street, [bus]);
  expect(drawn).toEqual([['hall', 'skylight', 'awning']]);
  expect(renderer.getRenderTarget()).toBeNull();
  street.traverse((part) => expect(part.layers.isEnabled(0)).toBe(true));
  expect(street.parent).toBeInstanceOf(THREE.Scene);
});

it('shelter_seenFromAbove_liesWhereTheShaderLooksForIt', () => {
  const { street, shelter, eye } = setting();
  shelter.under(street, []);
  const camera = eye() as THREE.OrthographicCamera;
  camera.updateMatrixWorld();
  const at = new THREE.Vector3(12, 3, -20);
  const { x, y, z } = at.clone().project(camera);
  const { shelterTop } = shelter.uniforms;
  expect(0.5 + x / 2).toBeCloseTo(0.5 + at.x / 128);
  expect(0.5 + y / 2).toBeCloseTo(0.5 - at.z / 128);
  expect(shelterTop.value - (0.5 + z / 2) * camera.far).toBeCloseTo(at.y);
});

it('shelter_streetHiddenOrGone_keepsNothingDry', () => {
  const { scene, street, shelter } = setting();
  const { shelterTop } = shelter.uniforms;
  const nothing = shelterTop.value;
  shelter.under(street, []);
  expect(shelterTop.value).toBeGreaterThan(0);
  street.visible = false;
  shelter.refresh();
  expect(shelterTop.value).toBe(nothing);
  street.visible = true;
  shelter.refresh();
  expect(shelterTop.value).toBeGreaterThan(0);
  scene.remove(street);
  shelter.refresh();
  expect(shelterTop.value).toBe(nothing);
});
