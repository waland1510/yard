import * as THREE from 'three';
import { Ashlar } from './ashlar';
import type { BankArt, BankFinish } from './bank';
import { bankingHall, HALL } from './bank-hall';
import { carvedFront, raiseFronts } from './carved-front';
import { balustrade, cathedralColumn, cathedralFinish, type Details } from './cathedral-finish';
import { archFrame, columnShaft, cutWall } from './classical-parts';
import { markLamp } from './lamp-light';
import { makeRng } from './rng';
import { raiseDisplays } from './shop-window';
import { type Layer, type Point, type Shade, StreetKit, shade } from './street-kit';

const STONE = 0xb7b1a4;
const DRESSED = 0xcbc4b5;
const BRONZE = 0x2b3f3b;
const FACE = -25.2;
const DOOR = { x: 0, y: 1.02, w: 3.9, h: 5.1, arched: true } as const;
const EAVES = 12.9;
const RISE = 2.5;

const CORNER = { x: 15.5, z: -27, deep: 10 } as const;
const REVEAL = 0.34;
const COURSE = 0.5;

interface Wall {
  width: number;
  corner: 1 | -1;
  blind?: number;
}

function elevation(kit: StreetKit, { width, corner, blind }: Wall, rng: () => number) {
  const bay = width / 4;
  const shut = blind === undefined ? [] : [blind];
  carvedFront(
    kit,
    {
      width,
      storeys: [
        {
          height: 5.2,
          columns: 4,
          blind: shut,
          opening: { width: 1.3, height: 3.3, sill: 1.15, panes: [2, 5], head: 'keystone', kind: 'office' },
        },
        { height: 1.5, columns: 0 },
        {
          height: 3.7,
          columns: 4,
          course: true,
          blind: shut,
          opening: { width: 1.24, height: 2.25, sill: 0.72, panes: [2, 4], head: 'pediment', kind: 'office' },
        },
      ],
      wall: STONE,
      trim: DRESSED,
      frame: BRONZE,
      reveal: REVEAL,
      home: 0.5,
      cornice: 'dentils',
    },
    rng
  );
  kit.box('trim', 0x77736a, [0, 0, 0.06], [width + 0.1, 0.82, 0.3]);
  kit.box('trim', DRESSED, [0, 0.82, 0.05], [width + 0.1, 0.16, 0.24]);
  for (let i = 0; i <= 4; i++) {
    if (i === 2 + corner * 2) continue;
    const x = (i - 2) * bay;
    const w = i % 4 ? 0.58 : 0.36;
    for (let course = 0; course < 8; course++) {
      const at = x + (i === 0 ? 0.12 : i === 4 ? -0.12 : 0);
      kit.box('wall', STONE, [at, 1.02 + course * COURSE, 0.03], [w, COURSE - 0.05, 0.12]);
    }
  }
  for (let i = 0; i < 4; i++) {
    if (i === blind) continue;
    const x = (i - 1.5) * bay;
    for (let bar = -2; bar <= 2; bar++) {
      kit.rod('iron', 0x1d2624, [x + bar * 0.24, 1.18, 0.02], [x + bar * 0.24, 4.3, 0.02], 0.018);
    }
    for (const y of [1.5, 2.8, 4.1]) kit.box('iron', 0x1d2624, [x, y, 0.02], [1.24, 0.035, 0.05]);
  }
}

