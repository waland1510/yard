// @vitest-environment jsdom
import type * as THREE from 'three';
import { landmarkScene, WESTMINSTER } from '../core/map-data';
import { installMatchMedia } from '../test/match-media';
import { buildWestminster } from './westminster';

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

it('landmarkScene_westminster_onlyAppearsInClassic', () => {
  expect(landmarkScene(WESTMINSTER, 'classic')).toBe('westminster');
  expect(landmarkScene(WESTMINSTER, 'barbie')).toBeNull();
  expect(landmarkScene(WESTMINSTER, 'harry-potter')).toBeNull();
});

it('westminster_visitTime_drivesBothDialsThroughMidnight', () => {
  installMatchMedia(false);
  const scene = buildWestminster();
  const minutes = scene.group.getObjectsByProperty('name', 'minute-hand');
  const hours = scene.group.getObjectsByProperty('name', 'hour-hand');
  expect(minutes).toHaveLength(2);
  expect(hours).toHaveLength(2);
  for (const minute of minutes) expect(minute.rotation.z).toBeCloseTo(Math.PI / 6);
  scene.tick(80, 6);
  for (const hand of [...minutes, ...hours]) expect(hand.rotation.z).toBeCloseTo(0);
  scene.tick(140, 66);
  for (const minute of minutes) expect(minute.rotation.z).toBeCloseTo(-Math.PI / 30);
  for (const hour of hours) expect(hour.rotation.z).toBeCloseTo(-Math.PI / 360);
  scene.dispose();
});

it.each([true, false])('westminster_reducedMotion_%s_controlsFogWaterAndClock', (reduced) => {
  installMatchMedia(reduced);
  const scene = buildWestminster();
  const layers = scene.group.getObjectsByProperty('name', 'thames-fog');
  expect(layers).toHaveLength(3);
  const water = scene.group.getObjectByName('westminster-thames') as THREE.Mesh<
    THREE.PlaneGeometry,
    THREE.ShaderMaterial
  >;
  const release = vi.spyOn(water.material, 'dispose');
  const releaseGeometry = vi.spyOn(water.geometry, 'dispose');
  scene.tick(11, 2);
  for (const layer of [...layers, water]) {
    const { material } = layer as THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
    expect(material.uniforms.time.value).toBe(reduced ? 0 : 11);
  }
  const hand = scene.group.getObjectByName('minute-hand');
  expect(hand?.rotation.z).toBeCloseTo(reduced ? 0 : Math.PI / 9);
  scene.dispose();
  expect(release).toHaveBeenCalledOnce();
  expect(releaseGeometry).toHaveBeenCalledOnce();
});
