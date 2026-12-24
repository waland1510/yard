import * as THREE from 'three';
import { FINE_RING } from '../front-shapes';
import { modelled } from '../modelled';
import { lit, type Point, type StreetKit } from '../street-kit';

type Tone = readonly [number, number, number];
type Surface = (up: number, turn: number, x: number) => Tone;

const mix = (a: Tone, b: Tone, k: number): Tone => [
  a[0] + (b[0] - a[0]) * k,
  a[1] + (b[1] - a[1]) * k,
  a[2] + (b[2] - a[2]) * k,
];
const step = (from: number, to: number, x: number) => THREE.MathUtils.smoothstep(x, from, to);

const jupiter: Surface = (up, turn) => {
  const wave = up + Math.sin(turn * 5) * 0.025;
  const band = 0.5 + 0.5 * Math.sin(wave * 17);
  const ground = mix([0.97, 0.84, 0.64], [0.66, 0.34, 0.17], band * (1 - Math.abs(up) * 0.5));
  const storm = Math.exp(-(((up + 0.3) / 0.13) ** 2) - ((turn - 1.9) / 0.34) ** 2);
  return mix(ground, [0.9, 0.2, 0.08], Math.min(1, storm * 1.3));
};
const saturn: Surface = (up) => mix([0.98, 0.86, 0.6], [0.8, 0.58, 0.32], 0.5 + 0.5 * Math.sin(up * 13));
const earth: Surface = (up, turn) => {
  const land = Math.sin(turn * 2 + up * 2.4) + Math.sin(turn * 3.3 - up * 5) * 0.7 + Math.cos(up * 6 + turn) * 0.5;
  const ground = mix([0.06, 0.26, 0.72], [0.2, 0.52, 0.2], step(0.25, 0.5, land));
  return mix(ground, [0.95, 0.97, 1], Math.max(step(0.78, 0.88, Math.abs(up)), step(1.25, 1.6, land)));
};
const mars: Surface = (up, turn) =>
  mix(
    mix([0.86, 0.3, 0.12], [0.52, 0.16, 0.08], step(0, 0.9, Math.sin(turn * 3 + up * 4))),
    [1, 0.94, 0.88],
    step(0.8, 0.9, up)
  );
const venus: Surface = (up, turn) => mix([1, 0.86, 0.56], [0.86, 0.6, 0.3], 0.5 + 0.5 * Math.sin(up * 9 + turn * 2));
const mercury: Surface = (up, turn) =>
  mix([0.66, 0.6, 0.62], [0.36, 0.33, 0.38], step(-0.3, 0.8, Math.sin(turn * 5) * Math.cos(up * 7)));
const moon: Surface = (up, turn) =>
  mix([0.98, 0.95, 0.84], [0.72, 0.68, 0.62], step(0.2, 0.9, Math.sin(turn * 3 + 1) * Math.cos(up * 4)));

interface Globe {
  at: Point;
  radius: number;
  surface: Surface;
  /** Which way the light comes from. */
  light: Point;
  /** How dark its night is. */
  night?: number;
  tilt?: number;
}

function globe(kit: StreetKit, { at, radius, surface, light, night = 0.2, tilt = 0.2 }: Globe, detail: number) {
  const ball = new THREE.SphereGeometry(1, detail, Math.round(detail * 0.7));
  const { position } = ball.attributes;
  const way = new THREE.Vector3(...light).normalize();
  const lean = new THREE.Euler(0.25, 0, tilt);
  const point = new THREE.Vector3();
  const tones = new Float32Array(position.count * 3);
  for (let i = 0; i < position.count; i++) {
    point.fromBufferAttribute(position, i);
    const tone = surface(point.y, Math.atan2(point.x, point.z), point.x);
    const day = night + (1 - night) * step(-0.12, 0.62, point.applyEuler(lean).dot(way));
    const rim = 1 - 0.3 * (1 - Math.max(0, point.z)) ** 2;
    tones.set(
      tone.map((part) => part ** 2.2 * day * rim * 1.15),
      i * 3
    );
  }
  ball.setAttribute('color', new THREE.BufferAttribute(tones, 3));
  kit.shape(ball, 'solid', 0xffffff, at, [radius, radius, radius], [0.25, 0, tilt]);
  ball.dispose();
}

