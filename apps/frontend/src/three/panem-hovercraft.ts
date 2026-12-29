import * as THREE from 'three';
import { GUESTS, inHand, SERVING } from './capitol/room-guests';
import { ridePrints } from './capitol/room-prints';
import { SKIMMER_ROOM, skimmerInterior } from './capitol/room-skimmer';
import { AWNING, DECK, DOOR, FLOOR, FRONT, HULL, REAR, STEPS, STERN, windowsOf } from './capitol/room-skimmer-plan';
import { CloseUp } from './close-up';
import { furnished } from './interior';
import { neighbour } from './neighbour';
import { mount, prefersStillness, type ShowKit, showPaints, showpiece } from './panem-vehicles';
import { litPrints } from './print-book';
import type { Point } from './street-kit';
import { type Chassis, dress, hitBox } from './vehicle-assembly';
import { lampsMat, partsMat } from './vehicle-atlas';
import { type CoachKit, coachwork } from './vehicle-coach';
import { block, type Entrance, eveningLamp, makeHandle, paintMat, type VehicleHandle } from './vehicle-kit';
import { every, type ShellFace } from './vehicle-shell';
import { type CabinPlan, cabinGlass, Glazier } from './vehicle-windows';

const BOTTLE = 0x1d5a48;
const CREAM = 0xf0e3c8;
const QUILT = 0xd98b2b;
const SEAM = 0x9c5a1c;
const COPPER = 0xd98a52;
const WALNUT = 0x5b3521;

const SIDES = [1, -1] as const;
const { clamp } = THREE.MathUtils;
const flank = (side: 1 | -1): ShellFace => (side === 1 ? 'left' : 'right');

const SALOON: CabinPlan = {
  key: 'skimmer',
  halfWidth: 1.08,
  rear: REAR + 0.1,
  front: 3.4,
  decks: [[FLOOR, 2.95]],
  aisle: 0.6,
  rows: [0.6, 0.95],
  lining: 0xb97a45,
  ceiling: 0xf6e6c4,
  upholstery: '#1f6d62',
  lit: true,
  riders: 0.35,
};

function bodywork(kit: CoachKit) {
  const { fine } = kit;
  const middle = (DOOR.from + DOOR.to) / 2;
  kit.add(
    'paint',
    HULL.skin({
      x: fine ? [DOOR.from, middle, DOOR.to, 0.5] : [DOOR.from, DOOR.to],
      y: fine ? [1.1, 1.4, 1.7, 2.0, 2.3] : [1.4, 2.1],
      z: fine ? every(-1.8, 3.4, 0.4) : [-0.5, 1.2, 2.4],
      curve: fine ? 5 : 2,
      hole: (face, a, b) => face === 'rear' && a > DOOR.from && a < DOOR.to && b < DOOR.head + 0.02,
    })
  );
  const band = (y: number, radius: number, name: 'brass' | 'cream') => {
    const [step, sides] = fine ? [0.32, 5] : [0.8, 3];
    const along = every(REAR + 0.2, 4.04, step).map((z): [number, number] => [z, y]);
    for (const side of SIDES) kit.trim(name, HULL.bead(flank(side), along, radius, { sides, lift: 0.008 }));
    const across = every(-1.17, 1.17, fine ? 0.234 : 0.585).map((x): [number, number] => [x, y]);
    kit.trim(name, HULL.bead('front', across, radius, { sides, lift: 0.008 }));
  };
  band(1.5, 0.03, 'brass');
  band(1.36, 0.045, 'cream');
  band(2.6, 0.022, 'brass');
  const glazier = new Glazier(kit, SALOON);
  const { sides, nose, screens } = windowsOf(fine ? 4 : 2);
  for (const side of SIDES) {
    for (const pane of sides) glazier.pane(HULL, flank(side), pane, 0.018, 1);
    glazier.pane(HULL, flank(side), nose, 0.018, 2);
    kit.lamp(
      { layer: 'lamps', lens: 'headlamp', bezel: 'brass', radius: 0.15 },
      HULL.seat('front', side * 0.52, 1.2, 0.02)
    );
    kit.lamp(
      { layer: 'lamps', lens: 'tail', bezel: 'brass', radius: 0.07 },
      new THREE.Matrix4().makeRotationY(Math.PI).setPosition(side * 1.0, 1.16, STERN.edge)
    );
  }
  for (const pane of screens) glazier.pane(HULL, 'front', pane, 0.02, 2);
  const frame = [
    [DOOR.from, 0.98],
    [DOOR.from, 1.6],
    [DOOR.from, 2.2],
    [DOOR.from, DOOR.head],
    [middle, DOOR.head],
    [DOOR.to, DOOR.head],
    [DOOR.to, 2.2],
    [DOOR.to, 1.6],
    [DOOR.to, 0.98],
  ] as const;
  kit.trim('brass', HULL.bead('rear', frame, 0.026, { sides: fine ? 6 : 3 }));
}

