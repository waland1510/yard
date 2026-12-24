import * as THREE from 'three';
import { installFakeCanvas } from '../test/fake-canvas';
import { cityDragon } from './city-dragon';
import { CITY } from './look-city';
import { makeRng } from './rng';
import { StreetAtlas } from './street-atlas';
import { type Layer, StreetKit } from './street-kit';

beforeAll(installFakeCanvas);
afterAll(() => vi.restoreAllMocks());

const TIERS = [
  ['high', 'iron', 14_000],
  ['low', 'solid', 2_500],
] as const;

function raised(tier: 'high' | 'low') {
  const kit = new StreetKit(tier === 'high');
  cityDragon(kit);
  return kit;
}

function points(kit: StreetKit, layer: Layer) {
  const { position } = kit.layer(layer).geometry().attributes;
  return Array.from({ length: position.count }, (_, i) => new THREE.Vector3().fromBufferAttribute(position, i));
}

it.each(TIERS)('cityDragon_on_%s_standsOnItsPlinthWithoutOverhanging', (tier, metal) => {
  const kit = raised(tier);
  const top = Math.max(...points(kit, 'trim').map(({ y }) => y));
  const reach = (layer: Layer) => {
    const level = points(kit, layer).filter(({ y }) => Math.abs(y - top) < 1e-5);
    return Math.max(...level.map(({ x, z }) => Math.max(Math.abs(x), Math.abs(z))));
  };
  expect(reach(metal)).toBeGreaterThan(0.5);
  expect(reach(metal)).toBeLessThan(reach('trim') + 0.001);
});

it.each(TIERS)('citySquare_on_%s_turnsTheRedOfTheWingsToTheCrossing', (tier, metal) => {
  const kit = new StreetKit(tier === 'high');
  CITY.dress(new StreetAtlas(), makeRng(3)).court(kit, makeRng(4));
  const { position, normal, color } = kit.layer(metal).geometry().attributes;
  const [red, facing] = [new THREE.Vector3(), new THREE.Vector3()];
  for (let i = 0; i < position.count; i++) {
    if (position.getY(i) < 3.2 || color.getX(i) < color.getY(i) * 4) continue;
    red.add(facing.fromBufferAttribute(normal, i));
  }
  expect(red.normalize().z).toBeLessThan(-0.9);
});

it('cityDragon_onEitherTier_hasTheSameSilhouette', () => {
  const [high, low] = TIERS.map(([tier, metal]) => new THREE.Box3().setFromPoints(points(raised(tier), metal)));
  for (const end of ['min', 'max'] as const) expect(high[end].distanceTo(low[end])).toBeLessThan(0.1);
});

it.each(TIERS)('cityDragon_on_%s_keepsToItsTrianglesAndTheLayersOfTheStreet', (tier, metal, most) => {
  const { layers } = raised(tier);
  expect([...layers.keys()].sort()).toEqual(['glow', metal, 'trim']);
  const triangles = [...layers.values()].reduce((sum, batch) => sum + (batch.geometry().index?.count ?? 0) / 3, 0);
  expect(triangles).toBeLessThanOrEqual(most);
});
