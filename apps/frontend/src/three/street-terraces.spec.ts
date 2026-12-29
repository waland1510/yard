// @vitest-environment jsdom
import * as THREE from 'three';
import { installFakeCanvas } from '../test/fake-canvas';
import { LOOKS } from './district-looks';
import { type House, houseHeight } from './house-plan';
import { atOnce } from './in-turns';
import { makeRng } from './rng';
import { StreetAtlas } from './street-atlas';
import { StreetKit } from './street-kit';
import { FRONTAGE } from './street-plan';
import { CORNER, type StreetSite } from './street-site';
import { closeSideStreets, raiseTerraces } from './street-terraces';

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
  atOnce(raiseTerraces(kit, { ...dressing, house }, SITE, 'south', FRONTAGE, even));
  const street = (['wall', 'trim', 'solid'] as const).map((layer) => new THREE.Mesh(kit.layer(layer).geometry()));
  return { street, eaves: houseHeight(houses[1]) };
}

it.each([
  ['parapet', 0.1],
  ['mansard', 0.7],
  ['pitched', 0.7],
] as const)('raiseTerraces_%sBehindALowerHouse_isClosedDownToItsWall', (top, from) => {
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

it.each([true, false])('closeSideStreets_seenFromTheBarrier_leaveNoGapBesideTheHouses (fine: %s)', (fine) => {
  const kit = new StreetKit(fine);
  const dressing = LOOKS.east.dress(new StreetAtlas(), makeRng(3));
  atOnce(raiseTerraces(kit, dressing, SITE, 'south', FRONTAGE, makeRng(4)));
  closeSideStreets(kit, dressing, SITE, { dir: 'south', row: FRONTAGE, rng: makeRng(5) });
  const solid = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });
  const houses = [...kit.layers.values()].map((layer) => new THREE.Mesh(layer.geometry(), solid));
  const ray = new THREE.Raycaster();
  const past: string[] = [];
  for (const x of [-6, 0, 6])
    for (let turn = 0.3; turn < 1.5; turn += 0.02)
      for (const way of [-turn, turn]) {
        ray.set(new THREE.Vector3(x, 1.7, 38.5), new THREE.Vector3(Math.sin(way), 0.12, Math.cos(way)).normalize());
        if (ray.intersectObjects(houses).length === 0) past.push(`${way.toFixed(2)} from ${x}`);
      }
  expect(past).toEqual([]);
});
