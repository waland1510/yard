import * as THREE from 'three';
import { BEFORE_THE_STREET, markRestless } from './mesh-flags';
import type { Outlook } from './room-outlook';
import { roomGlass } from './room-painting';
import type { Lamp } from './window-kit';
import { type RoomLight, type RoomUniforms, windowMaterial } from './window-light';
import { type Opening, windowPlan } from './window-plan';
import { windowPrints } from './window-prints';
import { roomSteps } from './window-room';
import { peopleSteps } from './window-stage';

const COMES_NEAR = 10;
const GOES_AWAY = 13;
const MOST_SHOWN = 8;
const MOST_KEPT = 14;
const FADES_MS = 450;
const SLICE_MS = 2.5;
const REST_MS = 8;
const [OVER_EYE, UNDER_EYE] = [1.2, 3.5];
const NEVER = Number.POSITIVE_INFINITY;

type Steps<T> = Generator<undefined, T>;

export interface Pane {
  painted: THREE.BufferGeometry;
  corner: number;
  frame: THREE.Matrix4;
  size: readonly [width: number, height: number];
  outlook: Outlook;
  luck: number;
}

interface Built {
  group: THREE.Group;
  inside: readonly THREE.Mesh[];
  lid: THREE.Mesh;
  fade: { value: number };
  uniforms: RoomUniforms;
  lamps: readonly Lamp[];
}

export function fitsRoom({ kind, room, guest }: Outlook, [w, h]: readonly [number, number]): boolean {
  if (kind === 'shop' && guest !== 'drinkers' && guest !== 'coffee') return false;
  const [across, up, depth, sill] = room;
  return across >= 1.5 && up >= 2.2 && depth >= 2.4 && sill <= 1.6 && w * h >= 0.8;
}

const openingOf = ({ size: [w, h], outlook: { bay } }: Pane): Opening => ({
  x: bay?.x ?? 0,
  back: bay?.back ?? 0,
  yaw: bay?.yaw ?? 0,
  w,
  h,
});

function roomFrame(pane: Pane): THREE.Matrix4 {
  const { x, back, yaw } = openingOf(pane);
  const [across, , , sill] = pane.outlook.room;
  const inside = new THREE.Matrix4().makeRotationY(yaw).setPosition(across / 2 + x, sill, -back);
  return pane.frame.clone().multiply(inside.invert());
}

function cutOut(panes: readonly Pane[]): THREE.BufferGeometry {
  const glass = new THREE.BufferGeometry();
  for (const [name, { itemSize }] of Object.entries(panes[0].painted.attributes)) {
    const corners = panes.flatMap(({ painted, corner }) => [
      ...painted.getAttribute(name).array.slice(corner * itemSize, (corner + 4) * itemSize),
    ]);
    glass.setAttribute(name, new THREE.Float32BufferAttribute(corners, itemSize));
  }
  glass.setIndex(panes.flatMap((_, i) => [0, 1, 2, 0, 2, 3].map((corner) => i * 4 + corner)));
  return glass;
}

function flicker(lamps: readonly Lamp[], hues: readonly THREE.Color[], t: number) {
  lamps.slice(0, hues.length).forEach(({ hue: [r, g, b], flicker: how }, i) => {
    if (!how) return;
    const strength =
      how === 'fire'
        ? 0.84 + 0.1 * Math.sin(t * 11.3) + 0.08 * Math.sin(t * 7.1 + 2) + 0.05 * Math.sin(t * 23.7)
        : 0.82 + 0.15 * Math.sin(t * 2.3) + 0.12 * Math.sin(t * 5.9 + 1) * Math.sin(t * 0.7);
    hues[i].setRGB(r * strength, g * strength, b * strength);
  });
}

class Room {
  away = NEVER;
  built?: Built;
  private phase: 'painted' | 'real' | 'leaving' = 'painted';
  private readonly views: readonly THREE.Matrix4[];
  private readonly seen = new THREE.Vector3();

  constructor(
    private readonly panes: readonly Pane[],
    private readonly shine: number
  ) {
    this.views = panes.map(({ frame }) => frame.clone().invert());
  }

  get shown() {
    return this.phase !== 'painted';
  }

  sills(): THREE.Vector3[] {
    return this.panes.map(({ frame }) => new THREE.Vector3().setFromMatrixPosition(frame));
  }

