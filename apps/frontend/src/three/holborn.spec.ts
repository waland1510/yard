// @vitest-environment jsdom
import type * as THREE from 'three';
import { HOLBORN, landmarkScene } from '../core/map-data';
import { installMatchMedia } from '../test/match-media';
import { buildHolborn } from './holborn';
import { lampsUnder } from './lamp-light';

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

it('landmarkScene_holborn_onlyAppearsInClassic', () => {
  expect(landmarkScene(HOLBORN, 'classic')).toBe('holborn');
  expect(landmarkScene(HOLBORN, 'barbie')).toBeNull();
  expect(landmarkScene(HOLBORN, 'harry-potter')).toBeNull();
});

it.each([true, false])('holborn_reducedMotion_%s_controlsTheCourtyard', (reduced) => {
  installMatchMedia(reduced);
  const scene = buildHolborn();
  const watchman = scene.group.getObjectByName('night-watchman') as THREE.Group;
  const hand = scene.group.getObjectByName('clock-second-hand') as THREE.Mesh;
  const lamps = lampsUnder(scene.group).map(({ mark }) => mark);
  const leaves = scene.group.getObjectByName('court-leaves') as THREE.InstancedMesh;
  const fog = scene.group.getObjectByName('court-mist') as THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  const position = watchman.position.clone();
  const initial = lamps.map(({ intensity }) => intensity);
  const version = leaves.instanceMatrix.version;
  const freeBatch = vi.spyOn(leaves, 'dispose');
  const freeMist = vi.spyOn(fog.material, 'dispose');
  const freeHand = vi.spyOn(hand.geometry, 'dispose');
  scene.tick(5.5);
  expect(watchman.position.equals(position)).toBe(reduced);
  expect(lamps.every(({ intensity }, i) => intensity === initial[i])).toBe(reduced);
  expect(leaves.instanceMatrix.version === version).toBe(reduced);
  expect(hand.rotation.z).toBeCloseTo(reduced ? 0 : -Math.PI / 6);
  expect(fog.material.uniforms.time.value).toBe(reduced ? 0 : 5.5);
  scene.tick(60);
  expect(hand.rotation.z).toBeCloseTo(0);
  scene.dispose();
  expect(freeBatch).toHaveBeenCalledTimes(1);
  expect(freeMist).toHaveBeenCalledTimes(1);
  expect(freeHand).toHaveBeenCalledTimes(1);
});
