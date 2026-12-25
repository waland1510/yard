// @vitest-environment jsdom
import { landmarkScene } from '../core/map-data';
import { getActiveDirections } from '../game/connections';
import { installFakeCanvas } from '../test/fake-canvas';
import { installMatchMedia } from '../test/match-media';
import type { DistrictLook } from './district-look';
import { LOOKS } from './district-looks';
import { buildDistrictStreet } from './district-street';
import { districtFor } from './districts';
import { type House, houseHeight } from './house-plan';
import { LANDMARKS } from './landmarks';
import type { QualityTier } from './post-processing';
import type { StreetKit } from './street-kit';
import { neighbourhoodLook } from './street-look';
import { ALL_DIRS } from './street-plan';
import { STREET_END } from './street-site';
import { THEME_LOOKS } from './theme-looks';

const STOPS = [
  ['classic', 39],
  ['classic', 57],
  ['classic', 72],
  ['classic', 144],
  ['classic', 159],
  ['harry-potter', 49],
  ['barbie', 57],
  ['hunger-games', 100],
  ['toronto', 60],
] as const;

beforeEach(() => {
  installMatchMedia();
  installFakeCanvas();
});
afterEach(() => vi.restoreAllMocks());

function plainLook(theme: string, id: number): DistrictLook {
  const landmark = landmarkScene(id);
  if (landmark) return neighbourhoodLook(landmark, false);
  const district = districtFor(id, theme);
  return district ? LOOKS[district] : (THEME_LOOKS[theme] ?? LOOKS.bloomsbury);
}

interface Built {
  turn: number;
  house: House;
  at: string;
}

function housesAt(theme: string, id: number, quality: QualityTier): Built[] {
  const look = plainLook(theme, id);
  const landmark = landmarkScene(id);
  const active = getActiveDirections(id, false);
  const built: Built[] = [];
  let turn = 0;
  const note = (kit: StreetKit, house: House) => {
    const { x, z } = kit.world(0, 0, 0);
    turn += 1;
    if (Math.hypot(x, z) < STREET_END) built.push({ turn, house, at: `${x.toFixed(2)} ${z.toFixed(2)}` });
  };
  const watched = (house: House): House => ({
    ...house,
    extra: (kit, drawn, ...rest) => {
      note(kit, drawn);
      house.extra?.(kit, drawn, ...rest);
    },
    build:
      house.build &&
      ((kit, drawn, ...rest) => {
        note(kit, drawn);
        house.build?.(kit, drawn, ...rest);
      }),
  });
  buildDistrictStreet({
    nodeId: id,
    look: {
      ...look,
      dress: (atlas, rng) => {
        const dressing = look.dress(atlas, rng);
        return { ...dressing, house: (...args) => watched(dressing.house(...args)) };
      },
    },
    name: theme,
    roads: ALL_DIRS.filter((dir) => active.has(dir)),
    rivers: new Set(),
    stations: [],
    quality,
    set: landmark ? LANDMARKS[landmark] : undefined,
  }).dispose();
  return built;
}

const described = ({ turn, at, house }: Built) =>
  `${turn}: ${at}, ${house.width.toFixed(2)} wide, ${houseHeight(house).toFixed(2)} tall`;

it.each(STOPS)('buildDistrictStreet_%s%i_putsTheSameHousesOnBothTiers', (theme, id) => {
  const [high, low] = [housesAt(theme, id, 'high').map(described), housesAt(theme, id, 'low').map(described)];
  expect(low.length).toBeGreaterThan(8);
  expect(low.filter((house) => !high.includes(house))).toEqual([]);
});
