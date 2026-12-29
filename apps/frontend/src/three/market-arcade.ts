import * as THREE from 'three';
import { awning } from './awnings';
import { sash } from './carved-front';
import { ledge } from './front-shapes';
import { chequers } from './hall-floor';
import type { LampLit } from './hall-light';
import type { Steps } from './in-turns';
import type { Profile } from './lathe';
import { flowerBucket, produceCrate } from './market-goods';
import { gasLantern } from './market-lanterns';
import type { PiazzaArt } from './piazza-art';
import { ARCADE } from './piazza-shops';
import { raisedWord } from './raised-word';
import type { SetKit } from './set-kit';
import { turned } from './street-furniture';
import type { Point, StreetKit } from './street-kit';

const STONE = 0xb7aa96;
const SHADED = 0x8d8172;
const GRANITE = 0x837b76;
const LEAD = 0x4a4d52;
const CANVAS = [
  [0x1d5246, 0xc9bda4],
  [0x7a2438, 0xc9bda4],
] as const;

const BAYS = 4;
const BAY = 4.21;
const WING = { from: 5.99, front: -20.22, shops: -24.7 };
const LONG = BAYS * BAY;
const COLUMN = 4.98;

const ENTASIS: Profile = [
  [0.5, 0.42],
  [0.5, 0.52],
  [0.43, 0.56],
  [0.39, 0.62],
  [0.372, 0.75],
  [0.375, 1.9],
  [0.352, 3.2],
  [0.318, 4.3],
  [0.345, 4.33],
  [0.345, 4.39],
  [0.318, 4.42],
  [0.33, 4.54],
  [0.44, 4.66],
];

const BALUSTER: Profile = [
  [0.085, 0],
  [0.06, 0.08],
  [0.095, 0.24],
  [0.05, 0.5],
  [0.045, 0.62],
  [0.08, 0.7],
];

function column(kit: StreetKit, x: number) {
  kit.box('trim', GRANITE, [x, 0, 0], [1.05, kit.fine ? 0.42 : 0.5, 1.05]);
  if (!kit.fine) {
    kit.post('solid', GRANITE, [x, 0.5, 0], 0.36, 4.1);
    kit.slab('trim', STONE, [x, 4.79, 0], [0.98, 0.38, 0.98]);
    return;
  }
  kit.shape(turned('granite column', ENTASIS, 20), 'solid', GRANITE, [x, 0, 0], [1, 1, 1]);
  kit.box('trim', STONE, [x, 4.66, 0], [0.94, 0.12, 0.94]);
  kit.box('trim', STONE, [x, 4.78, 0], [1.02, 0.2, 1.02]);
}

function balustrade(kit: StreetKit) {
  for (let i = 0; i <= BAYS; i++) {
    const x = i * BAY - LONG / 2;
    kit.box('trim', STONE, [x, 7, -0.05], [0.62, 0.92, 0.62]);
    ledge(kit, STONE, [x, 7.92, -0.42], [0.78, 0.14, 0.76]);
    if (kit.fine) kit.ball('trim', STONE, [x, 8.22, -0.05], [0.19, 0.22, 0.19]);
    if (i === BAYS) break;
    kit.box('trim', STONE, [x + BAY / 2, 7, -0.05], [BAY - 0.6, 0.13, 0.4]);
    kit.box('trim', STONE, [x + BAY / 2, 7.8, -0.05], [BAY - 0.6, 0.15, 0.42]);
    for (let k = 0; k < 7; k++) {
      const at = x + 0.62 + k * ((BAY - 1.24) / 6);
      if (kit.fine) kit.shape(turned('stone baluster', BALUSTER, 8), 'trim', STONE, [at, 7.12, -0.05], [1, 1, 1]);
      else kit.box('trim', STONE, [at, 7.12, -0.05], [0.13, 0.7, 0.13]);
    }
  }
}