function painted(kit: CoachKit) {
  const [wide, tall] = [DOOR.to - DOOR.from, DOOR.head - DECK];
  const facing = new THREE.Matrix4().makeRotationY(Math.PI);
  new Glazier(kit, SALOON).sheet(
    new THREE.PlaneGeometry(wide, tall),
    false,
    facing.setPosition((DOOR.from + DOOR.to) / 2, DECK + tall / 2, REAR + 0.05)
  );
}

const SKIRT = { front: 3.86, rear: -3.86, half: 1.12 };

/** `share` runs once round the hull from the middle of the stern; `out` points away from it. */
function outline(share: number) {
  const { front, rear, half } = SKIRT;
  const angle = share * Math.PI * 2;
  const [sin, cos] = [Math.sin(angle), -Math.cos(angle)];
  const square = (v: number, power: number) => Math.sign(v) * Math.abs(v) ** power;
  const z = (front + rear) / 2 + ((front - rear) / 2) * square(cos, 0.3);
  const nose = 1 - 0.34 * clamp((z - 1.2) / 2.8, 0, 1) ** 2;
  const x = half * nose * square(sin, 0.34);
  return { x, z };
}

/** The same outline in equal steps, so that every pleat is as wide as the next. */
function evenly(steps: number) {
  const dense = Array.from({ length: 1201 }, (_, i) => outline(i / 1200));
  const run = [0];
  for (let i = 1; i < dense.length; i++) {
    run.push(run[i - 1] + Math.hypot(dense[i].x - dense[i - 1].x, dense[i].z - dense[i - 1].z));
  }
  let k = 0;
  return Array.from({ length: steps + 1 }, (_, i) => {
    const wanted = (i / steps) * run[run.length - 1];
    while (k < run.length - 1 && run[k] < wanted) k++;
    return dense[k];
  });
}

function cushion(kit: ShowKit) {
  const { fine } = kit;
  const [around, high] = fine ? [192, 5] : [64, 3];
  const path = evenly(around);
  const position: number[] = [];
  const tone: number[] = [];
  const index: number[] = [];
  const [cloth, seam] = [new THREE.Color(QUILT), new THREE.Color(SEAM)];
  const hue = new THREE.Color();
  for (let i = 0; i <= around; i++) {
    const { x, z } = path[i];
    const long = Math.hypot(x, z * 0.3) || 1;
    const pleat = Math.abs(Math.sin((i / around) * Math.PI * (fine ? 48 : 16)));
    for (let j = 0; j <= high; j++) {
      const up = j / high;
      const bulge = Math.sin(Math.PI * (0.14 + up * 0.72)) * (0.12 + 0.07 * pleat);
      const tall = z < 0 && Math.abs(x) < STERN.gap + 0.04 ? 0.2 : 0.46;
      position.push(x + (x / long) * bulge, 0.4 + up * tall, z + ((z * 0.3) / long) * bulge);
      hue.copy(seam).lerp(cloth, 0.25 + 0.75 * pleat ** 0.6);
      tone.push(hue.r, hue.g, hue.b);
    }
    if (i === around) break;
    for (let j = 0; j < high; j++) {
      const a = i * (high + 1) + j;
      index.push(a, a + 1, a + high + 1, a + 1, a + high + 2, a + high + 1);
    }
  }
  const skirt = new THREE.BufferGeometry();
  skirt.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  skirt.setAttribute('color', new THREE.Float32BufferAttribute(tone, 3));
  skirt.setIndex(index);
  skirt.computeVertexNormals();
  kit.put('satin', 0xffffff, skirt);
  kit.box('satin', 0x2a1c12, [1.9, 0.06, 7.0], [0, 0.44, -0.2], undefined, 0);
  slab(kit, 'lacquer', CREAM, 1.18, DECK - 0.06, 0.1);
  slab(kit, 'metal', COPPER, 1.2, DECK - 0.12, 0.03);
}

