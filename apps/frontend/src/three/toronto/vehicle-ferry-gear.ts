import * as THREE from 'three';
import { CloseUp } from '../close-up';
import { markRestless } from '../mesh-flags';
import { mount, type ShowKit, type ShowPaints, showpiece } from '../panem-vehicles';
import { seated } from '../still-figure';
import type { Point } from '../street-kit';
import { nightLit } from '../vehicle-kit';
import { figure, LOCALS, upright } from './room-company';
import { BOW_LOCKER, CAPSTAN, LOOKOUT, OUTSIDE, STERN_LOCKER, VIEWER } from './room-ferry';
import { type FerryPrint, ferryPrints } from './room-ferry-prints';
import {
  BELL,
  BULWARK,
  CUPOLA,
  DECK,
  GAP,
  HOUSE,
  hullAt,
  LANDING,
  type Span,
  STAIR,
  sheer,
  UPPER,
} from './vehicle-ferry-plan';

const NOTICED = 15;
const GREEN = 0x1f5b45;
const WHITE = 0xf6f3ea;
const VARNISH = 0xa9713d;
const IRON = 0x2a2d30;
const BRASS = 0xc79a4b;
const HEMP = 0xb79f72;
const RED = 0xb3202a;

const middle = ([from, to]: Span) => (from + to) / 2;
const long = ([from, to]: Span) => to - from;

function locker(kit: ShowKit, { x, z, high }: { x: Span; z: Span; high: number }) {
  const [at, y, deep]: Point = [middle(x), DECK, middle(z)];
  kit.box(
    'satin',
    WHITE,
    [long(x) - 0.03, high - 0.03, long(z) - 0.04],
    [at, y + (high - 0.03) / 2, deep],
    undefined,
    0.012
  );
  const slats = 4;
  const wide = long(z) / slats;
  for (let i = 0; i < slats; i++)
    kit.box(
      'satin',
      i % 2 ? VARNISH : 0x9d6836,
      [long(x), 0.028, wide - 0.012],
      [at, y + high - 0.012, z[0] + (i + 0.5) * wide],
      undefined,
      0
    );
}

function coil(kit: ShowKit, [x, y, z]: Point, rounds: number, wide = 0.2) {
  for (let i = 0; i < rounds; i++)
    kit.hoop(
      'satin',
      i % 2 ? HEMP : 0xa58d60,
      wide - (i % 2) * 0.018 - i * 0.004,
      0.021,
      [x, y + 0.02 + i * 0.036, z],
      [Math.PI / 2, 0, i]
    );
}

function capstan(kit: ShowKit) {
  const { z, high } = CAPSTAN;
  const drum = (radius: number, end: number, tall: number, y: number, colour: number) =>
    kit.put('satin', colour, new THREE.CylinderGeometry(end, radius, tall, 16), [0, DECK + y, z]);
  drum(0.15, 0.15, 0.04, 0.02, IRON);
  drum(0.1, 0.075, 0.24, 0.16, GREEN);
  drum(0.115, 0.125, 0.09, 0.33, GREEN);
  kit.put('metal', BRASS, new THREE.CylinderGeometry(0.09, 0.1, 0.02, 16), [0, DECK + high - 0.03, z]);
  for (let i = 0; i < 3; i++)
    kit.hoop('satin', HEMP, 0.096 - i * 0.004, 0.017, [0, DECK + 0.1 + i * 0.032, z], [Math.PI / 2, 0, 0]);
}

function bell(kit: ShowKit) {
  const [x, y, z] = BELL;
  kit.rod('metal', BRASS, [x, y + 0.13, HOUSE.end], [x, y + 0.13, z + 0.02], 0.012);
  kit.box('metal', BRASS, [0.08, 0.12, 0.012], [x, y + 0.12, HOUSE.end + 0.006], undefined, 0);
  const profile = [
    [0.012, 0.11],
    [0.045, 0.1],
    [0.055, 0.04],
    [0.066, 0],
    [0.088, -0.03],
  ].map(([r, up]) => new THREE.Vector2(r, up));
  kit.put('metal', 0xd7aa55, new THREE.LatheGeometry(profile, 16), [x, y, z]);
  kit.rod('satin', HEMP, [x, y - 0.02, z], [x, y - 0.24, z], 0.011);
  kit.ball('satin', HEMP, [x, y - 0.25, z], 0.022);
}

