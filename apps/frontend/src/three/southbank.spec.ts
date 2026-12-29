import * as THREE from 'three';
import { installFakeCanvas } from '../test/fake-canvas';
import type { Dressing } from './district-look';
import { SOUTHBANK } from './look-southbank';
import { makeRng } from './rng';
import { cornerTower } from './southbank-corner';
import { farBank } from './southbank-far-bank';
import { farFronts } from './southbank-far-fronts';
import { bigWheel, chimneyStack } from './southbank-skyline';
import { BASIN, COMPANY, riverside } from './southbank-square';
import { iceCreamVan } from './southbank-van';
import { vanPictures } from './southbank-van-paint';
import { StreetAtlas } from './street-atlas';
import { layGround } from './street-ground';
import { buildHouse } from './street-houses';
import { StreetKit } from './street-kit';
import { ROAD_HALF } from './street-plan';

beforeEach(installFakeCanvas);
afterEach(() => vi.restoreAllMocks());

const kitFor = (fine: boolean) => new StreetKit(fine, makeRng(77));

function shapes(kit: StreetKit): THREE.BufferGeometry[] {
  return [...kit.layers.values()].filter((batch) => !batch.empty).map((batch) => batch.geometry());
}

const triangles = (kit: StreetKit) =>
  shapes(kit).reduce((sum, { index, attributes }) => sum + (index?.count ?? attributes.position.count) / 3, 0);

function bounds(kit: StreetKit): THREE.Box3 {
  const box = new THREE.Box3();
  for (const shape of shapes(kit)) {
    shape.computeBoundingBox();
    if (shape.boundingBox) box.union(shape.boundingBox);
  }
  return box;
}

const positions = (kit: StreetKit) => shapes(kit).map((shape) => [...shape.attributes.position.array]);

function pictures() {
  const atlas = new StreetAtlas();
  const cell = atlas.cell('any', 10, 10, () => undefined);
  const six = Array.from({ length: 6 }, () => cell);
  return { leaf: cell, flags: six, banners: six, fronts: farFronts(atlas), van: vanPictures(atlas) };
}

function nextNumberAfter(fine: boolean, draw: (kit: StreetKit, dressing: Dressing, rng: () => number) => void): number {
  const rng = makeRng(4242);
  draw(kitFor(fine), SOUTHBANK.dress(new StreetAtlas(), rng), rng);
  return rng();
}

it.each<[string, (kit: StreetKit, dressing: Dressing, rng: () => number) => void]>([
  ['court', (kit, dressing, rng) => dressing.court(kit, rng)],
  [
    'terrace',
    (kit, dressing, rng) => {
      for (let i = 0; i < 6; i++) buildHouse(kit, dressing.house(rng), rng, i < 4);
    },
  ],
  [
    'corner',
    (kit, dressing, rng) => {
      for (let turn = 0; turn < 4; turn++) {
        const { house, face } = dressing.corner(rng, turn);
        buildHouse(kit, house, rng, true);
        face(kit, 3.8, 13);
      }
    },
  ],
])('southbank_%sOnBothTiers_takesTheSameShareOfTheStreetsNumbers', (_, draw) => {
  expect(nextNumberAfter(true, draw)).toBe(nextNumberAfter(false, draw));
});

it('riverside_builtTwice_isTheSameSquare', () => {
  const [one, two] = [kitFor(true), kitFor(true)];
  for (const kit of [one, two]) riverside(kit, makeRng(9), pictures());
  expect(triangles(one)).toBeGreaterThan(1000);
  expect(positions(one)).toEqual(positions(two));
});

it('farBank_onEitherTier_keepsOutOfTheRiver', () => {
  const { fronts } = pictures();
  for (const fine of [true, false]) {
    const kit = kitFor(fine);
    farBank(kit, fronts);
    const { min } = bounds(kit);
    expect(min.z).toBeGreaterThan(85);
    expect(min.y).toBeGreaterThanOrEqual(-0.1);
  }
});

