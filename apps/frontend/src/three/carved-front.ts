import * as THREE from 'three';
import { beam, type Hole, ledge, pierced, reveal, type Skin, spandrels, TRIANGLE, within } from './front-shapes';
import { underRoof } from './ground-cover';
import { markLamp } from './lamp-light';
import { paintedParts } from './painted-parts';
import type { Outlook, RoomKind } from './room-glass';
import { markMaterial } from './street-decals';
import { ironMaterial } from './street-furniture';
import { type Layer, LIT_LAYERS, type Shade, type StreetKit, shade, wallUv } from './street-kit';
import { carvedWall, type WallRecipe } from './wall-relief';

type Rng = () => number;

export type Head = 'plain' | 'lintel' | 'keystone' | 'hood' | 'pediment';

export interface Opening {
  width: number;
  height: number;
  /** Above the floor of its storey. */
  sill: number;
  arched?: boolean;
  panes: readonly [across: number, up: number];
  head?: Head;
  kind?: RoomKind;
}

export interface Storey {
  height: number;
  columns: number;
  opening?: Opening;
  blind?: readonly number[];
  course?: boolean;
}

export interface CarvedFront {
  width: number;
  /** From the ground up. */
  storeys: readonly Storey[];
  wall: Shade;
  wallTop?: Shade;
  trim: Shade;
  frame: Shade;
  reveal?: number;
  /** Share of the rooms with a light on. */
  home: number;
  warmth?: number;
  drapes?: number;
  cornice?: 'plain' | 'dentils' | 'none';
  near?: boolean;
}

const RAIL = 0.055;
const BAR = 0.022;
const REBATE = 0.03;
const SIDES_SHOW = 13;

export function sash(
  kit: StreetKit,
  { x, y, w, h }: Hole,
  z: number,
  [across, up]: readonly [number, number],
  frame: Shade
): void {
  const [l, r, t] = [x - w / 2, x + w / 2, y + h];
  const middle = y + h / 2;
  const close = within(kit, SIDES_SHOW);
  const bar = (x0: number, y0: number, x1: number, y1: number) => {
    if (close) beam(kit, 'trim', frame, [x0, y0, x1, y1], z, 0.026);
    else kit.sheet('trim', frame, [x0, y0, z + 0.026], [x1 - x0, 0, 0], [0, y1 - y0, 0]);
  };
  beam(kit, 'trim', frame, [l, y, l + RAIL, t], z, 0.05);
  beam(kit, 'trim', frame, [r - RAIL, y, r, t], z, 0.05);
  beam(kit, 'trim', frame, [l, y, r, y + RAIL * 1.3], z, 0.06);
  beam(kit, 'trim', frame, [l, t - RAIL, r, t], z, 0.05);
  if (up % 2 === 0) beam(kit, 'trim', frame, [l, middle - 0.024, r, middle + 0.024], z, 0.06);
  for (let i = 1; i < across; i++) {
    const at = l + (w * i) / across;
    bar(at - BAR / 2, y, at + BAR / 2, t);
  }
  for (let i = 1; i < up; i++) {
    if (i * 2 === up) continue;
    const at = y + (h * i) / up;
    bar(l, at - BAR / 2, r, at + BAR / 2);
  }
}

export function glazed(
  kit: StreetKit,
  hole: Hole,
  outlook: Omit<Outlook, 'bars'>,
  { back, frame, near, luck }: { back: number; frame: Shade; near: boolean; luck: number }
): void {
  const bars = near ? undefined : { colour: shade(frame), width: BAR };
  if (near) sash(kit, hole, -back, outlook.panes, frame);
  kit.room({ ...outlook, bars }, [hole.x, hole.y, -back - (near ? 0 : -REBATE)], [hole.w, hole.h], luck);
}

export function windowHead(kit: StreetKit, { x, y, w, h, arched }: Hole, head: Head, trim: Shade): void {
  const top = y + h;
  if (arched || head === 'plain') {
    if (head === 'keystone') kit.box('trim', trim, [x, top - 0.02, 0.04], [0.2, 0.34, 0.12]);
    return;
  }
  ledge(kit, trim, [x, top, 0], [w + 0.24, 0.2, 0.07]);
  if (head === 'keystone') kit.box('trim', trim, [x, top - 0.03, 0.055], [0.2, 0.3, 0.11]);
  if (head !== 'hood' && head !== 'pediment') return;
  for (const side of [-1, 1]) kit.box('trim', trim, [x + side * (w / 2 + 0.03), top + 0.06, 0.08], [0.11, 0.26, 0.16]);
  ledge(kit, trim, [x, top + 0.3, 0], [w + 0.5, 0.1, 0.24]);
  if (head !== 'pediment') return;
  const [half, rise] = [w / 2 + 0.25, w * 0.24];
  kit.shape(TRIANGLE, 'trim', trim, [x, top + 0.4, 0.06], [half * 2, rise, 1]);
  const slope = Math.atan2(rise, half);
  for (const side of [-1, 1]) {
    kit.slab(
      'trim',
      trim,
      [x + (side * half) / 2, top + 0.43 + rise / 2, 0.12],
      [Math.hypot(half, rise) + 0.06, 0.09, 0.24],
      [0, 0, -side * slope]
    );
  }
}