  measure(eye: THREE.Vector3) {
    this.away = NEVER;
    this.panes.forEach(({ size: [w] }, i) => {
      const { x, y, z } = this.seen.copy(eye).applyMatrix4(this.views[i]);
      if (z < 0.08 || y < -OVER_EYE || y > UNDER_EYE) return;
      this.away = Math.min(this.away, Math.hypot(Math.max(0, Math.abs(x) - w / 2), z));
    });
  }

  glass(fade: Built['fade']): THREE.Mesh {
    const glass = new THREE.Mesh(cutOut(this.panes), roomGlass(this.panes[0].outlook.kind, this.shine, fade));
    glass.receiveShadow = true;
    glass.renderOrder = -1;
    return glass;
  }

  *build(lidded: THREE.Material): Steps<Built> {
    const [first] = this.panes;
    const plan = windowPlan(first.outlook, this.panes.map(openingOf), first.luck);
    const { geometry, light, folk } = yield* roomSteps(plan, this.shine);
    yield;
    const people = folk.length > 0 ? [yield* peopleSteps(folk)] : [];
    yield;
    const { material, uniforms } = windowMaterial(light, windowPrints());
    const inside = [geometry, ...people].map((part) => new THREE.Mesh(part, material));
    const furnished = new THREE.Group().add(...inside);
    furnished.applyMatrix4(roomFrame(first));
    for (const part of inside) part.receiveShadow = true;
    const fade = { value: 1 };
    const glass = this.glass(fade);
    const lid = new THREE.Mesh(glass.geometry, lidded);
    const group = new THREE.Group().add(furnished, lid, glass);
    group.visible = false;
    this.built = { group, inside, lid, fade, uniforms, lamps: light.lamps };
    return this.built;
  }

  draw(stays: boolean, passed: number, order: number, t: number) {
    const { built } = this;
    if (!built || (this.phase !== 'real' && !this.turn(built, stays))) return;
    const { fade, uniforms, lamps, inside, lid } = built;
    fade.value = THREE.MathUtils.clamp(fade.value + (stays ? -passed : passed), 0, 1);
    if (!stays && (fade.value === 1 || this.away === NEVER)) {
      this.phase = 'leaving';
      this.paint(true);
    }
    for (const part of inside) part.renderOrder = order;
    lid.renderOrder = order + 1;
    uniforms.roomTime.value = t;
    flicker(lamps, uniforms.roomLampHue.value, t);
  }

  discard() {
    const { built } = this;
    if (!built) return;
    if (this.phase === 'real') this.paint(true);
    this.phase = 'painted';
    this.built = undefined;
    built.group.removeFromParent();
    built.group.traverse((part) => {
      if (!(part instanceof THREE.Mesh)) return;
      part.geometry.dispose();
      if (part !== built.lid) part.material.dispose();
    });
  }

  /** A changed sheet reaches the card one picture late: for one picture, both must be there. */
  private turn({ group, fade }: Built, stays: boolean): boolean {
    if (stays) {
      if (this.phase === 'painted') fade.value = 1;
      this.phase = 'real';
      this.paint(false);
    } else this.phase = 'painted';
    group.visible = stays;
    return stays;
  }

  /** The shader in room-painting.ts leaves out panes with a light below 0. */
  private paint(there: boolean) {
    for (const { painted, corner, outlook } of this.panes) {
      const mood = painted.getAttribute('roomMood') as THREE.BufferAttribute;
      for (let i = corner; i < corner + 4; i++) mood.setX(i, there ? outlook.light : -1 - outlook.light);
      mood.addUpdateRange(corner * mood.itemSize, 4 * mood.itemSize);
      mood.needsUpdate = true;
    }
  }
}

const EMPTY: RoomLight = {
  box: [1, 1, 1],
  hole: [0, 0, 1, 1],
  windows: [],
  gloom: [0, 0, 0],
  lit: false,
  lamps: [],
  blocks: [],
  paper: 0,
  strength: 0,
};

/** Shared by all keepers of a street: in one picture, their work would add up. */
const crew = { restsUntil: 0 };

