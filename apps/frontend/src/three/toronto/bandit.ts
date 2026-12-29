import * as THREE from 'three';
import { WHOLE } from '../court-kit';
import { BALL, PEA } from '../goods-shapes';
import { makeRng } from '../rng';
import type { Layer, Point, StreetKit } from '../street-kit';

const FUR = new THREE.Color(0x877f77);
const CROWN = new THREE.Color(0x544c46);
const PALE = new THREE.Color(0xf0e9dc);
const BELLY = new THREE.Color(0xc4baa9);
const MASK = new THREE.Color(0x1d1819);
const PAW = 0x2a2426;

/** Unlike `smoothstep` of three.js, `from` may be the greater one. */
export const ease = (from: number, to: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - from) / (to - from)));
  return t * t * (3 - 2 * t);
};
const capped = (x: number) => Math.min(1, Math.max(-1, x));

interface Spot {
  at: Point;
  coat: THREE.Color;
}

export type Form = (x: number, y: number, z: number) => Spot;

export function sculpted(rings: number, spokes: number, form: Form): THREE.BufferGeometry {
  const rng = makeRng(rings * spokes);
  const positions: number[] = [];
  const colours: number[] = [];
  const index: number[] = [];
  const add = (x: number, y: number, z: number) => {
    const { at, coat } = form(x, y, z);
    const strand = 0.84 + rng() * 0.28;
    positions.push(...at);
    colours.push(coat.r * strand, coat.g * strand, coat.b * strand);
  };
  add(0, 0, 1);
  for (let i = 1; i < rings; i++) {
    const off = Math.PI * (i / rings) ** 1.25;
    for (let k = 0; k < spokes; k++) {
      const turn = (k / spokes) * Math.PI * 2;
      add(Math.sin(off) * Math.cos(turn), Math.sin(off) * Math.sin(turn), Math.cos(off));
    }
  }
  add(0, 0, -1);
  const back = (rings - 1) * spokes + 1;
  for (let k = 0; k < spokes; k++) {
    const next = (k + 1) % spokes;
    index.push(0, 1 + k, 1 + next);
    for (let i = 0; i < rings - 2; i++) {
      const [a, b] = [1 + i * spokes, 1 + (i + 1) * spokes];
      index.push(a + k, b + k, a + next, a + next, b + k, b + next);
    }
    index.push(back, back - spokes + next, back - spokes + k);
  }
  return furred(positions, colours, index);
}

function furred(positions: number[], colours: number[], index: number[]): THREE.BufferGeometry {
  const made = new THREE.BufferGeometry();
  made.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  made.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
  made.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((positions.length / 3) * 2), 2));
  made.setIndex(index);
  made.computeVertexNormals();
  return made;
}

const face: Form = (x, y, z) => {
  const [turn, up] = [Math.abs(Math.atan2(x, z)), Math.asin(capped(y))];
  const snout = Math.exp(-((Math.acos(capped(z * 0.98 - y * 0.2)) / 0.42) ** 2));
  const ruff = ease(0.5, 0.95, Math.abs(x)) * ease(0.3, -0.25, y);
  const band = 0.17 - 0.36 * Math.max(0, turn - 0.45);
  const half = 0.2 - 0.1 * ease(0.65, 1.25, turn);
  const near = (middle: number, wide: number) => ease(wide + 0.07, wide - 0.05, Math.abs(up - middle));
  const coat = FUR.clone()
    .lerp(CROWN, ease(0.55, 1, up) * 0.7)
    .lerp(PALE, near(band + 0.32, 0.1) * ease(0.1, 0.2, turn) * ease(1.45, 1.1, turn))
    .lerp(PALE, near(band - 0.36, 0.17) * ease(0.2, 0.4, turn) * ease(1.6, 1.25, turn))
    .lerp(PALE, ease(0.14, 0.4, snout) * ease(0.16, 0, up))
    .lerp(MASK, near(band, half) * ease(0.2, 0.32, turn) * ease(1.45, 1.15, turn))
    .lerp(CROWN, ease(0.2, 0.09, turn) * ease(-0.12, 0.04, up) * ease(1.2, 0.8, up));
  const at: Point = [
    x * 0.155 * (1 + 0.24 * ruff),
    y * 0.127 - snout * 0.026 - ruff * 0.014,
    z * 0.13 + snout * 0.098 - ruff * 0.012,
  ];
  return { at, coat };
};

