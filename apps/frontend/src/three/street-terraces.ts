import { CORNER_DEPTH, cornerFront } from './corner-front';
import type { Direction } from './directions';
import type { Dressing, Rng } from './district-look';
import { carvedEnd } from './house-front';
import { type House, houseHeight } from './house-plan';
import { roofEnd } from './house-roofs';
import { paintedWindow } from './house-windows';
import type { Steps } from './in-turns';
import { makeRng, pickFloat, pickInt } from './rng';
import { buildHouse } from './street-houses';
import type { StreetKit } from './street-kit';
import { armSideQuadrant, FRONTAGE, QUADRANTS, quadrantSign, SIDE_STREET } from './street-plan';
import {
  bendOf,
  CORNER,
  cornerIsBuilt,
  hasSideStreet,
  onRiver,
  PAST_END,
  roundTheBend,
  STREET_END,
  type StreetSite,
  terraceFrom,
} from './street-site';

type Side = 1 | -1;

interface Terrace {
  next: (beside?: House) => House;
  rng: Rng;
  side: Side;
  lateral: number;
  from: number;
  to: number;
  openEnd: boolean;
  openBack: boolean;
}

export interface Corners {
  along: number;
  out: number;
  shut?: { across: Partial<Record<Direction, number>>; from: number; tall: number };
}

const CUT = 2.7;
const TERRACE_DEPTH = 8.1;
const FEWEST_METRES = 2.5;
const SIDE_STREET_END = 44;
const BAY = 4.4;
const PLAIN_BAY = 3.4;
const DETAILED_UNTIL = 28;

export function* raiseCorners(kit: StreetKit, dressing: Dressing, site: StreetSite, rng: Rng): Steps<void> {
  let turn = 0;
  for (const q of QUADRANTS) {
    if (!cornerIsBuilt(site, q)) continue;
    const { sx, sz } = quadrantSign(q);
    const { house, front, face } = dressing.corner(rng, turn++);
    const width = CORNER - CUT;
    const middle = FRONTAGE + CUT + width / 2;
    kit.at(sx * FRONTAGE, 0, sz * middle, (-sx * Math.PI) / 2, () => {
      buildHouse(kit, { ...house, width, depth: CORNER - 0.02 }, rng, true);
    });
    kit.at(sx * middle, 0, sz * FRONTAGE, sz > 0 ? Math.PI : 0, () => {
      buildHouse(kit, { ...house, width, depth: CORNER - 0.02 }, rng, true);
    });
    const height = houseHeight(house);
    const slant = CUT * Math.SQRT2;
    kit.at(sx * (FRONTAGE + CUT / 2), 0, sz * (FRONTAGE + CUT / 2), Math.atan2(-sx, -sz), () => {
      if (front) cornerFront(kit, house, front, slant, height);
      else kit.box('wall', house.wall, [0, 0, -CORNER_DEPTH / 2], [slant, height, CORNER_DEPTH], house.wallTop);
      face(kit, slant, height);
    });
    yield;
  }
}

function neighbours(next: (beside?: House) => House, rng: Rng): () => { house: House; jog: number } {
  let beside: House | undefined;
  let left = 0;
  let storeys = 0;
  let stretch = 1;
  let jog = 0;
  return () => {
    if (left-- <= 0) {
      left = pickInt(rng, 1, 4);
      storeys = rng() < 0.4 ? (rng() < 0.5 ? 1 : -1) : 0;
      stretch = pickFloat(rng, 0.95, 1.06);
      jog = pickFloat(rng, 0, 0.22);
    }
    const house = next(beside);
    beside = house;
    if (house.floors < 2 || house.build) return { house, jog };
    const floors = Math.max(2, house.floors + storeys);
    return { house: { ...house, floors, floorHeight: house.floorHeight * stretch }, jog };
  };
}

function endWindows({ depth, floors, groundHeight, floorHeight, windows }: House) {
  const w = Math.min(windows.width, 1.3);
  return Array.from({ length: floors * 2 }, (_, i) => ({
    x: depth * (i % 2 ? 0.24 : -0.24),
    y: groundHeight + Math.floor(i / 2) * floorHeight + windows.rise,
    w,
    h: windows.height,
    lit: i % 4 === 1,
    i,
  })).filter(({ i }) => i % 5 !== 3 && windows.width >= 0.5);
}

