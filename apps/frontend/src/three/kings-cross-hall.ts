import * as THREE from 'three';
import { lunetteBars } from './arch-work';
import { beam, type Hole, ledge, pierced, reveal, wallSkin } from './front-shapes';
import { cabFront, carriages, deadEnd } from './liverpool-trains';
import type { UvRect } from './mesh-batch';
import { INDOORS, type SetKit } from './set-kit';
import { FLAGS, luggage, platformLamp } from './station-platform';
import { framedPrint } from './station-posters';
import { castBin, slattedBench } from './street-furniture';
import { lit, type Shade, type StreetKit, tinted } from './street-kit';
import { HAZE, seen, shedRoof } from './train-shed';

export interface HallArt {
  departures: UvRect;
  carriage: UvRect;
  posters: readonly UvRect[];
  tracks: readonly UvRect[];
  tickets: UvRect;
  parcels: UvRect;
  trains: UvRect;
}

interface Hall {
  side: -1 | 1;
  x: number;
  spring: number;
  radius: number;
  art: HallArt;
}

const BRICK = 0xb4a284;
const STONE = 0xbdb5a4;
const IRON = 0x20282e;
const WOOD = 0x4a3324;
const BRASS = 0xa9803c;
const LAMP = lit(0xffd49a, 3.4);

const LENGTH = 45;
const [VAULT, WALL] = [-0.95, -0.5];
const LONG = 20;
const PIERS = [-0.75, -5.4, -10.6, -15.5];
export const FLOOR = 0.09;
const GAUGE = 0.79;
const PLATFORM = { half: 1.9, top: FLOOR + 0.64, from: -8.4 };
const TRACKS = [
  { x: 3.55, nose: -8.7, paint: 0x1f4d3d },
  { x: -3.55, nose: -10.4, paint: 0x7a2733 },
] as const;
const LOBBY = { half: 1.45, high: 3.1, deep: 4.1 };
const WAY: Hole = { x: -1.9, y: 0, w: 1.3, h: 2.35 };

export const UPSTAIRS = PLATFORM.top;

function wallOf(kit: StreetKit, holes: readonly Hole[], piers: readonly number[]) {
  const height = 4.72;
  const skin = wallSkin(kit, tinted(BRICK, 0.6), tinted(BRICK, 0.95), height);
  pierced(LONG, height, holes, skin);
  for (const x of piers) {
    kit.relief('wall', tinted(BRICK, 0.86), [x, 0.4, 0.09], [0.44, height - 0.72, 0.18]);
    kit.relief('trim', tinted(STONE, 0.72), [x, 0, 0.12], [0.56, 0.5, 0.26]);
    ledge(kit, STONE, [x, height - 0.36, 0], [0.6, 0.18, 0.28]);
  }
  ledge(kit, tinted(STONE, 0.9), [0, height - 0.18, 0], [LONG, 0.18, 0.2]);
  ledge(kit, tinted(STONE, 0.8), [0, 3.3, 0], [LONG, 0.1, 0.07]);
}

function counter(kit: StreetKit, sign: UvRect, x: number, wide: number, stock: 'finds' | undefined) {
  const [sill, high] = [1.02, 1.26];
  reveal(kit, { x, y: sill, w: wide, h: high }, 0.2, tinted(WOOD, 1.4));
  const panes = [1, 1] as const;
  const room = [wide + 0.6, 2.7, 2.6, sill] as const;
  const outlook = stock
    ? ({ kind: 'shop', room, panes, light: 0.95, drapes: 0, stock } as const)
    : ({ kind: 'office', room, panes, light: 1, drapes: 0 } as const);
  kit.room(outlook, [x, sill, -0.2], [wide, high]);
  for (let i = 0; i <= 3; i++)
    kit.box('trim', WOOD, [x + (i / 3 - 0.5) * (wide - 0.08), sill, -0.06], [0.08, high, 0.12]);
  for (let i = 0; i < 3; i++)
    for (const dx of [-0.2, 0, 0.2])
      kit.rod(
        'iron',
        BRASS,
        [x + ((i + 0.5) / 3 - 0.5) * wide + dx, sill, -0.05],
        [x + ((i + 0.5) / 3 - 0.5) * wide + dx, sill + 0.55, -0.05],
        0.012
      );
  kit.relief('trim', WOOD, [x, 0, 0.04], [wide + 0.2, sill - 0.06, 0.08]);
  kit.box('trim', tinted(WOOD, 1.5), [x, sill - 0.06, 0.1], [wide + 0.3, 0.07, 0.42]);
  kit.relief('trim', IRON, [x, sill + high + 0.06, 0.06], [wide + 0.2, 0.5, 0.12]);
  kit.pane(sign, x, sill + high + 0.1, 0.125, wide, 0.42);
}

