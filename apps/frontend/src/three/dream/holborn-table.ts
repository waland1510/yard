import * as THREE from 'three';
import { toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { HEART, heart, SWEETS } from '../confections';
import { DISC } from '../front-shapes';
import { type Point, type Shade, type StreetKit, tinted } from '../street-kit';
import { bow } from './ribbon-bow';
import { cream, drip, plate, puck, teacup } from './tableware';

const CREAM = 0xfff6ee;
const GOLD = 0xf0bf5a;

const PLUSH = new THREE.SphereGeometry(1, 12, 8);
const CUSHION = toCreasedNormals(HEART.clone(), 0.5);

function plush(kit: StreetKit, colour: Shade, at: Point, size: Point) {
  if (kit.fine) kit.shape(PLUSH, 'trim', colour, at, size);
  else kit.ball('trim', colour, at, size);
}

/** Tiers of cake, each with its icing running over the edge, and a cherry on top. */
export function cake(kit: StreetKit, [x, y, z]: Point, r: number, tiers: number, icings: readonly number[]) {
  let foot = y;
  for (let tier = 0; tier < tiers; tier++) {
    const wide = r * (1 - tier * 0.28);
    const tall = r * 0.52;
    const icing = icings[tier % icings.length];
    puck(kit, tier % 2 ? 0xffe3b8 : 0xfff0dc, [x, foot, z], wide, tall);
    puck(kit, icing, [x, foot + tall * 0.62, z], wide * 1.035, tall * 0.42);
    const drips = kit.fine ? 12 : 5;
    for (let i = 0; i < drips; i++) {
      const angle = (i / drips) * Math.PI * 2;
      const [dx, dz] = [Math.sin(angle) * wide, Math.cos(angle) * wide];
      const low = 0.1 + ((i * 37) % 5) * 0.035;
      drip(kit, icing, [x + dx, foot + tall * 0.62, z + dz], [wide * 0.14, tall * (0.14 + low), wide * 0.085], angle);
      if (kit.fine) cream(kit, CREAM, [x + dx * 0.9, foot + tall * 1.03, z + dz * 0.9], wide * 0.1);
    }
    foot += tall * 1.04;
  }
  plush(kit, 0xe5254f, [x, foot + r * 0.16, z], [r * 0.18, r * 0.18, r * 0.18]);
  kit.rod('trim', 0x6f9e58, [x, foot + r * 0.3, z], [x + r * 0.12, foot + r * 0.56, z], r * 0.02);
}

function stand(kit: StreetKit, x: number, y: number, z: number, step: number) {
  kit.post('iron', GOLD, [x, y, z], 0.03, 1.02);
  for (const [k, r] of [0.4, 0.3, 0.2].entries()) {
    const at = y + 0.12 + k * 0.32;
    plate(kit, CREAM, [x, at, z], r, 0.05);
    const count = Math.round(r * (kit.fine ? 20 : 12));
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2 + k;
      const spot: Point = [x + Math.sin(angle) * r * 0.76, at + 0.09, z + Math.cos(angle) * r * 0.76];
      kit.ball('trim', SWEETS[(i + k + step) % SWEETS.length], spot, [0.075, 0.07, 0.075]);
    }
  }
  if (kit.fine) heart(kit, [x, y + 1, z], 0.2, 0xff5c9e);
}

interface Guest {
  fur: number;
  ribbon: number;
  bunny?: boolean;
}

/** Sits on y = 0.5, looking along z, on a chair with a heart for its back. */
function guest(kit: StreetKit, { fur, ribbon, bunny = false }: Guest) {
  const pale = tinted(fur, 1.25);
  puck(kit, 0xff9cc4, [0, 0.44, 0], 0.34, 0.08);
  for (const side of [-1, 1])
    for (const z of [-0.22, 0.22]) kit.rod('trim', CREAM, [side * 0.22, 0, z], [side * 0.2, 0.46, z], 0.03);
  kit.shape(CUSHION, 'trim', 0xff9cc4, [0, 0.55, -0.36], [0.95, 0.95, 0.95]);
  plush(kit, fur, [0, 0.86, 0], [0.31, 0.37, 0.28]);
  plush(kit, pale, [0, 0.84, 0.13], [0.2, 0.25, 0.17]);
  plush(kit, fur, [0, 1.4, 0.03], [0.28, 0.25, 0.25]);
  plush(kit, pale, [0, 1.34, 0.24], [0.13, 0.1, 0.1]);
  kit.ball('trim', 0x5a2a3a, [0, 1.38, 0.335], [0.045, 0.032, 0.025]);
  for (const side of [-1, 1]) {
    kit.ball('trim', 0x2a1a24, [side * 0.11, 1.47, 0.245], [0.032, 0.04, 0.02]);
    if (bunny) {
      kit.ball('trim', fur, [side * 0.12, 1.86, -0.02], [0.075, 0.3, 0.05]);
      kit.ball('trim', 0xff9cc4, [side * 0.12, 1.86, 0.02], [0.04, 0.22, 0.03]);
    } else {
      kit.clump('trim', fur, [side * 0.22, 1.62, 0], [0.105, 0.105, 0.06]);
      kit.clump('trim', pale, [side * 0.22, 1.62, 0.035], [0.06, 0.06, 0.035]);
    }
    kit.clump('trim', fur, [side * 0.31, 0.96, 0.17], [0.09, 0.1, 0.24]);
    kit.clump('trim', fur, [side * 0.17, 0.57, 0.33], [0.12, 0.12, 0.22]);
    if (kit.fine) kit.clump('trim', pale, [side * 0.17, 0.6, 0.53], [0.1, 0.12, 0.05]);
  }
  bow(kit, bunny ? [0.16, 1.63, 0.18] : [0, 1.13, 0.27], 0.17, ribbon);
}