function lamps(kit: ShowKit) {
  const spots: readonly Point[] = [
    [0.51, 2.2, -HOUSE.end - 0.03],
    [-0.28, 2.26, HOUSE.end + 0.03],
  ];
  for (const [x, y, z] of spots) {
    const out = Math.sign(z);
    kit.put('metal', BRASS, new THREE.CylinderGeometry(0.062, 0.062, 0.024, 14).rotateX(Math.PI / 2), [x, y, z]);
    kit.put('glow', 0xfff0d0, new THREE.SphereGeometry(0.046, 12, 7), [x, y, z + out * 0.024], [0, 0, 0], [1, 1, 0.8]);
    for (const turn of [0, Math.PI / 2])
      kit.put(
        'metal',
        BRASS,
        new THREE.TorusGeometry(0.056, 0.0045, 4, 12, Math.PI).rotateY(Math.PI / 2),
        [x, y, z],
        [out > 0 ? Math.PI / 2 : -Math.PI / 2, 0, turn]
      );
  }
}

function shovel(kit: ShowKit) {
  const [x, z] = [STAIR.x[1] + 0.07, -HOUSE.end - 0.1];
  kit.rod('satin', VARNISH, [x, DECK + 0.3, z - 0.09], [x + 0.03, DECK + 1.3, z + 0.02], 0.016);
  kit.rod('satin', IRON, [x - 0.045, DECK + 1.31, z + 0.022], [x + 0.105, DECK + 1.31, z + 0.022], 0.016);
  kit.box('satin', RED, [0.3, 0.34, 0.02], [x - 0.005, DECK + 0.18, z - 0.105], [-0.12, 0, 0.03], 0.008);
}

function bucket(kit: ShowKit) {
  const [x, y, z]: Point = [-0.83, DECK, -2.98];
  kit.put('satin', RED, new THREE.CylinderGeometry(0.115, 0.085, 0.22, 16, 1, true), [x, y + 0.115, z]);
  kit.put('satin', 0xcdb98c, new THREE.CircleGeometry(0.105, 16).rotateX(-Math.PI / 2), [x, y + 0.19, z]);
  kit.put('metal', 0xb9bec0, new THREE.TorusGeometry(0.114, 0.006, 4, 12, Math.PI), [x, y + 0.22, z], [-0.7, 0.5, 0]);
}

function viewer(kit: ShowKit) {
  const { x, z } = VIEWER;
  const y = UPPER.y;
  kit.put('satin', IRON, new THREE.CylinderGeometry(0.1, 0.13, 0.05, 14), [x, y + 0.025, z]);
  kit.rod('satin', 0x4d5a60, [x, y + 0.04, z], [x, y + 1.08, z], 0.045, 0.036);
  kit.box('metal', 0xb9bec0, [0.2, 0.15, 0.2], [x, y + 1.2, z], [-0.06, 0, 0], 0.05);
  for (const side of [-1, 1]) {
    kit.put(
      'metal',
      0xb9bec0,
      new THREE.CylinderGeometry(0.048, 0.042, 0.2, 14).rotateX(Math.PI / 2),
      [x + side * 0.052, y + 1.24, z + 0.1],
      [-0.06, 0, 0]
    );
    kit.put(
      'satin',
      0x15181b,
      new THREE.CircleGeometry(0.04, 14),
      [x + side * 0.052, y + 1.246, z + 0.2006],
      [-0.06, 0, 0]
    );
    kit.put(
      'satin',
      0x15181b,
      new THREE.CylinderGeometry(0.026, 0.032, 0.07, 12).rotateX(Math.PI / 2),
      [x + side * 0.036, y + 1.235, z - 0.12],
      [-0.06, 0, 0]
    );
  }
  kit.box('metal', BRASS, [0.05, 0.07, 0.012], [x, y + 1.15, z - 0.102], undefined, 0.004);
}

function cleats(kit: ShowKit) {
  for (const [side, z] of [
    [1, -2.42],
    [-1, -2.95],
    [1, 2.95],
    [-1, 2.95],
  ]) {
    const at: Point = [side * (hullAt(z, BULWARK) - 0.012), BULWARK + 0.05 + sheer(z), z];
    kit.box('satin', IRON, [0.06, 0.05, 0.1], [at[0], at[1] + 0.025, z], undefined, 0.01);
    kit.rod('satin', IRON, [at[0], at[1] + 0.06, z - 0.12], [at[0], at[1] + 0.06, z + 0.12], 0.016);
  }
}

function passengers(kit: ShowKit) {
  const grain = kit.fine ? 'near' : 'far';
  const { seated: sitting, standing } = OUTSIDE;
  const warm = seated(0.44, { nod: 0.12, glance: -0.45 });
  const looking = upright({
    lean: 0.12,
    hands: [
      [0.24, 0.97, 0.24],
      [-0.24, 0.97, 0.24],
    ],
    glance: -0.3,
  });
  for (const part of [
    ...figure(LOCALS[2], warm, [sitting.x, UPPER.y, sitting.z], Math.PI / 2, grain),
    ...figure(LOCALS[3], looking, [standing.x, UPPER.y, standing.z], 0, grain),
  ])
    kit.put('satin', 0xffffff, part);
}

