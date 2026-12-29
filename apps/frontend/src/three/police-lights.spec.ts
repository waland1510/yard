import * as THREE from 'three';
import { installFakeCanvas } from '../test/fake-canvas';
import { isRestless } from './mesh-flags';
import { createPoliceLights } from './police-lights';

beforeEach(installFakeCanvas);

function seen(scene: THREE.Scene) {
  const lights: THREE.SpotLight[] = [];
  let glows = 0;
  scene.traverseVisible((object) => {
    if (object instanceof THREE.SpotLight) lights.push(object);
    if (object instanceof THREE.Sprite) glows++;
  });
  return { lights: lights.length, glows, beam: Math.max(...lights.map(({ intensity }) => intensity)) };
}

it('policeLights_comeAndGo_neverChangeHowManyLightsThereAre', () => {
  const scene = new THREE.Scene();
  const police = createPoliceLights(scene);
  const pass = (seconds: number) => {
    for (let t = 0; t < seconds; t += 0.05) police.tick(0.05, 1);
    return seen(scene);
  };
  expect(seen(scene).lights).toBe(2);
  expect(pass(1)).toEqual({ lights: 2, glows: 0, beam: 0 });
  police.aim('north', 0.45);
  const here = pass(5);
  expect(here).toMatchObject({ lights: 2, glows: 2 });
  expect(here.beam).toBeGreaterThan(100);
  police.aim('north', 0);
  expect(pass(10)).toEqual({ lights: 2, glows: 0, beam: 0 });
  police.dispose();
  expect(scene.children).toHaveLength(0);
});

it('policeLights_byDay_leaveTheSignsReadable', () => {
  const beam = (daylight: number) => {
    const scene = new THREE.Scene();
    const police = createPoliceLights(scene);
    police.aim('north', 1);
    for (let t = 0; t < 5; t += 0.05) police.tick(0.05, 1, daylight);
    return seen(scene).beam;
  };
  expect(beam(1)).toBeGreaterThan(0);
  expect(beam(1)).toBeLessThan(beam(0) / 5);
});

it('policeLights_turning_stayOutOfTheStillReflection', () => {
  const scene = new THREE.Scene();
  createPoliceLights(scene);
  expect(scene.children.every(isRestless)).toBe(true);
});

it('policeLights_themedSearch_projectsBothColours', () => {
  const scene = new THREE.Scene();
  const lights = createPoliceLights(scene, '#ff4ca9', '#66efff');
  lights.aim('east', 1);
  lights.tick(1, 0);
  const beams: string[] = [];
  scene.traverse((object) => {
    if (object instanceof THREE.SpotLight && object.intensity > 0) beams.push(object.color.getHexString());
  });
  expect(beams).toEqual(['ff4ca9', '66efff']);
  lights.dispose();
});

it('policeLights_somebodyComingUpTheRoad_backOffInsteadOfBeingRiddenThrough', () => {
  const scene = new THREE.Scene();
  const police = createPoliceLights(scene);
  police.aim('north', 1);
  const camera = new THREE.PerspectiveCamera();
  const glows: THREE.Sprite[] = [];
  scene.traverse((object) => {
    if (object instanceof THREE.Sprite) glows.push(object);
  });
  const spot = new THREE.Vector3();
  for (let along = 0; along < 40; along += 0.5) {
    camera.position.set(0, 1.7, -along);
    camera.updateMatrixWorld();
    for (const glow of glows)
      glow.onBeforeRender(null as never, scene, camera, glow.geometry, glow.material, null as never);
    police.tick(0.05, 1);
    scene.updateMatrixWorld();
    for (const glow of glows) expect(glow.getWorldPosition(spot).distanceTo(camera.position)).toBeGreaterThan(12);
  }
  police.dispose();
});
