import * as THREE from 'three';
import { clearPanes } from './clear-glass';
import { CloseUp } from './close-up';
import { cutOut } from './cut-out';
import { furnished } from './interior';
import { type DoorSide, doorEdge, doorGate, doorLeaf, flank, taxiDoors } from './room-taxi';
import { paneOf, TAXI_BODY, TAXI_CABIN, TAXI_DOOR, TAXI_WAIST } from './taxi-plan';
import { CoachKit } from './vehicle-coach';
import type { Entrance } from './vehicle-kit';
import { type Outline, rectangle, rounded } from './vehicle-shell';
import { type CabinPlan, cabinGlass, Glazier } from './vehicle-windows';

const SWING = THREE.MathUtils.degToRad(68);
const EYE = { street: 1.62, door: 1.38, seat: 1.34 };
const SEAT = { x: 0.34, z: -1.27 };
const FLANK = 0.7;
const LEFT_BEHIND = 3;
const SHUTS_IN = 0.45;

interface Cab {
  group: THREE.Group;
  cabin: CabinPlan;
  glass: THREE.Material;
  paint: THREE.Material;
  spot: readonly [u: number, v: number];
  parts: THREE.Material;
  fine: boolean;
}

export interface TaxiDoors {
  entrance: Pick<Entrance, 'way' | 'inside' | 'open'>;
  doors: (open: number) => void;
  /** Emptied and refilled in place as a door moves: never clone `gates` or `leaves`. */
  gates: readonly THREE.Box3[];
  leaves: readonly THREE.Box3[];
  painted: THREE.Group;
  roll: (metres: number) => void;
}

class Latch extends THREE.LOD {
  private seen = 0;
  private readonly eye = new THREE.Vector3();
  private readonly spot = new THREE.Vector3();

  constructor(
    private readonly opening: () => number,
    private readonly swing: (open: number) => void
  ) {
    super();
  }

  /** The renderer calls this for every picture, which it does for an LOD only. */
  override update(camera: THREE.Camera) {
    const now = performance.now() / 1000;
    const passed = Math.min(0.05, now - this.seen);
    this.seen = now;
    if (this.opening() === 0) return;
    this.eye.setFromMatrixPosition(camera.matrixWorld);
    this.spot.setFromMatrixPosition(this.matrixWorld);
    if (Math.hypot(this.eye.x - this.spot.x, this.eye.z - this.spot.z) > LEFT_BEHIND)
      this.swing(Math.max(0, this.opening() - passed / SHUTS_IN));
  }
}

const sideOf = ({ x }: THREE.Vector3): DoorSide => (x < 0 ? -1 : 1);
const PAVEMENT: DoorSide = 1;

export function hangDoors(cab: Cab): TaxiDoors {
  const doors = new THREE.Group();
  doors.name = 'taxi-door';
  cab.group.add(doors);
  const painted = new THREE.Group();
  const hung = { 1: hang(cab, 1, painted), [-1]: hang(cab, -1, painted) };
  const both = [hung[1], hung[-1]];
  for (const { leaf, opening, swing } of both) {
    const latch = new Latch(opening, swing);
    latch.position.copy(leaf.position);
    doors.add(leaf, latch);
  }
  let last = 1;
  return {
    entrance: {
      way: (from) => {
        const side = sideOf(from);
        const corner =
          Math.abs(from.z) > 2.4 ? [new THREE.Vector3(side * 1.7, EYE.street, Math.sign(from.z) * 2.5)] : [];
        return [...corner, new THREE.Vector3(side * 1.8, EYE.street, -1.2)];
      },
      inside: (from) => {
        const side = sideOf(from);
        return [
          new THREE.Vector3(side * 0.95, EYE.door, -0.62),
          new THREE.Vector3(side * 0.5, EYE.door, -0.72),
          new THREE.Vector3(side * SEAT.x, EYE.seat, SEAT.z),
        ];
      },
      open(from) {
        const { swing, opening } = hung[sideOf(from)];
        const already = opening();
        return (t) => swing(already + (1 - already) * t);
      },
    },
    doors(open) {
      const opens = open > last;
      last = open;
      if (opens) hung[PAVEMENT].swing(Math.max(open, hung[PAVEMENT].opening()));
      else for (const { swing, opening } of both) if (opening() > open) swing(open);
    },
    gates: both.map(({ gate }) => gate),
    leaves: both.flatMap(({ solid }) => solid),
    painted,
    roll: (metres) => {
      for (const { roll } of both) roll(metres);
    },
  };
}

function hang(cab: Cab, side: DoorSide, painted: THREE.Group) {
  const { roll, inside } = furnished(taxiDoors[side], cab.fine);
  const hinge = new THREE.Vector3(TAXI_BODY.at(flank(side), TAXI_DOOR.front, 0.7).x, 0, TAXI_DOOR.front);
  const leaf = new THREE.Group();
  leaf.position.copy(hinge);
  const inPlace = new THREE.Group();
  inPlace.position.copy(hinge).negate();
  const pane = () => [clearPanes([TAXI_CABIN.patch(flank(side), paneOf('door'), 0.004)])];
  inPlace.add(inside, new CloseUp(taxiDoors[side].reach, pane));
  leaf.add(inPlace);
  const gate = doorGate(side);
  const solid = doorLeaf(side, SWING).map((box) => box.makeEmpty());
  const swinging = [leaf];
  let panes: THREE.Object3D[] | null = null;
  let opened = 0;
  return {
    leaf,
    gate,
    solid,
    roll,
    opening: () => opened,
    swing(open: number) {
      panes ??= sawnOut(cab, side, inPlace, painted);
      if (swinging.length === 1 && leaf.rotation.y === 0) swinging.push(...outlined(cab.group, side, hinge));
      opened = open;
      for (const part of swinging) part.rotation.y = -side * SWING * open;
      for (const pane of panes) pane.visible = open === 0;
      if (open > 0.5) gate.makeEmpty();
      else gate.copy(doorGate(side));
      for (const [i, box] of doorLeaf(side, SWING).entries()) solid[i].copy(open > 0.5 ? box : box.makeEmpty());
    },
  };
}