/** Stands on y = 0 and looks along z. For the high tier only. */
export function carvedFront(kit: StreetKit, front: CarvedFront, rng: Rng): void {
  const { width, storeys, wall, wallTop = wall, trim, frame, home, near = true } = front;
  const back = front.reveal ?? 0.16;
  const total = storeys.reduce((sum, { height }) => sum + height, 0);
  const [low, high] = [shade(wall), shade(wallTop)];
  const tone = (y: number) => low.clone().lerp(high, Math.min(1, y / total));
  let base = 0;
  for (const { height, columns, opening, blind = [], course } of storeys) {
    const from = base;
    base += height;
    const skin: Skin = (x0, y0, x1, y1) =>
      kit.sheet(
        'wall',
        tone(from + y0),
        [x0, y0, 0],
        [x1 - x0, 0, 0],
        [0, y1 - y0, 0],
        tone(from + y1),
        wallUv(x0, from + y0, x1, from + y1)
      );
    kit.at(0, from, 0, 0, () => {
      if (course) ledge(kit, trim, [0, -0.09, 0], [width, 0.18, 0.1]);
      if (!opening) {
        skin(-width / 2, 0, width / 2, height);
        return;
      }
      const { width: w, height: h, sill, arched, panes, head = 'lintel', kind = 'home' } = opening;
      const gap = width / columns;
      const holes: Hole[] = [];
      for (let i = 0; i < columns; i++) {
        if (!blind.includes(i)) holes.push({ x: (i + 0.5) * gap - width / 2, y: sill, w, h, arched });
      }
      pierced(width, height, holes, skin);
      for (const hole of holes) {
        const lit = rng() < home;
        const luck = rng();
        spandrels(kit, hole, tone(from + sill + h));
        reveal(kit, hole, back, trim);
        glazed(
          kit,
          hole,
          {
            kind,
            room: [gap, height, kind === 'home' ? 3.6 : 6, sill],
            panes,
            light: lit ? 1 : 0,
            warmth: front.warmth,
            drapes: front.drapes ?? (kind === 'home' ? 1 : 0),
          },
          { back, frame, near, luck }
        );
        ledge(kit, trim, [hole.x, sill - 0.1, 0], [w + 0.2, 0.1, 0.12]);
        windowHead(kit, hole, head, trim);
      }
    });
  }
  if (front.cornice === 'none') return;
  ledge(kit, trim, [0, total - 0.62, 0], [width, 0.12, 0.08]);
  ledge(kit, trim, [0, total - 0.2, 0], [width, 0.12, 0.3]);
  ledge(kit, trim, [0, total - 0.08, 0], [width, 0.16, 0.42]);
  if (front.cornice !== 'dentils' || !near) return;
  const teeth = Math.round(width / 0.3);
  for (let i = 0; i < teeth; i++) {
    kit.tooth('trim', trim, [((i + 0.5) / teeth - 0.5) * width, total - 0.36, 0.08], [0.15, 0.16, 0.16]);
  }
}

export function raiseFronts(
  kit: StreetKit,
  { recipe, shine }: { recipe: WallRecipe; shine: number },
  group: THREE.Group
): THREE.Mesh[] {
  const finish = (layer: Layer): THREE.Material => {
    if (layer === 'wall') return carvedWall(recipe);
    if (layer === 'iron') return ironMaterial();
    if (layer === 'mark') return markMaterial();
    if (LIT_LAYERS.has(layer)) return new THREE.MeshBasicMaterial({ vertexColors: true });
    const parts = paintedParts(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78 }));
    return layer === 'ware' ? underRoof(parts) : parts;
  };
  const meshes = [...kit.layers].map(([layer, batch]) => {
    const mesh = new THREE.Mesh(batch.geometry(), finish(layer));
    mesh.castShadow = layer === 'wall' || layer === 'solid';
    mesh.receiveShadow = !LIT_LAYERS.has(layer);
    return mesh;
  });
  const raised = [...meshes, ...kit.glazing.meshes(shine)];
  for (const mesh of raised) (mesh.material as THREE.Material).userData.surface = 'none';
  group.add(...raised);
  for (const { position, ...spec } of kit.lamps) markLamp(group, spec, position);
  return raised;
}
