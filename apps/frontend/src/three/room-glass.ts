import * as THREE from 'three';
import type { Outlook } from './room-outlook';
import { roomGlass } from './room-painting';
import type { RoomKind } from './room-picture';
import { STOCKS } from './stock-art';
import { fitsRoom, type Pane, WindowKeeper } from './window-keeper';
import { visitorOf } from './window-plan';

export type { Outlook } from './room-outlook';
export type { RoomKind } from './room-picture';

type Spot = readonly [number, number, number];

const CORNERS = [
  [0, 0],
  [1, 0],
  [1, 1],
  [0, 1],
] as const;

class Sheet {
  private readonly at: number[] = [];
  private readonly facing: number[] = [];
  private readonly uv: number[] = [];
  private readonly size: number[] = [];
  private readonly sash: number[] = [];
  private readonly frame: number[] = [];
  private readonly mood: number[] = [];
  private readonly place: number[] = [];
  private readonly index: number[] = [];

  add(at: THREE.Matrix4, [x, y, z]: Spot, [w, h]: readonly [number, number], outlook: Outlook, luck: number): number {
    const { room, panes, light, warmth, drapes, bars, stock = 'sundries', bay } = outlook;
    const base = this.at.length / 3;
    const number = Math.floor(luck * 4096) + (warmth === undefined ? 0 : 0.25 + warmth / 2);
    const visitor = visitorOf(outlook, w, luck);
    const inside = (visitor ? visitor.pose + 1 : 0) + 64 * STOCKS.indexOf(stock);
    const facing = new THREE.Vector3(0, 0, 1).transformDirection(at);
    const spot = new THREE.Vector3();
    for (const [s, t] of CORNERS) {
      spot.set(x + (s - 0.5) * w, y + t * h, z).applyMatrix4(at);
      this.at.push(spot.x, spot.y, spot.z);
      this.facing.push(facing.x, facing.y, facing.z);
      this.uv.push(room[0] / 2 + (s - 0.5) * w, room[3] + t * h);
      this.size.push(...room);
      this.sash.push(w, h, ...panes);
      this.frame.push(bars?.colour.r ?? 0, bars?.colour.g ?? 0, bars?.colour.b ?? 0, bars?.width ?? 0);
      this.mood.push(light, drapes, number, inside);
      this.place.push(bay?.x ?? 0, bay?.back ?? 0, bay?.yaw ?? 0, visitor?.x ?? 0);
    }
    this.index.push(base, base + 1, base + 2, base, base + 2, base + 3);
    return base;
  }

  geometry(): THREE.BufferGeometry {
    const geometry = new THREE.BufferGeometry();
    const give = (name: string, values: number[], each: number) =>
      geometry.setAttribute(name, new THREE.Float32BufferAttribute(values, each));
    give('position', this.at, 3);
    give('normal', this.facing, 3);
    give('uv', this.uv, 2);
    give('roomSize', this.size, 4);
    give('roomSash', this.sash, 4);
    give('roomFrame', this.frame, 4);
    give('roomMood', this.mood, 4);
    give('roomPlace', this.place, 4);
    geometry.setIndex(this.index);
    return geometry;
  }
}

/** High tier only: the shader traces the room behind every pixel of glass. */
export class Glazing {
  private readonly sheets = new Map<RoomKind, Sheet>();
  private readonly within: Omit<Pane, 'painted'>[] = [];

  /** `at` is the middle of the sill. `luck`, 0 to 1, settles what the room looks like. */
  pane(place: THREE.Matrix4, outlook: Outlook, at: Spot, size: readonly [number, number], luck: number): void {
    let sheet = this.sheets.get(outlook.kind);
    if (!sheet) {
      sheet = new Sheet();
      this.sheets.set(outlook.kind, sheet);
    }
    const corner = sheet.add(place, at, size, outlook, luck);
    if (!fitsRoom(outlook, size)) return;
    const frame = place.clone().multiply(new THREE.Matrix4().makeTranslation(...at));
    this.within.push({ corner, frame, size, outlook, luck });
  }

  meshes(shine: number): THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>[] {
    const meshes = new Map(
      [...this.sheets].map(([kind, sheet]) => {
        const mesh = new THREE.Mesh(sheet.geometry(), roomGlass(kind, shine));
        mesh.name = `rooms-${kind}`;
        mesh.receiveShadow = true;
        return [kind, mesh];
      })
    );
    const panes = this.within.flatMap((pane) => {
      const painted = meshes.get(pane.outlook.kind)?.geometry;
      return painted ? [{ ...pane, painted }] : [];
    });
    const [first] = meshes.values();
    if (first && panes.length > 0) first.add(new WindowKeeper(panes, shine));
    return [...meshes.values()];
  }
}
