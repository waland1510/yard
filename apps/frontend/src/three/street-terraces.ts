import { cornerFront } from './corner-front';
import type { Direction } from './directions';
import type { Dressing, Rng } from './district-look';
import { carvedEnd } from './house-front';
import { type House, houseHeight } from './house-plan';
import { roofEnd } from './house-roofs';
import { paintedWindow } from './house-windows';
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
}

const CUT = 2.7;
const TERRACE_DEPTH = 8.1;
const FEWEST_METRES = 2.5;
const SIDE_STREET_END = 38;
const DETAILED_UNTIL = 28;

export function buildCorners(kit: StreetKit, dressing: Dressing, site: StreetSite, rng: Rng) {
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
      else kit.box('wall', house.wall, [0, 0, -0.9], [slant, height, 1.8], house.wallTop ?? house.wall);
      face(kit, slant, height);
    });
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

function terrace(kit: StreetKit, { next, rng, side, lateral, from, to, openEnd, openBack }: Terrace) {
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
  }
}

export function buildTerraces(
  kit: StreetKit,
  dressing: Dressing,
  site: StreetSite,
  dir: Direction,
  row: number,
  rng: Rng
) {
  const next = (beside?: House) => dressing.house(rng, beside);
  for (const side of [-1, 1] as const) {
    const from = terraceFrom(site, dir, side);
    if (from === null) continue;
    const q = armSideQuadrant(dir, side);
    const line = { next, rng, side, lateral: row, openBack: onRiver(site, q) };
    const besideCorner = cornerIsBuilt(site, q);
    if (!hasSideStreet(from)) {
      terrace(kit, { ...line, from, to: STREET_END, openEnd: true });
      continue;
    }
    terrace(kit, { ...line, from, to: SIDE_STREET.from, openEnd: !besideCorner });
    terrace(kit, { ...line, from: SIDE_STREET.to, to: STREET_END, openEnd: true });
  }
}

export function buildFarEnd(
  kit: StreetKit,
  dressing: Dressing,
  site: StreetSite,
  { dir, row, nodeId }: { dir: Direction; row: number; nodeId: number }
) {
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
    }
  }
}

export function turnCorners(
  kit: StreetKit,
  dressing: Dressing,
  site: StreetSite,
  dir: Direction,
  row: number,
  { along, out }: Corners
) {
  const rng = kit.extra;
  for (const side of [-1, 1] as const) {
    if (!site.scene.has(armSideQuadrant(dir, side))) continue;
    const take = neighbours((beside) => dressing.house(rng, beside), rng);
    let on = row + TERRACE_DEPTH;
    while (out - on > FEWEST_METRES) {
      const { house, jog } = take();
      const width = out - on - house.width < 3.5 ? out - on : house.width;
      kit.at(side * (on + width / 2), 0, along + jog, Math.PI, () => buildHouse(kit, { ...house, width }, rng, false));
      on += width;
    }
  }
}

export function closeSideStreets(kit: StreetKit, dressing: Dressing, site: StreetSite, dir: Direction) {
  const rng = kit.extra;
  for (const side of [-1, 1] as const) {
    if (!hasSideStreet(terraceFrom(site, dir, side))) continue;
    kit.at(side * SIDE_STREET_END, 0, (SIDE_STREET.from + SIDE_STREET.to) / 2, (-side * Math.PI) / 2, () => {
      const left = dressing.house(rng);
      const right = dressing.house(rng);
      kit.at(-left.width / 2, 0, 0, 0, () => buildHouse(kit, left, rng, false));
      kit.at(right.width / 2, 0, 0, 0, () => buildHouse(kit, right, rng, false));
    });
  }
}