const trunk: Form = (x, y, z) => {
  const low = ease(0.3, -0.7, y);
  const coat = FUR.clone()
    .lerp(CROWN, ease(0.2, -0.9, z) * 0.6)
    .lerp(BELLY, ease(0.3, 0.72, z));
  return { at: [x * (0.135 + 0.045 * low), y * 0.235, z * (0.125 + 0.035 * low)], coat };
};

const SWEEP = new THREE.CatmullRomCurve3(
  [
    [0, 0.07, -0.11],
    [0.05, 0.06, -0.24],
    [0.18, 0.065, -0.33],
    [0.33, 0.075, -0.31],
    [0.43, 0.11, -0.2],
    [0.45, 0.19, -0.12],
  ].map(([x, y, z]) => new THREE.Vector3(x, y, z))
);

function ringedTail(): THREE.BufferGeometry {
  const [stations, sides, bands] = [46, 12, 6];
  const { normals, binormals } = SWEEP.computeFrenetFrames(stations, false);
  const rng = makeRng(5);
  const positions: number[] = [];
  const colours: number[] = [];
  const index: number[] = [];
  const spot = new THREE.Vector3();
  for (let i = 0; i <= stations; i++) {
    const t = i / stations;
    const thick = 0.034 + 0.028 * ease(0, 0.4, t);
    const girth = thick * Math.sqrt(Math.max(0.0004, 1 - ease(0.84, 1.02, t)));
    const ring = Math.sin(t * bands * Math.PI * 2);
    const coat = FUR.clone()
      .lerp(BELLY, 0.35)
      .lerp(MASK, Math.max(ease(0.05, 0.5, ring), ease(0.9, 0.95, t)));
    for (let k = 0; k <= sides; k++) {
      const turn = (k / sides) * Math.PI * 2;
      const shag = girth * (1 + 0.05 * Math.sin(k * 5 + i * 2.1));
      SWEEP.getPointAt(t, spot)
        .addScaledVector(normals[i], Math.cos(turn) * shag)
        .addScaledVector(binormals[i], Math.sin(turn) * shag);
      const strand = 0.84 + rng() * 0.28;
      positions.push(spot.x, spot.y, spot.z);
      colours.push(coat.r * strand, coat.g * strand, coat.b * strand);
      if (i === stations || k === sides) continue;
      const [a, b] = [i * (sides + 1) + k, (i + 1) * (sides + 1) + k];
      index.push(a, a + 1, b, a + 1, b + 1, b);
    }
  }
  return furred(positions, colours, index);
}

export const once = (make: () => THREE.BufferGeometry) => {
  let made: THREE.BufferGeometry | undefined;
  return () => {
    made ??= make();
    return made;
  };
};

const HEAD = once(() => sculpted(42, 56, face));
const BODY = once(() => sculpted(18, 26, trunk));
const TAIL = once(ringedTail);
const DOUGHNUT = new THREE.TorusGeometry(0.044, 0.021, 10, 22, 5.3);
const ICING = new THREE.TorusGeometry(0.044, 0.0205, 8, 22, 5.3);

const UP = new THREE.Vector3(0, 1, 0);

function limb(kit: StreetKit, colour: number | THREE.Color, from: Point, to: Point, girth: number) {
  const run = new THREE.Vector3(...to).sub(new THREE.Vector3(...from));
  const middle = new THREE.Vector3(...from).addScaledVector(run, 0.5);
  const long = run.length();
  const lie = new THREE.Matrix4().makeRotationFromQuaternion(
    new THREE.Quaternion().setFromUnitVectors(UP, run.normalize())
  );
  kit.within(lie.setPosition(middle), () =>
    kit.shape(BALL, 'solid', colour, [0, 0, 0], [girth, long / 2 + girth * 0.55, girth])
  );
}

const SIDES = [-1, 1] as const;
const WHITE = new THREE.Color(1, 1, 1);

interface Shine {
  eyes?: Layer;
  glint?: Layer;
  dye?: THREE.Color;
}

const under = (dye: THREE.Color) => (colour: number | THREE.Color) => new THREE.Color(colour).multiply(dye);

