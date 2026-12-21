// @vitest-environment jsdom
import type * as THREE from 'three';
import { landmarkScene } from '../core/map-data';
import { installMatchMedia } from '../test/match-media';
import { buildRegentsPark } from './regents-park';

vi.mock('./canvas-textures', () => ({
  makeGrassTexture: () => null,
  makePavingTexture: () => null,
}));

beforeEach(() => {
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
    fillRect: vi.fn(),
    strokeRect: vi.fn(),
    fillText: vi.fn(),
  } as unknown as CanvasRenderingContext2D);
});
afterEach(() => vi.restoreAllMocks());

it('landmarkScene_parkAndStation_onlyAppearInClassic', () => {
  expect(landmarkScene(1, 'classic')).toBe('regents-park');
  expect(landmarkScene(46, 'classic')).toBe('kings-cross');
  expect(landmarkScene(1, 'barbie')).toBeNull();
  expect(landmarkScene(46, 'harry-potter')).toBeNull();
  expect(landmarkScene(2, 'classic')).toBeNull();
});

it.each([true, false])('regentsPark_reducedMotion_%s_controlsLeavesAndWater', (reduced) => {
  installMatchMedia(reduced);
  const park = buildRegentsPark();
  const spray = park.group.getObjectByName('fountain-spray') as THREE.Points;
  const position = spray.geometry.getAttribute('position');
  const first = position.getY(0);
  const leaves = park.group.getObjectByName('falling-leaves');
  park.tick(0.25);
  expect(Boolean(leaves)).toBe(!reduced);
  expect(position.getY(0) === first).toBe(reduced);
  expect(position.getY(0)).toBeGreaterThan(0.5);
  park.dispose();
});

it('regentsPark_teardown_releasesSharedGeometryAndInstanceBuffersOnce', () => {
  installMatchMedia(false);
  const park = buildRegentsPark();
  const leaves = park.group.getObjectByName('falling-leaves') as THREE.InstancedMesh;
  const releaseGeometry = vi.spyOn(leaves.geometry, 'dispose');
  const releaseBuffer = vi.spyOn(leaves, 'dispose');
  park.dispose();
  expect(releaseGeometry).toHaveBeenCalledTimes(1);
  expect(releaseBuffer).toHaveBeenCalledTimes(1);
});
