// @vitest-environment jsdom
import * as THREE from 'three';
import { POWER_BEAT, POWER_LOOP } from '../core/battersea-score';
import { MUSICAL_LANDMARKS } from '../core/chase-music-composer';
import { BATTERSEA, landmarkScene } from '../core/map-data';
import { installMatchMedia } from '../test/match-media';
import { buildBattersea } from './battersea';

import { LANDMARKS } from './landmarks';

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

it('landmarkScene_battersea_playsItsOwnScore', () => {
  expect(landmarkScene(BATTERSEA)).toBe('battersea');
  expect(MUSICAL_LANDMARKS.has('battersea')).toBe(true);
});

it.each([false, true])('battersea_show_respectsReducedMotion=%s', (reduced) => {
  installMatchMedia(reduced);
  const scene = buildBattersea();
  const boat = scene.group.getObjectByName('battersea-river-bus') as THREE.Group;
  const station = scene.group.getObjectByName('battersea-power-station') as THREE.Group;
  type Screen = THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
  const river = scene.group.getObjectByName('battersea-thames') as Screen;
  const show = scene.group.getObjectByName('turbine-projection') as Screen;
  const chimneys = station.children.filter((mesh) => mesh.name === 'fluted-chimney') as Screen[];
  expect(chimneys).toHaveLength(4);
  const beat = river.material.uniforms.beat;
  const start = beat.value;
  const x = boat.position.x;
  const dispose = vi.spyOn(river.material, 'dispose');
  const release = vi.spyOn(chimneys[0].geometry, 'dispose');
  expect(show.material.uniforms.beat).toBe(beat);
  for (const chimney of chimneys) expect(chimney.material.uniforms.beat).toBe(beat);
  scene.tick(79, POWER_BEAT * 6);
  expect(beat.value).toBe(reduced ? start : 6);
  expect(boat.position.x === x).toBe(reduced);
  expect(river.material.uniforms.boat.value).toBe(boat.position.x);
  scene.tick(79 + POWER_LOOP, POWER_LOOP);
  expect(boat.position.x).toBeCloseTo(x);
  expect(beat.value).toBeCloseTo(start);
  scene.dispose();
  expect(dispose).toHaveBeenCalledOnce();
  expect(release).toHaveBeenCalledOnce();
});

it('battersea_resize_keepsTheChimneysAndReflectionAligned', () => {
  installMatchMedia(true);
  const scene = buildBattersea();
  const river = scene.group.getObjectByName('battersea-thames') as THREE.Mesh<
    THREE.BufferGeometry,
    THREE.ShaderMaterial
  >;
  const station = scene.group.getObjectByName('battersea-power-station') as THREE.Group;
  const { view } = LANDMARKS.battersea;
  for (const [width, height] of [
    [1280, 720],
    [390, 844],
    [360, 900],
  ]) {
    vi.stubGlobal('innerWidth', width);
    vi.stubGlobal('innerHeight', height);
    scene.tick(9);
    scene.group.updateMatrixWorld();
    expect(river.material.uniforms.scale.value).toBe(station.scale.x);
    const camera = new THREE.PerspectiveCamera(66, width / height, 0.05, 400);
    camera.position.y = view.height ?? 1.8;
    camera.rotation.x = view.pitch;
    camera.updateMatrixWorld();
    for (const chimney of station.children.filter((child) => child.name === 'fluted-chimney')) {
      const bounds = new THREE.Box3().setFromObject(chimney);
      for (const corner of [bounds.min, bounds.max]) {
        const p = corner.project(camera);
        expect(Math.abs(p.x)).toBeLessThan(1);
        expect(Math.abs(p.y)).toBeLessThan(1);
      }
    }
  }
  scene.dispose();
});

it('battersea_riverBus_leavesAtFullSizeAndIsNotSeenToTurnUpAgain', () => {
  installMatchMedia(false);
  const scene = buildBattersea();
  const boat = scene.group.getObjectByName('battersea-river-bus') as THREE.Group;
  const size = boat.scale.x;
  let last = Number.NaN;
  let clear = 0;
  for (let t = 0; t < POWER_LOOP; t += 1 / 30) {
    scene.tick(t);
    expect(boat.scale.x).toBe(size);
    const seen = boat.visible
      ? Math.max(...boat.children.flatMap((part) => (part instanceof THREE.Mesh ? [part.material.opacity] : [])))
      : 0;
    if (Math.abs(boat.position.x - last) > 1) expect(seen).toBeLessThan(0.02);
    if (seen === 1) clear++;
    last = boat.position.x;
  }
  expect(clear).toBeGreaterThan((POWER_LOOP * 30) / 2);
  scene.dispose();
});
