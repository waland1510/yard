import * as THREE from 'three';
import type { Vec } from './figure-maths';
import { blend, type Grain, hill, mix, Sculpt, smooth, type Tone } from './figure-sculpt';
import type { QualityTier } from './post-processing';
import { WATER_LEVEL } from './serpentine';

const TAU = Math.PI * 2;
const ROOT: Vec = [0.27, 0.1, 0];

interface Plumage {
  body: Tone;
  shade: Tone;
  bill: Tone;
  neck: readonly (readonly [x: number, y: number, up: number, side: number, part?: 'face' | 'bill'])[];
  feathered: boolean;
}

const INK: Tone = [0.012, 0.01, 0.012];

const SWAN: Plumage = {
  body: [0.8, 0.79, 0.74],
  shade: [0.4, 0.42, 0.47],
  bill: [0.72, 0.18, 0.025],
  neck: [
    [0.25, 0.08, 0.105, 0.115],
    [0.41, 0.18, 0.1, 0.098],
    [0.5, 0.31, 0.077, 0.075],
    [0.505, 0.45, 0.062, 0.061],
    [0.44, 0.58, 0.053, 0.053],
    [0.385, 0.71, 0.048, 0.048],
    [0.395, 0.835, 0.046, 0.046],
    [0.465, 0.905, 0.05, 0.049],
    [0.54, 0.91, 0.056, 0.053],
    [0.597, 0.885, 0.049, 0.046],
    [0.631, 0.866, 0.039, 0.036, 'face'],
    [0.662, 0.846, 0.028, 0.031, 'bill'],
    [0.732, 0.806, 0.017, 0.029, 'bill'],
    [0.777, 0.783, 0.009, 0.023, 'bill'],
    [0.793, 0.775, 0, 0, 'face'],
  ],
  feathered: true,
};

const CYGNET: Plumage = {
  body: [0.34, 0.3, 0.25],
  shade: [0.16, 0.14, 0.13],
  bill: [0.05, 0.05, 0.055],
  neck: [
    [0.2, 0.09, 0.1, 0.12],
    [0.31, 0.19, 0.1, 0.105],
    [0.375, 0.33, 0.082, 0.084],
    [0.39, 0.47, 0.07, 0.07],
    [0.43, 0.575, 0.078, 0.076],
    [0.5, 0.61, 0.084, 0.08],
    [0.57, 0.585, 0.068, 0.065],
    [0.615, 0.56, 0.046, 0.045, 'bill'],
    [0.69, 0.525, 0.024, 0.036, 'bill'],
    [0.735, 0.505, 0, 0, 'bill'],
  ],
  feathered: false,
};

function feather(sculpt: Sculpt, root: Vec, reach: Vec, way: Vec, wide: number, tones: readonly [Tone, Tone]) {
  const over = new THREE.Vector3(...reach).cross(new THREE.Vector3(...way)).normalize();
  sculpt.sheet(5, 4, (r, c) => {
    const u = r / 4;
    const angle = (c / 4) * TAU;
    const out = wide * [0.6, 1, 0.95, 0.62, 0][r];
    const [a, b] = [Math.sin(angle) * out, Math.cos(angle) * 0.006 * (r === 4 ? 0 : 1)];
    return {
      x: root[0] + reach[0] * u + way[0] * a + over.x * b,
      y: root[1] + reach[1] * u + way[1] * a + over.y * b,
      z: root[2] + reach[2] * u + way[2] * a + over.z * b,
      tone: blend(tones[0], tones[1], smooth(0.75, 0, u) * 0.55 + (Math.cos(angle) < -0.5 ? 0.4 : 0)),
    };
  });
}

function hull({ body, shade, feathered }: Plumage, near: boolean) {
  const sculpt = new Sculpt();
  const [rows, columns] = near ? [18, 16] : [8, 8];
  sculpt.sheet(rows, columns, (r, c) => {
    const u = r / (rows - 1);
    const angle = (c / columns) * TAU;
    const full =
      Math.sin(Math.min(1, u * 1.45 + 0.02) * Math.PI * 0.5) ** 0.85 * (1 - 0.9 * smooth(0.82, 1.03, u) ** 1.7);
    const [up, out] = [Math.cos(angle), Math.sin(angle)];
    const back = 0.15 + 0.07 * hill(u, 0.5, 0.3);
    return {
      x: mix(-0.6, 0.45, u),
      y: mix(0.3, 0.1, smooth(0, 0.4, u)) + up * (up > 0 ? back : 0.14) * full,
      z: out * 0.225 * full,
      tone: blend(body, shade, smooth(0.35, -0.5, up) * 0.8),
    };
  });
  const wing = (u: number) => {
    const full = smooth(-0.15, 0.55, u) * Math.sqrt(1 - u ** 5);
    return { x: mix(-0.5, 0.26, u), y: mix(0.33, 0.22, u), z: 0.13 + 0.03 * Math.sin(u * Math.PI), full };
  };
  for (const side of [1, -1]) {
    sculpt.sheet(near ? 11 : 6, near ? 10 : 6, (r, c) => {
      const steps = near ? 10 : 5;
      const angle = (c / (near ? 10 : 6)) * TAU;
      const { x, y, z, full } = wing(r / steps);
      const size = r === steps ? 0 : full;
      return {
        x,
        y: y + Math.cos(angle) * 0.115 * size,
        z: side * z + Math.sin(angle) * 0.075 * size,
        tone: blend(body, shade, smooth(0.2, -0.8, Math.cos(angle)) * 0.6),
      };
    });
    if (!near || !feathered) continue;
    for (const [row, count] of [7, 8, 8, 7].entries()) {
      const angle = mix(2.05, 0.35, row / 3);
      for (let j = 0; j < count; j++) {
        const u = mix(0.8, 0.2, (j + (row % 2) * 0.5) / count);
        const { x, y, z, full } = wing(u);
        const [up, out] = [Math.cos(angle) * full, Math.sin(angle) * full];
        const long = mix(0.13, 0.3, row / 3) * mix(1.15, 0.85, u);
        feather(
          sculpt,
          [x, y + up * 0.117, side * (z + out * 0.078)],
          [-long, 0.015 + 0.05 * (1 - u) + 0.012 * row, side * (0.02 - 0.05 * (1 - u))],
          [0, -Math.sin(angle), side * Math.cos(angle)],
          mix(0.038, 0.05, row / 3),
          [body, shade]
        );
      }
    }
  }
  if (near) {
    for (let i = 0; i < 7; i++) {
      const across = (i / 6) * 2 - 1;
      feather(sculpt, [-0.5, 0.29, across * 0.05], [-0.18, 0.06, across * 0.06], [0, 0.1, 1], 0.03, [body, shade]);
    }
  }
  return sculpt.finish();
}

