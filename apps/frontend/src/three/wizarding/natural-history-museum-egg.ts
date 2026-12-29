import * as THREE from 'three';
import { WHOLE } from '../court-kit';
import { modelled } from '../modelled';
import { makeRng } from '../rng';
import { BULB, lit, type Point, type StreetKit } from '../street-kit';

const TALL = 0.94;
const [SIDES, ROWS] = [30, 22];
const [SHELL, MOSS, SAND, BRUISE] = [0x3f7f78, 0x2a5a56, 0xc8b070, 0x1c3c44].map((colour) => new THREE.Color(colour));
const HOLE = { up: 0.56, turn: 0.3, size: 0.115 };

function onShell(up: number, turn: number, out = 0): Point {
  const slope = Math.acos(THREE.MathUtils.clamp(1 - up * 2, -1, 1));
  const r = (0.37 + out) * Math.sin(slope) * (1 + 0.15 * Math.cos(slope));
  return [Math.sin(turn) * r, up * TALL, Math.cos(turn) * r];
}

function shell() {
  const [spots, tones, faces]: number[][] = [[], [], []];
  const tone = new THREE.Color();
  for (let r = 0; r <= ROWS; r++)
    for (let c = 0; c < SIDES; c++) {
      const up = (1 - Math.cos((r / ROWS) * Math.PI)) / 2;
      const turn = ((c + (r % 2) / 2) / SIDES) * Math.PI * 2;
      spots.push(...onShell(up, turn));
      tone.copy(SHELL).lerp(MOSS, 0.5 + 0.5 * Math.sin(up * 9 + Math.sin(turn * 2) * 1.4));
      tone.toArray(tones, tones.length);
      if (r === ROWS) continue;
      const [a, b] = [r * SIDES + c, r * SIDES + ((c + 1) % SIDES)];
      const [d, e] = [a + SIDES, b + SIDES];
      if (r % 2) faces.push(a, b, e, a, e, d);
      else faces.push(a, b, d, b, e, d);
    }
  return shaped(spots, tones, faces);
}

function shaped(spots: number[], tones: number[], faces?: number[]) {
  const made = new THREE.BufferGeometry();
  made.setAttribute('position', new THREE.Float32BufferAttribute(spots, 3));
  made.setAttribute('color', new THREE.Float32BufferAttribute(tones, 3));
  if (faces) made.setIndex(faces);
  made.computeVertexNormals();
  return made;
}

function speckles(count: number) {
  const rng = makeRng(66);
  const [spots, tones]: number[][] = [[], []];
  for (let i = 0; i < count; i++) {
    const [up, turn] = [0.06 + rng() ** 1.5 * 0.88, rng() * Math.PI * 2];
    const [size, hue] = [0.007 + rng() ** 3 * 0.034, rng() < 0.6 ? SAND : BRUISE];
    const ragged = Array.from({ length: 7 }, () => 0.65 + rng() * 0.5);
    if (Math.abs(turn - HOLE.turn) < 0.5 && Math.abs(up - HOLE.up) < 0.22) continue;
    const wide = 0.37 * Math.sin(Math.acos(1 - up * 2));
    const corner = (k: number) => {
      const [a, r] = [((k % 7) / 7) * Math.PI * 2, ragged[k % 7] * size];
      return onShell(up + (Math.cos(a) * r) / TALL, turn + (Math.sin(a) * r) / wide, 0.0032);
    };
    const middle = onShell(up, turn, 0.0036);
    for (let k = 0; k < 7; k++) {
      spots.push(...middle, ...corner(k + 1), ...corner(k));
      for (let v = 0; v < 3; v++) hue.toArray(tones, tones.length);
    }
  }
  return shaped(spots, tones);
}

const CRACKS: readonly (readonly (readonly [up: number, turn: number])[])[] = [
  [
    [0.62, 0.38],
    [0.67, 0.5],
    [0.71, 0.42],
    [0.77, 0.6],
    [0.82, 0.5],
    [0.88, 0.76],
  ],
  [
    [0.55, 0.13],
    [0.5, -0.02],
    [0.45, 0.06],
    [0.38, -0.12],
    [0.34, -0.03],
    [0.27, -0.2],
  ],
  [
    [0.51, 0.42],
    [0.44, 0.52],
    [0.42, 0.66],
    [0.36, 0.7],
  ],
  [
    [0.45, 0.06],
    [0.42, 0.18],
    [0.37, 0.2],
  ],
  [
    [0.6, 0.16],
    [0.65, 0.05],
    [0.64, -0.08],
    [0.7, -0.2],
  ],
];

function cracks(kit: StreetKit) {
  for (const crack of CRACKS)
    for (let i = 1; i < crack.length; i++) {
      const [[u0, t0], [u1, t1]] = [crack[i - 1], crack[i]];
      const thin = 1 - (i / crack.length) * 0.6;
      const steps = 3;
      for (let k = 0; k < steps; k++) {
        const at = (share: number, out: number) =>
          onShell(THREE.MathUtils.lerp(u0, u1, share), THREE.MathUtils.lerp(t0, t1, share), out);
        kit.rod('solid', 0x0d0a0c, at(k / steps, -0.001), at((k + 1) / steps, -0.001), 0.0075 * thin);
        kit.rod('solid', lit(0xffb04a, 3), at(k / steps, 0.004), at((k + 1) / steps, 0.004), 0.0034 * thin);
      }
    }
}