function wing(
  kit: StreetKit,
  details: Details,
  side: 1 | -1,
  { gold }: BankFinish,
  { ribbon }: BankArt,
  rng: () => number
) {
  const width = 8.9;
  const x = side * (CORNER.x - width / 2);
  kit.at(x, 0, CORNER.z, 0, () => {
    elevation(kit, { width, corner: side }, rng);
    kit.box('trim', 0x1c2426, [0, 5.34, 0.12], [8.72, 1.2, 0.26]);
  });
  details.block(ribbon, x, 5.94, -26.7, 8.5, 0.86, 1, 0, new THREE.PlaneGeometry());
  for (const y of [5.45, 6.43]) details.block(gold, x, y, -26.68, 8.72, 0.06, 0.08);
  kit.at(side * CORNER.x, 0, CORNER.z - CORNER.deep / 2, (side * Math.PI) / 2, () =>
    elevation(kit, { width: CORNER.deep, corner: side > 0 ? -1 : 1, blind: side > 0 ? 3 : 0 }, rng)
  );
  const post = (
    layer: Layer,
    colour: Shade,
    [y, h]: readonly [number, number],
    [w, d]: readonly [number, number],
    out: number
  ) => kit.box(layer, colour, [side * (CORNER.x + out - w / 2), y, CORNER.z + out - d / 2], [w, h, d]);
  post('trim', 0x77736a, [0, 0.83], [0.5, 0.5], 0.215);
  post('trim', DRESSED, [0.82, 0.165], [0.46, 0.46], 0.175);
  for (let course = 0; course < 17; course++)
    post('wall', STONE, [1.02 + course * COURSE, COURSE - 0.05], course % 2 ? [0.55, 0.44] : [0.42, 0.68], 0.1);
}

function doorway(kit: StreetKit, goods: StreetKit) {
  const back = FACE - 1;
  const spring = DOOR.y + DOOR.h - DOOR.w / 2;
  kit.at(0, 0, back, 0, () => {
    for (let i = 0; i <= 10; i++) {
      const a = (i * Math.PI) / 10;
      const tip: Point = [Math.cos(a) * 1.93, spring + Math.sin(a) * 1.93, 0.06];
      kit.rod('trim', BRONZE, [Math.cos(a) * 0.34, spring + Math.sin(a) * 0.34, 0.06], tip, 0.028);
    }
    const ring = new THREE.TorusGeometry(1, 0.026, 5, 24, Math.PI);
    for (const r of [0.34, 1.12]) kit.shape(ring, 'trim', BRONZE, [0, spring, 0.06], [r, r, 1]);
    ring.dispose();
    kit.box('trim', BRONZE, [0, spring - 0.16, 0], [3.9, 0.2, 0.24]);
    const [foot, tall] = [DOOR.y, spring - 0.16 - DOOR.y];
    for (let i = 0; i < 4; i++) {
      const x = (i - 1.5) * 0.965;
      for (const edge of [-0.45, 0.45]) kit.box('trim', BRONZE, [x + edge, foot, 0.04], [0.09, tall, 0.1]);
      for (const [y, h] of [
        [0, 0.92],
        [1.02, 0.1],
        [tall - 0.14, 0.14],
      ]) {
        kit.box('trim', BRONZE, [x, foot + y, 0.04], [0.92, h, 0.1]);
      }
      kit.box('trim', shade(BRONZE).clone().multiplyScalar(1.7), [x, foot + 0.16, 0.08], [0.6, 0.6, 0.06]);
      for (const bar of [-0.22, 0, 0.22]) {
        kit.rod('trim', BRONZE, [x + bar, foot + 1.1, 0.04], [x + bar, foot + tall - 0.1, 0.04], 0.014);
      }
      kit.ball('trim', 0xc99a4a, [x + (i % 2 ? -0.36 : 0.36), foot + 1.06, 0.13], [0.05, 0.05, 0.04]);
    }
  });
  goods.at(0, 0, back, 0, () => bankingHall(goods));
}

