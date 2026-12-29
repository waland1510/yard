// @vitest-environment jsdom
import * as THREE from 'three';
import { installFakeCanvas } from '../test/fake-canvas';
import { sunlitGround, throwShade } from '../test/sun-shade';
import { LOOKS } from './district-looks';
import { type Hole, pierced, tiled } from './front-shapes';
import { carvedEnd } from './house-front';
import { freshPaint, type House, houseHeight } from './house-plan';
import { makeRng } from './rng';
import { display } from './shop-goods';
import { StreetAtlas } from './street-atlas';
import { buildHouse } from './street-houses';
import { StreetKit } from './street-kit';
import type { Goods } from './street-shops';
import { turnCorners } from './street-terraces';

const DISTRICTS = Object.entries(LOOKS);
const DISPLAYS: readonly Goods[] = [
  'books',
  'hats',
  'cakes',
  'shoes',
  'tea',
  'flowers',
  'records',
  'clocks',
  'spectacles',
  'pub',
  'cafe',
  'washing',
  'cheese',
];

beforeEach(installFakeCanvas);
afterEach(() => vi.restoreAllMocks());

const kitFor = (fine: boolean) => new StreetKit(fine, makeRng(5));

function spotsOf(kit: StreetKit, layer: 'wall' | 'ware'): string[] {
  const { array } = kit.layer(layer).geometry().attributes.position;
  return Array.from({ length: array.length / 3 }, (_, i) =>
    [0, 1, 2].map((axis) => array[i * 3 + axis].toFixed(3)).join(' ')
  );
}

function boundsOf(kit: StreetKit, layer: 'wall' | 'ware') {
  const geometry = kit.layer(layer).geometry();
  geometry.computeBoundingBox();
  const box = geometry.boundingBox;
  if (!box) throw new Error('nothing was drawn');
  return box;
}

const SUNS = [
  [0.1, 0.3, -0.9],
  [0.8, 0.4, -0.4],
  [-0.6, 0.7, -0.3],
] as const;
const ASKANCE = [...SUNS, [0.9, 0.3, 0.2], [-0.8, 0.5, 0.1]] as const;

const wallsOf = (kit: StreetKit) => new THREE.Mesh(kit.layer('wall').geometry(), new THREE.MeshBasicMaterial());

/** The sunlit part of the front, seen from the street, when nothing but the walls stops the light. */
function shareLit(kit: StreetKit, house: House, [x, y, z]: (typeof SUNS)[number]) {
  const front = wallsOf(kit);
  front.rotation.x = Math.PI / 2;
  front.position.y = 0.01;
  front.updateMatrixWorld();
  const shade = sunlitGround(18, 0.05);
  throwShade(shade, front, new THREE.Vector3(x, -z, y));
  const { side, cell, dark } = shade;
  const [half, height] = [house.width / 2 - 0.1, houseHeight(house) - 0.1];
  let [lit, all] = [0, 0];
  for (let i = 0; i < dark.length; i++) {
    const at = ((i % side) + 0.5) * cell - 18;
    const up = (Math.floor(i / side) + 0.5) * cell - 18;
    if (Math.abs(at) > half || up < 0.1 || up > height) continue;
    all++;
    if (!dark[i]) lit++;
  }
  return lit / all;
}

/** Corners of panes that the sun reaches from inside the house. */
function litFromBehind(kit: StreetKit, sun: THREE.Vector3) {
  const [walls, ray] = [wallsOf(kit), new THREE.Raycaster()];
  const [corner, facing] = [new THREE.Vector3(), new THREE.Vector3()];
  return kit.glazing.meshes(1).flatMap(({ geometry: { attributes } }) =>
    Array.from({ length: attributes.position.count }, (_, i) => {
      if (facing.fromBufferAttribute(attributes.normal, i).dot(sun) > -0.01) return false;
      ray.set(corner.fromBufferAttribute(attributes.position, i), sun);
      return ray.intersectObject(walls).length === 0;
    }).filter(Boolean)
  ).length;
}

