// @vitest-environment jsdom
import * as THREE from 'three';
import { installFakeCanvas } from '../test/fake-canvas';
import { LOOKS } from './district-looks';
import { type House, houseHeight } from './house-plan';
import { makeRng } from './rng';
import { StreetAtlas } from './street-atlas';
import { StreetKit } from './street-kit';
import { FRONTAGE } from './street-plan';
import { CORNER, type StreetSite } from './street-site';
import { buildTerraces } from './street-terraces';

const SITE: StreetSite = {
  roads: ['north', 'east', 'south', 'west'],
  rivers: new Set(),
  stations: [],
  scene: new Set(),
};
const EYE = new THREE.Vector3(0, 1.7, 0);
const WIDTH = 5;

beforeEach(installFakeCanvas);

function tallHouseBehindLow(top: House['top']) {
  const even = () => 0.5;
  const dressing = LOOKS.east.dress(new StreetAtlas(), makeRng(3));
  const houses: House[] = [];
  const house = () => {
    const next = { ...dressing.house(even), top, width: WIDTH, floors: houses.length % 2 ? 4 : 2, chimneys: false };
    houses.push(next);
    return next;
  };
  const kit = new StreetKit(true);
  buildTerraces(kit, { ...dressing, house }, SITE, 'south', FRONTAGE, even);
  const street = (['wall', 'trim', 'solid'] as const).map((layer) => new THREE.Mesh(kit.layer(layer).geometry()));
  return { street, eaves: houseHeight(houses[1]) };
}

it.each([
  ['parapet', 0.1],
  ['mansard', 0.7],
  ['pitched', 0.7],
] as const)('buildTerraces_%sBehindALowerHouse_isClosedDownToItsWall', (top, from) => {
  const { street, eaves } = tallHouseBehindLow(top);
  const open: string[] = [];
  for (let behind = from; behind < 6; behind += 0.35)
    for (let up = -0.2; up < 0.7; up += 0.03) {
      const spot = new THREE.Vector3(FRONTAGE + 0.11 + behind, eaves + up, FRONTAGE + CORNER + WIDTH);
      const ray = new THREE.Raycaster(EYE, spot.sub(EYE).normalize());
      if (ray.intersectObjects(street).length === 0) open.push(`${behind.toFixed(2)} m behind, ${up.toFixed(2)} m up`);
    }
  expect(open).toEqual([]);
});
