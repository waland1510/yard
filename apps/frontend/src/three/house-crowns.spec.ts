// @vitest-environment jsdom
import * as THREE from 'three';
import { installFakeCanvas } from '../test/fake-canvas';
import type { DistrictLook } from './district-look';
import { LOOKS } from './district-looks';
import { VILLAS } from './dream-houses';
import { type House, houseHeight } from './house-plan';
import { makeRng } from './rng';
import { StreetAtlas } from './street-atlas';
import { buildHouse } from './street-houses';
import { StreetKit } from './street-kit';
import { FRONTAGE } from './street-plan';
import { THEME_LOOKS } from './theme-looks';
import { FRONTS } from './wizard-houses';

const EYE = 1.7;
const STREETS = Object.entries({ ...LOOKS, ...THEME_LOOKS });
const HOUSES = Math.max(VILLAS.length, FRONTS.length);

beforeEach(installFakeCanvas);
afterEach(() => vi.restoreAllMocks());

type Span = [low: number, high: number];

function covered(parts: readonly THREE.BufferGeometry[], x: number, away: number): Span[] {
  const spans: Span[] = [];
  const reach = Math.hypot(x, away);
  const [dx, dz] = [x / reach, -away / reach];
  const [a, b, c] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  const [facing, edge] = [new THREE.Vector3(), new THREE.Vector3()];
  for (const { index, attributes } of parts) {
    for (let i = 0; index && i < index.count; i += 3) {
      const corners = [a, b, c].map((corner, k) => corner.fromBufferAttribute(attributes.position, index.getX(i + k)));
      facing.subVectors(b, a).cross(edge.subVectors(c, a));
      if (facing.x * a.x + facing.y * (a.y - EYE) + facing.z * a.z >= 0) continue;
      const slopes: number[] = [];
      corners.forEach((from, k) => {
        const to = corners[(k + 1) % 3];
        const [s, t] = [from.x * dz - from.z * dx, to.x * dz - to.z * dx];
        if (s === t || Math.min(s, t) > 0 || Math.max(s, t) < 0) return;
        const at = s / (s - t);
        const along = (from.x + (to.x - from.x) * at) * dx + (from.z + (to.z - from.z) * at) * dz;
        slopes.push((from.y + (to.y - from.y) * at - EYE) / along);
      });
      if (slopes.length > 1) spans.push([Math.min(...slopes), Math.max(...slopes)]);
    }
  }
  return spans.map(([low, high]): Span => [EYE + low * reach, EYE + high * reach]).sort((p, q) => p[0] - q[0]);
}

/** Up to just over the walls: higher up the sky may show, between chimneys, urns and pergolas. */
function slits(kit: StreetKit, house: House, pointOf: (along: number) => [x: number, away: number]): string[] {
  const found: string[] = [];
  const parts = [
    ...[...kit.layers.values()].filter(({ empty }) => !empty).map((batch) => batch.geometry()),
    ...kit.glazing.meshes(1).map(({ geometry }) => geometry),
  ];
  const head = houseHeight(house) + 0.5;
  for (let x = -house.width / 2 + 0.5; x < house.width / 2 - 0.4; x += 0.29) {
    let top = house.groundHeight - 0.2;
    for (const [low, high] of covered(parts, ...pointOf(x))) {
      const slit = low - top;
      if (slit > 0.01 && slit < 0.5 && top < head)
        found.push(`${slit.toFixed(2)} m at x ${x.toFixed(1)}, y ${top.toFixed(2)}`);
      top = Math.max(top, high);
    }
  }
  return found;
}

describe.each(STREETS)('houses of %s', (_, look: DistrictLook) => {
  it.each([
    ['ahead', false, 15],
    ['ahead', false, 25],
    ['ahead', true, 15],
    ['ahead', true, 25],
    ['ahead', true, 45],
    ['inTheRow', false, 45],
    ['inTheRow', false, 60],
  ] as const)('buildHouse_%sFine%s%iMetresAway_showsNoSkyBetweenItsWallsAndItsRoof', (stands, fine, away) => {
    const aside = stands === 'ahead' ? 0 : FRONTAGE + look.setback;
    const dressing = look.dress(new StreetAtlas(), makeRng(3));
    const rng = makeRng(21);
    const open: string[] = [];
    for (let i = 0; i < HOUSES; i++) {
      const house = dressing.house(rng);
      const kit = new StreetKit(fine, makeRng(5));
      kit.at(aside, 0, -away, aside && -Math.PI / 2, () => buildHouse(kit, house, makeRng(i), away < 40));
      open.push(
        ...slits(kit, house, (along) => (aside ? [aside, away - along] : [along, away])).map(
          (slit) => `house ${i}, walls ${houseHeight(house).toFixed(2)}: ${slit}`
        )
      );
    }
    expect(open).toEqual([]);
  });
});
