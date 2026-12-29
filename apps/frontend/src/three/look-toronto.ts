import { cord } from './cord';
import { TORONTO_COURTS } from './court-murals';
import type { DistrictLook, Dressing, Rng } from './district-look';
import { brickQuarter, EAST } from './look-east';
import type { UvRect } from './mesh-batch';
import { TORONTO_MURALS } from './murals';
import { pickFloat, pickInt } from './rng';
import type { StreetAtlas } from './street-atlas';
import { nearKerb } from './street-furniture';
import { lit, type StreetKit } from './street-kit';
import { ALL_DIRS, FRONTAGE } from './street-plan';
import { lantern } from './street-props';
import { compost, LABEL, noRaccoons, ringStands } from './toronto/kerb-finds';
import { barrel, cnTower, condo, condoPicture, cone, crane, rails } from './toronto/pieces';
import { latchedBin, upsetCanoe } from './toronto/pub-signs';

const GLASS = [0xffffff, 0xd9e6ea, 0xb9cdd8, 0xf1e6d8];
const TRACKS = { lane: 2.4, from: 0, to: 74 };

/** Each: how far to the side, how tall, how wide, and how far behind the others. */
const TOWERS = [
  [-52, 46, 13, 4],
  [-37, 64, 12, 16],
  [-23, 38, 11, 0],
  [-12, 72, 11, 26],
  [17, 58, 12, 18],
  [30, 42, 13, 2],
  [43, 70, 12, 14],
  [57, 50, 13, 6],
] as const;

const quarter = brickQuarter({
  shops: [
    { name: 'DELAYED GRATIFICATION', goods: 'cakes', paint: '#7d2f28', letters: '#ffe6b8' },
    { name: 'DOUBLE DOUBLE CROSS', goods: 'cafe', paint: '#5a3524', letters: '#ffdca0' },
    { name: 'SHORT TURN RECORDS', goods: 'records', paint: '#23474f', letters: '#ffcf5c' },
    { name: 'THE LAST TRANSFER', goods: 'books', paint: '#2f4a38', letters: '#f5e2b0' },
    { name: 'COMPOST & FOUND', goods: 'hats', paint: '#4a3a5e', letters: '#ffc9a0' },
    { name: 'TWO MINUTE CLOCKS', goods: 'clocks', paint: '#2b3f66', letters: '#ffe08a' },
  ],
  names: ['THE LATCHED BIN', 'THAW & ORDER', 'THE UPSET CANOE', 'THE LOST MITTEN'],
  ghosts: ['FINE SOAP & SNOW SHOVELS', 'BATHURST BROS · LOCKS FOR LIDS', 'NEXT CAR: TWO MINUTES'],
  door: '#23474f',
  market: [
    {
      trade: 'fruit',
      name: 'THE ROOT OF THE MATTER',
      paint: '#2f4a38',
      letters: '#f5e2b0',
      canvas: [0x3c7048, 0xf6eed8],
      skirt: 0x2f5a3c,
    },
    {
      trade: 'syrup',
      name: 'STICKY EVIDENCE · MAPLE SYRUP',
      paint: '#8c1f26',
      letters: '#fff0cf',
      canvas: [0xc4202a, 0xf8f3e8],
      skirt: 0x7d2f28,
    },
    {
      trade: 'toques',
      name: 'KEEP IT UNDER YOUR TOQUE',
      paint: '#2b3f66',
      letters: '#ffe08a',
      canvas: [0x2f5f9a, 0xf6eed8],
      skirt: 0x2b3f66,
    },
    {
      trade: 'lost',
      name: 'LEFT ON THE 501, FOUND HERE',
      paint: '#5a3524',
      letters: '#ffdca0',
      canvas: [0xe0892f, 0xf6eed8],
      skirt: 0x54453a,
    },
  ],
  wardrobe: 'toronto',
  pubSigns: (atlas) => [latchedBin(atlas.cell('bin-label', ...LABEL, noRaccoons)), upsetCanoe],
  murals: TORONTO_MURALS,
  courts: TORONTO_COURTS,
});

function tracks(kit: StreetKit) {
  for (const lane of [-TRACKS.lane, TRACKS.lane]) rails(kit, lane, TRACKS.from, TRACKS.to);
}

const SOUTH = ALL_DIRS.indexOf('south');

