import { CONE, ledge, within } from './front-shapes';
import { bayFaces, type House, houseHeight } from './house-plan';
import { flatWindow, JOINERY_REACH, sashes } from './house-windows';
import { pickFrom } from './rng';
import { type Point, type Shade, type StreetKit, shade, tinted } from './street-kit';

type Rng = () => number;

const LEAD = 0x6d7379;
const MANSARD = { behind: 0.15, foot: 0.1, rise: 2.3, back: 1 };
const PITCHED = { behind: -0.38, foot: 0, rise: 2.7, back: 3.6 };
const POTS = [0xa65a3c, 0xb8794e, 0x94513a, 0xc9a883];

function slates(kit: StreetKit, roof: Shade, [x, y, z]: Point, width: number, [rise, back]: readonly [number, number]) {
  const run = Math.hypot(rise, back);
  const [courses, pieces] = [Math.round(run / 0.27), Math.max(2, Math.round(width / 1.5))];
  const lift = 0.024;
  const [ny, nz] = [(back / run) * lift, (rise / run) * lift];
  for (let i = 0; i < courses; i++) {
    const [t0, t1] = [i / courses, (i + 1) / courses];
    let left = x;
    for (let k = 0; k < pieces; k++) {
      const right = k === pieces - 1 ? x + width : x + (width * (k + 0.3 + kit.extra() * 0.7)) / pieces;
      const tone = shade(roof)
        .clone()
        .multiplyScalar(0.82 + kit.extra() * 0.36);
      const foot: Point = [left, y + rise * t0 + ny, z - back * t0 + nz];
      kit.sheet('solid', tone, foot, [right - left, 0, 0], [0, rise * (t1 - t0) - ny, -back * (t1 - t0) - nz]);
      left = right;
    }
    kit.sheet(
      'solid',
      tinted(0xffffff, 0.45).multiply(shade(roof)),
      [x, y + rise * t0, z - back * t0],
      [width, 0, 0],
      [0, ny, nz]
    );
  }
}

function slope(kit: StreetKit, roof: Shade, foot: Point, width: number, run: readonly [number, number], near: boolean) {
  if (kit.fine && near) return slates(kit, roof, foot, width, run);
  const top = tinted(0xffffff, run[1] > 2 ? 1.2 : 1.15).multiply(shade(roof));
  kit.sheet('solid', roof, foot, [width, 0, 0], [0, run[0], -run[1]], top);
}

function dormer(kit: StreetKit, house: House, x: number, foot: number, rng: Rng) {
  const lit = rng() < house.home;
  const luck = rng();
  const window = { x, y: foot + 0.15, w: 0.86, h: 1.3 };
  if (!kit.fine) {
    const pictures = lit ? house.lit : house.dark;
    kit.box('solid', house.trim, [x, foot, -0.65], [1.15, 1.6, 0.9]);
    kit.pane(pictures[Math.floor(luck * pictures.length)], x, window.y, -0.19, window.w, window.h);
    return;
  }
  const { casement, wall, trim } = house;
  kit.box('solid', LEAD, [x, foot, -0.7], [1.1, 1.52, 0.8]);
  const fitting = { casement, brick: wall, trim, lit, luck, room: [2, 2.4, 0.7] } as const;
  kit.at(0, 0, -0.285, 0, () => (within(kit, JOINERY_REACH) ? sashes : flatWindow)(kit, window, fitting));
  for (const side of [-1, 1]) kit.box('trim', trim, [x + side * 0.5, foot, -0.28], [0.14, 1.52, 0.12]);
  ledge(kit, trim, [x, foot + 0.02, -0.34], [1.2, 0.12, 0.2]);
  ledge(kit, trim, [x, foot + 1.45, -0.34], [1.14, 0.1, 0.12]);
  kit.slab('solid', LEAD, [x, foot + 1.585, -0.62], [1.34, 0.07, 1.1]);
}

function gutter(kit: StreetKit, width: number, y: number, z: number) {
  kit.rod('iron', 0x202327, [-width / 2, y, z], [width / 2, y, z], 0.062);
}