function gear(kit: ShowKit) {
  locker(kit, STERN_LOCKER);
  locker(kit, BOW_LOCKER);
  capstan(kit);
  lamps(kit);
  if (!kit.fine) return;
  bell(kit);
  coil(kit, [-0.52, DECK, -3.16], 5);
  coil(kit, [-0.62, DECK, 3.1], 3, 0.17);
  shovel(kit);
  bucket(kit);
  viewer(kit);
  passengers(kit);
  cleats(kit);
  const post = (z: number): Point => [hullAt(z, BULWARK) + 0.01, LANDING.y - 0.05, z];
  for (const z of GAP) {
    const [x, y] = post(z);
    kit.rod('lacquer', GREEN, [x, y, z], [x, 1.62, z], 0.034);
    kit.ball('metal', BRASS, [x, 1.65, z], 0.045);
  }
}

const HINGE = new THREE.Vector3(hullAt(GAP[1], BULWARK) + 0.01, 0, GAP[1]);
const LATCH = new THREE.Vector3(hullAt(GAP[0], BULWARK) + 0.01, 0, GAP[0]);
const LEAF = HINGE.distanceTo(LATCH) - 0.07;
const SHUT = Math.atan2(LATCH.x - HINGE.x, LATCH.z - HINGE.z) + Math.PI * 2;
const OPEN = 0.03;

function leaf(kit: ShowKit) {
  const [low, high] = [1.1, 1.56];
  const [from, to] = [0.04, LEAF];
  for (const y of [low, high]) kit.rod('lacquer', GREEN, [0, y, from], [0, y, to], 0.019);
  for (const z of [from, to]) kit.rod('lacquer', GREEN, [0, low, z], [0, high, z], 0.019);
  const bars = kit.fine ? 7 : 3;
  for (let i = 1; i < bars; i++) {
    const z = from + ((to - from) * i) / bars;
    kit.rod('lacquer', WHITE, [0, low, z], [0, high, z], 0.009);
  }
}

function hung(name: FerryPrint, [x, y, z]: Point, turn: number, size = 1) {
  return ferryPrints.printSheet(name).applyMatrix4(
    new THREE.Matrix4()
      .makeRotationY(turn)
      .scale(new THREE.Vector3(size, size, 1))
      .setPosition(x, y, z)
  );
}

const { deep, z: BRIDGE } = CUPOLA;
const SIGN = (UPPER.y + CUPOLA.sill) / 2;
const signs = () => [
  hung('upper', [0, SIGN, BRIDGE - deep - 0.012], Math.PI),
  hung('relief', [0, SIGN, deep - BRIDGE + 0.012], 0),
  hung('upstairs', [STAIR.x[1] + 0.07, 1.95, -HOUSE.end - 0.012], Math.PI, 0.72),
  hung('sailings', [CUPOLA.half + 0.012, SIGN, -BRIDGE], Math.PI / 2, 0.76),
  hung('locker', [middle(STERN_LOCKER.x), DECK + 0.21, STERN_LOCKER.z[1] - 0.014], 0),
  hung('locker', [middle(BOW_LOCKER.x), DECK + 0.21, BOW_LOCKER.z[1] - 0.014], 0),
  hung('locker', [middle(LOOKOUT.x), UPPER.y + 0.25, LOOKOUT.z[0] + 0.022], Math.PI),
];

export interface FerryGear {
  things: CloseUp;
  drive: (open: number) => void;
}

export function ferryGear(fine: boolean, paints: ShowPaints): FerryGear {
  const gate = new THREE.Group();
  gate.position.copy(HINGE);
  gate.rotation.y = OPEN;
  const things = new CloseUp(NOTICED, () => {
    const loose = new THREE.Group();
    mount(loose, showpiece('island-ferry-gear', fine, gear), paints);
    const map = ferryPrints.picture();
    const paper = nightLit(
      new THREE.MeshStandardMaterial({ map, emissive: 0xffffff, emissiveMap: map, roughness: 0.6 }),
      { night: 0.2, day: 0.04 }
    );
    for (const sheet of signs()) {
      const sign = new THREE.Mesh(sheet, paper);
      sign.receiveShadow = true;
      loose.add(sign);
    }
    mount(gate, showpiece('island-ferry-gate', fine, leaf), paints);
    for (const side of [-1, 1])
      gate.add(new THREE.Mesh(hung('gate', [side * 0.024, 1.33, LEAF / 2 + 0.02], (side * Math.PI) / 2, 0.9), paper));
    gate.traverse((part) => {
      if (part instanceof THREE.Mesh) markRestless(part);
    });
    return [loose, gate];
  });
  return {
    things,
    drive(open) {
      gate.rotation.y = SHUT + (OPEN - SHUT) * THREE.MathUtils.smoothstep(open, 0, 1);
    },
  };
}