it('pierced_stackedAndSingleHoles_coversTheRestOfTheWallOnce', () => {
  const holes: Hole[] = [
    { x: -1.5, y: 1, w: 1, h: 1.5 },
    { x: -1.5, y: 4, w: 1, h: 1 },
    { x: 1, y: 0, w: 1.2, h: 2 },
  ];
  const pieces: [number, number, number, number][] = [];
  pierced(6, 6, holes, (...piece) => pieces.push(piece));
  const area = pieces.reduce((sum, [x0, y0, x1, y1]) => sum + (x1 - x0) * (y1 - y0), 0);
  expect(area).toBeCloseTo(36 - holes.reduce((sum, { w, h }) => sum + w * h, 0), 6);
  for (const { x, y, w, h } of holes) {
    const middle = [x, y + h / 2] as const;
    const over = pieces.filter(
      ([x0, y0, x1, y1]) => middle[0] > x0 && middle[0] < x1 && middle[1] > y0 && middle[1] < y1
    );
    expect(over, `a hole of ${w} by ${h}`).toEqual([]);
  }
});

it('tiled_wideWall_neverSamplesOutsideItsCell', () => {
  const kit = new StreetKit(true, makeRng(1));
  tiled(kit, 0xffffff, [0.25, 0.5, 0.375, 0.625], 1.2, [0, 0, 0], [5, 0, 0], [0, 3, 0], [0.7, 0.3]);
  const uv = kit.layer('cutout').geometry().attributes.uv;
  const [us, vs] = [0, 1].map((axis) => Array.from({ length: uv.count }, (_, i) => uv.getComponent(i, axis)));
  expect(Math.min(...us)).toBeGreaterThanOrEqual(0.25 - 1e-6);
  expect(Math.max(...us)).toBeLessThanOrEqual(0.375 + 1e-6);
  expect(Math.min(...vs)).toBeGreaterThanOrEqual(0.5 - 1e-6);
  expect(Math.max(...vs)).toBeLessThanOrEqual(0.625 + 1e-6);
});

it('freshPaint_houseNextDoor_neverSharesItsColourAndCostsOneDraw', () => {
  const [rng, count] = [makeRng(8), makeRng(8)];
  let beside: House | undefined;
  for (let i = 0; i < 60; i++) {
    const paint = freshPaint(rng, [1, 2, 3], beside);
    expect(paint).not.toBe(beside?.paint);
    beside = { paint } as House;
    count();
  }
  expect(rng()).toBe(count());
});

describe.each(DISTRICTS)('houses of %s', (_, look) => {
  const dress = () => look.dress(new StreetAtlas(), makeRng(3));

  function houseOn(fine: boolean, near = true, z = 0) {
    const [kit, rng] = [kitFor(fine), makeRng(21)];
    const house = dress().house(rng);
    kit.at(0, 0, z, 0, () => buildHouse(kit, house, rng, near));
    return { kit, next: rng() };
  }

  it('buildHouse_bothTiers_drawTheSameNumbers', () => {
    expect(houseOn(true).next).toBe(houseOn(false).next);
    expect(houseOn(true, false).next).toBe(houseOn(false, false).next);
  });

  it('buildHouse_onHigh_keepsEveryCornerOfThePlainWall', () => {
    const fine = new Set(spotsOf(houseOn(true).kit, 'wall'));
    expect(spotsOf(houseOn(false).kit, 'wall').filter((spot) => !fine.has(spot))).toEqual([]);
  });

  it('buildHouse_sunBehindIt_letsNoneOutOfItsOpenings', () => {
    for (const end of [undefined, 1, -1] as const) {
      const [kit, rng] = [kitFor(true), makeRng(21)];
      const house = dress().house(rng);
      buildHouse(kit, house, rng, true, end);
      for (const sun of SUNS) expect(shareLit(kit, house, sun), `sun at ${sun}, end ${end}`).toBe(0);
    }
  });

  it('buildHouse_openEndOrBay_keepsTheSunOffTheBacksOfItsPanes', () => {
    for (const end of [1, -1] as const) {
      const [kit, rng] = [kitFor(true), makeRng(21)];
      const house = { ...dress().house(rng), bay: true };
      buildHouse(kit, house, rng, true, end);
      kit.at((end * house.width) / 2, 0, -house.depth / 2, (end * Math.PI) / 2, () =>
        carvedEnd(kit, house, [{ x: 1.8, y: 4, w: 1, h: 1.6, lit: false }], true)
      );
      for (const [x, y, z] of ASKANCE)
        expect(litFromBehind(kit, new THREE.Vector3(x, y, z)), `sun at ${[x, y, z]}, end ${end}`).toBe(0);
    }
  });

  it('buildHouse_bay_showsOneRoomThroughAllWindowsOfAFloor', () => {
    const [kit, rng] = [kitFor(true), makeRng(21)];
    buildHouse(kit, { ...dress().house(rng), bay: true }, rng, true);
    const [meshes, floors] = [kit.glazing.meshes(1), new Map<number, Set<string>>()];
    for (const { attributes } of meshes.map(({ geometry }) => geometry)) {
      const { roomPlace: place, roomMood: mood, position } = attributes;
      for (let i = 0; i < position.count; i += 4) {
        if (place.getX(i) === 0) continue;
        const floor = Math.round(position.getY(i));
        const room = [mood.getX(i), mood.getZ(i), mood.getW(i)].join(' ');
        floors.set(floor, (floors.get(floor) ?? new Set()).add(room));
      }
    }
    expect([...floors.values()].map(({ size }) => size)).toEqual([1, 1]);
  });

  it('buildHouse_onLow_hasNoRoomsNorGoods', () => {
    const { kit } = houseOn(false);
    expect(kit.glazing.meshes(1)).toEqual([]);
    for (const layer of ['ware', 'glass', 'iron'] as const) expect(kit.layer(layer).empty, layer).toBe(true);
  });

  it('buildHouse_farAway_costsAFractionOfOneCloseBy', () => {
    const cost = ({ kit }: { kit: StreetKit }) =>
      [...kit.layers.values()].reduce(
        (sum, batch) => sum + (batch.empty ? 0 : (batch.geometry().index?.count ?? 0)),
        0
      );
    expect(cost(houseOn(true, false, 70))).toBeLessThan(cost(houseOn(true)) / 3);
  });
});

