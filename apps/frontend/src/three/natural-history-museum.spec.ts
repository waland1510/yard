// @vitest-environment jsdom
import * as THREE from 'three';
import { MUSICAL_LANDMARKS } from '../core/chase-music-composer';
import { landmarkScene, NATURAL_HISTORY_MUSEUM } from '../core/map-data';
import { SCORE_LENGTH } from '../core/museum-score';
import { installMatchMedia } from '../test/match-media';
import { LANDMARKS } from './landmarks';
import { buildNaturalHistoryMuseum } from './natural-history-museum';

beforeEach(() => {
  const draw = () => undefined;
  const gradient = () => ({ addColorStop: draw });
  const ctx: unknown = new Proxy(
    {},
    {
      get: (_, key) => (key === 'createRadialGradient' || key === 'createLinearGradient' ? gradient : draw),
      set: () => true,
    }
  );
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(ctx as CanvasRenderingContext2D);
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

it('landmarkScene_naturalHistoryMuseum_playsItsOwnScoreOnlyInClassic', () => {
  expect(landmarkScene(NATURAL_HISTORY_MUSEUM, 'classic')).toBe('natural-history-museum');
  expect(MUSICAL_LANDMARKS.has('natural-history-museum')).toBe(true);
  expect(landmarkScene(NATURAL_HISTORY_MUSEUM, 'barbie')).toBeNull();
  expect(landmarkScene(NATURAL_HISTORY_MUSEUM, 'harry-potter')).toBeNull();
});

it.each([false, true])('museum_exhibition_respectsReducedMotion=%s', (reduced) => {
  installMatchMedia(reduced);
  const scene = buildNaturalHistoryMuseum();
  const shoal = scene.group.getObjectByName('projected-shoal') as THREE.InstancedMesh;
  const dust = scene.group.getObjectByName('sunlit-dust') as THREE.Points<THREE.BufferGeometry, THREE.ShaderMaterial>;
  const skeleton = scene.group.getObjectByName('whale-ribs-and-jaws') as THREE.Mesh;
  const crowd = scene.group.getObjectByName('night-crowd') as THREE.InstancedMesh;
  const light = scene.group.getObjectByName('whale-light') as THREE.PointLight;
  const start = light.position.clone();
  const poses = crowd.instanceMatrix.array.slice();
  const dispose = vi.spyOn(shoal, 'dispose');
  const release = vi.spyOn(skeleton.geometry, 'dispose');
  expect(shoal.visible).toBe(false);
  scene.tick(43, SCORE_LENGTH / 2);
  expect(shoal.visible).toBe(!reduced);
  expect(dust.material.uniforms.time.value).toBe(reduced ? 0 : SCORE_LENGTH / 2);
  expect(start.equals(light.position)).toBe(reduced);
  expect(crowd.instanceMatrix.array.every((v, i) => v === poses[i])).toBe(reduced);
  scene.tick(53, SCORE_LENGTH);
  expect(shoal.visible).toBe(false);
  expect(start.distanceTo(light.position)).toBeCloseTo(0);
  scene.dispose();
  expect(dispose).toHaveBeenCalledTimes(1);
  expect(release).toHaveBeenCalledTimes(1);
});

it('museum_resizingTheViewport_keepsTheJawsAndFlippersInFrameEvenWithMotionReduced', () => {
  installMatchMedia(true);
  const scene = buildNaturalHistoryMuseum();
  const { view } = LANDMARKS['natural-history-museum'];
  const bones = scene.group.getObjectByName('whale-ribs-and-jaws') as THREE.Mesh;
  const position = bones.geometry.getAttribute('position');
  for (const [width, height] of [
    [1280, 720],
    [390, 844],
    [360, 900],
    [1024, 768],
  ]) {
    vi.stubGlobal('innerWidth', width);
    vi.stubGlobal('innerHeight', height);
    scene.tick(1);
    scene.group.updateMatrixWorld(true);
    const camera = new THREE.PerspectiveCamera(66, width / height, 0.05, 400);
    camera.position.y = view.height ?? 1.8;
    camera.rotation.x = view.pitch;
    camera.updateMatrixWorld();
    const point = new THREE.Vector3();
    let edge = 0;
    for (let i = 0; i < position.count; i++) {
      point.fromBufferAttribute(position, i).applyMatrix4(bones.matrixWorld).project(camera);
      edge = Math.max(edge, Math.abs(point.x), Math.abs(point.y));
    }
    expect(edge).toBeLessThan(1);
  }
  scene.dispose();
});