function head(kit: StreetKit, at: Point, look: number, { eyes = 'iron', glint = 'ware', dye = WHITE }: Shine) {
  const [mask, pale, crown, fur, iris] = [MASK, PALE, CROWN, FUR, 0x8a5320].map(under(dye));
  kit.at(...at, look, () => {
    kit.shape(HEAD(), 'solid', dye, [0, 0, 0], WHOLE);
    kit.shape(BALL, eyes, 0x0f0c0d, [0, -0.041, 0.228], [0.021, 0.0155, 0.015]);
    kit.rod('solid', mask, [0, -0.052, 0.229], [0, -0.066, 0.218], 0.0024);
    for (const side of SIDES) {
      kit.rod('solid', mask, [0, -0.066, 0.218], [side * 0.027, -0.07, 0.196], 0.0024);
      kit.at(side * 0.069, 0.021, 0.117, side * 0.5, () => {
        kit.shape(BALL, eyes, iris, [0, 0, 0], [0.0205, 0.0215, 0.014]);
        kit.shape(BALL, eyes, 0x0a0708, [0, 0, 0.0035], [0.0165, 0.0175, 0.0125]);
        kit.shape(PEA, glint, 0xffffff, [side * -0.006 - 0.002, 0.008, 0.0135], [0.0042, 0.0042, 0.003]);
      });
      const lean: Point = [-0.12, 0, side * -0.38];
      kit.shape(BALL, 'solid', pale, [side * 0.1, 0.109, -0.022], [0.039, 0.05, 0.015], lean);
      kit.shape(BALL, 'solid', crown, [side * 0.1, 0.106, -0.031], [0.039, 0.05, 0.016], lean);
      kit.shape(BALL, 'solid', mask, [side * 0.099, 0.106, -0.0125], [0.03, 0.041, 0.0115], lean);
      for (let i = 0; i < 6; i++)
        kit.shape(
          PEA,
          'solid',
          i % 2 ? pale : fur,
          [side * (0.162 - i * 0.011), -0.036 - i * 0.012, 0.012 + i * 0.012],
          [0.012, 0.03, 0.013],
          [0.3, 0, side * (0.7 - i * 0.06)]
        );
      for (let i = 0; i < 3; i++)
        kit.rod(
          'solid',
          0xe5dfd3,
          [side * 0.034, -0.05 - i * 0.008, 0.19 - i * 0.008],
          [side * 0.15, -0.035 - i * 0.026, 0.2 - i * 0.012],
          0.0011
        );
    }
  });
}

function paw(kit: StreetKit, [x, y, z]: Point, reach: Point, skin: THREE.Color | number = PAW) {
  kit.shape(BALL, 'solid', skin, [x, y, z], [0.025, 0.016, 0.028]);
  for (let i = 0; i < 4; i++)
    kit.shape(
      PEA,
      'solid',
      skin,
      [x + (i - 1.5) * 0.0125 + reach[0], y + reach[1], z + reach[2]],
      [0.0065, 0.019, 0.0075],
      [reach[2] > 0.02 ? 0.35 : 1.2, 0, (i - 1.5) * -0.12]
    );
}

export function peekingBandit(kit: StreetKit, edge: number, shine: Shine = {}) {
  kit.shape(BODY(), 'solid', 0xffffff, [0, -0.12, edge - 0.2], WHOLE);
  head(kit, [0, 0.15, edge - 0.135], 0.22, shine);
  for (const side of SIDES) {
    limb(kit, FUR, [side * 0.12, -0.01, edge - 0.17], [side * 0.125, 0.026, edge - 0.025], 0.034);
    paw(kit, [side * 0.125, 0.018, edge + 0.002], [0, -0.012, 0.026]);
  }
}

export type Paws = readonly [right: Point, left: Point];

interface Sitting extends Shine {
  look?: number;
  snack?: boolean;
  /** Where he holds them up. Otherwise they rest on his belly. */
  paws?: Paws;
}

function raisedArm(kit: StreetKit, side: 1 | -1, [x, y, z]: Point) {
  const elbow: Point = [side * 0.215, (0.36 + y) / 2 - 0.075, (0.03 + z) / 2 + 0.02];
  limb(kit, FUR, [side * 0.105, 0.36, 0.03], elbow, 0.037);
  limb(kit, FUR, elbow, [x, y, z], 0.03);
  paw(kit, [x, y, z], [0, 0.02, 0.014]);
}

