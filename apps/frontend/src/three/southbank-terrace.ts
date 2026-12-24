import * as THREE from 'three';
import { bushInStreet } from './foliage';
import { ledge, within } from './front-shapes';
import type { House } from './house-plan';
import type { UvRect } from './mesh-batch';
import { pickFrom } from './rng';
import { lit, type StreetKit, shade, tinted } from './street-kit';

const [EDGE, COPING, STEEL] = [0xd6d0c4, 0xb9b3a6, 0x39434a];
const GREENS = [0x5f8a3f, 0x7ba04c, 0x4d7638];
const BLOOMS = [0xd8604c, 0xe7b23f, 0xf1ece0, 0xb9628a];
const LINEN = [0xf0ece2, 0xd9d6cc, 0x8fa9b6, 0xb9685c, 0xe9e3d3, 0x5c6b7a];
const LIVED_IN = 27;
const UNIT = 1.86;

type Front = 'precast' | 'enamel' | 'bars';
const FRONTS: readonly Front[] = ['precast', 'enamel', 'bars', 'precast'];

interface Terrace {
  /** Also called with `floor` = `floors`, for the edge of the roof. */
  reach: (floor: number) => number;
  paint: number;
}

export function balconies(kit: StreetKit, house: House, { reach, paint }: Terrace, near: boolean): void {
  const { width, floors, groundHeight, floorHeight } = house;
  const front = FRONTS[Math.floor(kit.extra() * FRONTS.length)];
  for (let floor = 0; floor <= floors; floor++) {
    const [y, out] = [groundHeight + floor * floorHeight, reach(floor)];
    if (!kit.fine || !near) {
      ledge(kit, 0xe2dcd0, [0, y - 0.15, 0], [width, 0.95, out]);
      continue;
    }
    kit.at(0, y, 0, 0, () => {
      if (floor === floors) {
        ledge(kit, EDGE, [0, -0.15, 0], [width, 0.3, out]);
        upstand(kit, width, out, 0.15, 0.62);
        return;
      }
      ledge(kit, EDGE, [0, -0.15, 0], [width, 0.2, out]);
      kit.sheet('trim', tinted(EDGE, 0.5), [-width / 2, -0.151, 0.04], [width, 0, 0], [0, 0, 0.05]);
      const deep = reach(floor + 1) - 0.06;
      for (const side of [-1, 1])
        kit.box(
          'wall',
          0xc4beb2,
          [side * (width / 2 - 0.08), 0.05, deep / 2],
          [0.16, floorHeight - 0.2, deep],
          0xa9a397
        );
      if (front === 'precast') upstand(kit, width - 0.02, out, 0.12, 0.5);
      else if (front === 'enamel') panels(kit, width, out, paint);
      rail(kit, width, out, front);
      if (out > 0.6 && within(kit, LIVED_IN)) belongings(kit, width, out, front);
    });
  }
}

function upstand(kit: StreetKit, width: number, out: number, foot: number, high: number) {
  const units = Math.max(1, Math.round(width / UNIT));
  const each = width / units;
  for (let i = 0; i < units; i++) {
    const tone = 0.9 + kit.extra() * 0.16;
    const [low, top] = [tinted(0xd9d3c7, tone), tinted(0xb3ada0, tone * (0.84 + kit.extra() * 0.2))];
    kit.box('wall', low, [(i + 0.5) * each - width / 2, foot, out - 0.06], [each - 0.03, high, 0.12], top);
  }
  kit.slab('trim', COPING, [0, foot + high + 0.025, out - 0.05], [width, 0.05, 0.2]);
}

function panels(kit: StreetKit, width: number, out: number, paint: number) {
  const count = Math.max(1, Math.round(width / 0.98));
  const each = width / count;
  for (let i = 0; i < count; i++) {
    const tone = 0.92 + kit.extra() * 0.14;
    const x = (i + 0.5) * each - width / 2;
    kit.box('iron', tinted(paint, tone), [x, 0.14, out - 0.05], [each - 0.05, 0.66, 0.03], tinted(paint, tone * 0.88));
  }
}