/** The outline only exists after the first glance at the cab, and must open with the door. */
function outlined(group: THREE.Group, side: DoorSide, hinge: THREE.Vector3): THREE.Group[] {
  return group.children.flatMap((part) => {
    if (!(part instanceof THREE.Mesh) || part.name !== 'vehicle-focus') return [];
    const cut = cutOut(part.geometry, outlineOf(side, TAXI_DOOR), { axis: 'x', side, beyond: FLANK });
    if (!cut) return [];
    part.geometry.dispose();
    part.geometry = cut.rest;
    const leaf = new THREE.Group();
    leaf.position.copy(hinge);
    leaf.add(new THREE.Mesh(cut.piece.translate(-hinge.x, 0, -hinge.z), part.material));
    part.add(leaf);
    return [leaf];
  });
}

const outlineOf = (side: DoorSide, { front, rear, foot, low, bend, high }: typeof TAXI_DOOR): Outline => {
  const over = (z: number) => TAXI_CABIN.at(flank(side), z, high);
  return [
    [foot, low],
    [front, low],
    [front, TAXI_WAIST],
    [over(front).z, over(front).y],
    [over(rear).z, over(rear).y],
    [rear, bend],
  ];
};

function sawnOut(
  { group, cabin, glass, paint, spot, parts, fine }: Cab,
  side: DoorSide,
  leaf: THREE.Group,
  painted: THREE.Group
): THREE.Object3D[] {
  const face = flank(side);
  const outline = outlineOf(side, TAXI_DOOR);
  const panes: THREE.Object3D[] = [];
  for (const part of [...group.children]) {
    if (!(part instanceof THREE.Mesh) || !(part.material instanceof THREE.MeshStandardMaterial)) continue;
    const cut = cutOut(part.geometry, outline, { axis: 'x', side, beyond: FLANK });
    if (!cut) continue;
    part.geometry.dispose();
    part.geometry = cut.rest;
    const piece = new THREE.Mesh(cut.piece, part.material);
    piece.castShadow = part.castShadow;
    piece.receiveShadow = part.receiveShadow;
    if (part.material === glass) panes.push(piece);
    leaf.add(piece);
  }

  const frame = new CoachKit(fine);
  const { front, rear, low, high } = TAXI_DOOR;
  frame.add('paint', dabbed(facingOut(doorEdge(side)), spot));
  frame.box('leather', [0.01, 0.62, 0.94], [side * 0.828, 0.7, (front + rear) / 2]);
  frame.trim(
    'gloss',
    TAXI_CABIN.bead(
      face,
      [
        [front - 0.02, TAXI_WAIST],
        [front - 0.02, high - 0.02],
        [rear + 0.03, high - 0.02],
        [rear + 0.03, TAXI_WAIST],
      ],
      0.017,
      { sides: 5, lift: -0.02 }
    )
  );
  const made = frame.finish();
  if (made.parts) leaf.add(new THREE.Mesh(made.parts, parts));
  if (made.paint) leaf.add(new THREE.Mesh(made.paint, paint));

  const view = new CoachKit(fine);
  const glazier = new Glazier(view, { ...cabin, lit: true });
  const seen = (from: number, to: number) => rounded(rectangle(rear, from, front, to), 0.02, 1, 0.2);
  glazier.sheet(TAXI_BODY.patch(face, seen(low, TAXI_WAIST + 0.02), -0.02, 4), true);
  glazier.sheet(TAXI_CABIN.patch(face, seen(TAXI_WAIST - 0.02, high), -0.02, 4), true);
  const sheet = view.finish().glass;
  if (sheet) painted.add(new THREE.Mesh(sheet, cabinGlass({ ...cabin, lit: true }, fine, false)));
  return panes;
}

function facingOut(rim: THREE.BufferGeometry): THREE.BufferGeometry {
  const { index, attributes } = rim;
  const { position, normal } = attributes;
  rim.computeBoundingBox();
  const middle = rim.boundingBox?.getCenter(new THREE.Vector3()) ?? new THREE.Vector3();
  const out = new THREE.Vector3().fromBufferAttribute(position, 0).sub(middle);
  if (!index || out.dot(new THREE.Vector3().fromBufferAttribute(normal, 0)) > 0) return rim;
  for (let i = 0; i < index.count; i += 3) {
    const first = index.getX(i);
    index.setX(i, index.getX(i + 1));
    index.setX(i + 1, first);
  }
  for (let i = 0; i < normal.count; i++) normal.setXYZ(i, -normal.getX(i), -normal.getY(i), -normal.getZ(i));
  return rim;
}

function dabbed(geometry: THREE.BufferGeometry, spot: readonly [number, number]): THREE.BufferGeometry {
  const { uv } = geometry.attributes;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, ...spot);
  return geometry;
}