function wallLamps(kit: StreetKit, places: readonly number[]) {
  for (const x of places) {
    kit.rod('iron', IRON, [x, 3.02, 0], [x, 3.02, 0.34], 0.02);
    kit.ball('glow', LAMP, [x, 2.86, 0.34], [0.11, 0.13, 0.11]);
  }
}

function farWalls(kit: StreetKit, { x, spring, radius }: Hall) {
  const wide = radius + 0.5;
  const [from, to] = [WALL - LONG, VAULT - LENGTH];
  for (const side of [-1, 1])
    kit.sheet(
      INDOORS,
      seen(0.26, 0.18, 0.11, 0.3),
      [x + side * wide, 0, side < 0 ? from : to],
      [0, 0, side < 0 ? to - from : from - to],
      [0, spring, 0],
      seen(0.5, 0.33, 0.19, 0.5)
    );
  kit.sheet(INDOORS, seen(0.12, 0.14, 0.2, 0.3), [x - wide, 0, to], [wide * 2, 0, 0], [0, spring + wide, 0], HAZE);
  lunetteBars([wide, spring], [-6, -4, -2, 0, 2, 4, 6], [-2, 0, 2, 4], (a, b) =>
    kit.rod(
      INDOORS,
      seen(0.03, 0.035, 0.05, 0),
      [x + a[0], spring + a[1], to + 0.1],
      [x + b[0], spring + b[1], to + 0.1],
      0.07
    )
  );
}

function ground(kit: StreetKit, { x, radius }: Hall) {
  const wide = radius + 0.5;
  const [columns, rows, near] = [8, 5, WALL];
  const [w, d] = [(wide * 2) / columns, (near - PLATFORM.from) / rows];
  for (let i = 0; i < columns * rows; i++) {
    const [column, row] = [i % columns, Math.floor(i / columns)];
    const tone = 0.84 + ((column * 5 + row * 3) % 7) * 0.035 - ((column + row) % 2) * 0.1;
    const [x0, z1] = [x - wide + column * w, near - row * d];
    kit.floor('trim', tinted(FLAGS, tone), x0, z1 - d, x0 + w, z1, FLOOR);
  }
  kit.floor('trim', 0x37322d, x - wide, VAULT - LENGTH, x + wide, PLATFORM.from, FLOOR);
}

function platform(kit: StreetKit, { x }: Hall) {
  const { half, top, from } = PLATFORM;
  const long = LENGTH + VAULT + from;
  const middle = from - long / 2;
  kit.box('trim', tinted(FLAGS, 0.8), [x, 0, middle], [half * 2, top - 0.005, long]);
  const slabs = 12;
  for (let i = 0; i < slabs; i++) {
    const [near, far] = [i, i + 1].map((k) => from - (k / slabs) * long);
    kit.floor('trim', tinted(FLAGS, 0.92 + ((i * 3) % 5) * 0.04), x - half, far, x + half, near, top);
  }
  for (const side of [-1, 1]) {
    const line = (colour: number, inner: number, outer: number, y: number) => {
      const [a, b] = [x + side * (half - inner), x + side * (half - outer)];
      kit.floor('trim', colour, Math.min(a, b), from - long, Math.max(a, b), from, top + y);
    };
    line(0xd8d0bf, 0.22, 0, 0.006);
    line(0xd9a12a, 0.42, 0.34, 0.006);
  }
  const steps = 4;
  for (let i = 0; i < steps - 1; i++) {
    const front = from + (steps - 1 - i) * 0.3;
    kit.box(
      'trim',
      tinted(FLAGS, 0.9 + i * 0.07),
      [x, FLOOR, (front + from) / 2],
      [half * 2, ((top - FLOOR) * (i + 1)) / steps, front - from]
    );
  }
}

