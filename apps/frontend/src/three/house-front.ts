import { flanks, type Hole, ledge, pierced, spandrels, wallSkin, within } from './front-shapes';
import { bayFaces, bayRows, type Carve, type House, houseHeight, upperWindows } from './house-plan';
import { bayRoof } from './house-roofs';
import {
  bayLedges,
  type Casement,
  type Fitting,
  fitWindow,
  flatWindow,
  guestAt,
  JOINERY_REACH,
  REVEAL,
} from './house-windows';
import { balustrade, downpipe } from './ironwork';
import type { Guest } from './room-guests';
import { type Shade, type StreetKit, shade } from './street-kit';

type Rng = () => number;

/** Storeys overlap by this much, or light would show through the seams. */
const SEAM = 0.03;
const BALCONY = 0.8;
/** Must lie just past `SIDE_STREET.from`, beyond which nobody walks under the balconies. */
const WALKED_PAST = 45;
/** A lining any closer to the sunlit face of its wall would shade it. */
const GAP = 0.04;
const BAY_REVEAL = 0.11;

const isBrick = (casement: Casement) => casement.head === 'bricks';

function windowWall(
  kit: StreetKit,
  { wall, wallTop = wall }: House,
  { width, from, to, height }: { width: number; from: number; to: number; height: number },
  holes: readonly Hole[]
) {
  const skin = wallSkin(kit, wall, wallTop, height);
  const lowered = holes.map((hole) => ({ ...hole, y: hole.y - from }));
  pierced(width, to - from, lowered, (x0, y0, x1, y1) => skin(x0, y0 + from, x1, y1 + from));
  const [low, high] = [shade(wall), shade(wallTop)];
  for (const hole of holes) spandrels(kit, hole, low.clone().lerp(high, Math.min(1, (hole.y + hole.h) / height)));
}

/**
 * The sun shines through a wall that faces it, so it would come in at the back of a house and leave by its windows.
 * These walls face inwards and stop it on its way in. From the street the panes hide them.
 */
function lining(kit: StreetKit, { width, depth, wall, casement }: House, height: number, end?: 1 | -1) {
  const [back, run, top] = [GAP - depth, depth - GAP * 2, height - GAP];
  const behindPanes = (casement.reveal ?? REVEAL) + GAP;
  const edge = (side: 1 | -1) => side * (width / 2 - (side === end ? behindPanes : GAP));
  const upright = (x: number, z: number, across: number, away = 0) =>
    kit.sheet('wall', wall, [x, 0, z], [across, 0, away], [0, top, 0]);
  upright(-width / 2, back, width);
  upright(edge(-1), -GAP, 0, -run);
  upright(edge(1), back, 0, run);
  kit.sheet('wall', wall, [-width / 2, top, back], [width, 0, 0], [0, 0, run]);
  if (!end) return;
  // The windows of an end wall are a way out as well as a way in.
  if (end > 0) upright(edge(1), -GAP, 0, -run);
  else upright(edge(-1), back, 0, run);
  const [inner, outer] = [edge(end), end * (width / 2 - GAP)];
  upright(inner, -GAP, outer - inner);
  upright(outer, -GAP, inner - outer);
}

function bay(kit: StreetKit, house: House, x: number, rng: Rng) {
  const { groundHeight, floorHeight, wall, trim, casement, home } = house;
  const tall = groundHeight + floorHeight;
  const { half, out, faces } = bayFaces(x);
  const plain = { ...casement, head: 'none', reveal: BAY_REVEAL, sill: false, rise: undefined } as const;
  const rooms: { lit: boolean; luck: number; room: object; guest?: Guest }[] = [];
  for (const { yaw, w, at, z, pane, windows: spots } of faces) {
    const [sin, cos] = [Math.sin(yaw), Math.cos(yaw)];
    kit.at(at, 0, z, yaw, () => {
      const holes: Hole[] = [];
      for (const [i, row] of bayRows(house).entries()) {
        for (const dx of spots) {
          const hole = { x: dx, y: row.y, w: pane, h: row.h };
          const [lit, luck] = [rng() < home, rng()];
          rooms[i] ??= { lit, luck, room: {}, guest: guestAt(kit, casement.guests, lit) };
          fitWindow(kit, hole, {
            casement: plain,
            brick: wall,
            trim,
            room: [3.4, row.up, row.sill],
            lit: rooms[i].lit,
            luck: rooms[i].luck,
            bay: {
              ...rooms[i],
              x: at - x + dx * cos - BAY_REVEAL * sin,
              back: out - z + dx * sin - BAY_REVEAL * (1 - cos),
              yaw,
            },
          });
          holes.push(hole);
        }
        bayLedges(kit, trim, w, row);
      }
      kit.sheet('wall', wall, [w / 2, 0, -BAY_REVEAL - GAP], [-w, 0, 0], [0, tall - GAP, 0]);
      windowWall(kit, { ...house, wallTop: wall }, { width: w, from: 0, to: tall, height: tall }, holes);
    });
  }
  const [wide, front, under] = [half + 0.6 - GAP, out - GAP, tall - GAP];
  kit.ground('wall', wall, [
    [x + wide, under, 0],
    [x + half - GAP, under, front],
    [x - half + GAP, under, front],
    [x - wide, under, 0],
  ]);
  bayRoof(kit, house, x);
}

