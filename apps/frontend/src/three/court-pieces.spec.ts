// @vitest-environment jsdom
import * as THREE from 'three';
import { installFakeCanvas } from '../test/fake-canvas';
import { bookBarrow, bookRow, lyingBook, openVolume } from './book-props';
import { barrow, feltHat, magnifier, robin, sittingCat, snowman, spade, wateringCan } from './court-finds';
import { gateLeaf, pier, shrub } from './court-kit';
import { dreamFountain } from './dream-fountain';
import { crateStack } from './east-market';
import { HEAPS, TRADES } from './market-trades';
import { MARKET_GOODS } from './panem-goods';
import { filmCamera, silverParachute } from './panem-wreath';
import { makeRng } from './rng';
import { StreetKit } from './street-kit';
import { peekingBandit, sittingBandit } from './toronto/bandit';
import { compost, ringStands } from './toronto/kerb-finds';
import { tradingStall } from './trading-stall';
import { potions, spells } from './wizard-goods';

type Draw = (kit: StreetKit, rng: () => number) => void;

const SIGN = [0, 0, 1, 1] as const;
const WIDTH = 2.4;

const STANDING: Record<string, { draw: Draw; tall: readonly [number, number] }> = {
  snowman: { draw: snowman, tall: [1.3, 1.9] },
  barrow: { draw: (kit, rng) => barrow(kit, rng, [0x4a6a34], [0xd05a6a]), tall: [0.55, 1.1] },
  wateringCan: { draw: (kit) => wateringCan(kit), tall: [0.2, 0.55] },
  gatepost: { draw: (kit) => pier(kit, 0, 0, 0xd8cdb8), tall: [2, 2.4] },
  gate: { draw: (kit) => gateLeaf(kit), tall: [1.2, 1.9] },
  bookBarrow: { draw: (kit) => bookBarrow(kit, SIGN), tall: [1, 2.6] },
  crates: { draw: (kit) => crateStack(kit, 1), tall: [0.35, 0.6] },
  camera: { draw: filmCamera, tall: [1.3, 2.1] },
  compost: { draw: (kit) => compost(kit, SIGN, true), tall: [0.8, 1.6] },
  bicycles: { draw: ringStands, tall: [0.7, 1.3] },
};

const LYING: Record<string, Draw> = {
  robin: (kit) => robin(kit, [0, 0, 0], 0.5),
  cat: (kit) => sittingCat(kit, [0, 0, 0], 0.3, 0xc87a34),
  spade: (kit) => spade(kit),
  hat: (kit) => feltHat(kit, [0, 0, 0], 0.4, 0x3a3028, 0x15120f),
  magnifier: (kit) => magnifier(kit, [0, 0, 0], [0.2, 0, 0]),
  books: (kit) => bookRow(kit, 1.2),
  book: (kit) => lyingBook(kit, [0, 0, 0], 0.2, [0.2, 0.05, 0.28], 0x7a2e2a),
  openBook: (kit) => openVolume(kit, 0.3, 0x7a2e2a),
  shrub: (kit, rng) =>
    shrub(kit, rng, { size: [0.4, 0.4, 0.4], colours: [0x4a6a34], cards: 40, leaf: 0.12 }, [0, 0, 0]),
  parachute: silverParachute,
  peekingBandit: (kit) => peekingBandit(kit, 0.4),
  sittingBandit: (kit) => sittingBandit(kit, { snack: true }),
  fountain: (kit) => dreamFountain(kit, SIGN),
  potions: (kit) => potions(kit, WIDTH),
  spells: (kit) => spells(kit, WIDTH),
  ...Object.fromEntries(Object.entries(TRADES).map(([name, draw]) => [name, (kit) => draw(kit, WIDTH)] as const)),
  ...Object.fromEntries(Object.entries(MARKET_GOODS).map(([name, draw]) => [name, (kit) => draw(kit, WIDTH)] as const)),
};

const ONLY_FINE = ['shrub', 'parachute'];

const EVERY: readonly (readonly [string, Draw])[] = [
  ...Object.entries(STANDING).map(([name, { draw }]) => [name, draw] as const),
  ...Object.entries(LYING),
];

beforeEach(installFakeCanvas);

function placed(draw: Draw, fine: boolean): THREE.BufferGeometry[] {
  const kit = new StreetKit(fine, makeRng(4), true);
  kit.at(6, 0, 12, 0, () => draw(kit, makeRng(9)));
  const near = kit.stalls.flatMap(({ build }) => [...build().values()]);
  return [...kit.layers.values(), ...near].filter(({ empty }) => !empty).map((batch) => batch.geometry());
}

const points = (parts: readonly THREE.BufferGeometry[]) =>
  parts.map(({ attributes }) => Array.from(attributes.position.array as Float32Array));

describe.each([true, false])('finely %s', (fine) => {
  it.each(EVERY)('%s_drawnTwice_isWholeAndTheSame', (name, draw) => {
    const once = points(placed(draw, fine));
    expect(once.length > 0).toBe(fine || !ONLY_FINE.includes(name));
    expect(once.flat().every(Number.isFinite)).toBe(true);
    expect(points(placed(draw, fine))).toEqual(once);
  });

  it.each(Object.entries(STANDING))('%s_onTheGround_standsAtItsRealHeight', (_, { draw, tall }) => {
    const reach = new THREE.Box3();
    for (const geometry of placed(draw, fine)) {
      geometry.computeBoundingBox();
      if (geometry.boundingBox) reach.union(geometry.boundingBox);
    }
    expect(reach.min.y).toBeGreaterThan(-0.06);
    expect(reach.min.y).toBeLessThan(0.13);
    expect(reach.max.y).toBeGreaterThan(tall[0]);
    expect(reach.max.y).toBeLessThan(tall[1]);
  });
});

it.each(Object.keys(TRADES) as (keyof typeof TRADES)[])('tradingStall_with%s_showsItsGoodsOnlyFromNearby', (trade) => {
  const kit = new StreetKit(true, makeRng(4), true);
  kit.at(0, 0, 30, 0, () =>
    tradingStall(kit, {
      canvas: [0xffffff, 0xc4433a],
      skirt: 0x2f5a52,
      goods: TRADES[trade],
      heaps: HEAPS[trade],
      sign: SIGN,
    })
  );
  const size = (batches: Iterable<{ size: number }>) => [...batches].reduce((sum, batch) => sum + batch.size / 3, 0);
  expect(size(kit.layers.values())).toBeLessThan(4000);
  expect(size(kit.stalls.flatMap(({ build }) => [...build().values()]))).toBeGreaterThan(8000);
});

it.each(['snowman', 'barrow', 'bookBarrow', 'camera', 'compost', 'bicycles'])('%s_onAPhone_costsLittle', (name) => {
  const corners = placed(STANDING[name].draw, false).map(
    ({ index, attributes }) => (index ?? attributes.position).count
  );
  expect(corners.reduce((sum, count) => sum + count / 3, 0)).toBeLessThan(2200);
});