function trains(kit: StreetKit, { x, side, art }: Hall) {
  for (const { x: off, nose, paint } of TRACKS) {
    const place = new THREE.Matrix4().makeScale(GAUGE, GAUGE, GAUGE).setPosition(x - side * off, FLOOR - 0.02, nose);
    kit.within(place, () => {
      carriages(kit, art, paint);
      cabFront(kit, paint);
      kit.at(0, 0, 1.2, 0, () => deadEnd(kit));
    });
  }
}

function departures(kit: StreetKit, { x, spring, art }: Hall) {
  const [wide, y, z] = [5, 2.66, -5.6];
  kit.box('solid', 0x15161a, [x, y, z], [wide + 0.16, 1.3, 0.16]);
  for (const [face, turn] of [
    [0.085, 0],
    [-0.085, Math.PI],
  ])
    kit.at(x, y + 0.08, z + face, turn, () => kit.pane(art.departures, 0, 0, 0, wide, 1.14));
  for (const dx of [-2.1, 2.1]) kit.rod('iron', IRON, [x + dx, y + 1.3, z], [x + dx, spring + 5.4, z], 0.025);
}

/** The corner of the last house in the street reaches into the hall here, up through the vault. */
function shaft(kit: StreetKit, { side, x, spring, radius }: Hall) {
  const [wide, deep, long] = [radius + 0.5, 1.25, 4.6];
  const height = spring + Math.sqrt(wide ** 2 - (wide - deep) ** 2) + 0.05;
  kit.at(x + side * wide, 0, -12, (-side * Math.PI) / 2, () => {
    kit.relief('wall', tinted(BRICK, 0.8), [0, 0, deep / 2], [long, height, deep]);
    kit.relief('trim', tinted(STONE, 0.72), [0, 0, deep / 2], [long + 0.12, 0.5, deep + 0.12]);
    for (const y of [3.3, spring - 0.18]) ledge(kit, tinted(STONE, 0.85), [0, y, deep], [long + 0.14, 0.18, 0.12]);
  });
}

export function trainHall(set: SetKit, hall: Hall) {
  const { kit } = set;
  const { side, x, spring, radius, art } = hall;
  const wide = radius + 0.5;
  shedRoof(kit, { x, spring, radius: wide, length: LENGTH, from: VAULT });
  farWalls(kit, hall);
  ground(kit, hall);
  platform(kit, hall);
  trains(kit, hall);
  departures(kit, hall);
  shaft(kit, hall);
  const middle = WALL - LONG / 2;
  for (const way of [-1, 1] as const) {
    const inner = way === -side;
    kit.at(x + way * wide, 0, middle, (-way * Math.PI) / 2, () => {
      const at = (z: number) => way * (z - middle);
      const booth: Hole = { x: at(inner ? -5.1 : -3.6), y: 1.02, w: 2.2, h: 1.26 };
      const gate: Hole = { ...WAY, x: at(WAY.x) };
      wallOf(kit, inner ? [booth, gate] : [booth], (inner ? [-0.75, -6.9, -10.6, -15.5] : PIERS).map(at));
      counter(kit, inner ? art.tickets : art.parcels, booth.x, booth.w, inner ? undefined : 'finds');
      const prints = inner ? [-3.27, -7.9, -9.5] : [-1.62, -6.6, -8.2];
      prints.forEach((z, i) => {
        framedPrint(kit, art.posters[(i + (inner ? 0 : 1)) % 3], at(z), 1.2, i ? 1.14 : 0.9, WOOD);
      });
      wallLamps(kit, (inner ? [WAY.x, -3.88, -6.32] : [-2.38, -4.82, -7.4]).map(at));
    });
  }
  const { top } = PLATFORM;
  const signs = side < 0 ? art.tracks.slice(0, 2) : art.tracks.slice(2);
  for (const [i, z] of [-11.2, -17, -23].entries()) platformLamp(kit, IRON, [x, top, z], i ? undefined : signs);
  for (const z of [-14, -20])
    for (const face of [-1, 1])
      kit.at(x + face * 0.42, top, z, (face * Math.PI) / 2, () => slattedBench(kit, 0, 0, 0x6d4a30));
  for (const face of [-1, 1]) kit.at(x + face * 1.5, FLOOR, -3.4, Math.PI, () => slattedBench(kit, 0, 0, 0x6d4a30));
  kit.at(x, FLOOR, 0, 0, () => castBin(kit, 0, -3.3));
  luggage(kit, IRON, [x + side * 3.5, FLOOR, -5.2], 0.5 * side);
  kit.light({ colour: 0xffc98a, intensity: 1, reach: 10, size: 0.8 }, [x, 4.2, -3.6]);
}