function swanNeck({ body, shade, bill, neck }: Plumage, near: boolean) {
  const last = neck.length - 1;
  const line = new THREE.CatmullRomCurve3(neck.map(([x, y]) => new THREE.Vector3(x, y, 0)));
  const [rows, columns] = near ? [last * 3 + 1, 12] : [neck.length, 6];
  const sculpt = new Sculpt();
  const spot = new THREE.Vector3();
  const ahead = new THREE.Vector3();
  sculpt.sheet(rows, columns, (r, c) => {
    const place = (r / (rows - 1)) * last;
    const i = Math.min(last - 1, Math.floor(place));
    const k = place - i;
    line.getPoint(place / last, spot);
    line.getTangent(place / last, ahead);
    const angle = (c / columns) * TAU;
    const [up, out] = [
      Math.cos(angle) * mix(neck[i][2], neck[i + 1][2], k),
      Math.sin(angle) * mix(neck[i][3], neck[i + 1][3], k),
    ];
    const part = neck[Math.round(place)][4];
    const plain = blend(body, shade, smooth(0.1, -0.9, Math.cos(angle)) * 0.45);
    return {
      x: spot.x - ahead.y * up - ROOT[0],
      y: spot.y + ahead.x * up - ROOT[1],
      z: out,
      tone: part === 'bill' ? bill : part === 'face' ? INK : plain,
    };
  });
  const [x, y, , side] = neck[last - 5];
  for (const each of [1, -1]) {
    sculpt.ball(
      x + 0.028 - ROOT[0],
      y - 0.002 - ROOT[1],
      each * side * 0.94,
      0.009,
      0.009,
      0.006,
      near ? 8 : 4,
      near ? 6 : 3,
      INK
    );
  }
  return sculpt.finish();
}

function bird(plumage: Plumage, grain: Grain) {
  const near = grain === 'near';
  return { body: hull(plumage, near), neck: swanNeck(plumage, near) };
}

export function parkSwans(group: THREE.Group, quality: QualityTier = 'high') {
  const grain = quality === 'high' ? 'near' : 'far';
  const down = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82 });
  down.userData.surface = 'none';
  const [swan, cygnet] = [bird(SWAN, grain), bird(CYGNET, grain)];
  const flock = Array.from({ length: 4 }, (_, i) => {
    const adult = i === 0;
    const shape = adult ? swan : cygnet;
    const whole = new THREE.Group();
    whole.name = adult ? 'swan' : 'cygnet';
    const neck = new THREE.Mesh(shape.neck, down);
    neck.position.set(...ROOT);
    whole.add(new THREE.Mesh(shape.body, down), neck);
    whole.traverse((child) => {
      child.castShadow = quality === 'high' && child instanceof THREE.Mesh;
    });
    if (!adult) whole.scale.setScalar(0.476);
    group.add(whole);
    return { whole, neck };
  });
  // Each cygnet follows the same bend a little later. Derive yaw from the
  // tangent so the flock turns around without snapping at the ends of the lake.
  return {
    birds: flock.map(({ whole }) => whole),
    glide(t: number) {
      const portrait = window.innerWidth / window.innerHeight < 0.64;
      const radius = portrait ? 2.52 : 3.26;
      const spacing = portrait ? 0.287 : 0.244;
      flock.forEach(({ whole, neck }, i) => {
        const phase = t * 0.113 + 0.159 - (i === 0 ? 0 : 0.154 + spacing * i);
        const lane = i % 2 === 0 ? 0 : 0.354;
        whole.position.set(
          radius * Math.sin(phase),
          WATER_LEVEL + 0.011 * Math.sin(2.84 * t + i),
          -11.86 + (2.93 + lane) * Math.cos(phase)
        );
        whole.rotation.set(
          0.038 * Math.sin(2 * t + i),
          Math.atan2((2.93 + lane) * Math.sin(phase), radius * Math.cos(phase)),
          0.019 * Math.cos(t * 2.84 + i),
          'YXZ'
        );
        const glance = Math.sin(t * 0.41 + i * 2) + 0.5 * Math.sin(t * 0.87 + i);
        neck.rotation.set(
          0,
          0.34 * smooth(0.3, 1.2, Math.abs(glance)) * Math.sign(glance),
          0.045 * Math.sin(t * 0.63 + i)
        );
      });
    },
  };
}