function pediment({ block }: Details, { marble, stone, figures, urn }: ReturnType<typeof cathedralFinish>) {
  const slope = Math.atan2(RISE, 7);
  const long = Math.hypot(RISE, 7) + 0.3;
  for (const side of [-1, 1]) {
    for (const [lift, h, out] of [
      [0.12, 0.2, 0.62],
      [0.3, 0.16, 0.86],
    ]) {
      block(
        marble,
        side * 3.5,
        EAVES + 0.2 + RISE / 2 + lift,
        FACE - 0.1 + out / 2,
        long,
        h,
        out + 0.8,
        0,
        undefined,
        -side * slope
      );
    }
    block(marble, side * 6.9, EAVES + 0.52, FACE, 0.8, 1.3, 0.8, 0, urn);
    for (const [x, tall, lean, turn] of [
      [0.78, 1.62, 0.05, 0.5],
      [1.5, 1.5, -0.1, -0.4],
      [2.25, 1.2, 0.22, 0.7],
      [3, 1.1, 0.5, 0.2],
      [3.85, 1.15, 0.95, 0],
      [4.75, 0.9, 1.25, 0],
    ]) {
      const y = EAVES + 0.24 + (lean > 0.9 ? 0.16 : 0);
      block(
        marble,
        side * x,
        y,
        FACE + 0.2,
        tall,
        tall,
        tall * 0.8,
        side * turn,
        figures[side < 0 ? 0 : 1],
        side * lean
      );
    }
    block(stone, side * 2.6, EAVES + 0.4, FACE + 0.16, 0.62, 0.4, 0.4);
  }
  block(marble, 0, EAVES + 0.24, FACE + 0.24, 2, 1.95, 1.7, 0, figures[2]);
  block(stone, 0, EAVES + RISE + 0.5, FACE - 0.1, 0.9, 0.7, 0.9);
  block(marble, 0, EAVES + RISE + 0.84, FACE - 0.1, 2.3, 2.3, 2.3, 0, figures[2]);
}

