import * as THREE from 'three';
import { complexion, EYES, ears, relief, SKULL, skullPoint } from './figure-heads';
import { type Grain, hill, mix, Sculpt, smooth, station } from './figure-sculpt';
import { thinned } from './fugitive-cloth';

/** Change them together: hats and masks expect his eyes where these two put them. */
export const HEAD_SIZE = 1.1;
export const HEAD_DROP = -0.069;

const BASE = SKULL[0][0];
const HEIGHT = SKULL[SKULL.length - 1][0] - BASE;

interface Plan {
  rows: readonly number[];
  columns: number;
  /** How much closer together the columns stand at the front than at the back. */
  crowding: number;
  chart: { width: number; height: number };
  mask: readonly [rows: number, columns: number];
}

const PLANS: Record<Grain, Plan> = {
  near: {
    rows: Array.from({ length: 52 }, (_, r) => BASE + HEIGHT * (r / 51)),
    columns: 65,
    crowding: 0.42,
    chart: { width: 512, height: 256 },
    mask: [22, 144],
  },
  far: {
    rows: [
      BASE,
      -0.041,
      -0.027,
      -0.008,
      0.006,
      0.0115,
      0.018,
      0.027,
      0.037,
      0.048,
      0.06,
      0.071,
      0.082,
      0.093,
      0.112,
      0.145,
      0.176,
      BASE + HEIGHT,
    ],
    columns: 25,
    crowding: 0.7,
    chart: { width: 256, height: 128 },
    mask: [8, 48],
  },
};

const turnAt = (u: number, grain: Grain) => {
  const even = (u * 2 - 1) * Math.PI;
  return even - PLANS[grain].crowding * Math.sin(even);
};

function profile(angle: number, y: number) {
  const [x, , z] = skullPoint(angle, y);
  const front = Math.cos(angle);
  return { x, z: z + (front > 0 ? relief(x, y) * smooth(0.1, 0.6, front) : 0), front };
}

export function onFace(x: number, y: number, out = 0): readonly [number, number, number] {
  const [across, up] = [x / HEAD_SIZE, (y - HEAD_DROP) / HEAD_SIZE];
  const angle = Math.asin(Math.min(1, Math.abs(across) / station(SKULL, up)[1]) ** (1 / 0.92)) * Math.sign(across);
  return [x, y, profile(angle, up).z * HEAD_SIZE + out];
}

export function faceGeometry(grain: Grain) {
  const { rows, columns } = PLANS[grain];
  const geometry = new Sculpt()
    .sheet(
      rows.length,
      columns,
      (r, c) => {
        const y = rows[r];
        const { x, z } = profile(turnAt(c / (columns - 1), grain), y);
        return { x, y, z };
      },
      false
    )
    .finish();
  const uv = rows.map((y) => Array.from({ length: columns }, (_, c) => [c / (columns - 1), (y - BASE) / HEIGHT]));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv.flat(2), 2));
  return geometry;
}

const charts = new Map<Grain, Uint8Array>();

function paintChart(grain: Grain) {
  const { width, height } = PLANS[grain].chart;
  const pixels = new Uint8Array(width * height * 4);
  for (let row = 0; row < height; row++) {
    const y = BASE + HEIGHT * (row / (height - 1));
    for (let column = 0; column < width; column++) {
      const { x, front } = profile(turnAt(column / (width - 1), grain), y);
      const wide = Math.abs(x);
      const face = smooth(0.2, 0.6, front);
      const hairs = 0.75 + 0.25 * Math.sin(column * 2.1 + row * 1.3);
      const arch = 0.0905 - ((wide - 0.031) / 0.021) ** 2 * 0.0035 + smooth(0.034, 0.05, wide) * -0.002;
      const brow = face * hill(y, arch, 0.0036) * smooth(0.009, 0.014, wide) * smooth(0.054, 0.046, wide) * hairs;
      const jaw = smooth(0.034, 0.004, y) * smooth(-0.047, -0.03, y) * smooth(-0.1, 0.35, front);
      const stubble = 0.1 * jaw * (1 - hill(wide, 0, 0.02) * hill(y, 0.0115, 0.009));
      const nostril = face * hill(wide, 0.0072, 0.0034) * hill(y, 0.0265, 0.003);
      const light = (1 - 0.78 * brow) * (1 - stubble) * (1 - 0.6 * nostril);
      complexion(x, y, front).forEach((tone, i) => {
        const cool = i === 2 ? 1 + 0.05 * jaw : 1;
        pixels[(row * width + column) * 4 + i] = Math.min(255, Math.round(tone * light * cool * 228));
      });
      pixels[(row * width + column) * 4 + 3] = 255;
    }
  }
  return pixels;
}