function balcony(kit: StreetKit, { width, groundHeight, windows, trim, balcony: wanted }: House) {
  if (!wanted) return;
  const foot = groundHeight + windows.rise - 0.14;
  const wide = width - 0.3;
  ledge(kit, trim, [0, foot - 0.16, 0], [wide, 0.16, BALCONY]);
  ledge(kit, trim, [0, foot - 0.26, 0], [wide, 0.1, BALCONY - 0.12]);
  balustrade(kit, wide, foot, BALCONY - 0.04);
  if (!within(kit, kit.fine ? WALKED_PAST : JOINERY_REACH)) return;
  const brackets = Math.round(width / 1.1);
  for (let i = 0; i < brackets; i++) {
    const x = ((i + 0.5) / brackets - 0.5) * wide;
    kit.box('trim', trim, [x, foot - 0.46, 0.14], [0.13, 0.2, 0.28]);
    kit.box('trim', trim, [x, foot - 0.33, 0.27], [0.13, 0.08, 0.54]);
  }
}

export function carvedHouse(kit: StreetKit, house: House, rng: Rng, near: boolean, end?: 1 | -1): void {
  const { width, depth, floors, groundHeight, floorHeight, wall, wallTop = wall, trim, windows, casement } = house;
  const height = houseHeight(house);
  const windowsWithLuck = [...upperWindows(house)].map((hole) => ({ hole, lit: rng() < house.home, luck: rng() }));
  const fittingOf = ({ hole, lit, luck }: (typeof windowsWithLuck)[number]): Fitting => ({
    casement: {
      ...casement,
      sill: house.ledges,
      head: (hole.floor === 0 && casement.first) || casement.head,
    },
    brick: isBrick(casement) ? shade(wallTop).clone().lerp(shade(0xb0593c), 0.35) : wall,
    trim,
    lit,
    luck,
    room: [hole.gap, floorHeight, windows.rise],
  });
  if (!near) {
    kit.box('wall', wall, [0, 0, -depth / 2], [width, height, depth], wallTop);
    for (const each of windowsWithLuck) flatWindow(kit, each.hole, fittingOf(each));
    if (house.balcony && floors > 0) balcony(kit, house);
    if (house.bay) bay(kit, house, -width / 2 + 1.75, rng);
    house.ground(kit, width, groundHeight, rng, false);
    return;
  }

  flanks(kit, wall, wallTop, [0, 0, -depth / 2], [width, height, depth], end);
  lining(kit, house, height, end);
  const holes = windowsWithLuck.map(({ hole }) => {
    const onBalcony = house.balcony !== undefined && hole.floor === 0;
    const down = onBalcony ? windows.rise - 0.1 : 0;
    return { x: hole.x, y: hole.y - down, w: hole.w, h: hole.h + down, arched: false, rise: casement.rise };
  });
  windowWall(kit, house, { width, from: groundHeight - SEAM, to: height, height }, holes);
  windowsWithLuck.forEach((each, i) => fitWindow(kit, holes[i], fittingOf(each)));
  if (floors > 0) balcony(kit, house);
  if (house.bay) bay(kit, house, -width / 2 + 1.75, rng);

  const carve: Carve = (cut, cladding) => {
    if (!cladding) return windowWall(kit, house, { width, from: 0, to: groundHeight, height }, cut);
    const { colour, height: tall, out } = cladding;
    flanks(kit, colour, colour, [0, 0, out - 0.04], [width, tall, 0.08]);
    kit.at(0, 0, out, 0, () =>
      windowWall(kit, { ...house, wall: colour, wallTop: colour }, { width, from: 0, to: tall, height: tall }, cut)
    );
  };
  house.ground(kit, width, groundHeight, rng, true, carve);
  if (floors > 0 && house.top !== 'gable' && house.top !== 'flat')
    downpipe(kit, 0.13 - width / 2, height - 0.5, groundHeight + 0.2);
}

export function joints(
  kit: StreetKit,
  colour: Shade,
  width: number,
  holes: readonly Hole[],
  [from, to, every]: readonly [number, number, number]
): void {
  for (let y = from; y < to; y += every) {
    let x = -width / 2;
    const cut = holes.filter((hole) => y > hole.y - 0.03 && y < hole.y + hole.h).sort((a, b) => a.x - b.x);
    for (const end of [...cut.map((hole) => hole.x - hole.w / 2), width / 2]) {
      if (end - x > 0.02) kit.sheet('trim', colour, [x, y, 0.004], [end - x, 0, 0], [0, 0.022, 0]);
      const next = cut.find((hole) => Math.abs(hole.x - hole.w / 2 - end) < 1e-6);
      x = next ? next.x + next.w / 2 : x;
    }
  }
}

export function carvedEnd(kit: StreetKit, house: House, spots: readonly (Hole & { lit: boolean })[], near: boolean) {
  const { depth, wall, trim, casement, floorHeight, windows } = house;
  const height = houseHeight(house);
  const plain: Casement = { ...casement, guests: undefined };
  const glazedAs = (lit: boolean): Fitting => ({
    casement: plain,
    brick: wall,
    trim,
    lit,
    luck: kit.extra(),
    room: [2.6, floorHeight, windows.rise],
  });
  if (!near) {
    for (const { lit, ...hole } of spots) flatWindow(kit, hole, glazedAs(lit));
    return;
  }
  const holes = spots.map(({ x, y, w, h }) => ({ x, y, w, h, rise: casement.rise }));
  windowWall(kit, house, { width: depth, from: 0, to: height, height }, holes);
  holes.forEach((hole, i) => fitWindow(kit, hole, glazedAs(spots[i].lit)));
}
