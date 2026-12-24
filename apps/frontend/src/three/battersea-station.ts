import * as THREE from 'three';
import { chimneyLight, FRONT, type PowerClock, projection, STACK_X, spotlights } from './battersea-lights';
import { paintTexture } from './canvas-textures';
import { type Hole, pierced, reveal, wallSkin } from './front-shapes';
import { block, course, teeth } from './masonry';
import { type MonumentLook, raiseMonument } from './monument';
import { makeRng } from './rng';
import type { Outlook } from './room-glass';
import { paneTone, plainPane } from './set-fronts';
import { lit, StreetKit, shade } from './street-kit';

type Rng = () => number;

const BRICK = shade(0x87604d);
const RIB = shade(0xa07862);
const STONE = 0xcdbfa6;
const STEEL = 0x24282c;
const BAR = new THREE.Color(0x1a1d20);
const CAP = new THREE.CylinderGeometry(1, 1, 1, 24, 1, false).translate(0, 0.5, 0);
const CHIMNEY = { foot: 17.2, height: 12.7, low: 1.064, high: 0.746 };

function lettering() {
  return paintTexture(1536, 128, (ctx) => {
    ctx.fillStyle = '#1b1614';
    ctx.fillRect(0, 0, 1536, 128);
    ctx.fillStyle = '#8d6a42';
    ctx.fillRect(0, 0, 1536, 5);
    ctx.fillRect(0, 123, 1536, 5);
    ctx.font = 'bold 84px Arial,sans-serif';
    ctx.fillStyle = '#ffe2b0';
    ctx.textAlign = 'center';
    ctx.shadowColor = '#d98a3c';
    ctx.shadowBlur = 8;
    ctx.fillText('B A T T E R S E A   P O W E R   S T A T I O N', 768, 94, 1440);
  });
}

interface Slot extends Hole {
  floors: number;
  home: number;
}

/** Wider than the 0.12 m of the station in one pixel of a phone, or bars that fall between two pixels go missing. */
const FLAT_BAR = 0.16;

function flatFrame(kit: StreetKit, { x, y, w, h }: Hole, [across, up]: readonly [number, number]) {
  const strip = (left: number, foot: number, wide: number, high: number) =>
    kit.sheet('solid', BAR, [left, foot, 0.04], [wide, 0, 0], [0, high, 0]);
  strip(x - w / 2, y - 0.2, w, 0.2);
  for (let i = 1; i < across; i++) strip(x - w / 2 + (i / across) * w - FLAT_BAR / 2, y, FLAT_BAR, h);
  for (let i = 1; i < up; i++) strip(x - w / 2, y + (i / up) * h - FLAT_BAR / 2, w, FLAT_BAR);
}

function steelWindow(kit: StreetKit, slot: Slot, deep: number, rng: Rng) {
  const { x, y, w, h, floors, home } = slot;
  const each = h / floors;
  if (kit.fine) reveal(kit, slot, deep, RIB, STONE, 'wall');
  for (let i = 0; i < floors; i++) {
    const [on, luck] = [rng() < home, rng()];
    const foot = y + i * each + 0.2;
    const high = each - 0.2;
    const panes = [Math.max(2, Math.round(w / 0.5)), Math.max(2, Math.round(high / 0.62))] as const;
    if (!kit.fine) {
      const pane = { x, y: foot, w, h: high };
      plainPane(kit, pane, on, luck);
      flatFrame(kit, pane, panes);
      continue;
    }
    const outlook: Outlook = {
      kind: luck > 0.45 ? 'home' : 'office',
      room: [w * 1.6, each, 4, 0.2],
      panes,
      light: on ? 0.7 + luck * 0.4 : 0,
      drapes: luck > 0.6 ? 0.3 : 0,
      bars: { colour: BAR, width: 0.05 },
    };
    kit.room(outlook, [x, foot, -deep], [w, high], luck);
    kit.box('solid', STEEL, [x, foot - 0.2, -deep + 0.06], [w, 0.2, 0.12]);
  }
}

function rib(kit: StreetKit, x: number, [foot, top]: readonly [number, number], width: number, out: number, z = 0) {
  kit.box('wall', RIB, [x, foot, z + out / 2], [width, top - foot, out]);
  block(kit, 'trim', STONE, [x, top, z + out / 2 + 0.02], [width + 0.08, 0.16, out + 0.08]);
}