function lodger(kit: StreetKit) {
  const { up, turn, size } = HOLE;
  const edge = Array.from({ length: 11 }, (_, i) => {
    const a = (i / 11) * Math.PI * 2;
    const r = size * (i % 2 ? 0.8 : 1.06);
    return [up + (Math.cos(a) * r) / TALL, turn + (Math.sin(a) * r) / 0.37] as const;
  });
  const middle = onShell(up, turn, 0.003);
  const rim = edge.map(([u, t]) => onShell(u, t, 0.004));
  const dark = new THREE.BufferGeometry();
  dark.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(
      rim.flatMap((spot, i) => [...middle, ...rim[(i + 1) % rim.length], ...spot]),
      3
    )
  );
  dark.computeVertexNormals();
  kit.shape(dark, 'solid', 0x080608, [0, 0, 0], WHOLE);
  dark.dispose();
  rim.forEach((spot, i) => {
    kit.rod('solid', 0xd8d0b4, spot, rim[(i + 1) % rim.length], 0.006);
  });
  const eye = onShell(up + 0.005, turn, 0.001);
  kit.at(...eye, turn, () => {
    kit.ball('solid', lit(0xffc83c, 1.7), [0, 0, 0], [0.066, 0.058, 0.016]);
    kit.shape(BULB, 'solid', 0x0a0608, [0.012, 0, 0.014], [0.013, 0.05, 0.006]);
    kit.ball('solid', 0xffffff, [-0.014, 0.022, 0.0155], [0.01, 0.01, 0.004]);
    kit.shape(LID, 'solid', 0x4a7a4c, [0, 0.004, 0.002], [0.078, 0.07, 0.03], [0.1, 0, 0.12]);
  });
}
const LID = new THREE.SphereGeometry(1, 10, 4, 0, Math.PI * 2, 0, Math.PI * 0.36);

const PIECE = [
  [0, 0],
  [0.07, 0.02],
  [0.1, 0.08],
  [0.05, 0.13],
  [-0.03, 0.1],
  [-0.05, 0.04],
] as const;

export const eggShape = () =>
  modelled((kit) => {
    const made = shell();
    const marks = speckles(120);
    for (const each of [made, marks]) {
      kit.shape(each, 'solid', 0xffffff, [0, 0, 0], WHOLE);
      each.dispose();
    }
    cracks(kit);
    lodger(kit);
  });

const STRAWS = [0xe0c070, 0x8a6a30, 0xc29a4a].map((colour) => new THREE.Color(colour));

function strawRing(kit: StreetKit, radius: number, thick: number, y: number) {
  const [round, sides, twists] = kit.fine ? [54, 8, 11] : [22, 5, 5];
  const [spots, tones, faces]: number[][] = [[], [], []];
  const tone = new THREE.Color();
  for (let i = 0; i < round; i++)
    for (let k = 0; k < sides; k++) {
      const [a, b] = [(i / round) * Math.PI * 2, (k / sides) * Math.PI * 2];
      const lay = Math.sin(b * 3 + a * twists);
      const r = thick * (1 + lay * 0.17);
      spots.push(
        Math.sin(a) * (radius + Math.cos(b) * r),
        y + Math.sin(b) * r,
        Math.cos(a) * (radius + Math.cos(b) * r)
      );
      tone
        .copy(STRAWS[1])
        .lerp(STRAWS[0], 0.5 + 0.5 * lay)
        .toArray(tones, tones.length);
      const [j, m] = [((i + 1) % round) * sides, (k + 1) % sides];
      faces.push(i * sides + k, j + k, i * sides + m, i * sides + m, j + k, j + m);
    }
  const made = shaped(spots, tones, faces);
  kit.shape(made, 'solid', 0xffffff, [0, 0, 0], WHOLE);
  made.dispose();
}

export function nest(kit: StreetKit) {
  strawRing(kit, 0.36, 0.055, 1.08);
  strawRing(kit, 0.4, 0.06, 1.16);
  if (!kit.fine) return;
  const rng = makeRng(12);
  for (let i = 0; i < 46; i++) {
    const [a, off, lift] = [rng() * Math.PI * 2, (rng() - 0.5) * 1.6, 1.06 + rng() * 0.16];
    const r = 0.36 + rng() * 0.08;
    const [x, z] = [Math.sin(a) * r, Math.cos(a) * r];
    const [dx, dz] = [Math.cos(a + off), -Math.sin(a + off)];
    const half = 0.07 + rng() * 0.07;
    kit.rod(
      'solid',
      STRAWS[i % 3].getHex(),
      [x - dx * half, lift - 0.01, z - dz * half],
      [x + dx * half, lift + rng() * 0.05, z + dz * half],
      0.0045
    );
  }
}

export function shards(kit: StreetKit) {
  const outline = new THREE.Shape(PIECE.map(([x, y]) => new THREE.Vector2(x, y)));
  const bit = new THREE.ExtrudeGeometry(outline, { depth: 0.012, bevelEnabled: false });
  for (const [x, z, turn, lean] of [
    [0.36, 0.3, 0.4, -1.3],
    [0.24, 0.41, 2.2, -1.62],
    [0.44, 0.2, 4, -1.5],
  ])
    kit.at(x, 1.14, z, turn, () => kit.shape(bit, 'solid', 0x3f7f78, [0, 0, 0], WHOLE, [lean, 0, 0]));
  bit.dispose();
}
