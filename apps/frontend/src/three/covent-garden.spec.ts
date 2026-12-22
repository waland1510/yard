// @vitest-environment jsdom
import type * as THREE from 'three';
import { COVENT_GARDEN, landmarkScene } from '../core/map-data';
import { installMatchMedia } from '../test/match-media';
import { buildCoventGarden } from './covent-garden';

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

it('landmarkScene_coventGarden_onlyAppearsInClassic', () => {
  expect(landmarkScene(COVENT_GARDEN, 'classic')).toBe('covent-garden');
  expect(landmarkScene(COVENT_GARDEN, 'barbie')).toBeNull();
  expect(landmarkScene(COVENT_GARDEN, 'harry-potter')).toBeNull();
});

it.each([true, false])('coventGarden_piazzaShow_respectsReducedMotion=%s', (reduced) => {
  installMatchMedia(reduced);
  const scene = buildCoventGarden();
  const balls = scene.group.getObjectsByProperty('name', 'juggling-orb');
  expect(balls).toHaveLength(3);
  const dancer = scene.group.getObjectByName('piazza-ballerina') as THREE.Group;
  const crowd = scene.group.getObjectByName('night-crowd') as THREE.InstancedMesh;
  const angle = dancer.rotation.y;
  const initial = balls.map((ball) => ball.position.clone());
  const version = crowd.instanceMatrix.version;
  const geometry = vi.spyOn((balls[0] as THREE.Mesh).geometry, 'dispose');
  const release = vi.spyOn(crowd, 'dispose');
  scene.tick(9, 0.52);
  expect(balls[0].position.y).toBeCloseTo(reduced ? initial[0].y : 2.63);
  expect(crowd.instanceMatrix.version > version).toBe(!reduced);
  scene.tick(10, 1.2);
  expect(dancer.rotation.y - angle).toBeCloseTo(reduced ? 0 : Math.PI);
  // Three beats exchange hands. Six beats return every prop to its start.
  expect(balls[0].position.x < initial[0].x).toBe(!reduced);
  scene.tick(12, 2.4);
  balls.forEach((ball, i) => expect(ball.position.distanceTo(initial[i])).toBeCloseTo(0));
  scene.dispose();
  expect(geometry).toHaveBeenCalledTimes(1);
  expect(release).toHaveBeenCalledTimes(1);
});