function slab(
  kit: ShowKit,
  finish: 'lacquer' | 'metal' | 'satin',
  colour: number,
  half: number,
  y: number,
  tall: number
) {
  const { gate, gap, edge } = STERN;
  const long = REAR + 0.01 - gate;
  kit.box(finish, colour, [half * 2, tall, long], [0, y, gate + long / 2], undefined, 0);
  for (const side of SIDES)
    kit.box(
      finish,
      colour,
      [half - gap, tall, gate - edge],
      [(side * (half + gap)) / 2, y, (gate + edge) / 2],
      undefined,
      0
    );
}

const RAILS = [1.14, 1.3, 1.46, STERN.rail];

function balcony(kit: ShowKit) {
  const { fine } = kit;
  const { edge, gap, gate, rail } = STERN;
  const stern = edge + 0.08;
  slab(kit, 'satin', WALNUT, 1.12, DECK - 0.004, 0.016);
  for (const side of SIDES) {
    for (const z of [-2.5, -3.95])
      kit.rod('metal', COPPER, [side * 1.08, DECK, z], [side * 1.02, AWNING.y - 0.08, z], 0.026);
    for (const [i, y] of RAILS.entries()) {
      const thick = y === rail ? 0.028 : 0.011;
      if (!fine && i % 2 === 0) continue;
      kit.rod('metal', COPPER, [side * 1.07, y, -2.45], [side * 1.07, y, stern], thick);
      kit.rod('metal', COPPER, [side * 1.07, y, stern], [side * gap, y, stern], thick);
      kit.rod('metal', COPPER, [side * gap, y, stern], [side * gap, y, gate], thick);
    }
    for (const z of [stern, gate]) kit.rod('metal', COPPER, [side * gap, DECK, z], [side * gap, rail + 0.03, z], 0.022);
    kit.ball('metal', COPPER, [side * gap, rail + 0.06, gate], 0.036);
    fan(kit, side);
    leaf(kit, side);
  }
  for (const { y, z0, z1 } of STEPS) {
    const [middle, deep] = [(z0 + z1) / 2, z1 - z0];
    kit.box('satin', WALNUT, [gap * 2 + 0.02, 0.03, deep + 0.02], [0, y - 0.015, middle - 0.01], undefined, 0);
    kit.box('lacquer', CREAM, [gap * 2, y - 0.2, 0.02], [0, (y + 0.17) / 2, z0 + 0.012], undefined, 0);
    kit.box('glow', 0xffffff, [gap * 2 - 0.08, 0.02, 0.012], [0, y - 0.045, z0 - 0.002], undefined, 0);
    for (const side of SIDES)
      kit.box('metal', COPPER, [0.03, y - 0.14, deep], [side * (gap + 0.01), (y + 0.14) / 2, middle], undefined, 0);
  }
  const stripes = fine ? 12 : 6;
  for (let i = 0; i < stripes; i++) {
    const wide = 2.32 / stripes;
    const x = -1.16 + (i + 0.5) * wide;
    const y = AWNING.y - AWNING.sag * (x / 1.16) ** 2;
    const colour = i % 2 ? CREAM : 0xe2603f;
    kit.box('satin', colour, [wide, 0.03, 1.72], [x, y, -3.2], [0.05, 0, 0], 0);
    if (!fine) continue;
    const hem = y + 0.034;
    for (const turn of [0, Math.PI])
      kit.put('satin', colour, new THREE.CircleGeometry(wide / 2, 8, Math.PI, Math.PI).rotateY(turn), [x, hem, -4.055]);
  }
  for (const x of fine ? [-0.8, 0.8] : [0]) {
    const eaves = AWNING.y - AWNING.sag * (x / 1.16) ** 2;
    kit.ball('glow', 0xffffff, [x, AWNING.lamps, -3.96], 0.055);
    kit.thread(0x24252b, [x, AWNING.lamps + 0.04, -3.96], [x, eaves + 0.02, -3.96], 0.012);
  }
}