function boilerHouse(kit: StreetKit, rng: Rng) {
  const [width, top] = [23.62, 14.1];
  const slots = Array.from({ length: 17 }, (_, i): Slot => {
    return { x: (i - 8) * 1.35, y: 4.6, w: 0.94, h: 8.5, floors: 4, home: 0.34 };
  });
  const doors = Array.from({ length: 9 }, (_, i): Hole => ({ x: (i - 4) * 2.55, y: 0.35, w: 2, h: 2.35 }));
  kit.box('solid', 0x15181c, [0, 0, -10.6], [23.4, 14, 19]);
  kit.at(0, 0, -0.1, 0, () => {
    const skin = wallSkin(kit, BRICK);
    kit.at(0, 3, 0, 0, () => {
      const holes = slots.map((slot) => ({ ...slot, y: slot.y - 3 }));
      pierced(width, top - 3, kit.fine ? holes : [], skin);
    });
    pierced(width, 3, kit.fine ? doors : [], skin);
    for (const slot of slots) steelWindow(kit, slot, 0.5, rng);
    for (let i = 0; i <= 17; i++) rib(kit, (i - 8.5) * 1.35, [4.45, i % 17 ? 13.55 : 13.9], 0.22, 0.24);
    for (const door of doors) {
      const luck = rng();
      if (kit.fine) {
        reveal(kit, door, 0.6, RIB, STONE, 'wall');
        const outlook: Outlook = { kind: 'shop', room: [2.5, 2.8, 5, 0.1], panes: [4, 3], light: 0.95, drapes: 0 };
        kit.room({ ...outlook, bars: { colour: BAR, width: 0.05 } }, [door.x, door.y, -0.6], [door.w, door.h], luck);
      } else kit.sheet('glow', paneTone(true, luck), [door.x - 1, door.y, 0.02], [2, 0, 0], [0, door.h, 0]);
      rib(kit, door.x + 1.275, [0, 2.75], 0.3, 0.2);
    }
    course(kit, STONE, [-width / 2, width / 2], 4.32, 0.18, 0.26);
    if (kit.fine) teeth(kit, 0x7a5746, [-width / 2, width / 2], 58, 13.72, [0.55, 0.3, 0.2]);
    course(kit, STONE, [-width / 2, width / 2], top, 0.3, 0.32);
    kit.box('wall', BRICK, [0, top + 0.3, -0.2], [width, 0.42, 0.5]);
    kit.box('trim', STONE, [0, top + 0.72, -0.2], [width, 0.14, 0.62]);
  });
  kit.box('solid', STEEL, [0, 2.9, 0.2], [19.7, 1.5, 0.4]);
  for (let i = 0; i < 10 && kit.fine; i++) kit.box('solid', STEEL, [(i - 4.5) * 2.1, 4.4, 0.3], [0.05, 0.5, 0.05]);
}

function skyStorey(kit: StreetKit, rng: Rng) {
  const slots = Array.from({ length: 14 }, (_, i): Slot => {
    return { x: (i - 6.5) * 1.4, y: 14.5, w: 1.24, h: 2.1, floors: 1, home: 0.45 };
  });
  kit.at(0, 0, -4.4, 0, () => {
    for (const slot of slots) steelWindow(kit, slot, 0.02, rng);
    for (let i = 0; i <= 14; i++) kit.box('solid', 0x6d7274, [(i - 7) * 1.4, 14.5, 0.06], [0.1, 2.1, 0.14]);
    block(kit, 'solid', 0x6d7274, [0, 16.6, -2.4], [20.6, 0.2, 5.8]);
  });
}

function crownSteps(kit: StreetKit) {
  for (let i = 0; i < 5; i++) {
    const wide = 4.5 - i * 0.38;
    const y = 15.6 + i * 0.36;
    block(kit, 'wall', i % 2 ? BRICK : RIB, [0, y, 0], [wide, 0.36, wide]);
    if (kit.fine || i === 0) block(kit, 'trim', STONE, [0, y + 0.28, 0], [wide + 0.12, 0.09, wide + 0.12]);
  }
  kit.shape(CAP, 'trim', STONE, [0, 17.36, 0], [1.28, 0.24, 1.28]);
  for (const [y, r] of [
    [29.42, 0.82],
    [29.72, 0.87],
  ])
    kit.shape(CAP, 'trim', 0xb9ae9a, [0, y, 0], [r, 0.2, r]);
  kit.bud('glow', lit(0xff3226, 2), [0, 30.1, 0.6], 0.1, 0);
}

function washtower(kit: StreetKit, rng: Rng) {
  const [half, face, slot] = [2.19, 0.95, 0.78];
  kit.box('wall', BRICK, [0, 0, -1.4], [half * 2, 15.6, 3.4]);
  const tall: Slot = { x: 0, y: 2.7, w: slot * 2, h: 11, floors: 5, home: 0.6 };
  for (const side of [-1, 1]) {
    kit.box('wall', BRICK, [(side * (half + slot)) / 2, 0, 0.62], [half - slot, 15.6, 0.66]);
    for (const [at, top, out] of [
      [0.92, 14.4, 0.2],
      [1.36, 14.95, 0.32],
      [1.84, 14.5, 0.22],
    ])
      rib(kit, side * at, [1, top], 0.27, out, face);
  }
  kit.box('wall', BRICK, [0, 0, 0.62], [slot * 2, tall.y, 0.66]);
  kit.box('wall', BRICK, [0, tall.y + tall.h, 0.62], [slot * 2, 15.6 - tall.y - tall.h, 0.66]);
  kit.at(0, 0, face, 0, () => {
    steelWindow(kit, tall, 0.5, rng);
    block(kit, 'trim', STONE, [0, tall.y - 0.16, 0], [slot * 2 + 0.24, 0.16, 0.3]);
    for (let i = 0; i < 3; i++)
      block(
        kit,
        'trim',
        STONE,
        [0, tall.y + tall.h + 0.1 + i * 0.42, 0.02 + i * 0.05],
        [slot * 2 - i * 0.3, 0.14, 0.2]
      );
    kit.sheet('glow', lit(0xffb870, 0.7), [-0.45, 0.35, 0.01], [0.9, 0, 0], [0, 1.7, 0], lit(0xffc98c, 0.9));
    course(kit, STONE, [-half, half], 1, 0.16, 0.12);
    if (kit.fine) teeth(kit, STONE, [-half, half], 12, 15.3, [0.5, 0.26, 0.26]);
  });
}

