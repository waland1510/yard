import * as THREE from 'three';
import type { House } from './house-plan';
import { roofEnd } from './house-roofs';
import { StreetKit } from './street-kit';

const DEPTH = 8;
const HOUSE = { floors: 2, groundHeight: 3, floorHeight: 3, depth: DEPTH, wall: 0x884433, trim: 0xffffff };

function endOf(top: House['top'], front: 1 | -1) {
  const kit = new StreetKit();
  roofEnd(kit, { ...HOUSE, top } as House, front);
  if (!kit.layers.has('wall')) return null;
  const mesh = new THREE.Mesh(kit.layer('wall').geometry(), new THREE.MeshBasicMaterial());
  return (behind: number, up: number) => {
    const from = new THREE.Vector3(front * (DEPTH / 2 - behind), 9 + up, 5);
    return new THREE.Raycaster(from, new THREE.Vector3(0, 0, -1)).intersectObject(mesh).length > 0;
  };
}

it.each([1, -1] as const)('roofEnd_mansardWithTheStreetOnSide%i_isClosedFromOutsideBelowTheSlope', (front) => {
  const covers = endOf('mansard', front);
  expect(covers?.(2, 1.2)).toBe(true);
  expect(covers?.(0.9, 0.5)).toBe(true);
  expect(covers?.(0.3, 2)).toBe(false);
  expect(covers?.(2, 2.6)).toBe(false);
});

it.each([1, -1] as const)('roofEnd_pitchedWithTheStreetOnSide%i_isAGableUnderBothSlopes', (front) => {
  const covers = endOf('pitched', front);
  expect(covers?.(3.2, 2.5)).toBe(true);
  expect(covers?.(6, 0.4)).toBe(true);
  expect(covers?.(0.2, 1.5)).toBe(false);
  expect(covers?.(6.6, 1)).toBe(false);
});

it('roofEnd_parapet_goesRoundTheCorner', () => {
  const covers = endOf('parapet', 1);
  expect(covers?.(4, 0.5)).toBe(true);
  expect(covers?.(4, 1)).toBe(false);
});

it('roofEnd_flatRoof_needsNothing', () => {
  expect(endOf('flat', 1)).toBeNull();
});
