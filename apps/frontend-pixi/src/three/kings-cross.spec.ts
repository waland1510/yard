// @vitest-environment jsdom
import * as THREE from 'three';
import { installMatchMedia } from '../test/match-media';
import { buildKingsCross } from './kings-cross';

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
  vi
    .spyOn(HTMLCanvasElement.prototype, 'getContext')
    .mockReturnValue(context as CanvasRenderingContext2D);
});
afterEach(() => vi.restoreAllMocks());

it.each([true, false])('kingsCross_reducedMotion_%s_controlsCommutersAndReflections', (reduced) => {
  installMatchMedia(reduced);
  const station = buildKingsCross();
  const commuters = station.group.getObjectByName('commuters') as THREE.InstancedMesh;
  const square = station.group.getObjectByName('wet-square') as THREE.Mesh<
    THREE.PlaneGeometry,
    THREE.ShaderMaterial
  >;
  const first = commuters.instanceMatrix.version;
  station.tick(2);
  expect(commuters.instanceMatrix.version === first).toBe(reduced);
  expect(square.material.uniforms['time'].value).toBe(reduced ? 0 : 2);
  station.dispose();
});

it('kingsCross_teardown_releasesCrowdBuffersAndPaintedTextures', () => {
  installMatchMedia(false);
  const station = buildKingsCross();
  const commuters = station.group.getObjectByName('commuters') as THREE.InstancedMesh;
  const releaseCrowd = vi.spyOn(commuters, 'dispose');
  const releaseGeometry = vi.spyOn(commuters.geometry, 'dispose');
  const releaseTexture = vi.spyOn(THREE.CanvasTexture.prototype, 'dispose');
  station.dispose();
  expect(releaseCrowd).toHaveBeenCalledTimes(1);
  expect(releaseGeometry).toHaveBeenCalledTimes(1);
  expect(releaseTexture).toHaveBeenCalledTimes(4);
});