export function sittingBandit(kit: StreetKit, { look = -0.28, snack = false, paws, ...shine }: Sitting = {}) {
  kit.shape(BODY(), 'solid', 0xffffff, [0, 0.225, 0], WHOLE);
  kit.shape(TAIL(), 'solid', 0xffffff, [0, 0, 0], WHOLE);
  head(kit, [0, 0.49, 0.035], look, shine);
  for (const [i, side] of SIDES.entries()) {
    if (paws) raisedArm(kit, side, paws[i]);
    else {
      limb(kit, FUR, [side * 0.105, 0.36, 0.03], [side * 0.15, 0.255, 0.1], 0.036);
      limb(kit, FUR, [side * 0.15, 0.255, 0.1], [side * 0.06, 0.3, 0.19], 0.028);
      paw(kit, [side * 0.052, 0.303, 0.2], [side * -0.012, 0.008, 0.012]);
    }
    limb(kit, FUR, [side * 0.12, 0.13, 0.03], [side * 0.115, 0.06, 0.12], 0.062);
    kit.shape(BALL, 'solid', PAW, [side * 0.11, 0.024, 0.165], [0.036, 0.024, 0.062]);
    for (let i = 0; i < 4; i++)
      kit.shape(PEA, 'solid', PAW, [side * 0.11 + (i - 1.5) * 0.017, 0.018, 0.224], [0.0095, 0.012, 0.018]);
  }
  if (!snack) return;
  kit.at(0, 0.335, 0.214, 0, () => {
    kit.shape(DOUGHNUT, 'solid', 0xc98a4a, [0, 0, 0], WHOLE, [-0.25, 0, 1.1]);
    kit.shape(ICING, 'solid', 0xf08bb0, [0, 0.002, 0.004], WHOLE, [-0.25, 0, 1.1]);
    for (let i = 0; i < 12; i++) {
      const turn = 1.4 + i * 0.4;
      kit.shape(
        PEA,
        'solid',
        [0xfff4c8, 0x57b7d8, 0xf6d13c][i % 3],
        [Math.cos(turn) * 0.044, Math.sin(turn) * 0.044 + 0.004, 0.024],
        [0.006, 0.0022, 0.0022],
        [0, 0, i * 1.7]
      );
    }
  });
}

interface Standing extends Shine {
  look?: number;
  paws: readonly [Point, Point];
  sleeves?: number;
}

export const STANDING = 0.89;

export function standingBandit(kit: StreetKit, { look = 0, paws, sleeves, ...shine }: Standing) {
  const { dye = WHITE } = shine;
  const [fur, skin] = [FUR, PAW].map(under(dye));
  const [arm, loose] = sleeves === undefined ? [fur, 0] : [sleeves, 0.012];
  kit.shape(BODY(), 'solid', dye, [0, 0.42, 0], WHOLE);
  kit.shape(TAIL(), 'solid', dye, [0, 0.14, 0.03], WHOLE);
  head(kit, [0, 0.73, 0.035], look, shine);
  for (const [i, side] of SIDES.entries()) {
    const [x, y, z] = paws[i];
    const elbow: Point = [(side * 0.115 + x) / 2 + side * 0.045, (0.56 + y) / 2 - 0.035, z / 2 - 0.02];
    limb(kit, arm, [side * 0.108, 0.56, 0.02], elbow, 0.036 + loose);
    limb(kit, arm, elbow, [x, y, z], 0.027 + loose);
    paw(kit, [x, y, z], [0, y > 0.56 ? 0.024 : -0.012, 0.014], skin);
    limb(kit, fur, [side * 0.088, 0.29, 0.01], [side * 0.1, 0.05, 0.015], 0.066);
    kit.shape(BALL, 'solid', skin, [side * 0.102, 0.024, 0.055], [0.04, 0.024, 0.074]);
    for (let toe = 0; toe < 4; toe++)
      kit.shape(PEA, 'solid', skin, [side * 0.102 + (toe - 1.5) * 0.019, 0.017, 0.124], [0.0105, 0.013, 0.02]);
  }
}