export function facePicture(grain: Grain) {
  const { width, height } = PLANS[grain].chart;
  const chart = charts.get(grain) ?? paintChart(grain);
  charts.set(grain, chart);
  const texture = new THREE.DataTexture(chart, width, height);
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  return texture;
}

export const earGeometry = (grain: Grain) => ears(new Sculpt(), grain).finish();

export const neckGeometry = (grain: Grain) =>
  new Sculpt()
    .tube(
      [
        [-0.2, 0.066],
        [-0.13, 0.056],
        [-0.06, 0.052],
        [0.02, 0.05],
      ].map(([y, r]) => ({ at: [0, y, -0.022 + y * 0.08] as const, rx: r, ry: r })),
      grain === 'near' ? 16 : 10
    )
    .finish();

function patch(
  sculpt: Sculpt,
  rows: number,
  columns: number,
  at: (u: number, v: number) => { x: number; y: number; out: number }
) {
  return sculpt.sheet(
    rows,
    columns,
    (r, c) => {
      const { x, y, out } = at((c / (columns - 1)) * 2 - 1, (r / (rows - 1)) * 2 - 1);
      return { x, y, z: eyeball(x, y) + out };
    },
    false
  );
}

const eyeball = (x: number, y: number) => {
  const [across, up] = [Math.abs(x) - EYES.apart, y - EYES.up];
  return 0.0828 - across * 0.16 - (across ** 2 + up ** 2) * 14;
};

const opening = (u: number) => 0.0066 * (1 - Math.abs(u) ** 2.3);

export function eyeGeometry(part: 'white' | 'iris' | 'pupil' | 'lid', grain: Grain) {
  const near = grain === 'near';
  const sculpt = new Sculpt();
  for (const side of [-1, 1]) {
    const middle = side * EYES.apart;
    if (part === 'white') {
      patch(sculpt, near ? 5 : 3, near ? 11 : 7, (u, v) => ({
        x: middle + u * 0.0152,
        y: EYES.up + v * opening(u),
        out: 0,
      }));
    } else if (part === 'lid') {
      patch(sculpt, near ? 3 : 2, near ? 13 : 7, (u, v) => ({
        x: middle + u * 0.0162,
        y: EYES.up + 0.0004 + opening(u * 0.98) + v * 0.0012,
        out: 0.0014 + (1 - v * v) * 0.0008,
      }));
    } else {
      const radius = part === 'iris' ? 0.0062 : 0.003;
      patch(sculpt, near ? 9 : 4, near ? 9 : 4, (u, v) => {
        const [x, y] = [u * Math.sqrt(1 - (v * v) / 2) * radius, v * Math.sqrt(1 - (u * u) / 2) * radius];
        return { x: middle + x, y: EYES.up + Math.min(y, 0.0058), out: part === 'iris' ? 0.0007 : 0.0012 };
      });
    }
  }
  return sculpt.finish();
}

export function maskGeometry(grain: Grain) {
  const [rows, columns] = PLANS[grain].mask;
  const sculpt = new Sculpt().sheet(rows, columns, (r, c) => {
    const angle = turnAt(c / columns, grain);
    const front = Math.cos(angle);
    const [low, high] = [mix(0.062, 0.041, smooth(-0.2, 0.8, front)), mix(0.082, 0.099, smooth(-0.2, 0.8, front))];
    const edge = r === 0 || r === rows - 1;
    const up = Math.min(1, Math.max(0, (r - 1) / (rows - 3)));
    const { x: bare } = profile(angle, 0.07);
    const nose = 0.012 * hill(bare, 0, 0.014) * (1 - up);
    const y = mix(low + nose, high, up);
    const { x, z } = profile(angle, y);
    const hole = ((Math.abs(x) - EYES.apart) / 0.0205) ** 2 + ((y - EYES.up) / 0.0128) ** 2;
    const cut = front > 0 ? smooth(1.2, 0.8, hole) : 0;
    const crease = 0.0008 * Math.sin(angle * 9 + y * 160) * smooth(0.5, -0.2, front);
    const out = edge ? -0.001 : 0.0036 + crease - 0.012 * cut;
    const size = Math.hypot(x, z) || 1;
    return { x: x * (1 + out / size), y, z: z * (1 + out / size) };
  });
  for (const side of [-1, 1]) {
    sculpt.tube(
      thinned([0, 0.25, 0.5, 0.75, 1], grain).map((down) => ({
        at: [side * (0.006 + down * 0.026), 0.076 - down * 0.075, -0.111 - 0.013 * Math.sin(down * 2.4)] as const,
        rx: 0.0095 * (1 - 0.3 * down),
        ry: 0.0026,
      })),
      grain === 'near' ? 8 : 5
    );
  }
  return sculpt.finish();
}