const BRASS = lit(0xd9a04a, 0.72);
const LIT_BRASS = lit(0xf4c878, 0.95);

interface Orbit {
  radius: number;
  /** Radians a second. */
  speed: number;
  from: number;
  out: number;
  bodies: readonly {
    angle: number;
    size: number;
    surface: Surface;
    night?: number;
    tilt?: number;
    rings?: boolean;
    moon?: boolean;
  }[];
}

export const ORBITS: readonly Orbit[] = [
  { radius: 3.95, speed: 0.17, from: 0.7, out: 1.9, bodies: [{ angle: 0, size: 0.42, surface: mercury }] },
  { radius: 5.25, speed: 0.115, from: 3.6, out: 1.9, bodies: [{ angle: 0, size: 0.68, surface: venus }] },
  {
    radius: 7,
    speed: 0.08,
    from: 5.55,
    out: 1.9,
    bodies: [{ angle: 0, size: 0.95, surface: earth, moon: true, night: 0.26 }],
  },
  { radius: 8.75, speed: 0.058, from: 1.35, out: 1.9, bodies: [{ angle: 0, size: 0.6, surface: mars }] },
  {
    radius: 11.05,
    speed: 0.03,
    from: 2.6,
    out: 2.1,
    bodies: [
      { angle: 0, size: 1.7, surface: saturn, rings: true, tilt: 0.42 },
      { angle: 3.35, size: 1.95, surface: jupiter, tilt: 0.1 },
    ],
  },
];

const SATURN_RINGS = [
  [1.42, 0x9a7a4e, 0.1],
  [1.66, 0xf0d29a, 0.15],
  [1.92, 0xc79a62, 0.11],
  [2.1, 0xf4dfae, 0.05],
] as const;

/** Light comes from the hub, so each globe can carry its own day and night. */
export function orbitShape({ radius, out, bodies }: Orbit, detail: number): THREE.BufferGeometry {
  return modelled((kit) => {
    for (const { angle, size, surface, night, tilt = 0.3, rings, moon: hasMoon } of bodies) {
      const [x, y] = [Math.cos(angle) * radius, Math.sin(angle) * radius];
      kit.rod('solid', BRASS, [Math.cos(angle) * 1.2, Math.sin(angle) * 1.2, out - 0.35], [x, y, out - 0.1], 0.075);
      kit.rod(
        'solid',
        LIT_BRASS,
        [Math.cos(angle) * 1.2, Math.sin(angle) * 1.2, out - 0.29],
        [x, y, out - 0.04],
        0.035
      );
      const sunny: Point = [-x, -y, radius * 0.75];
      globe(kit, { at: [x, y, out], radius: size, surface, light: sunny, night, tilt }, size > 1 ? detail * 2 : detail);
      if (rings)
        for (const [reach, tone, wide] of SATURN_RINGS) {
          const hoop = new THREE.TorusGeometry(reach, wide, 3, detail * 3);
          kit.shape(hoop, 'solid', lit(tone, 0.95), [x, y, out], [size, size, size * 0.12], [1.18, 0.12, 0]);
          hoop.dispose();
        }
      if (!hasMoon) continue;
      const away: Point = [x - Math.sin(angle) * 1.55, y + Math.cos(angle) * 1.55, out + 0.25];
      kit.shape(FINE_RING, 'solid', BRASS, [x, y, out], [1.55, 1.55, 0.35]);
      globe(kit, { at: away, radius: 0.3, surface: moon, light: sunny }, detail);
    }
  });
}

/** One moon for each of London's cabins, from new at the foot to full at the top. */
export function moonPhases(count: number, reach: number, detail: number): THREE.BufferGeometry {
  return modelled((kit) => {
    for (let i = 0; i < count; i++) {
      const angle = Math.PI / 2 + (i / count) * Math.PI * 2;
      const age = Math.PI - (i / count) * Math.PI * 2;
      const at: Point = [Math.cos(angle) * reach, Math.sin(angle) * reach, 0];
      const light: Point = [-Math.sin(age + Math.PI), 0, Math.cos(age + Math.PI) + 0.12];
      globe(kit, { at, radius: 0.74, surface: moon, light, night: 0.07, tilt: 0 }, detail);
      kit.shape(FINE_RING, 'solid', BRASS, at, [0.84, 0.84, 0.6]);
    }
  });
}
