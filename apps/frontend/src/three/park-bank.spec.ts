// @vitest-environment jsdom
import * as THREE from 'three';
import { installMatchMedia } from '../test/match-media';
import { outline } from '../test/set-contract';
import { bandstand, crowdsBandstand } from './bandstand';
import { Grove } from './foliage';
import { buildHydePark } from './hyde-park';
import { bankHeight, parkBanks, plantBanks } from './park-bank';
import { pathEdge } from './park-ground';
import { makeRng } from './rng';
import { WATER_LEVEL } from './serpentine';
import { CORDON } from './street-cordon';
import { StreetKit } from './street-kit';

afterEach(() => {
  vi.unstubAllGlobals();
});

it.each([390, 1440])('hydePark_boatAndFlock_neverRunAgroundAtWidth%s', (width) => {
  vi.stubGlobal('innerWidth', width);
  vi.stubGlobal('innerHeight', 844);
  installMatchMedia(false);
  const scene = buildHydePark();
  const boat = scene.group.getObjectByName('rowing-boat') as THREE.Group;
  const flock = scene.group.children.filter((child) => child.name === 'swan' || child.name === 'cygnet');
  expect(flock.length).toBeGreaterThan(2);
  const bow = new THREE.Vector3();
  for (let step = 0; step < 200; step++) {
    scene.tick(step * 0.7);
    for (const end of [-2.45, 0, 2.45]) {
      bow.set(end, 0, 0).applyEuler(boat.rotation).add(boat.position);
      expect(bankHeight(bow.x, bow.z)).toBeLessThan(WATER_LEVEL);
    }
    for (const { position } of flock) expect(bankHeight(position.x, position.z)).toBeLessThan(WATER_LEVEL);
  }
  scene.dispose();
});

it('bankHeight_underTheBoardwalk_staysBelowItsBoards', () => {
  for (let x = -23; x <= 23; x += 0.5) {
    for (const z of [-5.5, -6, -6.5]) expect(bankHeight(x, z)).toBeLessThan(0.15);
  }
});

it('bankHeight_pastTheBoardwalk_meetsTheKerbAndRisesFromThere', () => {
  const kerb = 0.058;
  for (let x = 24; x < 70; x += 1.5)
    for (const side of [-1, 1]) {
      const rise = [5.36, 6, 7, 8, 9].map((depth) => bankHeight(side * x, -depth));
      expect(Math.abs(rise[0] - kerb)).toBeLessThan(0.02);
      for (let i = 1; i < rise.length; i++) expect(rise[i]).toBeGreaterThan(rise[i - 1]);
    }
});

it('plantBanks_everyTree_standsOnTheLawnAboveTheWater', () => {
  const group = new THREE.Group();
  parkBanks(group);
  const lawn = group.getObjectByName('park-banks') as THREE.Mesh;
  const grove = new Grove(makeRng(1));
  const planted = vi.spyOn(grove, 'tree');
  plantBanks(grove, makeRng(77), crowdsBandstand);
  const down = new THREE.Vector3(0, -1, 0);
  for (const [, [x, y, z]] of planted.mock.calls) {
    const [ground] = new THREE.Raycaster(new THREE.Vector3(x, 20, z), down).intersectObject(lawn);
    expect(ground?.point.y).toBeGreaterThan(WATER_LEVEL);
    expect(Math.abs(y - ground.point.y)).toBeLessThan(0.2);
  }
});

it('parkBanks_builtTwice_growTheSameGrass', () => {
  const grown = () => {
    const group = new THREE.Group();
    parkBanks(group);
    return outline(group);
  };
  const banks = grown();
  expect(banks.filter((part) => part.startsWith('grass-tufts'))).toHaveLength(2);
  expect(grown()).toEqual(banks);
});

it('pathEdge_atTheFountain_opensIntoACourt', () => {
  for (const side of [-1, 1]) {
    expect(pathEdge(19, side)).toBeGreaterThan(4.7);
    expect(pathEdge(35, side)).toBeLessThan(3);
    expect(pathEdge(35, side)).toBeGreaterThan(2);
  }
});

it('bandstand_onTheLawn_standsDryAndClearOfTheRoad', () => {
  const kit = new StreetKit(true);
  bandstand(kit);
  const at = kit.layers.get('solid')?.geometry().attributes.position;
  const reach = new THREE.Box3().setFromBufferAttribute(at as THREE.BufferAttribute);
  expect(reach.min.y).toBeGreaterThan(WATER_LEVEL);
  expect(reach.max.z).toBeLessThan(-8);
  const middle = reach.getCenter(new THREE.Vector3());
  expect(crowdsBandstand(middle.x, middle.z)).toBe(true);
  expect(crowdsBandstand(0, 0)).toBe(false);
});

it('bandstand_atTheEndOfThePark_staysClearOfTheHedge', () => {
  const kit = new StreetKit(true);
  bandstand(kit);
  for (const batch of kit.layers.values()) {
    const at = batch.geometry().attributes.position as THREE.BufferAttribute;
    expect(new THREE.Box3().setFromBufferAttribute(at).max.x).toBeLessThan(CORDON - 0.8);
  }
});