function rail(kit: StreetKit, width: number, out: number, front: Front) {
  const top = front === 'precast' ? 0.98 : 1.02;
  const foot = front === 'precast' ? 0.66 : 0.05;
  const posts = Math.max(1, Math.round(width / 1.55));
  for (let i = 0; i <= posts; i++) {
    const x = (i / posts - 0.5) * (width - 0.1);
    kit.box('iron', STEEL, [x, foot, out - 0.07], [0.045, top - foot, 0.05]);
  }
  kit.box('iron', STEEL, [0, top, out - 0.06], [width - 0.04, 0.045, 0.075]);
  if (front === 'precast') kit.box('iron', STEEL, [0, 0.82, out - 0.07], [width - 0.06, 0.025, 0.02]);
  if (front !== 'bars') return;
  kit.box('iron', STEEL, [0, 0.12, out - 0.06], [width - 0.06, 0.035, 0.03]);
  const bars = Math.round(width / 0.13);
  for (let i = 1; i < bars; i++) {
    const x = (i / bars - 0.5) * (width - 0.1);
    kit.sheet('iron', STEEL, [x - 0.011, 0.14, out - 0.055], [0.022, 0, 0], [0, 0.88, 0]);
  }
}

const parasols = new Map<number, THREE.BufferGeometry>();

function parasol(colour: number): THREE.BufferGeometry {
  const known = parasols.get(colour);
  if (known) return known;
  const top = new THREE.ConeGeometry(1, 0.32, 8, 1, true).toNonIndexed();
  const count = top.attributes.position.count;
  const [position, normal, color] = [0, 1, 2].map(() => new Float32Array(count * 6));
  const cloth = [shade(colour), new THREE.Color(0xf4eedd)];
  const at = new THREE.Vector3();
  for (let i = 0; i < count; i++) {
    const back = count + i - (i % 3) + (2 - (i % 3));
    const tone = cloth[Math.floor(i / 6) % 2];
    at.fromBufferAttribute(top.attributes.position, i).toArray(position, i * 3);
    at.toArray(position, back * 3);
    at.fromBufferAttribute(top.attributes.normal, i).toArray(normal, i * 3);
    at.negate().toArray(normal, back * 3);
    tone.toArray(color, i * 3);
    tone
      .clone()
      .multiplyScalar(0.72)
      .toArray(color, back * 3);
  }
  top.dispose();
  const both = new THREE.BufferGeometry();
  both.setAttribute('position', new THREE.BufferAttribute(position, 3));
  both.setAttribute('normal', new THREE.BufferAttribute(normal, 3));
  both.setAttribute('color', new THREE.BufferAttribute(color, 3));
  parasols.set(colour, both);
  return both;
}

function sunshade(kit: StreetKit, [x, y, z]: readonly [number, number, number], colour: number, radius = 1): void {
  kit.rod('iron', 0xd9d5ca, [x, y, z], [x, y + 2.25, z], 0.022);
  kit.shape(parasol(colour), 'solid', 0xffffff, [x, y + 2.16, z], [radius, 1, radius], [0.04, 0.3, 0.05]);
}

function belongings(kit: StreetKit, width: number, out: number, front: Front) {
  const rng = kit.extra;
  const spots = Math.max(2, Math.round(width / 2.3));
  for (let i = 0; i < spots; i++) {
    const x = ((i + 0.5) / spots - 0.5) * (width - 0.9);
    const what = rng();
    if (what < 0.42) planted(kit, x, out, front);
    else if (what < 0.52 && out > 1)
      sunshade(kit, [x, 0.05, out - 0.55], pickFrom(rng, [0xc9574a, 0x39737a, 0xd9a13c]), 0.86);
    else if (what < 0.57) washing(kit, x, out);
  }
}

function planted(kit: StreetKit, x: number, out: number, front: Front) {
  const rng = kit.extra;
  const [long, y] = [0.7 + rng() * 0.6, front === 'precast' ? 0.67 : 0.74];
  const z = out + 0.02;
  kit.box('solid', pickFrom(rng, [0x8a5a42, 0x5d6266, 0x9c9485]), [x, y, z], [long, 0.17, 0.2]);
  bushInStreet(kit, rng, { size: [long * 0.52, 0.17, 0.17], colours: GREENS, cards: 13, leaf: 0.26 }, [x, y + 0.2, z]);
  if (rng() < 0.6) {
    const bloom = pickFrom(rng, BLOOMS);
    for (let k = 0; k < 4; k++)
      kit.bud(
        'trim',
        bloom,
        [x + (rng() - 0.5) * long * 0.9, y + 0.22 + rng() * 0.14, z + 0.1 + rng() * 0.06],
        0.045,
        k
      );
  }
}