function skyline(kit: StreetKit, picture: UvRect, rng: Rng, arm: number) {
  tracks(kit);
  const slide = pickFloat(rng, -5, 5);
  const seed = pickInt(rng, 0, 7);
  kit.at(slide, 0, 138, Math.PI, () => {
    TOWERS.forEach(([x, height, width, back], i) => {
      const tall = height * pickFloat(rng, 0.88, 1.12);
      if (!kit.fine && i % 3 === 1) return;
      condo(kit, picture, [x, 0, -back], [width, tall, width], GLASS[(i + seed) % GLASS.length]);
    });
    if (arm === SOUTH) cnTower(kit, [3, 0, -4], 104);
    else crane(kit, [2, 0, -6], 66, seed);
    if (kit.fine) crane(kit, [arm % 2 ? -30 : 36, 0, 6], 52, seed + 2);
  });
}

/** At night the plain fog of the low tier would turn these into pale cut-outs. */
function landmarkSkyline(kit: StreetKit, arm: number, spire: boolean) {
  tracks(kit);
  if (!kit.fine) return;
  kit.at(0, 0, 138, Math.PI, () => {
    if (arm !== SOUTH) crane(kit, [2, 0, -6], 66, arm);
    else if (spire) cnTower(kit, [3, 0, -4], 104);
  });
}

function binsOut(kit: StreetKit, x: number, draw: () => void) {
  kit.at(x, 0, -0.1, Math.PI + (kit.extra() - 0.5) * 0.7, draw);
}

function furniture(kit: StreetKit, label: UvRect, rng: Rng, spot: number) {
  if (spot === 0)
    nearKerb(kit, [
      () => {
        binsOut(kit, -0.42, () => compost(kit, label, false));
        binsOut(kit, 0.42, () => compost(kit, label, true));
      },
      () => ringStands(kit),
      () => binsOut(kit, 0, () => compost(kit, label, true, 'peeking')),
    ]);
  else if (spot === 1) ringStands(kit);
  else if (spot === 2) binsOut(kit, 0, () => compost(kit, label, true, 'snacking'));
  else if (spot % 2) barrel(kit, [pickFloat(rng, -0.4, 0.4), 0, 0]);
  else for (const x of [-0.7, 0.7]) cone(kit, [x, 0, 0]);
}

/** The streetcar's wire down the middle of the road, hung from one house front to the other. */
function wires(kit: StreetKit, rng: Rng, z: number) {
  const height = pickFloat(rng, 7.2, 7.4);
  for (const side of [-1, 1]) cord(kit, 0x22282d, [side * FRONTAGE, height + 0.7, z], [0, height, z], 0.014);
  kit.rod('solid', 0x22282d, [0, height, z - 6], [0, height, z + 6], 0.012);
  kit.bud('solid', 0x7d8890, [0, height, z], 0.05, 0);
}

function dress(atlas: StreetAtlas, rng: Rng): Dressing {
  const tower = atlas.cell('condo', 128, 256, condoPicture);
  const dressed = quarter(atlas, rng);
  const label = atlas.cell('bin-label', ...LABEL, noRaccoons);
  return {
    ...dressed,
    lamp: (kit, near) => lantern(kit, 0x2b333a, lit(0xffe0ae, 2.2), near, 4.3),
    furniture: (kit, random, spot) => furniture(kit, label, random, spot),
    overhead: wires,
    skyline: (kit, random, arm) => skyline(kit, tower, random, arm),
  };
}

export const TORONTO: DistrictLook = {
  ...EAST,
  road: 0xe4e6e8,
  paving: 0xeae8e2,
  beacons: false,
  lamps: { colour: 0xffc88a, intensity: 0.95, reach: 11 },
  dress,
};

/** Toronto's landmarks stand under London's own skies, and some of those are in broad daylight. */
const DAYLIT: ReadonlySet<string> = new Set(['hyde-park', 'natural-history-museum', 'notting-hill', 'regents-park']);

/** These have the CN Tower in their own scene, and one is enough. */
const OWN_SPIRE: ReadonlySet<string> = new Set(['hyde-park', 'somerset-house', 'st-pauls', 'tower-bridge']);

export const torontoAround = (landmark: string): DistrictLook => ({
  ...TORONTO,
  ...(DAYLIT.has(landmark) && { night: false, shine: 0.8, lamps: { ...TORONTO.lamps, intensity: 0 } }),
  dress: (atlas, rng) => ({
    ...dress(atlas, rng),
    skyline: (kit, _, arm) => landmarkSkyline(kit, arm, !OWN_SPIRE.has(landmark)),
  }),
});