export function roofline(kit: StreetKit, house: House, height: number, rng: Rng, near: boolean): number {
  const { width, depth, trim, roof, wall, top, wallTop = wall } = house;
  if (top === 'cornice' || top === 'parapet') {
    ledge(kit, trim, [0, height - 0.5, 0], [width, 0.16, 0.16]);
    ledge(kit, trim, [0, height - 0.12, 0], [width, 0.3, top === 'cornice' ? 0.5 : 0.26]);
    if (kit.fine && near && top === 'cornice') {
      const blocks = Math.round(width / 0.42);
      for (let i = 0; i < blocks; i++)
        kit.box('trim', trim, [((i + 0.5) / blocks - 0.5) * width, height - 0.32, 0.16], [0.16, 0.2, 0.32]);
    }
    if (top === 'parapet') {
      kit.box('wall', wallTop, [0, height, -0.2], [width, 0.8, 0.36]);
      ledge(kit, trim, [0, height + 0.8, -0.32], [width, 0.12, 0.46]);
    }
    return height + 0.4;
  }
  if (top === 'mansard') {
    ledge(kit, trim, [0, height - 0.15, 0], [width, 0.32, 0.46]);
    const { behind, foot, rise, back } = MANSARD;
    slope(kit, roof, [-width / 2, height + foot, -behind], width, [rise, back], near);
    const dormers = Math.max(1, Math.round(width / 3));
    for (let i = 0; i < dormers; i++) dormer(kit, house, ((i + 0.5) / dormers - 0.5) * width, height + 0.35, rng);
    if (kit.fine && near)
      kit.rod('solid', LEAD, [-width / 2, height + 2.42, -1.15], [width / 2, height + 2.42, -1.15], 0.07);
    return height + 2.2;
  }
  if (top === 'gable') {
    const peak = height + Math.min(3, width * 0.42);
    const tilt = Math.atan2(peak - height, width / 2);
    const run = Math.hypot(width / 2, peak - height) + 0.35;
    const steps = 6;
    for (let i = 0; i < steps; i++) {
      const y = height + ((peak - height) * i) / steps;
      const w = width * (1 - i / steps);
      kit.box('wall', wallTop, [0, y, -0.3], [w, (peak - height) / steps + 0.01, 0.6]);
    }
    for (const side of [-1, 1]) {
      kit.slab(
        'solid',
        trim,
        [(side * width) / 4, (height + peak) / 2 + 0.12, -0.06],
        [run, 0.2, 0.36],
        [0, 0, -side * tilt]
      );
      kit.slab(
        'solid',
        roof,
        [(side * width) / 4, (height + peak) / 2 + 0.06, -depth / 2],
        [run, 0.12, depth],
        [0, 0, -side * tilt]
      );
    }
    if (kit.fine && near) {
      kit.rod('solid', 0x8d4a34, [0, peak + 0.2, 0], [0, peak + 0.2, -depth], 0.1);
      kit.shape(CONE, 'solid', 0x8d4a34, [0, peak + 0.2, 0.02], [0.07, 0.55, 0.07]);
    }
    return height + 0.4;
  }
  if (top === 'pitched') {
    ledge(kit, trim, [0, height - 0.18, 0], [width, 0.2, 0.34]);
    const { behind, foot, rise, back } = PITCHED;
    slope(kit, roof, [-width / 2, height + foot, -behind], width, [rise, back], near);
    if (kit.fine && near) gutter(kit, width, height + 0.02, 0.44);
    return height + 1.6;
  }
  return height;
}

function crest({ top, depth }: House): (readonly [behind: number, up: number])[] {
  if (top === 'parapet')
    return [
      [0.36, 0.8],
      [depth, 0.8],
    ];
  if (top !== 'mansard' && top !== 'pitched') return [];
  const { behind, foot, rise, back } = top === 'mansard' ? MANSARD : PITCHED;
  const [ridge, peak] = [behind + back, foot + rise];
  return [[behind, foot], [ridge, peak], top === 'mansard' ? [depth, peak] : [ridge + back, foot]];
}