const TOP = 0.86;
const WIDE = 1.9;
const EDGE = 0.06;

/** Runs away from the player between `near` and `far`, down the middle of the walk. */
export function longTable(kit: StreetKit, near: number, far: number) {
  const long = near - far;
  const middle = (near + far) / 2;
  kit.box('trim', CREAM, [0, TOP - EDGE, middle], [WIDE + 0.03, EDGE, long + 0.03]);
  for (const side of [-1, 1])
    for (const z of [near - 0.3, far + 0.3])
      kit.box('trim', tinted(GOLD, 0.8), [side * (WIDE / 2 - 0.22), 0, z], [0.09, TOP - EDGE, 0.09]);
  const panels = (from: Point, across: readonly [number, number], count: number) => {
    for (let i = 0; i < count; i++) {
      const [dx, dz] = across;
      const at: Point = [from[0] + dx * i, 0.3, from[2] + dz * i];
      const colour = i % 2 ? CREAM : 0xff9cc4;
      kit.sheet('trim', tinted(colour, 0.9), at, [dx, 0, dz], [0, TOP - EDGE - 0.3, 0], colour);
      const [cx, cz] = [at[0] + dx / 2, at[2] + dz / 2];
      const half = Math.hypot(dx, dz) / 2;
      if (kit.fine)
        kit.shape(DISC, 'trim', tinted(colour, 0.9), [cx, 0.3, cz], [half, half * 0.8, 1], [0, Math.atan2(-dz, dx), 0]);
    }
  };
  const each = WIDE / 5;
  panels([-WIDE / 2, 0, near], [each, 0], 5);
  panels([WIDE / 2, 0, far], [-each, 0], 5);
  const run = Math.round(long / 0.5);
  panels([WIDE / 2, 0, near], [0, -long / run], run);
  panels([-WIDE / 2, 0, far], [0, long / run], run);
  kit.box('trim', 0xffd9e6, [0, TOP, middle], [0.62, 0.012, long]);

  cake(kit, [0, TOP, near - 0.85], 0.5, 3, [0xff8fbb, CREAM, 0xffb9d4]);
  cake(kit, [0, TOP, middle - 0.9], 0.55, 3, [0xa8e6dc, 0xff8fbb, CREAM]);
  for (const [i, z] of [near - 2.4, middle + 0.7, middle - 2.6, far + 0.9].entries()) {
    if (i > 1 && !kit.fine) continue;
    stand(kit, i % 2 ? 0.16 : -0.16, TOP, z, i);
  }
  const guests: Guest[] = [
    { fur: 0xc98a5a, ribbon: 0xff3f94 },
    { fur: 0xfff0f4, ribbon: 0xff5fa8, bunny: true },
    { fur: 0xf3c2a0, ribbon: 0x6fc9bb },
    { fur: 0xd9c2f2, ribbon: 0xffd36e, bunny: true },
    { fur: 0xffa9cf, ribbon: 0xffffff },
    { fur: 0xa8743f, ribbon: 0xff8fbb },
  ];
  guests.forEach((who, i) => {
    const side = i % 2 ? 1 : -1;
    const z = near - 1.5 - Math.floor(i / 2) * 2.5 - (i % 2) * 0.5;
    teacup(kit, { china: SWEETS[i % SWEETS.length] }, [side * 0.7, TOP, z], 0.11, i * 1.3);
    if (i > 3 && !kit.fine) return;
    kit.at(side * 1.5, 0.06, z, -side * (Math.PI / 2 - 0.35), () => guest(kit, who));
  });
}
