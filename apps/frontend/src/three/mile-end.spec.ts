// @vitest-environment jsdom
import * as THREE from 'three';
import { landmarkScene, MILE_END } from '../core/map-data';
import { installMatchMedia } from '../test/match-media';
import { LANDMARKS } from './landmarks';
import { isRestless } from './mesh-flags';
import { buildMileEnd } from './mile-end';

beforeEach(() => {
  const draw = () => undefined;
  const gradient = () => ({ addColorStop: draw });
  const context: unknown = new Proxy(
    {},
    {
      get: (_, name) => {
        if (name === 'measureText') return () => ({ width: 220 });
        if (name === 'createLinearGradient' || name === 'createRadialGradient') return gradient;
        return draw;
      },
      set: () => true,
    }
  );
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(context as CanvasRenderingContext2D);
});
afterEach(() => vi.restoreAllMocks());

it('landmarkScene_mileEnd_onlyAppearsInClassic', () => {
  expect(landmarkScene(MILE_END, 'classic')).toBe('mile-end');
  expect(landmarkScene(MILE_END, 'barbie')).toBeNull();
  expect(landmarkScene(MILE_END, 'harry-potter')).toBeNull();
});

it.each([true, false])('mileEnd_reducedMotion_%s_controlsWaterAndBoats', (reduced) => {
  installMatchMedia(reduced);
  const scene = buildMileEnd();
  const boats = scene.group.getObjectsByProperty('name', 'narrowboat');
  expect(boats).toHaveLength(2);
  const water = scene.group.getObjectByName('canal-water') as THREE.Mesh<THREE.ShapeGeometry, THREE.ShaderMaterial>;
  const releaseGeometry = vi.spyOn(water.geometry, 'dispose');
  const releaseShader = vi.spyOn(water.material, 'dispose');
  const cars = scene.group.getObjectsByProperty('name', 'canal-carriage');
  expect(cars.length > 1 && cars.every(isRestless)).toBe(true);
  const angles = boats.map((boat) => boat.rotation.z);
  scene.tick(3);
  expect(cars.filter((car) => car.visible)).toHaveLength(reduced ? 0 : 1);
  scene.tick(12);
  expect(cars.some((car) => car.visible)).toBe(false);
  scene.tick(3);
  expect(boats.every((boat, i) => boat.rotation.z === angles[i])).toBe(reduced);
  expect(water.material.uniforms.time.value).toBe(reduced ? 0 : 3);
  scene.dispose();
  expect(releaseGeometry).toHaveBeenCalledTimes(1);
  expect(releaseShader).toHaveBeenCalledTimes(1);
});

it('mileEnd_onPhones_showsTheSunThatItsWaterMirrors', () => {
  installMatchMedia(true);
  const { group, dispose } = buildMileEnd('low');
  group.updateMatrixWorld(true);
  const sun = group.getObjectByName('low-sun');
  const eye = new THREE.Vector3(0, LANDMARKS['mile-end'].view.height, 0);
  const towards = new THREE.Vector3().setFromMatrixPosition(sun?.matrixWorld ?? new THREE.Matrix4()).sub(eye);
  const [seen] = new THREE.Raycaster(eye, towards.normalize()).intersectObject(group);
  expect(seen?.object.name).toBe('low-sun');
  dispose();
});
