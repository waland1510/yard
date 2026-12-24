import * as THREE from 'three';
import { type Hole, made, pierced, type Quad, reveal } from './front-shapes';
import { block } from './masonry';
import { lit, type Point, type Shade, type StreetKit } from './street-kit';

export interface Hull {
  /** Half the width amidships. */
  beam: number;
  stern: number;
  bow: number;
  keel: number;
  deck: number;
  sheer: number;
}

export const RAIL = 0xd9d5c8;
export const WARM = lit(0xffc27a, 1.5);
const STATIONS = 20;

function station({ beam, stern, bow, deck, sheer }: Hull, i: number) {
  const along = i / STATIONS;
  const taper =
    along < 0.14 ? Math.sqrt(1 - (1 - along / 0.14) ** 2 * 0.86) : 1 - Math.max(0, (along - 0.58) / 0.42) ** 2.3;
  const rise = along > 0.4 ? ((along - 0.4) / 0.6) ** 2 : 0.4 * ((0.4 - along) / 0.4) ** 2;
  return { half: Math.max(0.03, beam * taper), z: stern + (bow - stern) * along, top: deck + sheer * rise, along };
}

export function gunwale(hull: Hull, side: number, inset = 0.06): Point[] {
  return Array.from({ length: STATIONS + 1 }, (_, i) => {
    const { half, z, top } = station(hull, i);
    return [side * Math.max(0.02, half - inset), top, z];
  });
}

export function hull(kit: StreetKit, shape: Hull, bands: readonly { to: number; paint: Shade }[], planks: Shade): void {
  const at = (i: number, level: number, side: number): Point => {
    const { half, z, top, along } = station(shape, i);
    const flare = 1 - (1 - level) * (0.12 + 0.4 * Math.max(0, along - 0.6));
    return [side * half * flare, shape.keel + (top - shape.keel) * level, z];
  };
  let from = 0;
  for (const { to, paint } of bands) {
    const quads: Quad[] = [];
    for (let i = 0; i < STATIONS; i++) {
      quads.push([at(i + 1, from, 1), at(i, from, 1), at(i, to, 1), at(i + 1, to, 1)]);
      quads.push([at(i, from, -1), at(i + 1, from, -1), at(i + 1, to, -1), at(i, to, -1)]);
    }
    quads.push([at(0, from, 1), at(0, from, -1), at(0, to, -1), at(0, to, 1)]);
    const skin = made(quads, ([, y, z]) => [z / 3, y / 3]);
    kit.shape(skin, 'solid', paint, [0, 0, 0], [1, 1, 1]);
    skin.dispose();
    from = to;
  }
  const lid = made(
    Array.from({ length: STATIONS }, (_, i): Quad => [at(i + 1, 1, -1), at(i + 1, 1, 1), at(i, 1, 1), at(i, 1, -1)]),
    ([x, , z]) => [x, z]
  );
  kit.shape(lid, 'trim', planks, [0, -0.05, 0], [1, 1, 1]);
  lid.dispose();
}

export function guardRail(kit: StreetKit, line: readonly Point[], high = 0.5): void {
  line.forEach(([x, y, z], i) => {
    if (kit.fine || i % 3 === 0) kit.rod('trim', RAIL, [x, y, z], [x, y + high, z], 0.02);
    const next = line[i + 1];
    if (!next) return;
    for (const up of kit.fine ? [high, high * 0.55] : [high])
      kit.rod('trim', RAIL, [x, y + up, z], [next[0], next[1] + up, next[2]], 0.018);
  });
}

interface Saloon {
  /** Middle of the foot of the front wall. */
  at: Point;
  size: readonly [width: number, height: number, length: number];
  paint: Shade;
  roof: Shade;
  windows: readonly [front: number, side: number];
  glass: readonly [sill: number, head: number];
  lamp: number;
}

const BAR = new THREE.Color(0x23262a);

export function saloon(kit: StreetKit, { at: [x, y, z], size, paint, roof, windows, glass, lamp }: Saloon): void {
  const [width, height, length] = size;
  const [sill, head] = glass;
  const face = (w: number, count: number) => {
    const gap = w / count;
    const holes = Array.from({ length: count }, (_, i): Hole => {
      return { x: (i + 0.5) * gap - w / 2, y: sill, w: gap * 0.74, h: head - sill };
    });
    const wall = (x0: number, y0: number, x1: number, y1: number) =>
      kit.sheet('trim', paint, [x0, y0, 0], [x1 - x0, 0, 0], [0, y1 - y0, 0]);
    pierced(w, height, kit.fine ? holes : [], wall);
    for (const hole of holes) {
      if (!kit.fine) {
        const tone = lamp > 0 ? lit(0xffc684, 0.95 * lamp) : 0x0e131a;
        kit.sheet('glow', tone, [hole.x - hole.w / 2, hole.y, 0.02], [hole.w, 0, 0], [0, hole.h, 0]);
        continue;
      }
      reveal(kit, hole, 0.07, paint);
      const outlook = {
        kind: 'home',
        room: [w, height, width * 0.9, sill],
        panes: [2, 1],
        light: lamp,
        drapes: 0.12,
        bars: { colour: BAR, width: 0.02 },
      } as const;
      kit.room(outlook, [hole.x, hole.y, -0.07], [hole.w, hole.h], kit.extra());
    }
  };
  kit.at(x, y, z, 0, () => face(width, windows[0]));
  kit.at(x, y, z - length, Math.PI, () => face(width, windows[0]));
  for (const side of [-1, 1])
    kit.at(x + (side * width) / 2, y, z - length / 2, (side * Math.PI) / 2, () => face(length, windows[1]));
  block(kit, 'solid', roof, [x, y + height, z - length / 2], [width + 0.36, 0.09, length + 0.44]);
  if (kit.fine) kit.box('trim', paint, [x, y + height + 0.09, z - length / 2], [width * 0.86, 0.05, length * 0.94]);
}

export function bulbs(kit: StreetKit, a: Point, b: Point, count: number, sag: number): void {
  const at = (share: number): Point => [
    a[0] + (b[0] - a[0]) * share,
    a[1] + (b[1] - a[1]) * share - sag * 4 * share * (1 - share),
    a[2] + (b[2] - a[2]) * share,
  ];
  for (let i = 0; i <= count; i++) {
    if (i > 0 && i < count) kit.bud('glow', WARM, at(i / count), 0.05, 0);
    if (i > 0 && kit.fine) kit.rod('trim', 0x23262a, at((i - 1) / count), at(i / count), 0.008);
  }
}
