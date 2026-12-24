// @vitest-environment jsdom
import * as THREE from 'three';
import { installFakeCanvas } from '../test/fake-canvas';
import { awning } from './awnings';
import type { DistrictLook } from './district-look';
import { LOOKS } from './district-looks';
import { makeRng } from './rng';
import { StreetAtlas } from './street-atlas';
import { type Layer, StreetKit } from './street-kit';
import { FRONTAGE } from './street-plan';
import { CORNER } from './street-site';
import { THEME_LOOKS } from './theme-looks';

const STREETS = Object.entries({ ...LOOKS, ...THEME_LOOKS });
const TIERS = STREETS.flatMap(([name, look]) => [true, false].map((fine) => [name, fine, look] as const));

beforeEach(installFakeCanvas);

function court(look: DistrictLook, fine: boolean): StreetKit {
  const kit = new StreetKit(fine);
  const rng = makeRng(5);
  look.dress(new StreetAtlas(), rng).court(kit, rng);
  return kit;
}

function triangles(kit: StreetKit, layers: readonly Layer[]): THREE.Triangle[] {
  return layers.flatMap((layer) => {
    const batch = kit.layer(layer);
    if (batch.empty) return [];
    const { index, attributes } = batch.geometry();
    const corner = (i: number) => new THREE.Vector3().fromBufferAttribute(attributes.position, index?.getX(i) ?? i);
    const count = (index ?? attributes.position).count;
    return Array.from(
      { length: count / 3 },
      (_, i) => new THREE.Triangle(corner(i * 3), corner(i * 3 + 1), corner(i * 3 + 2))
    );
  });
}

it.each(TIERS)('court_%sFine%s_buildsNothingThroughTheCornerHouses', (_, fine, look) => {
  const [near, far] = [FRONTAGE + 0.05, FRONTAGE + CORNER - 0.05];
  const houses = [-1, 1].map((side) =>
    new THREE.Box3().setFromPoints([new THREE.Vector3(side * near, 0.5, 11), new THREE.Vector3(side * far, 12, far)])
  );
  const inside = triangles(court(look, fine), ['wall', 'pane']).filter((each) =>
    houses.some((house) => house.intersectsTriangle(each))
  );
  expect(inside).toHaveLength(0);
});

it.each(TIERS.filter(([name]) => name === 'east' || name === 'barbie'))(
  'court_%sFine%s_leavesRoomForTheAwningsOfTheCornerShops',
  (_, fine, look) => {
    const shop = new StreetKit(fine);
    awning(shop, [0xffffff, 0], 0, 2, 6);
    const reach = Math.max(...triangles(shop, ['solid']).flatMap(({ a, b, c }) => [a.z, b.z, c.z]));
    const covers = triangles(court(look, fine), ['solid', 'trim'])
      .flatMap(({ a, b, c }) => [a, b, c])
      .filter(({ y, z }) => y > 2 && y < 3 && z > 11 && z < 15);
    expect(covers.length).toBeGreaterThan(0);
    expect(Math.max(...covers.map(({ x }) => Math.abs(x)))).toBeLessThan(FRONTAGE - reach);
  }
);