function washing(kit: StreetKit, x: number, out: number) {
  const rng = kit.extra;
  const [y, z] = [1.72, Math.max(0.3, out * 0.55)];
  kit.rod('trim', 0xd8d4c8, [x - 1.1, y, z], [x + 1.1, y, z], 0.008);
  for (let at = -0.95; at < 0.8; ) {
    const [w, h] = [0.28 + rng() * 0.3, 0.42 + rng() * 0.36];
    const cloth = pickFrom(rng, LINEN);
    kit.sheet('trim', tinted(cloth, 0.86), [x + at, y - h, z + 0.03], [w, 0, rng() * 0.06], [0, h, -0.03], cloth);
    at += w + 0.06;
  }
}

interface Stairs {
  x: number;
  top: number;
  accent: number;
  window: UvRect;
  floorHeight: number;
}

const STAIR = { wide: 2.1, front: 2, light: 1.02 } as const;

export function stairTower(kit: StreetKit, { x, top, accent, window, floorHeight }: Stairs, near: boolean): void {
  const { wide, front, light } = STAIR;
  kit.box('wall', 0xc9c3b6, [x, 0, front - 1.5], [wide, top, 3], 0xd8d2c6);
  if (!kit.fine) {
    for (let y = 1.4; y < top - 1; y += 2.3) kit.pane(window, x, y, front + 0.02, 0.95, 0.95);
    kit.box('solid', tinted(accent, 0.8), [x - 1.1, 3, 1.9], [0.12, top - 3.6, 0.26]);
    return;
  }
  const [foot, head] = [1.1, top - 1.2];
  kit.at(x + 0.12, 0, front, 0, () => {
    const storeys = Math.max(1, Math.round((head - foot) / floorHeight));
    const each = (head - foot) / storeys;
    for (let i = 0; i < storeys; i++) {
      const y = foot + i * each;
      const on = kit.extra() < 0.4;
      kit.room(
        {
          kind: 'office',
          room: [wide - 0.3, each, 2.4, 0.3],
          panes: [2, 3],
          light: on ? 1.5 : 0,
          drapes: 0,
          bars: { colour: shade(STEEL), width: 0.04 },
        },
        [0, y + 0.14, 0.012],
        [light, each - 0.28]
      );
      if (near) kit.box('trim', EDGE, [0, y - 0.14, 0.04], [light, 0.28, 0.08]);
    }
    if (!near) return;
    for (const side of [-1, 1])
      kit.box('trim', EDGE, [side * (light / 2 + 0.06), foot - 0.14, 0.08], [0.12, head - foot + 0.28, 0.2]);
    kit.box('trim', EDGE, [0, head, 0.08], [light + 0.24, 0.16, 0.24]);
  });
  const blade = x - wide / 2 + 0.05;
  kit.slab('solid', tinted(accent, 0.78), [blade, (3 + top) / 2, front + 0.05], [0.1, top - 3, 0.24]);
  kit.slab('trim', 0x8b867b, [x, top + 0.07, front - 1.5], [wide + 0.16, 0.14, 3.16]);
}

export function downlights(kit: StreetKit, width: number, y: number, z: number): void {
  const count = Math.max(2, Math.round(width / 1.9));
  for (let i = 0; i < count; i++) {
    const x = ((i + 0.5) / count - 0.5) * (width - 0.8);
    kit.sheet('trim', STEEL, [x - 0.1, y - 0.012, z - 0.1], [0.2, 0, 0], [0, 0, 0.2]);
    kit.sheet('glow', lit(0xffe9bd, 1.25), [x - 0.06, y - 0.018, z - 0.06], [0.12, 0, 0], [0, 0, 0.12]);
  }
}