function entablature(kit: StreetKit) {
  const deep = WING.front - WING.shops + 1.4;
  kit.box('trim', STONE, [0, COLUMN, 0.4 - deep / 2], [LONG + 0.9, 0.42, deep]);
  kit.box('trim', STONE, [0, COLUMN + 0.42, 0.32 - deep / 2], [LONG + 0.8, 1.6, deep]);
  kit.sheet('trim', STONE, [-LONG / 2 - 0.45, COLUMN, 0.4 - deep], [LONG + 0.9, 0, 0], [0, 0, deep]);
  kit.floor('trim', LEAD, -LONG / 2 - 0.5, 0.4 - deep, LONG / 2 + 0.5, 0.4, 7.01);
  if (!kit.fine) {
    kit.slab('trim', STONE, [0, 6.75, 0.6 - deep / 2], [LONG + 1.2, 0.5, deep]);
    return;
  }
  ledge(kit, STONE, [0, COLUMN + 0.36, 0.4], [LONG + 0.9, 0.09, 0.07]);
  ledge(kit, STONE, [0, 6.42, 0.3], [LONG + 0.9, 0.12, 0.1]);
  const teeth = Math.round(LONG / 0.32);
  for (let i = 0; i < teeth; i++) {
    kit.box('trim', STONE, [((i + 0.5) / teeth - 0.5) * LONG, 6.54, 0.42], [0.17, 0.14, 0.2]);
  }
  ledge(kit, STONE, [0, 6.68, 0.3], [LONG + 1.2, 0.18, 0.44]);
  ledge(kit, STONE, [0, 6.86, 0.3], [LONG + 1.3, 0.12, 0.54]);
  for (let i = 1; i < BAYS; i++) {
    kit.slab('trim', STONE, [i * BAY - LONG / 2, COLUMN - 0.12, -2.2], [0.42, 0.24, 4.4]);
  }
}

function shop(set: SetKit, art: PiazzaArt, index: number, door: -1 | 1) {
  const { kit } = set;
  const { paint: dye, stock } = ARCADE[index];
  const paint = new THREE.Color(dye).getHex();
  const wide = BAY - 0.5;
  const [glassWide, doorWide] = [2.42, 0.95];
  const [glassAt, doorAt] = [-door * (wide / 2 - glassWide / 2 - 0.12), door * (wide / 2 - doorWide / 2 - 0.06)];
  kit.sheet('trim', SHADED, [-BAY / 2, 3.86, 0], [BAY, 0, 0], [0, 1.2, 0], STONE);
  kit.box('solid', paint, [0, 3.2, 0.02], [wide, 0.66, 0.24]);
  kit.pane(art.shops[index], 0, 3.26, 0.17, wide - 0.3, 0.54);
  if (!kit.fine) {
    kit.sheet('solid', paint, [-BAY / 2, 0, -0.01], [BAY, 0, 0], [0, 3.2, 0]);
    if (art.painted) kit.pane(art.painted.arcade[index], 0, 0, 0.01, wide, 3.2);
  } else {
    const glazing = { kind: 'shop', drapes: 0, stock } as const;
    const light = 0.7 + kit.extra() * 0.35;
    kit.box('solid', paint, [glassAt, 0, 0], [glassWide, 0.62, 0.2]);
    for (const i of [0, 1, 2]) {
      const w = glassWide / 3;
      kit.box('trim', paint, [glassAt + (i - 1) * w, 0.13, 0.105], [w - 0.16, 0.36, 0.02]);
    }
    kit.room(
      { ...glazing, room: [glassWide, 3.2, 5, 0.62], panes: [3, 2], light },
      [glassAt, 0.62, -0.06],
      [glassWide, 2.56]
    );
    sash(kit, { x: glassAt, y: 0.62, w: glassWide, h: 2.56 }, -0.03, [3, 1], paint);
    kit.box('solid', paint, [glassAt, 2.5, 0], [glassWide, 0.08, 0.12]);
    kit.room({ ...glazing, room: [doorWide, 3.2, 5, 0], panes: [1, 2], light }, [doorAt, 0.08, -0.56], [doorWide, 3.1]);
    sash(kit, { x: doorAt, y: 0.08, w: doorWide, h: 2.2 }, -0.53, [2, 1], paint);
    kit.box('solid', paint, [doorAt, 0.08, -0.52], [doorWide, 0.5, 0.06]);
    kit.box('solid', paint, [doorAt, 2.28, -0.52], [doorWide, 0.12, 0.08]);
    kit.ball('iron', 0xa9803c, [doorAt - door * 0.34, 1.05, -0.44], [0.035, 0.035, 0.03]);
    kit.box('solid', paint, [doorAt + door * (doorWide / 2 + 0.035), 0, -0.24], [0.1, 3.2, 0.6]);
    kit.box('solid', paint, [doorAt - door * (doorWide / 2 + 0.085), 0, -0.24], [0.2, 3.2, 0.6]);
    kit.box('solid', paint, [glassAt - door * (glassWide / 2 + 0.04), 0, -0.04], [0.12, 3.2, 0.3]);
    kit.box('solid', paint, [doorAt, 3.16, -0.34], [doorWide + 0.1, 0.1, 0.5]);
  }
  for (const side of [-1, 1]) {
    kit.box('trim', STONE, [side * (BAY / 2 - 0.1), 0, 0.06], [0.42, COLUMN, 0.36]);
    if (kit.fine) kit.box('trim', SHADED, [side * (BAY / 2 - 0.1), 0, 0.1], [0.5, 0.4, 0.44]);
  }
  awning(kit, CANVAS[index % 2], glassAt, 2.44, glassWide + 0.3);
}

