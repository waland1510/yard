import { TRACK } from './liverpool-trains';
import { BULB, type Shade, type StreetKit, tinted } from './street-kit';

type Spot = readonly [x: number, z: number];

/** In the frame of a track. It has to stay inside the line that keeps people off, see `TRACK_BEDS`. */
export const KERB = { half: 1.8, wide: 0.24, high: 0.2, end: -25.8 } as const;
const [WHITE, YELLOW] = [
  { colour: 0xd8d0bf, from: 0.215, to: 0.522, lift: 0.006 },
  { colour: 0xd9a12a, from: 0.666, to: 0.774, lift: 0.008 },
] as const;
const STONE = 0xa79b88;
const GRAVEL = [0x6f665b, 0x857b6d, 0x5b534a, 0x978c7c] as const;
const STONES = 340;

/** Round the end of the buffers from one side to the other, `by` metres outside the kerb. */
const rim = (by: number, from: number = KERB.end): readonly Spot[] => [
  [-KERB.half - by, from],
  [-KERB.half - by, 0.3 + by * 0.2],
  [-1.3 - by * 0.667, 1.5 + by],
  [1.3 + by * 0.667, 1.5 + by],
  [KERB.half + by, 0.3 + by * 0.2],
  [KERB.half + by, KERB.end],
];

function band(kit: StreetKit, colour: Shade, inner: readonly Spot[], outer: readonly Spot[], y: number) {
  for (let i = 1; i < outer.length; i++)
    kit.ground(
      'trim',
      colour,
      [outer[i], inner[i], inner[i - 1], outer[i - 1]].map(([x, z]) => [x, y, z] as const)
    );
}

function wall(kit: StreetKit, line: readonly Spot[], high: number) {
  for (let i = 1; i < line.length; i++) {
    const [[x, z], [toX, toZ]] = [line[i - 1], line[i]];
    kit.sheet('trim', tinted(STONE, 0.62), [x, 0, z], [toX - x, 0, toZ - z], [0, high, 0], tinted(STONE, 0.86));
  }
}

function gravel(kit: StreetKit) {
  const { half, wide, end } = KERB;
  kit.ground(
    'trim',
    0x514a42,
    rim(-wide).map(([x, z]) => [x, 0.012, z] as const)
  );
  if (!kit.fine) return;
  const across = half - wide - 0.06;
  for (let i = 0; i < STONES; i++) {
    const along = 1.1 + ((i + kit.extra()) / STONES) * (end - 1.1);
    const [x, size] = [(((i * 0.618034) % 1) * 2 - 1) * across, 0.035 + kit.extra() * 0.045];
    const tone = tinted(GRAVEL[i % GRAVEL.length], 0.8 + kit.extra() * 0.35);
    kit.shape(BULB, 'trim', tone, [x, 0.014, along], [size, size * 0.62, size * 0.8], [0, i * 1.7, 0]);
  }
}

function lines(kit: StreetKit, side: number, platform: Platform | null) {
  const facing = (line: readonly Spot[]) => (side > 0 ? line : line.map(([x, z]): Spot => [-x, z]).reverse());
  const [across, away] = [Math.sin(TRACK.turn), Math.cos(TRACK.turn)];
  for (const { colour, from, to, lift } of [WHITE, YELLOW]) {
    const reach = (z: number, by: number) => (z - TRACK.z + (KERB.half + by) * across) / away;
    const start = (by: number) => (platform ? reach(platform.ramp, by) : KERB.end);
    band(kit, colour, facing(rim(from, start(from))), facing(rim(to, start(to))), lift);
    if (!platform) continue;
    const behind = (by: number): readonly Spot[] => [
      [-KERB.half - by, KERB.end],
      [-KERB.half - by, reach(platform.foot, by)],
    ];
    band(kit, colour, facing(behind(from)), facing(behind(to)), lift);
  }
}

export interface Platform {
  /** Between these two its own edge carries the lines. */
  ramp: number;
  foot: number;
}

export function trackBeds(kit: StreetKit, platform: Platform | null) {
  for (const side of [-1, 1])
    kit.at(side * TRACK.x, TRACK.y, TRACK.z, -side * TRACK.turn, () => {
      gravel(kit);
      band(kit, STONE, rim(-KERB.wide), rim(0), KERB.high);
      wall(kit, rim(0), KERB.high);
      wall(kit, [...rim(-KERB.wide)].reverse(), KERB.high);
      lines(kit, side, platform);
    });
}