function leaf(kit: ShowKit, side: 1 | -1) {
  const [wide, tall] = [(DOOR.to - DOOR.from) / 2, DOOR.head - DECK - 0.04];
  const hinge = side > 0 ? DOOR.to : DOOR.from;
  const turn = side > 0 ? AJAR : Math.PI - AJAR;
  const at = (along: number, y: number, off = 0): Point => [
    hinge + Math.cos(turn) * along + Math.sin(turn) * off,
    y,
    REAR - 0.02 - Math.sin(turn) * along + Math.cos(turn) * off,
  ];
  const slat = (finish: 'lacquer' | 'metal', colour: number, [from, to]: Range, [low, high]: Range, thick = 0.036) =>
    kit.box(finish, colour, [to - from, high - low, thick], at((from + to) / 2, (low + high) / 2), [0, turn, 0], 0);
  const [foot, head] = [DECK + 0.02, DECK + 0.02 + tall];
  const [sill, stile] = [foot + 0.56, 0.065];
  slat('lacquer', WALNUT, [0, stile], [foot, head]);
  slat('lacquer', WALNUT, [wide - stile, wide], [foot, head]);
  slat('lacquer', WALNUT, [stile, wide - stile], [foot, sill]);
  slat('lacquer', WALNUT, [stile, wide - stile], [head - 0.1, head]);
  if (!kit.fine) return;
  slat('lacquer', BOTTLE, [stile + 0.03, wide - stile - 0.03], [foot + 0.1, sill - 0.08], 0.044);
  for (const y of [sill, head - 0.1]) slat('metal', COPPER, [stile, wide - stile], [y - 0.008, y + 0.008], 0.05);
  for (const x of [stile, wide - stile]) slat('metal', COPPER, [x - 0.006, x + 0.006], [sill, head - 0.1], 0.05);
  const [heart, reach] = [wide / 2, wide / 2 - stile];
  for (let i = 1; i < 6; i++) {
    const lean = (i / 6) * Math.PI;
    const far = i === 3 ? 0.62 : reach / Math.max(0.35, Math.abs(Math.cos(lean)));
    kit.rod('metal', COPPER, at(heart, sill), at(heart + Math.cos(lean) * far, sill + Math.sin(lean) * far), 0.006);
  }
  for (const off of [-0.045, 0.045])
    kit.rod('metal', COPPER, at(wide - 0.035, sill + 0.06, off), at(wide - 0.035, sill + 0.34, off), 0.011);
}

type Range = readonly [number, number];

const AJAR = THREE.MathUtils.degToRad(66);
const LEAVES = SIDES.flatMap((side) =>
  [0.08, 0.2, 0.32, 0.42].map((along) => {
    const x = (side > 0 ? DOOR.to : DOOR.from) + side * Math.cos(AJAR) * along;
    const z = REAR - 0.02 - Math.sin(AJAR) * along;
    return block(x - 0.06, DECK, z - 0.06, x + 0.06, DOOR.head, z + 0.06);
  })
);

function gate(kit: ShowKit) {
  const [wide, low, high] = [STERN.gap - 0.03, DECK + 0.06, STERN.rail];
  kit.rod('metal', COPPER, [0, low, 0], [0, high, 0], 0.016);
  kit.rod('metal', COPPER, [wide, low, 0], [wide, high, 0], 0.016);
  for (const y of [low, high]) kit.rod('metal', COPPER, [0, y, 0], [wide, y, 0], 0.016);
  const bars = kit.fine ? 5 : 2;
  for (let i = 1; i < bars; i++) {
    const x = (i / bars) * wide;
    kit.rod('metal', COPPER, [x, low, 0], [x, high, 0], 0.008);
  }
  kit.hoop('metal', COPPER, 0.12, 0.012, [wide / 2, (low + high) / 2, 0]);
}