/** Call it in the frame of the end wall; `front` is the sign of x on the street side. */
export function roofEnd(kit: StreetKit, house: House, front: 1 | -1): void {
  const { depth, wall, wallTop = wall, trim } = house;
  const line = house.build ? [] : crest(house);
  if (line.length === 0) return;
  const base = houseHeight(house);
  const spot = (behind: number, up: number) => [front * (depth / 2 - behind), base + up] as const;
  const outline = [spot(line[0][0], 0), ...line.map(([z, y]) => spot(z, y)), spot(line[line.length - 1][0], 0)];
  kit.outline('wall', wallTop, front > 0 ? outline : outline.reverse());
  for (let i = 1; i < line.length; i++) {
    const [[x0, y0], [x1, y1]] = [spot(...line[i - 1]), spot(...line[i])];
    const [run, climb] = [x1 - x0, y1 - y0];
    kit.slab(
      'trim',
      trim,
      [(x0 + x1) / 2, (y0 + y1) / 2 + 0.05, -0.12],
      [Math.hypot(run, climb) + 0.1, 0.12, 0.38],
      [0, 0, Math.atan2(climb, run)]
    );
  }
}

export function bayRoof(kit: StreetKit, { groundHeight, floorHeight, trim, roof }: House, x: number) {
  const { half, out } = bayFaces(x);
  const tall = groundHeight + floorHeight;
  ledge(kit, trim, [x, tall, 0], [half * 2 + 1, 0.2, out + 0.12]);
  kit.sheet('solid', roof, [x - half - 0.35, tall + 0.2, out], [half * 2 + 0.7, 0, 0], [0, 0.8, -out]);
}

function pots(kit: StreetKit, x: number, y: number, z: number, near: boolean) {
  const count = 3 + Math.floor(kit.extra() * 2);
  for (let i = 0; i < count; i++) {
    const at = x + (i - (count - 1) / 2) * 0.29;
    const [clay, tall] = [pickFrom(kit.extra, POTS), 0.42 + kit.extra() * 0.34];
    kit.rod('solid', clay, [at, y, z], [at, y + tall, z], near ? 0.105 : 0.115);
    if (near) kit.rod('solid', clay, [at, y + tall - 0.08, z], [at, y + tall, z], 0.135);
  }
}

function aerial(kit: StreetKit, x: number, y: number, z: number) {
  const steel = 0x9aa0a4;
  const [lean, turn] = [kit.extra() * 0.1 - 0.05, kit.extra() * 3];
  const top = y + 1.7;
  kit.rod('iron', steel, [x, y, z], [x + lean, top, z], 0.018);
  const [dx, dz] = [Math.cos(turn), Math.sin(turn)];
  kit.rod('iron', steel, [x + lean - dx * 0.2, top, z - dz * 0.2], [x + lean + dx * 0.8, top, z + dz * 0.8], 0.012);
  for (let i = 0; i < 6; i++) {
    const [at, half] = [0.75 - i * 0.17, 0.13 + i * 0.022];
    const [px, pz] = [x + lean + dx * at, z + dz * at];
    kit.rod('iron', steel, [px - dz * half, top, pz + dx * half], [px + dz * half, top, pz - dx * half], 0.007);
  }
}

export function chimney(kit: StreetKit, house: House, base: number, x: number, near: boolean): void {
  const brick = tinted(0xffffff, 0.8).multiply(shade(house.wall));
  const z = -2.4;
  kit.box('wall', brick, [x, base - 1, z], [1.15, 2.9, 0.7]);
  if (!kit.fine) {
    kit.slab('solid', house.trim, [x, base + 1.97, z], [1.3, 0.14, 0.84]);
    if (near)
      for (const dx of [-0.32, 0, 0.32])
        kit.rod('solid', 0xa65a3c, [x + dx, base + 2, z], [x + dx, base + 2.45, z], 0.11);
    return;
  }
  for (const [y, grow, tall] of [
    [1.5, 0.08, 0.075],
    [1.62, 0.16, 0.075],
    [1.74, 0.24, 0.15],
  ])
    kit.box('solid', tinted(0xffffff, 0.92).multiply(brick), [x, base + y, z], [1.15 + grow, tall, 0.7 + grow]);
  kit.box('solid', 0x8c857b, [x, base + 1.89, z], [1.1, 0.06, 0.66]);
  pots(kit, x, base + 1.94, z, near);
  if (near && kit.extra() < 0.4) aerial(kit, x - 0.4, base + 1.9, z);
}
