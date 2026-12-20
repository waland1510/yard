/** @jest-environment jsdom */
import * as THREE from 'three';
import { installMatchMedia } from '../test/match-media';
import { landmarkScene } from '../core/map-data';
import { buildRegentsPark } from './regents-park';

jest.mock('./canvas-textures', () => ({
  makeGrassTexture: () => null,
  makePavingTexture: () => null,
}));

beforeEach(() => {
  jest.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
    fillRect: jest.fn(),
    strokeRect: jest.fn(),
    fillText: jest.fn(),
  } as unknown as CanvasRenderingContext2D);
});
afterEach(() => jest.restoreAllMocks());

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
  const releaseGeometry = jest.spyOn(leaves.geometry, 'dispose');
  const releaseBuffer = jest.spyOn(leaves, 'dispose');
  park.dispose();
  expect(releaseGeometry).toHaveBeenCalledTimes(1);
  expect(releaseBuffer).toHaveBeenCalledTimes(1);
});