const FOOTMAN: Point = [-0.84, DECK, -2.8];
const CAFE: Point = [0.8, DECK, -3.1];
const WELCOME = [
  block(-1.1, 0, FOOTMAN[2] - 0.22, FOOTMAN[0] + 0.22, DECK + 1.8, FOOTMAN[2] + 0.22),
  block(CAFE[0] - 0.2, 0, CAFE[2] - 0.2, 1.1, DECK + 0.75, CAFE[2] + 0.2),
  ...SIDES.map((side) => block(side * 0.82, 0, -3.84, side * 1.1, DECK + 0.5, -3.6)),
];

function welcome(kit: ShowKit) {
  const turn = Math.PI - 0.35;
  const place = new THREE.Matrix4().makeRotationY(turn).setPosition(...FOOTMAN);
  for (const part of neighbour(GUESTS.footman, SERVING, 'near')) kit.put('satin', 0xffffff, part.applyMatrix4(place));
  const tray = inHand(SERVING, FOOTMAN, turn);
  kit.put('metal', COPPER, new THREE.CylinderGeometry(0.15, 0.14, 0.014, 10), [tray[0], tray[1] + 0.02, tray[2]]);
  const glass = ([x, y, z]: Point, drink: number) => {
    kit.put('lacquer', 0xe8f0ee, new THREE.CylinderGeometry(0.044, 0.012, 0.05, 9, 1, true), [x, y + 0.11, z]);
    kit.rod('lacquer', 0xe8f0ee, [x, y, z], [x, y + 0.09, z], 0.004);
    kit.put('satin', drink, new THREE.CircleGeometry(0.04, 10).rotateX(-Math.PI / 2), [x, y + 0.13, z]);
  };
  for (const dx of [-0.06, 0.06]) glass([tray[0] + dx, tray[1] + 0.028, tray[2]], dx > 0 ? 0xff4f9a : 0x37e0c8);

  const [x, y, z] = CAFE;
  const band = (radius: number, tall: number, at: Point) =>
    kit.put('metal', COPPER, new THREE.CylinderGeometry(radius, radius, tall, 18, 1, true), at);
  kit.put('lacquer', 0xf1ece0, new THREE.CylinderGeometry(0.21, 0.21, 0.02, 18), [x, y + 0.72, z]);
  band(0.216, 0.028, [x, y + 0.72, z]);
  kit.rod('metal', COPPER, [x, y, z], [x, y + 0.71, z], 0.018);
  kit.put('metal', COPPER, new THREE.CylinderGeometry(0.03, 0.15, 0.03, 12), [x, y + 0.015, z]);
  glass([x - 0.09, y + 0.73, z + 0.06], 0xffc23c);
  kit.put('metal', COPPER, new THREE.CylinderGeometry(0.075, 0.055, 0.13, 12, 1, true), [x + 0.05, y + 0.8, z - 0.04]);
  kit.put(
    'lacquer',
    0x14503f,
    new THREE.CylinderGeometry(0.014, 0.036, 0.24, 8),
    [x + 0.06, y + 0.86, z - 0.05],
    [0.2, 0, -0.25]
  );
  for (const side of SIDES) {
    const [px, py, pz]: Point = [side * 0.95, DECK, -3.72];
    kit.put('lacquer', CREAM, new THREE.CylinderGeometry(0.12, 0.085, 0.24, 12, 1, true), [px, py + 0.12, pz]);
    band(0.125, 0.03, [px, py + 0.225, pz]);
    kit.put('satin', 0x3f6b4c, new THREE.IcosahedronGeometry(0.14, 1), [px, py + 0.34, pz], undefined, [1, 0.86, 1]);
    for (let i = 0; i < 14; i++) {
      const [lean, spin, out] = [Math.acos(1 - (1.25 * (i + 0.5)) / 14), i * 2.4, 0.14];
      kit.put('satin', i % 3 ? 0xf7f3ea : 0xe0407e, new THREE.OctahedronGeometry(0.036), [
        px + Math.sin(lean) * Math.cos(spin) * out,
        py + 0.34 + Math.cos(lean) * out * 0.88,
        pz + Math.sin(lean) * Math.sin(spin) * out,
      ]);
    }
  }
}