export class WindowKeeper extends THREE.LOD {
  private rooms: readonly Room[];
  private readonly sample: THREE.Mesh<THREE.BufferGeometry, THREE.Material[]>;
  /** Writes only depth, over each window: without it, walls of the house show in the rooms. */
  private readonly lidded = new THREE.MeshBasicMaterial({ colorWrite: false, fog: false });
  private readonly eye = new THREE.Vector3();
  private readonly inwards = new THREE.Matrix4();
  private work?: { room: Room; steps: Steps<Built> };
  private drawnAt = 0;

  constructor(panes: readonly Pane[], shine: number) {
    super();
    this.name = 'window-rooms';
    markRestless(this);
    const shared = new Map<object, Pane[]>();
    for (const pane of panes) {
      const room = pane.outlook.bay?.room ?? pane;
      shared.set(room, [...(shared.get(room) ?? []), pane]);
    }
    this.rooms = [...shared.values()].map((own) => new Room(own, shine));
    this.sample = this.sampled(this.rooms[0]);
    this.add(this.sample);
    for (const painted of new Set(panes.map((pane) => pane.painted)))
      painted.addEventListener('dispose', () => this.dispose());
  }

  /** The renderer calls this for every picture, which it does for an LOD only. */
  override update(camera: THREE.Camera) {
    const now = performance.now();
    const passed = Math.min(100, now - this.drawnAt) / FADES_MS;
    this.drawnAt = now;
    this.sample.visible = false;
    this.measure(camera);
    const near = [...this.rooms].sort((a, b) => a.away - b.away);
    const wanted: Room[] = [];
    let order = BEFORE_THE_STREET.rooms;
    for (const room of near) {
      const stays = wanted.length < MOST_SHOWN && room.away < (room.shown ? GOES_AWAY : COMES_NEAR);
      if (stays) wanted.push(room);
      else if (!room.shown) continue;
      room.draw(stays, passed, order, now / 1000);
      order += 2;
    }
    this.furnish(wanted, now);
  }

  /** Must be called for windows that go or move, or their rooms stay in the air. */
  forget(gone: (sill: THREE.Vector3) => boolean) {
    this.rooms = this.rooms.filter((room) => !room.sills().some(gone));
  }

  dispose() {
    this.work = undefined;
    for (const room of this.rooms) room.discard();
    this.sample.geometry.dispose();
    for (const material of this.sample.material) material.dispose();
    this.clear();
  }

  private measure(camera: THREE.Camera) {
    this.eye.setFromMatrixPosition(camera.matrixWorld);
    const under = this.eye.y <= 0;
    this.eye.applyMatrix4(this.inwards.copy(this.matrixWorld).invert());
    for (const room of this.rooms) {
      if (under) room.away = NEVER;
      else room.measure(this.eye);
    }
  }

  private furnish(wanted: readonly Room[], now: number) {
    if (now < crew.restsUntil) return;
    if (!this.work) {
      const room = wanted.find(({ built }) => !built);
      if (!room || !this.makePlace()) return;
      this.work = { room, steps: room.build(this.lidded) };
    }
    const until = performance.now() + SLICE_MS;
    while (this.work && performance.now() < until) {
      const { done, value } = this.work.steps.next();
      if (!done) continue;
      this.add(value.group);
      value.group.updateWorldMatrix(true, true);
      this.work = undefined;
    }
    crew.restsUntil = performance.now() + REST_MS;
  }

  private makePlace(): boolean {
    const kept = this.rooms.filter(({ built }) => built);
    if (kept.length < MOST_KEPT) return true;
    const [farthest] = kept.filter(({ shown }) => !shown).sort((a, b) => b.away - a.away);
    farthest?.discard();
    return farthest !== undefined;
  }

  /** One of everything, or each is only compiled when somebody first walks up to a window. */
  private sampled(room: Room) {
    const { geometry, material } = room.glass({ value: 1 });
    const { count } = geometry.attributes.position;
    for (const name of ['color', 'stuff'])
      geometry.setAttribute(name, new THREE.Float32BufferAttribute(new Float32Array(count * 3), 3));
    const materials = [windowMaterial(EMPTY, windowPrints()).material, this.lidded, material].flat();
    materials.forEach((_, i) => {
      geometry.addGroup(0, Number.POSITIVE_INFINITY, i);
    });
    const sample = new THREE.Mesh(geometry, materials);
    sample.receiveShadow = true;
    return sample;
  }
}