function turbineHall(kit: StreetKit, rng: Rng) {
  const [width, top] = [6.53, 10.6];
  const slots = Array.from({ length: 5 }, (_, i): Slot => {
    return { x: (i - 2) * 1.2, y: 1.9, w: 0.76, h: 7.6, floors: 4, home: 0.4 };
  });
  kit.box('wall', BRICK, [0, 0, -9.6], [width, top + 0.6, 19]);
  kit.at(0, 0, 1, 0, () => {
    pierced(width, top, kit.fine ? slots : [], wallSkin(kit, BRICK));
    for (const side of [-1, 1]) kit.box('wall', BRICK, [side * (width / 2 - 0.2), 0, -0.6], [0.4, top, 1.18]);
    for (const slot of slots) steelWindow(kit, slot, 0.5, rng);
    for (let i = 0; i <= 5; i++) rib(kit, (i - 2.5) * 1.2, [1.2, i % 5 ? 9.9 : 10.3], 0.24, 0.26);
    course(kit, STONE, [-width / 2, width / 2], 1.05, 0.18, 0.3);
    if (kit.fine) teeth(kit, 0x7a5746, [-width / 2, width / 2], 17, top - 0.3, [0.55, 0.3, 0.2]);
    course(kit, STONE, [-width / 2, width / 2], top, 0.26, 0.3);
    kit.box('wall', BRICK, [0, top + 0.26, -0.2], [width, 0.4, 0.5]);
    kit.box('trim', STONE, [0, top + 0.66, -0.2], [width, 0.12, 0.6]);
  });
}

function chimneyShaft(fine: boolean) {
  const { height, low, high } = CHIMNEY;
  const shaft = new THREE.CylinderGeometry(high, low, height, fine ? 144 : 48, 1, true);
  if (!fine) return shaft;
  const { position } = shaft.attributes;
  for (let i = 0; i < position.count; i++) {
    const [x, z] = [position.getX(i), position.getZ(i)];
    const hollow = 1 - 0.06 * Math.abs(Math.sin(9 * Math.atan2(x, z)));
    position.setX(i, x * hollow);
    position.setZ(i, z * hollow);
  }
  shaft.computeVertexNormals();
  return shaft;
}

export function powerStation(clock: PowerClock, look: MonumentLook) {
  const station = new THREE.Group();
  station.name = 'battersea-power-station';
  station.position.z = -FRONT;
  const fine = look.quality === 'high';
  const kit = new StreetKit(fine, makeRng(1933));
  const rng = makeRng(192);
  boilerHouse(kit, rng);
  skyStorey(kit, rng);
  const shaft = chimneyShaft(fine);
  for (const side of [-1, 1]) {
    kit.at(side * 19.16, 0, 0, 0, () => turbineHall(kit, rng));
    for (const back of [false, true]) {
      const z = back ? -20 : 0;
      kit.at(side * STACK_X, 0, z, 0, () => {
        if (back) kit.box('wall', BRICK, [0, 12, 0], [4.38, 3.6, 4]);
        else washtower(kit, rng);
        crownSteps(kit);
      });
      const stack = new THREE.Mesh(shaft, chimneyLight(clock, side < 0 ? (back ? 1 : 0) : back ? 2 : 3));
      stack.name = 'fluted-chimney';
      stack.position.set(side * STACK_X, CHIMNEY.foot + CHIMNEY.height / 2, z);
      station.add(stack);
    }
  }
  const free = raiseMonument(kit, station, look);

  const show = new THREE.Mesh(new THREE.PlaneGeometry(23, 10.6), projection(clock));
  show.name = 'turbine-projection';
  show.position.set(0, 8.261, 0.38);
  const title = lettering();
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(19.4, 1.4), new THREE.MeshBasicMaterial({ map: title }));
  sign.name = 'station-name';
  sign.position.set(0, 3.65, 0.42);
  const beams = spotlights(clock);
  beams.position.z += FRONT;
  station.add(show, sign, beams);
  return { station, title, free };
}