const FAN = { x: 0.62, y: 3.42, z: -2.0, radius: 0.34 };

function fan(kit: ShowKit, side: 1 | -1) {
  const { x, y, z, radius } = FAN;
  const at: Point = [side * x, y, z];
  const duct = new THREE.CylinderGeometry(radius + 0.03, radius + 0.06, 0.42, kit.fine ? 24 : 10, 1, true);
  kit.put('lacquer', CREAM, duct.rotateX(Math.PI / 2), at);
  for (const dz of [-0.21, 0.21]) kit.hoop('metal', COPPER, radius + 0.04, 0.028, [at[0], y, z + dz]);
  kit.box('lacquer', BOTTLE, [0.16, 0.08, 0.36], [at[0], y - 0.37, z]);
}

function blades(kit: ShowKit) {
  for (let i = 0; i < 5; i++) {
    const turn = (i / 5) * Math.PI * 2;
    const blade = new THREE.BoxGeometry(0.11, 0.3, 0.012).rotateY(0.5).translate(0, 0.17, 0).rotateZ(turn);
    kit.put('metal', COPPER, blade);
  }
  kit.ball('metal', COPPER, [0, 0, 0], [0.07, 0.07, 0.1]);
}

const GLOW_FRAGMENT = /* glsl */ `
  varying vec2 spot;
  uniform float power;
  void main() {
    vec2 away = abs(spot - 0.5) * 2.0;
    float edge = 1.0 - smoothstep(0.45, 1.0, max(away.x, away.y * 0.98));
    float ripple = 0.86 + 0.14 * sin(spot.y * 60.0);
    gl_FragColor = vec4(vec3(1.0, 0.62, 0.24) * edge * edge * ripple * power, 1.0);
  }`;

function warmAir() {
  const pool = new THREE.Mesh(
    new THREE.PlaneGeometry(3.5, 9).rotateX(-Math.PI / 2),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { power: { value: 0.42 } },
      vertexShader: /* glsl */ `
        varying vec2 spot;
        void main() {
          spot = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }`,
      fragmentShader: GLOW_FRAGMENT,
    })
  );
  pool.name = 'warm-air';
  pool.position.y = 0.095;
  pool.renderOrder = 3;
  return pool;
}

const CHASSIS: Chassis = { width: 2.2, length: 7.7, wheels: [{ x: 0, z: 0 }], tail: { y: 1.1, z: -4.05 } };

const eye = (x: number, floor: number, z: number) => new THREE.Vector3(x, floor + 1.7, z);
const FOOT = STEPS[STEPS.length - 1].z0;

const SKIMMER_ENTRANCE: Entrance = {
  way: ({ x, z }) => [...(z < FOOT ? [] : [eye(Math.sign(x) * 1.95, 0, FOOT - 0.3)]), eye(0, 0, FOOT - 0.7)],
  inside: () => [eye(0, STEPS[1].y, -4.2), eye(-0.05, DECK, -3.4), eye(-0.22, DECK, REAR), eye(-0.03, FLOOR, -1.3)],
  solids: [block(-1.25, 0, REAR, 1.25, 3, FRONT), block(-1.25, 0, STERN.edge, 1.25, 2.6, REAR)],
  roof: block(-1.25, 0, STERN.edge, 1.25, 3, FRONT),
};

const NOTICED = 14;

