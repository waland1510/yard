// @vitest-environment jsdom
import type * as THREE from 'three';
import { MUSICAL_LANDMARKS } from '../core/chase-music-composer';
import { landmarkScene, NOTTING_HILL } from '../core/map-data';
import { CROSSING, MARKET_LOOP } from '../core/portobello-waltz';
import { installMatchMedia } from '../test/match-media';
import { buildNottingHill } from './notting-hill';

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

it('landmarkScene_nottingHill_playsItsOwnScoreOnlyInClassic', () => {
  expect(landmarkScene(NOTTING_HILL, 'classic')).toBe('notting-hill');
  expect(MUSICAL_LANDMARKS.has('notting-hill')).toBe(true);
  expect(landmarkScene(NOTTING_HILL, 'barbie')).toBeNull();
  expect(landmarkScene(NOTTING_HILL, 'harry-potter')).toBeNull();
});

it.each([false, true])('nottingHill_market_respectsReducedMotion=%s', (reduced) => {
  installMatchMedia(reduced);
  const scene = buildNottingHill();
  const bike = scene.group.getObjectByName('market-cycle') as THREE.Group;
  const pup = bike.getObjectByName('basket-terrier') as THREE.Group;
  const petals = scene.group.getObjectByName('cherry-petals') as THREE.InstancedMesh;
  const crowd = scene.group.getObjectByName('night-crowd') as THREE.InstancedMesh;
  const initial = [petals, crowd].map((mesh) => mesh.instanceMatrix.array.slice());
  const release = vi.spyOn(petals, 'dispose');
  const wheels = bike.children.filter((child) => child.name === 'cycle-wheel');
  const shoes = bike.children.filter((child) => child.name === 'cycle-shoe');
  expect(wheels).toHaveLength(2);
  expect(shoes).toHaveLength(2);
  if (reduced) expect(bike.position.x).toBe(0);
  else expect(bike.position.x).toBeLessThan(0);

  scene.tick(47, CROSSING);
  expect(bike.position.x).toBeCloseTo(0);
  const glance = pup.rotation.y;
  const foot = shoes[0].position.clone();
  scene.tick(48, CROSSING + 1);
  for (const wheel of wheels) expect(-wheel.rotation.z * 0.394).toBeCloseTo(bike.position.x);
  const span = shoes[0].position.clone().sub(shoes[1].position);
  expect(Math.hypot(span.x, span.y)).toBeCloseTo(0.344);
  expect(foot.equals(shoes[0].position)).toBe(reduced);
  expect(pup.rotation.y === glance).toBe(reduced);
  for (const [i, mesh] of [petals, crowd].entries()) {
    expect(mesh.instanceMatrix.array.every((n, j) => n === initial[i][j])).toBe(reduced);
  }
  scene.tick(47 + MARKET_LOOP, CROSSING + MARKET_LOOP);
  expect(bike.position.x).toBeCloseTo(0);
  expect(pup.rotation.y).toBeCloseTo(glance);
  scene.dispose();
  expect(release).toHaveBeenCalledOnce();
});