export function lobby(kit: StreetKit, art: HallArt, back: number) {
  const { half, high, deep } = LOBBY;
  const far = back - deep;
  const tile = (half * 2) / 6;
  const rows = Math.round(deep / tile);
  for (let i = 0; i < 6 * rows; i++) {
    const [column, row] = [i % 6, Math.floor(i / 6)];
    const [x, z] = [column * tile - half, back - row * (deep / rows)];
    kit.floor('trim', (column + row) % 2 ? 0x37322d : FLAGS, x, z - deep / rows, x + tile, z, FLOOR);
  }
  kit.sheet('trim', 0xcfc3a6, [-half, high, far], [half * 2, 0, 0], [0, 0, deep]);
  for (let i = 0; i < 3; i++) {
    const z = back - 0.7 - i * 1.35;
    kit.tooth('trim', 0xa89a7c, [0, high - 0.16, z], [half * 2, 0.16, 0.16]);
    if (i === 2) continue;
    kit.rod('iron', BRASS, [0, high, z - 0.67], [0, high - 0.3, z - 0.67], 0.015);
    kit.ball('glow', LAMP, [0, high - 0.42, z - 0.67], [0.17, 0.15, 0.17]);
  }
  const cream: Shade = 0xc6b894;
  for (const side of [-1, 1]) {
    const gate: Hole = { ...WAY, x: side * (WAY.x - 1 - (back - deep / 2)) };
    kit.at(side * half, 0, back - deep / 2, (-side * Math.PI) / 2, () => {
      const skin = (x0: number, y0: number, x1: number, y1: number) => {
        kit.sheet('trim', tinted(cream, 0.85), [x0, y0, 0], [x1 - x0, 0, 0], [0, y1 - y0, 0], cream);
      };
      pierced(deep, high, [gate], skin);
      kit.at(0, FLOOR, 0, 0, () => reveal(kit, { ...gate, h: gate.h - FLOOR }, 1.7 - half, WOOD, FLAGS));
      for (const [x0, x1] of [
        [-deep / 2, gate.x - gate.w / 2],
        [gate.x + gate.w / 2, deep / 2],
      ]) {
        const wide = x1 - x0;
        if (wide < 0.1) continue;
        kit.relief('trim', WOOD, [(x0 + x1) / 2, 0, 0.03], [wide, 1, 0.06]);
        ledge(kit, tinted(WOOD, 1.5), [(x0 + x1) / 2, 1, 0], [wide, 0.06, 0.09]);
        if (wide > 1.2) framedPrint(kit, art.posters[side < 0 ? 0 : 1], (x0 + x1) / 2, 1.26, 0.86, WOOD);
      }
      for (const edge of [-1, 1])
        beam(
          kit,
          'trim',
          WOOD,
          [gate.x + edge * (gate.w / 2 + 0.05) - 0.05, 0, gate.x + edge * (gate.w / 2 + 0.05) + 0.05, gate.h + 0.1],
          0,
          0.05
        );
      beam(kit, 'trim', WOOD, [gate.x - gate.w / 2, gate.h, gate.x + gate.w / 2, gate.h + 0.1], 0, 0.05);
    });
  }
  kit.at(0, 0, far, 0, () => {
    kit.sheet('trim', tinted(cream, 0.85), [-half, 0, 0], [half * 2, 0, 0], [0, high, 0], cream);
    kit.relief('trim', WOOD, [0, 0, 0.03], [half * 2, 1, 0.06]);
    ledge(kit, tinted(WOOD, 1.5), [0, 1, 0], [half * 2, 0.06, 0.09]);
    kit.relief('trim', IRON, [0, 2.3, 0.05], [2.4, 0.48, 0.1]);
    kit.pane(art.trains, 0, 2.34, 0.105, 2.3, 0.4);
    framedPrint(kit, art.posters[2], 0, 1.14, 0.7, WOOD);
  });
  for (const x of [-1.08, -0.36, 0.36, 1.08]) kit.box('iron', BRASS, [x, 1.02, back + 0.08], [0.5, 0.05, 0.04]);
  kit.light({ colour: 0xffcf9a, intensity: 0.5, reach: 6, size: 0.4 }, [0, 2.5, back - 1.4]);
}