/** The Skimmer: a ferry that floats on a quilted cushion of warm air. Boarding is over the stern. */
export function createSkimmer(targetNodeId: number, fine = true): VehicleHandle {
  const group = new THREE.Group();
  group.name = `skimmer-${targetNodeId}`;
  const float = new THREE.Group();
  group.add(float);
  const paint = paintMat(BOTTLE, 0.2);
  const lamps = lampsMat(fine, 1.6, 0.5);
  const materials = { paint, parts: partsMat(fine), lamps, glass: cabinGlass(SALOON, fine) };
  dress(float, coachwork('skimmer', fine, bodywork), materials);
  const closed = new THREE.Group();
  dress(closed, coachwork('skimmer-closed', fine, painted), materials);
  const saloon = furnished(skimmerInterior, fine, closed);
  float.add(saloon.inside);
  const paints = showPaints(0xffc06a, 1.7, 0.9);
  mount(
    float,
    showpiece('skimmer-trim', fine, (kit) => {
      cushion(kit);
      balcony(kit);
    }),
    paints
  );
  if (fine)
    float.add(
      new CloseUp(NOTICED, () => {
        const met = new THREE.Group();
        mount(met, showpiece('skimmer-welcome', true, welcome), paints);
        const sign = ridePrints
          .printSheet('bow')
          .scale(0.85, 0.85, 1)
          .rotateY(Math.PI)
          .translate(0.8, 2.08, REAR - 0.012);
        met.add(new THREE.Mesh(sign, litPrints(ridePrints.picture(), { night: 0.5, day: 0.1 })));
        return [met];
      })
    );
  const props = SIDES.map((side) => {
    const prop = new THREE.Group();
    prop.position.set(side * FAN.x, FAN.y, FAN.z);
    prop.rotation.z = side * 0.4;
    mount(prop, showpiece('skimmer-blades', fine, blades), paints);
    float.add(prop);
    return prop;
  });
  const gates = SIDES.map((side) => {
    const hinged = new THREE.Group();
    hinged.position.set(-side * STERN.gap, 0, STERN.gate);
    hinged.scale.x = side;
    mount(hinged, showpiece('skimmer-gate', fine, gate), paints);
    float.add(hinged);
    return hinged;
  });
  const doors = (open: number) => {
    for (const [i, hinged] of gates.entries()) hinged.rotation.y = SIDES[i] * open * (Math.PI / 2);
  };
  doors(1);
  const pool = warmAir();
  group.add(pool);
  const phase = targetNodeId % 9;
  const near = new THREE.Vector3();
  if (!prefersStillness())
    pool.onBeforeRender = (_, __, camera) => {
      const t = performance.now() / 1000 + phase;
      const { x, z } = group.worldToLocal(near.setFromMatrixPosition(camera.matrixWorld));
      const away = Math.hypot(Math.max(0, Math.abs(x) - 1.2), Math.max(0, FOOT - z, z - FRONT));
      // The footing does not sway with the floor, so under the player's feet it must be still.
      const free = THREE.MathUtils.smoothstep(away, 0.4, 4);
      float.position.y = Math.sin(t * 1.1) * 0.045 * free;
      float.rotation.z = Math.sin(t * 0.7) * 0.006 * free;
      float.rotation.x = Math.sin(t * 0.9 + 1) * 0.004 * free;
      for (const [i, prop] of props.entries()) prop.rotation.z = t * (i ? -5 : 5);
      pool.material.uniforms.power.value = 0.42 + Math.sin(t * 1.1) * 0.05;
    };
  eveningLamp(group, { colour: 0xffb458, intensity: 0.1, reach: 5, size: 0.8 }, { x: 0, y: 2.2, z: -3.4 });

  const handle = makeHandle(
    group,
    hitBox(group, [2.8, 3.8, 8.6], 1.95, -0.15),
    'bus',
    targetNodeId,
    { tint: [paint], tintColor: 0xffb458, glow: [lamps, paints.glow] },
    { rideOffsetY: 2, rideForwardLocal: new THREE.Vector3(0, 0, 1) }
  );
  handle.chassis = CHASSIS;
  handle.entrance = SKIMMER_ENTRANCE;
  const solids = [...SKIMMER_ROOM.solids, ...LEAVES, ...(fine ? WELCOME : [])];
  handle.room = { ...SKIMMER_ROOM, solids, doors, roll: saloon.roll };
  return handle;
}