describe.each(DISPLAYS)('window of %s', (goods) => {
  const size = { width: 4, height: 2.2, depth: 0.62 };
  const shown = () => {
    const kit = kitFor(true);
    display(kit, goods, size);
    return kit;
  };

  it('display_everyShop_staysBehindItsGlass', () => {
    const { min, max } = boundsOf(shown(), 'ware');
    expect(Math.max(-min.x, max.x)).toBeLessThanOrEqual(size.width / 2 + 0.02);
    expect(min.y).toBeGreaterThan(-0.05);
    expect(max.y).toBeLessThanOrEqual(size.height + 0.05);
    expect(max.z).toBeLessThan(size.depth + 0.04);
  });

  it('display_sameSeed_setsItOutTheSameWay', () => {
    expect(spotsOf(shown(), 'ware')).toEqual(spotsOf(shown(), 'ware'));
  });
});

it('turnCorners_besideASet_facesTheJunctionBehindIt', () => {
  const kit = kitFor(true);
  const dressing = LOOKS.bloomsbury.dress(new StreetAtlas(), makeRng(3));
  const site = { roads: ['north'], rivers: new Set<never>(), stations: [], scene: new Set(['NE'] as const) } as const;
  kit.at(0, 0, 0, Math.PI, () =>
    turnCorners(kit, dressing, site, { dir: 'north', row: 8.2, rng: makeRng(7) }, { along: 40, out: 45 })
  );
  const { min, max } = boundsOf(kit, 'wall');
  expect(min.x).toBeCloseTo(16.3, 1);
  expect(max.x).toBeCloseTo(45, 1);
  expect(max.z).toBeLessThanOrEqual(-39.9);
});

it('turnCorners_shutStreet_letsNobodyLookPastItsHouses', () => {
  const kit = kitFor(true);
  const dressing = LOOKS.bloomsbury.dress(new StreetAtlas(), makeRng(3));
  const site = { roads: ['north'], rivers: new Set<never>(), stations: [], scene: new Set(['NE'] as const) } as const;
  const shut = { across: { north: 33 }, from: 20, tall: 3 };
  const arm = { dir: 'north', row: 8.2, rng: makeRng(7) } as const;
  kit.at(0, 0, 0, Math.PI, () => turnCorners(kit, dressing, site, arm, { along: 40, out: 45, shut }));
  const solid = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });
  const walls = [...kit.layers.values()].map((layer) => new THREE.Mesh(layer.geometry(), solid));
  const ray = new THREE.Raycaster();
  const past = Array.from({ length: 41 }, (_, i) => (i / 20 - 1) * 1.2).filter((turn) => {
    ray.set(new THREE.Vector3(20.2, 1.7, -36.5), new THREE.Vector3(Math.cos(turn), 0, Math.sin(turn)));
    return ray.intersectObjects(walls).length === 0;
  });
  expect(past).toEqual([]);
});