export function bankFront(group: THREE.Group, details: Details, metals: BankFinish, art: BankArt) {
  const { block } = details;
  const rng = makeRng(1694);
  const kit = new StreetKit(true, makeRng(1695));
  const goods = new StreetKit(true, makeRng(1696));
  const walls = new Ashlar();
  const finish = cathedralFinish(true);
  const { stone, marble } = finish;
  stone.color.set(0xb7b1a4);
  marble.color.set(0xcdc6b8);
  const [inner, outer, rear] = [HALL.half + 0.05, CORNER.x - REVEAL - 0.02, CORNER.z - CORNER.deep];
  const [front, lid] = [CORNER.z - REVEAL - 0.02, HALL.top + 0.05];
  const [middle, deep] = [(front + rear) / 2, front - rear];
  walls.box(STONE, [0, (lid + 10.6) / 2, middle], [inner * 2, 10.6 - lid, deep]);
  for (const side of [-1, 1] as const) {
    walls.box(STONE, [(side * (inner + outer)) / 2, 5.3, middle], [outer - inner, 10.6, deep]);
    walls.box(STONE, [(side * (inner + 6.77)) / 2, 3.6, FACE - 1.6], [6.77 - inner, 7.2, 1.2]);
    wing(kit, details, side, metals, art, rng);
  }

  walls.add(cutWall(13.54, 7.2, 1, [DOOR]), STONE, [0, 0, FACE - 1]);
  walls.box(STONE, [0, 10.05, -28.2], [13.54, 5.7, 6]);
  const gable = new THREE.Shape().moveTo(-7, 0).lineTo(7, 0).lineTo(0, RISE).closePath();
  walls.add(new THREE.ExtrudeGeometry(gable, { depth: 5, bevelEnabled: false }), STONE, [0, EAVES + 0.2, FACE - 5]);
  const band = archFrame(DOOR.w, DOOR.h, 0.34, 0.16);
  kit.shape(band, 'trim', DRESSED, [0, DOOR.y, FACE], [1, 1, 1]);
  band.dispose();
  doorway(kit, goods);

  for (let i = 0; i < 7; i++) {
    const [w, d, z] = [14.9 - i * 0.21, 5.12 - i * 0.36, -23.385 - i * 0.18];
    block(stone, 0, 0.105 + i * 0.134, z, w, 0.146, d);
    block(marble, 0, 0.16 + i * 0.134, z + d / 2 + 0.01, w + 0.03, 0.04, 0.05);
  }
  const fluted = { ...finish, shaft: columnShaft(16) };
  for (const side of [-1, 1]) {
    for (const x of [2.94, 4.46, 5.98]) {
      cathedralColumn(details, fluted, [side * x, 1.02, -23.98], 0.45, 6.16, true);
      block(marble, side * x, 1.145, -23.98, 1.34, 0.25, 1.34);
      block(marble, side * x, 4.1, FACE + 0.06, 0.8, 6.16, 0.16);
    }
    for (const x of [3.7, 5.22]) {
      kit.room(
        {
          kind: 'office',
          room: [3, 3, 4, 0.6],
          panes: [2, 4],
          light: 0,
          drapes: 0.2,
          bars: { colour: shade(BRONZE), width: 0.03 },
        },
        [side * x, 2.5, FACE + 0.02],
        [0.62, 2.5]
      );
      kit.box('trim', DRESSED, [side * x, 2.34, FACE + 0.08], [0.86, 0.14, 0.24]);
      kit.box('trim', DRESSED, [side * x, 5, FACE + 0.08], [0.9, 0.2, 0.26]);
    }
  }
  for (const [y, h, d] of [
    [7.32, 0.32, 1.9],
    [8.02, 1.1, 1.72],
    [8.66, 0.18, 2.1],
    [8.86, 0.2, 2.5],
    [9.02, 0.12, 2.64],
  ]) {
    block(y === 8.02 ? stone : marble, 0, y, FACE + d / 2 - 0.05, 13.7 + d * 0.16, h, d);
  }
  for (let i = -18; i <= 18; i++) block(marble, i * 0.377, 8.66, FACE + 2.12, 0.18, 0.18, 0.2);
  block(art.sign, 0, 8, FACE + 1.7, 12.4, 0.98, 1, 0, new THREE.PlaneGeometry());
  for (const side of [-1, 1]) balustrade(details, finish, [side * 4.7, 9.08, FACE + 1.9], 4);

  for (const side of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const x = side * (3.16 + i * 1.04);
      block(marble, x, 10.95, FACE + 0.1, 0.5, 3.6, 0.3);
      for (const [y, w] of [
        [9.3, 0.66],
        [12.6, 0.62],
        [12.74, 0.74],
      ]) {
        block(marble, x, y, FACE + 0.14, w, 0.16, 0.42);
      }
      if (i < 3) block(finish.shade, x + side * 0.52, 10.95, FACE + 0.02, 0.34, 2.7, 0.06);
    }
  }
  for (const [y, w, d] of [
    [EAVES, 13.9, 0.62],
    [EAVES + 0.17, 14.3, 0.96],
  ]) {
    block(marble, 0, y, FACE + d / 2 - 0.1, w, 0.17, d);
  }
  pediment(details, finish);

  const clock = 11.05;
  const rim = new THREE.TorusGeometry(1, 0.075, 8, 48);
  const disc = new THREE.CircleGeometry(1, 48);
  block(marble, 0, clock, FACE + 0.06, 2.5, 2.5, 3.6, 0, rim);
  block(marble, 0, clock, FACE + 0.02, 2.62, 2.62, 1, 0, disc);
  block(metals.bronze, 0, clock, FACE + 0.16, 2.24, 2.24, 1, 0, disc);
  block(metals.gold, 0, clock, FACE + 0.2, 2.04, 2.04, 1.6, 0, rim);
  block(art.face, 0, clock, FACE + 0.24, 1.94, 1.94, 1, 0, disc);
  block(metals.gold, 0, clock, FACE + 0.42, 0.13, 0.13, 0.1, 0, finish.sphere);

  walls.raise({ kind: 'stone', seed: 1694, wear: 0.8 }, group);
  raiseFronts(kit, { recipe: { kind: 'stone', seed: 1694, wear: 0.8 }, shine: 0.95 }, group);
  raiseDisplays(goods, new THREE.Color(1.6, 1.2, 0.74), group);
  for (const side of [-1, 1]) {
    markLamp(group, { colour: 0xffd9a6, intensity: 1, reach: 12, size: 1.6 }, { x: side * 4.6, y: 9.6, z: -21.6 });
  }
}