function endWall(kit: StreetKit, house: House, near: boolean) {
  const { depth, floors, groundHeight, trim, dark, lit: homes, build } = house;
  if (floors === 0) return house.ground(kit, depth, groundHeight, () => 0.5, near);
  const spots = endWindows(house);
  if (kit.fine && !build) return carvedEnd(kit, house, spots, near);
  for (const { lit, i, ...hole } of spots)
    paintedWindow(kit, lit ? homes[i % homes.length] : dark[i % dark.length], hole, near ? trim : undefined);
}

function* terrace(kit: StreetKit, { next, rng, side, lateral, from, to, openEnd, openBack }: Terrace): Steps<void> {
  const take = neighbours(next, rng);
  let z = from;
  while (to - z > FEWEST_METRES) {
    const { house: chosen, jog } = take();
    const width = to - z - chosen.width < 3.5 ? to - z : chosen.width;
    const house = width === chosen.width ? chosen : { ...chosen, width };
    const near = z < (kit.fine ? SIDE_STREET.from : DETAILED_UNTIL);
    const own = makeRng(Math.floor(rng() * 1e9));
    const first = z === from;
    kit.at(side * (lateral + jog), 0, z + width / 2, (-side * Math.PI) / 2, () => {
      const ends = openEnd && first;
      buildHouse(kit, house, own, near, ends && house.floors > 0 ? (-side as Side) : undefined);
      const height = houseHeight(house);
      if (ends || (kit.fine && near)) {
        kit.at((-side * width) / 2, 0, -house.depth / 2, (-side * Math.PI) / 2, () => {
          if (ends && !house.ownEnd) endWall(kit, house, near);
          roofEnd(kit, house, side);
        });
      }
      if (openBack) kit.sheet('wall', house.wall, [width / 2, 0, -house.depth], [-width, 0, 0], [0, height, 0]);
    });
    z += width;
    yield;
  }
}

export function* raiseTerraces(
  kit: StreetKit,
  dressing: Dressing,
  site: StreetSite,
  dir: Direction,
  row: number,
  rng: Rng
): Steps<void> {
  const next = (beside?: House) => dressing.house(rng, beside);
  for (const side of [-1, 1] as const) {
    const from = terraceFrom(site, dir, side);
    if (from === null) continue;
    const q = armSideQuadrant(dir, side);
    const line = { next, rng, side, lateral: row, openBack: onRiver(site, q) };
    const besideCorner = cornerIsBuilt(site, q);
    if (!hasSideStreet(from)) {
      yield* terrace(kit, { ...line, from, to: STREET_END, openEnd: true });
      continue;
    }
    yield* terrace(kit, { ...line, from, to: SIDE_STREET.from, openEnd: !besideCorner });
    yield* terrace(kit, { ...line, from: SIDE_STREET.to, to: STREET_END, openEnd: true });
  }
}

export function* raiseFarEnd(
  kit: StreetKit,
  dressing: Dressing,
  site: StreetSite,
  { dir, row, nodeId }: { dir: Direction; row: number; nodeId: number }
): Steps<void> {
  const rng = makeRng(nodeId * 3571 + dir.length * 97);
  const turn = bendOf(site, nodeId, dir);
  const take = neighbours((beside) => dressing.house(rng, beside), rng);
  const reach = kit.fine ? PAST_END : PAST_END * 0.7;
  for (const side of [-1, 1] as const) {
    if (turn === side || terraceFrom(site, dir, side) === null) continue;
    let on = 0;
    while (on < reach) {
      const { house } = take();
      const { x, z, yaw } = roundTheBend(turn, on + house.width / 2);
      kit.at(x, 0, z, yaw, () => {
        kit.at(side * row, 0, 0, (-side * Math.PI) / 2, () => buildHouse(kit, house, rng, false));
      });
      on += house.width * Math.cos(yaw);
      yield;
    }
  }
}

function flank(kit: StreetKit, { wall, wallTop, trim }: House, long: number, tall: number) {
  kit.box('wall', wall, [0, 0, -0.2], [long, tall, 0.4], wallTop);
  kit.box('solid', trim, [0, tall, -0.2], [long, 0.14, 0.62]);
  const bays = Math.max(1, Math.round(long / BAY));
  for (let i = 0; i <= bays; i++)
    kit.box('wall', wall, [(i / bays - 0.5) * (long - 0.5), 0, 0.07], [0.5, tall, 0.14], wallTop);
}

