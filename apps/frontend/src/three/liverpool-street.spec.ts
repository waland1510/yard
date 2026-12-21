// @vitest-environment jsdom
import * as THREE from 'three';
import { LIVERPOOL_STREET, landmarkScene } from '../core/map-data';
import { platformDistance, platformPhase } from '../core/rail-timing';
import { installMatchMedia } from '../test/match-media';
import { buildLiverpoolStreet } from './liverpool-street';

vi.mock('./canvas-textures', async () => ({
  ...(await vi.importActual<typeof import('./canvas-textures')>('./canvas-textures')),
  makePavingTexture: () => null,
}));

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

it('landmarkScene_liverpoolStreet_onlyAppearsInClassic', () => {
  expect(landmarkScene(LIVERPOOL_STREET, 'classic')).toBe('liverpool-street');
  expect(landmarkScene(LIVERPOOL_STREET, 'barbie')).toBeNull();
  expect(landmarkScene(LIVERPOOL_STREET, 'harry-potter')).toBeNull();
});

it('platformDistance_rushHour_brakesAndAlternatesAtTheBuffers', () => {
  function distance(t: number, platform: 0 | 1) {
    return platformDistance(platformPhase(t, platform));
  }
  expect(distance(0, 0)).toBe(27);
  expect(distance(2.5, 0)).toBeCloseTo(6.75);
  expect(distance(5, 0)).toBe(0);
  expect(distance(10, 1)).toBe(27);
  for (let t = 0; t < 40; t += 0.25) {
    expect(Math.min(distance(t, 0), distance(t, 1))).toBe(0);
    expect(distance(t, 0)).toBeCloseTo(distance(t + 10, 1));
  }
});

it.each([true, false])('liverpoolStreet_reducedMotion_%s_controlsRushHour', (reduced) => {
  installMatchMedia(reduced);
  const clock = vi.spyOn(performance, 'now').mockReturnValue(0);
  const scene = buildLiverpoolStreet();
  const train = scene.group.getObjectByName('stansted-express') as THREE.Group;
  const other = scene.group.getObjectByName('city-train') as THREE.Group;
  const handles = scene.group.getObjectByName('suitcase-handles') as THREE.InstancedMesh;
  const fan = scene.group.getObjectByName('liverpool-fanlight') as THREE.Mesh;
  const start = handles.instanceMatrix.version;
  expect(train.position.z).toBeCloseTo(reduced ? 0 : -27);
  clock.mockReturnValue(10000);
  scene.tick(10);
  expect(train.position.z).toBeCloseTo(0);
  expect(other.position.z).toBeCloseTo(reduced ? 0 : -27);
  expect(handles.instanceMatrix.version === start).toBe(reduced);
  const release = vi.spyOn(fan.geometry, 'dispose');
  const dispose = vi.spyOn(handles, 'dispose');
  const textures = vi.spyOn(THREE.CanvasTexture.prototype, 'dispose');
  scene.dispose();
  expect(release).toHaveBeenCalledOnce();
  expect(dispose).toHaveBeenCalledOnce();
  expect(textures).toHaveBeenCalledTimes(7);
});