const PLUCKED = [0x8c2f26, 0x7d8c34, 0xb5792c, 0xa33a2c];
const BLOOMS = [
  { colours: [0xc23a56, 0xd9788c], roses: true },
  { colours: [0xe2dac6, 0xd8cdb0] },
  { colours: [0x8562a6, 0xa58cc4] },
  { colours: [0xd9a63a, 0xe3bb58] },
];

const WALK = { wide: LONG + 1.2, front: 0.55, y: 0.142 };
const DOORWAY = 0.6;
const LANTERN = { y: 3.7, z: -0.5 };
const BACK = -31;

function paving(kit: StreetKit, room: LampLit) {
  const { wide, front, y } = WALK;
  const deep = WING.front - WING.shops + front + DOORWAY;
  const flags = (own: StreetKit) =>
    chequers(own, 'trim', {
      from: [-wide / 2, y, front],
      wide,
      deep,
      tile: own.fine ? 0.92 : 1.5,
      colours: [0x8a8178, 0x7a7169, 0x958c82, 0x827970, 0x746c65],
    });
  const lamps = PITCH.map((x): Point => [x, LANTERN.y, LANTERN.z]);
  if (kit.fine) flags(kit);
  else room.draw(kit, { lamps, even: [0.3, 0.26, 0.26], lamp: [1.5, 1.05, 0.66], reach: 2.4 }, flags);
}

function flank(kit: StreetKit, side: -1 | 1) {
  const deep = WING.shops + 0.4 - BACK;
  kit.at(side * (WING.from + LONG + 0.24), 0, WING.shops + 0.4 - deep / 2, (side * Math.PI) / 2, () => {
    kit.box('wall', 0x8a6a58, [0, 0, 0], [deep, 7, 0.32]);
    kit.box('trim', SHADED, [0, 0, 0.17], [deep, 0.5, 0.08], STONE);
    ledge(kit, STONE, [0, 6.68, 0.16], [deep, 0.33, 0.2]);
    kit.box('trim', STONE, [side * (deep / 2 - 0.35), 0, 0.17], [0.7, 6.68, 0.06]);
    const gate = side * -0.4;
    kit.box('trim', STONE, [gate, 0, 0.17], [2.7, 3.1, 0.09]);
    for (const leaf of [-1, 1]) {
      const x = gate + leaf * 0.575;
      kit.box('solid', 0x1f423b, [x, 0.06, 0.24], [1.13, 2.74, 0.06]);
      if (!kit.fine) continue;
      for (const [y, h] of [
        [0.2, 1.05],
        [1.4, 1.25],
      ])
        kit.box('solid', 0x18352f, [x, y, 0.29], [0.86, h, 0.03]);
      for (const y of [0.4, 2.3]) kit.box('iron', 0x17191d, [x + leaf * 0.2, y, 0.3], [0.7, 0.06, 0.035]);
      kit.ball('iron', 0xa9803c, [x - leaf * 0.47, 1.3, 0.33], [0.035, 0.035, 0.035]);
    }
  });
}