function plainFront(kit: StreetKit, house: House, rng: Rng) {
  const { width, depth, wall, wallTop, trim, dark, lit, floors, groundHeight, floorHeight, windows } = house;
  const height = houseHeight(house);
  kit.box('wall', wall, [0, 0, -depth / 2], [width, height, depth], wallTop);
  kit.sheet('solid', trim, [-width / 2, 0, 0.012], [width, 0, 0], [0, groundHeight, 0]);
  kit.box('solid', trim, [0, height, -0.2], [width, 0.35, 0.8]);
  if (windows.width < 0.5) return;
  const across = Math.max(1, Math.round(width / PLAIN_BAY));
  const w = Math.min(windows.width, 1.3);
  for (let floor = -1; floor < floors; floor++)
    for (let i = 0; i < across; i++) {
      const y = floor < 0 ? 0.95 : groundHeight + floor * floorHeight + windows.rise;
      const h = floor < 0 ? Math.min(windows.height, groundHeight - 1.5) : windows.height;
      const pictures = rng() < 0.4 ? lit : dark;
      paintedWindow(kit, pictures[Math.floor(rng() * pictures.length)], {
        x: ((i + 0.5) / across - 0.5) * width,
        y,
        w,
        h,
      });
    }
}

function farHouse(kit: StreetKit, house: House, rng: Rng, plain = !kit.fine) {
  const own = makeRng(Math.floor(rng() * 1e9));
  if (plain) plainFront(kit, house, own);
  else buildHouse(kit, house, own, false);
}

interface FarRow extends Pick<Terrace, 'next' | 'rng' | 'side' | 'from' | 'to'> {
  z: number;
  plain?: boolean;
}

function rowFacingUs(kit: StreetKit, { next, rng, side, from, to, z, plain }: FarRow) {
  const take = neighbours(next, rng);
  let on = from;
  while (to - on > FEWEST_METRES) {
    const { house: chosen, jog } = take();
    const house = { ...chosen, width: to - on - chosen.width < 3.5 ? to - on : chosen.width };
    kit.at(side * (on + house.width / 2), 0, z + jog, Math.PI, () => farHouse(kit, house, rng, plain));
    on += house.width;
  }
}

interface Arm {
  dir: Direction;
  row: number;
  /** Must be its own, or the two tiers get different houses. */
  rng: Rng;
}

export function turnCorners(
  kit: StreetKit,
  dressing: Dressing,
  site: StreetSite,
  { dir, row, rng }: Arm,
  { along, out, shut }: Corners
) {
  for (const side of [-1, 1] as const) {
    if (!site.scene.has(armSideQuadrant(dir, side))) continue;
    const next = (beside?: House) => dressing.house(rng, beside);
    rowFacingUs(kit, { next, rng, side, from: row + TERRACE_DEPTH, to: out, z: along });
    const across = shut?.across[dir];
    if (!shut || across === undefined) continue;
    const take = neighbours(next, rng);
    kit.at((side * (shut.from + out)) / 2, 0, across, 0, () => flank(kit, take().house, out - shut.from, shut.tall));
    const count = Math.max(1, Math.round((along - across) / 6));
    const width = (along - across) / count;
    for (let i = 0; i < count; i++)
      kit.at(side * out, 0, across + (i + 0.5) * width, (-side * Math.PI) / 2, () =>
        farHouse(kit, { ...take().house, width }, rng)
      );
  }
}

export function closeSideStreets(kit: StreetKit, dressing: Dressing, site: StreetSite, { dir, row, rng }: Arm) {
  for (const side of [-1, 1] as const) {
    if (!hasSideStreet(terraceFrom(site, dir, side))) continue;
    const next = (beside?: House) => dressing.house(rng, beside);
    const across = { from: row + TERRACE_DEPTH, to: SIDE_STREET_END, z: SIDE_STREET.to };
    rowFacingUs(kit, { next, rng, side, ...across, plain: true });
    kit.at(side * SIDE_STREET_END, 0, (SIDE_STREET.from + SIDE_STREET.to) / 2, (-side * Math.PI) / 2, () => {
      const left = dressing.house(rng);
      const right = dressing.house(rng);
      kit.at(-left.width / 2, 0, 0, 0, () => farHouse(kit, left, rng, true));
      kit.at(right.width / 2, 0, 0, 0, () => farHouse(kit, right, rng, true));
    });
  }
}
