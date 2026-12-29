// @vitest-environment jsdom
import * as THREE from 'three';
import { HYDE_PARK, landmarkScene } from '../core/map-data';
import { installFakeCanvas } from '../test/fake-canvas';
import { installMatchMedia } from '../test/match-media';
import { growIn } from './foliage-season';
import { buildHydePark } from './hyde-park';
import type { WaterMaterial } from './water-surface';

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

it('landmarkScene_hydePark_isFoundAtItsStop', () => {
  expect(landmarkScene(HYDE_PARK)).toBe('hyde-park');
});

it.each([true, false])('hydePark_waterAndRowing_respectReducedMotion=%s', (reduced) => {
  installMatchMedia(reduced);
  const scene = buildHydePark();
  const boat = scene.group.getObjectByName('rowing-boat') as THREE.Group;
  const oars = boat.getObjectsByProperty('name', 'rowlock');
  const swan = scene.group.getObjectByName('swan') as THREE.Group;
  const lake = scene.group.getObjectByName('serpentine') as THREE.Mesh<THREE.PlaneGeometry, WaterMaterial>;
  const { time, bird1, boat: reflection } = lake.material.uniforms;
  const dispose = vi.spyOn(lake.material, 'dispose');
  expect(scene.group.getObjectsByProperty('name', 'cygnet')).toHaveLength(3);
  expect(oars).toHaveLength(2);
  const original = oars[0].rotation.y;
  const first = swan.position.x;
  scene.tick(88, 1);
  expect(time.value).toBe(reduced ? 0 : 1);
  expect(oars[0].rotation.y).toBeCloseTo(-oars[1].rotation.y);
  expect(oars[0].rotation.y === original).toBe(reduced);
  expect(swan.position.x === first).toBe(reduced);
  expect(bird1.value).toMatchObject({ x: swan.position.x, y: -swan.position.z });
  expect(reflection.value).toMatchObject({ x: boat.position.x, y: -boat.position.z });
  scene.dispose();
  expect(dispose).toHaveBeenCalledTimes(1);
});

it('hydePark_onLow_paintsTheFlockIntoTheLake', () => {
  installMatchMedia(false);
  const scene = buildHydePark('low');
  const [boat, swan] = ['rowing-boat', 'swan'].map((name) => scene.group.getObjectByName(name) as THREE.Group);
  const lake = scene.group.getObjectByName('serpentine') as THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  scene.tick(88, 1);
  const { flock, boat: reflection } = lake.material.uniforms;
  expect(flock.value[0]).toEqual(new THREE.Vector2(swan.position.x, -swan.position.z));
  expect(reflection.value).toEqual(new THREE.Vector2(boat.position.x, -boat.position.z));
  scene.dispose();
});

it.each([
  ['winter', 0],
  ['summer', 1],
] as const)('hydePark_onLowIn_%s_hasLeavesOnlyInTheirSeason', (season, least) => {
  installFakeCanvas();
  installMatchMedia(false);
  const scene = growIn({ season, world: 'classic' }, () => buildHydePark('low'));
  const [place, size] = [new THREE.Matrix4(), new THREE.Vector3()];
  let crowns = 0;
  scene.group.traverse((part) => {
    if (!(part instanceof THREE.InstancedMesh) || part.geometry.type !== 'IcosahedronGeometry') return;
    for (let i = 0; i < part.count; i++) {
      part.getMatrixAt(i, place);
      if (size.setFromMatrixScale(place).y > 1.5) crowns++;
    }
  });
  expect(crowns > 0).toBe(least > 0);
  scene.dispose();
});

it.each([390, 1280])('hydePark_flockAndBoat_stayInSeparateLanesAtWidth%s', (width) => {
  vi.stubGlobal('innerWidth', width);
  vi.stubGlobal('innerHeight', 844);
  installMatchMedia(false);
  const scene = buildHydePark();
  const boat = scene.group.getObjectByName('rowing-boat') as THREE.Group;
  const flock = scene.group.children.filter((child) => child.name === 'swan' || child.name === 'cygnet');
  for (let step = 0; step < 120; step++) {
    scene.tick(step * 0.5);
    for (const bird of flock) {
      if (width === 390) expect(Math.abs(bird.position.x)).toBeLessThan(2.53);
      expect(bird.position.z).toBeLessThan(-8.4);
      expect(bird.position.z - boat.position.z).toBeGreaterThan(3);
    }
  }
  scene.dispose();
});