it('farViews_onThePlainTier_costAFractionOfTheFineOnes', () => {
  const { fronts } = pictures();
  const cost = (draw: (kit: StreetKit) => void) =>
    [false, true].map((fine) => {
      const kit = kitFor(fine);
      draw(kit);
      return triangles(kit);
    });
  for (const draw of [
    (kit: StreetKit) => farBank(kit, fronts),
    (kit: StreetKit) => bigWheel(kit, 14, 132, 34),
    (kit: StreetKit) => chimneyStack(kit, 12, 128, fronts.glasshouse),
  ]) {
    const [plain, fine] = cost(draw);
    expect(plain).toBeGreaterThan(100);
    expect(plain).toBeLessThan(fine / 2);
    expect(fine).toBeLessThan(10_000);
  }
});

it('iceCreamVan_onTheFineTier_standsOnTheGroundWithItsHatchToTheFront', () => {
  const kit = kitFor(true);
  iceCreamVan(kit, pictures().van);
  const { min, max } = bounds(kit);
  expect(min.y).toBeGreaterThan(-0.01);
  expect(min.y).toBeLessThan(0.02);
  expect(max.z).toBeGreaterThan(-min.z);
  expect(Math.max(max.x, -min.x)).toBeLessThan(2.6);
});

it.each([true, false])('iceCreamVan_fine%s_isClosedBehindItsWindscreen', (fine) => {
  const kit = kitFor(fine);
  iceCreamVan(kit, pictures().van);
  const van = shapes(kit).map((shape) => new THREE.Mesh(shape));
  const across = new THREE.Raycaster(new THREE.Vector3(1.25, 1.8, 3), new THREE.Vector3(0, 0, -1));
  expect(across.intersectObjects(van).length).toBeGreaterThan(0);
});

it('iceCreamVan_fromTheRiver_showsNoHoleThroughItsBody', () => {
  const kit = kitFor(true);
  iceCreamVan(kit, pictures().van);
  const van = shapes(kit).map((shape) => new THREE.Mesh(shape));
  const towardsTheHatch = new THREE.Vector3(0, 0, 1);
  for (const x of [-1.3, -0.6, 0.2])
    for (const y of [1.4, 1.7, 1.95]) {
      const [first] = new THREE.Raycaster(new THREE.Vector3(x, y, -3), towardsTheHatch).intersectObjects(van);
      expect(first.point.z).toBeLessThan(-0.9);
    }
  const inside = new THREE.Raycaster(new THREE.Vector3(-0.1, 1.6, 3), new THREE.Vector3(0, 0, -1));
  const [behindTheHatch] = inside.intersectObjects(van);
  expect(behindTheHatch.point.z).toBeLessThan(-0.4);
});

it.each([7.1, 10.1, 16.1])('cornerTower_ofAHouse%fMetresHigh_hasARoomOnEveryFloor', (height) => {
  const kit = kitFor(true);
  const casement = { panes: [4, 1], frame: 0, head: 'none' } as const;
  const tower = { width: 3.8, height, paint: 0xa8675b, accent: 0xff4f5e, turn: 1, from: 4.1, storey: 3 };
  cornerTower(kit, { ...tower, casement, window: [0, 0, 1, 1] });
  const rooms = kit.glazing.meshes(0).reduce((sum, mesh) => sum + (mesh.geometry.index?.count ?? 0) / 6, 0);
  expect(rooms).toBe(Math.round((height - 4.1) / 3));
});

it('company_ofTheSquare_standsOnTheQuaysAndNotInTheBasin', () => {
  for (const { at } of COMPANY) {
    const [x, z] = at;
    expect(z).toBeLessThan(Math.abs(x) < ROAD_HALF ? BASIN.from : BASIN.quays);
    expect(z).toBeGreaterThan(ROAD_HALF + 3);
  }
});

it('layGround_courtOnTheWater_leavesTheBasinUnpaved', () => {
  const kit = kitFor(true);
  const site = { roads: [], rivers: new Set<never>(), stations: [], scene: new Set<never>() };
  layGround(kit, SOUTHBANK, site, {
    nodeId: 194,
    setBack: () => 0,
    waterside: { basin: BASIN.from, quays: BASIN.quays },
  });
  const paving = kit.layer('paving').geometry().attributes.position;
  const ahead = Array.from({ length: paving.count }, (_, i) => [paving.getX(i), Math.abs(paving.getZ(i))]);
  expect(Math.max(...ahead.map(([, z]) => z))).toBeCloseTo(BASIN.quays);
  const middle = ahead.filter(([x, z]) => Math.abs(x) < ROAD_HALF - 0.01 && z > BASIN.from + 0.01);
  expect(middle).toEqual([]);
});
