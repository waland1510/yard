// @vitest-environment jsdom
import * as THREE from 'three';
import { landmarkScene, TOWER_HILL } from '../core/map-data';
import { installMatchMedia } from '../test/match-media';
import { buildTowerHill } from './tower-hill';

beforeEach(() => {
  const draw = () => undefined;
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
    fillRect: draw,
    strokeRect: draw,
    fillText: draw,
    beginPath: draw,
    moveTo: draw,
    lineTo: draw,
    fill: draw,
  } as unknown as CanvasRenderingContext2D);
});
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
  const light = group.getObjectByProperty('isPointLight', true) as THREE.PointLight;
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
