// @vitest-environment jsdom
import * as THREE from 'three';
import { landmarkScene, TOWER_HILL } from '../core/map-data';
import { installFakeCanvas } from '../test/fake-canvas';
import { installMatchMedia } from '../test/match-media';
import { lampsUnder } from './lamp-light';
import { buildTowerHill } from './tower-hill';

beforeEach(installFakeCanvas);
afterEach(() => vi.restoreAllMocks());

it('landmarkScene_towerHill_onlyAppearsInClassic', () => {
  expect(landmarkScene(TOWER_HILL, 'classic')).toBe('tower-hill');
  expect(landmarkScene(TOWER_HILL, 'barbie')).toBeNull();
  expect(landmarkScene(TOWER_HILL, 'harry-potter')).toBeNull();
});

it.each([true, false])('towerHill_reducedMotion_%s_controlsWeatherFireAndFlight', (reduced) => {
  installMatchMedia(reduced);
  const scene = buildTowerHill();
  const { group } = scene;
  const [{ mark: light }] = lampsUnder(group);
  const raven = group.getObjectByName('raven') as THREE.Group;
  const start = raven.position.clone();
  const intensity = light.intensity;
  const keep = group.getObjectByName('white-tower') as THREE.Mesh;
  const release = vi.spyOn(keep.geometry, 'dispose');
  const textures = vi.spyOn(THREE.CanvasTexture.prototype, 'dispose');
  scene.tick(-0.008);
  scene.tick(2.5);
  for (const name of ['torch-flame', 'rolling-fog', 'moat', 'winter-moon']) {
    const effect = group.getObjectByName(name) as THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
    expect(effect.material.uniforms.time.value).toBe(reduced ? 0 : 2.5);
  }
  expect(raven.position.equals(start)).toBe(reduced);
  expect(light.intensity === intensity).toBe(reduced);
  scene.dispose();
  expect(release).toHaveBeenCalledOnce();
  expect(textures).toHaveBeenCalledTimes(3);
});

it('towerHill_onionDomes_letNoSkyThroughUnderTheirRims', () => {
  installMatchMedia(true);
  const { group, dispose } = buildTowerHill('high');
  group.updateMatrixWorld(true);
  const eye = new THREE.Raycaster(new THREE.Vector3(0, 1.7, 0));
  const gaps: string[] = [];
  for (const dome of [new THREE.Vector3(-10.5, 20.8, -36.98), new THREE.Vector3(5.53, 19.85, -30.58)]) {
    for (const turn of [-0.6, -0.3, 0, 0.3, 0.6]) {
      const towardsEye = new THREE.Vector3(-dome.x, 0, -dome.z).setLength(1.7).applyAxisAngle(group.up, turn);
      const rim = group.localToWorld(
        dome
          .clone()
          .add(towardsEye)
          .setY(dome.y + 0.1)
      );
      eye.far = rim.distanceTo(eye.ray.origin) + 0.1;
      eye.ray.lookAt(rim);
      if (eye.intersectObject(group).length === 0) gaps.push(`dome at ${dome.x}, turned ${turn}`);
    }
  }
  expect(gaps).toEqual([]);
  dispose();
});
