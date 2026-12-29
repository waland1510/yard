// @vitest-environment jsdom
import * as THREE from 'three';
import { installFakeCanvas } from '../test/fake-canvas';
import { installMatchMedia } from '../test/match-media';
import { atOnce } from './in-turns';
import { lampAuras } from './lamp-auras';
import { lampsUnder } from './lamp-light';
import { LANDMARKS } from './landmarks';

beforeAll(() => {
  installFakeCanvas();
  installMatchMedia(false);
});
afterAll(() => vi.restoreAllMocks());

function aurasOf(group: THREE.Group): THREE.Matrix4[] {
  const auras = group.getObjectByName('lamp-auras');
  if (!(auras instanceof THREE.InstancedMesh)) return [];
  return Array.from({ length: auras.count }, (_, i) => {
    const place = new THREE.Matrix4();
    auras.getMatrixAt(i, place);
    return place.premultiply(auras.matrixWorld);
  });
}

it.each(['tower-bridge', 'westminster', 'battersea', 'trafalgar-square'] as const)(
  'lampAuras_onPhones_surroundEveryLampOf_%s',
  (name) => {
    const set = atOnce(LANDMARKS[name].raise('low'));
    const lamps = lampsUnder(set.group).filter(({ position }) => position.y > 4);
    const auras = aurasOf(set.group).map((place) => new THREE.Vector3().setFromMatrixPosition(place));
    set.dispose();
    expect(lamps.length).toBeGreaterThan(1);
    for (const { position } of lamps)
      expect(Math.min(...auras.map((aura) => aura.distanceTo(position)))).toBeLessThan(1);
  }
);

it('lampAuras_besideAndBehind_faceThePlayer', () => {
  const group = new THREE.Group();
  lampAuras(
    group,
    new THREE.Texture(),
    [
      [4, 4, -4],
      [-7, 3, 0, 2],
      [1, 5, 9],
    ],
    1
  );
  const auras = aurasOf(group);
  expect(auras).toHaveLength(3);
  for (const place of auras) {
    const spot = new THREE.Vector3().setFromMatrixPosition(place).setY(0).normalize();
    expect(new THREE.Vector3(0, 0, 1).transformDirection(place).dot(spot)).toBeCloseTo(-1);
  }
});