function inWall(kit: StreetKit, art: PiazzaArt, side: -1 | 1) {
  const long = WING.front - WING.shops - 0.4;
  kit.at(side * (WING.from - 0.03), 0.14, WING.shops + long / 2, (side * Math.PI) / 2, () => {
    kit.box('trim', STONE, [0, 0, -0.24], [long, COLUMN - 0.14, 0.44]);
    kit.box('trim', SHADED, [0, 0, 0], [long, 0.42, 0.08], STONE);
    ledge(kit, STONE, [0, 3.86, -0.03], [long, 0.12, 0.09]);
    kit.box('solid', 0x4a3322, [0, 1.02, -0.01], [1.46, 1.9, 0.05]);
    kit.pane(art.directory, 0, 1.08, 0.022, 1.34, 1.78);
  });
}

const PITCH = Array.from({ length: BAYS }, (_, i) => (i + 0.5) * BAY - LONG / 2);

export function* arcade({ kit }: SetKit, under: SetKit, room: LampLit, art: PiazzaArt, side: -1 | 1): Steps<void> {
  const middle = side * (WING.from + LONG / 2);
  under.kit.at(middle, 0, WING.front, 0, () => paving(under.kit, room));
  inWall(under.kit, art, side);
  kit.at(middle, 0, WING.front, 0, () => {
    const deep = WING.front - WING.shops + WALK.front + DOORWAY;
    kit.box('trim', 0x857d75, [0, 0.06, WALK.front - deep / 2], [WALK.wide, 0.08, deep]);
    for (let i = 0; i <= BAYS; i++) column(kit, i * BAY - LONG / 2);
    entablature(kit);
    balustrade(kit);
    const [name, wide] = side < 0 ? [art.apples, 5.2] : [art.flowers, 3.6];
    const at = side * -2.1;
    kit.box('solid', 0x17332e, [at, 5.52, 0.36], [6, 0.82, 0.1]);
    if (kit.fine) {
      for (const y of [5.52, 6.3]) kit.box('iron', 0xb0873f, [at, y, 0.42], [6, 0.04, 0.03]);
    }
    raisedWord(kit, name, [at, 5.58, 0.42], [wide, 0.72], 0.075, 0x6a4a1e);
    for (const [i, x] of PITCH.entries()) {
      gasLantern(kit, [x, LANTERN.y, LANTERN.z], 1, 0.75);
      const nearest = side < 0 ? BAYS - 1 - i : i;
      if (nearest < 3) kit.light({ colour: 0xffb866, intensity: 0.62, reach: 8, size: 0.9 }, [x, 3.55, -1]);
    }
  });
  for (let i = 0; i < BAYS; i++) {
    under.kit.at(side * (WING.from + (i + 0.5) * BAY), 0.14, WING.shops, 0, () => {
      shop(under, art, i + (side > 0 ? BAYS : 0), side);
      const goods = -side * 0.45;
      for (let k = 0; k < 3; k++) {
        const dx = goods + (k - 1) * 0.72;
        if (side < 0) produceCrate(under.kit, dx, 0.42, PLUCKED[(i + k) % PLUCKED.length]);
        else flowerBucket(under.kit, [dx, 0, 0.42], BLOOMS[(i + k) % BLOOMS.length], 1.2);
      }
    });
    if (i % 2) yield;
  }
  flank(kit, side);
}
