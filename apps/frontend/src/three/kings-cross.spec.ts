// @vitest-environment jsdom
import type * as THREE from 'three';
import { installMatchMedia } from '../test/match-media';
import { acrossSquare, buildKingsCross } from './kings-cross';
import { ROAD_HALF } from './street-plan';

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

const crowdOf = (group: THREE.Group) => group.getObjectByName('night-crowd') as THREE.InstancedMesh;

it.each([true, false])('kingsCross_reducedMotion_%s_controlsCommutersAndReflections', (reduced) => {
  installMatchMedia(reduced);
  const station = buildKingsCross('low');
  const commuters = crowdOf(station.group);
  const square = station.group.getObjectByName('wet-square') as THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  const first = commuters.instanceMatrix.version;
  station.tick(2);
  expect(commuters.instanceMatrix.version === first).toBe(reduced);
  expect(square.material.uniforms.time.value).toBe(reduced ? 0 : 2);
  station.dispose();
});

it('acrossSquare_roundTheCornersOfTheStation_keepsItsLanesApartOnThePavement', () => {
  const kerb = ROAD_HALF * Math.SQRT2;
  for (const lane of [0, 1, 2]) {
    for (let x = -20; x <= 20; x += 0.5) {
      const { depth, slope } = acrossSquare(x, lane);
      expect(depth).toBeGreaterThan(lane ? acrossSquare(x, lane - 1).depth + 0.8 : Math.abs(x) + kerb + 0.6);
      const step = (acrossSquare(x + 0.01, lane).depth - acrossSquare(x - 0.01, lane).depth) / 0.02;
      if (x !== 0) expect(slope).toBeCloseTo(step, 1);
    }
  }
});
