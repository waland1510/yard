import * as THREE from 'three';
import { beanie, bowler, brim, cap, cowl, helmet, wizard } from './figure-hats';
import { beard, bob, bun, crop, curls, figureHead, long, tail } from './figure-heads';
import { type Grain, hill, mix, Sculpt, smooth, type Tone } from './figure-sculpt';

const pick = (grain: Grain, near: number, far: number) => (grain === 'near' ? near : far);

function white(geometry: THREE.BufferGeometry) {
  const colours = new Float32Array(geometry.attributes.position.count * 3).fill(1);
  geometry.setAttribute('color', new THREE.BufferAttribute(colours, 3));
  return geometry;
}

const limb = (grain: Grain) =>
  new Sculpt()
    .tube(
      [
        [-0.03, 0.5],
        [0.05, 0.98],
        [0.95, 0.8],
        [1.03, 0.4],
      ].map(([y, r]) => ({ at: [0, y, 0] as const, rx: r, ry: r })),
      pick(grain, 7, 6)
    )
    .finish();

function canopy(grain: Grain) {
  const [gores, split] = [8, pick(grain, 3, 2)];
  const columns = gores * split;
  const rings = grain === 'near' ? [0.02, 0.35, 0.65, 0.87, 1] : [0.02, 0.6, 1];
  const height = (r: number) => 0.27 * (1 - r ** 2.1);
  const sculpt = new Sculpt();
  sculpt.sheet(rings.length, columns, (row, c) => {
    const reach = rings[rings.length - 1 - row];
    const angle = (c / columns) * Math.PI * 2;
    const slack = Math.sin(((c % split) / split) * Math.PI);
    const out = reach * (1 - 0.07 * slack * reach);
    return {
      x: Math.sin(angle) * out,
      y: height(reach) + 0.02 * slack * reach,
      z: Math.cos(angle) * out,
      tone: 0.86 + 0.18 * slack - 0.1 * reach,
    };
  });
  if (grain === 'near') {
    for (let i = 0; i < gores; i++) {
      const angle = (i / gores) * Math.PI * 2;
      const end = [Math.sin(angle), 0, Math.cos(angle)] as const;
      sculpt.bar(
        [end[0] * 0.5, height(0.5) - 0.012, end[2] * 0.5],
        [end[0] * 1.02, -0.008, end[2] * 1.02],
        0.006,
        0.005,
        3,
        0.3
      );
    }
  }
  return sculpt.bar([0, 0.26, 0], [0, 0.35, 0], 0.012, 0.004, 5, 0.25).finish();
}

function wheel(grain: Grain) {
  const sculpt = new Sculpt();
  const columns = pick(grain, 24, 14);
  const rim = (radius: number, thick: number, tone: Tone) =>
    sculpt.sheet(4, columns, (r, c) => {
      const [turn, angle] = [(r / 3) * Math.PI * 2 + Math.PI / 4, (c / columns) * Math.PI * 2];
      const reach = radius + Math.sin(turn) * thick;
      return { x: Math.cos(turn) * thick, y: Math.sin(angle) * reach, z: Math.cos(angle) * reach, tone };
    });
  rim(0.965, 0.045, 0.1);
  for (let i = 0; i < pick(grain, 9, 4); i++) {
    const angle = (i / pick(grain, 9, 4)) * Math.PI;
    const [y, z] = [Math.sin(angle) * 0.93, Math.cos(angle) * 0.93];
    sculpt.bar([0, -y, -z], [0, y, z], 0.006, 0.006, 3, 0.75);
  }
  return sculpt.ball(0, 0, 0, 0.12, 0.06, 0.06, 6, 4, 0.5).finish();
}

function bike(grain: Grain) {
  const around = pick(grain, 6, 4);
  const [crank, seat, head] = [
    [0, 0.3, -0.04],
    [0, 0.79, -0.19],
    [0, 0.86, 0.36],
  ] as const;
  const sculpt = new Sculpt()
    .bar(crank, seat, 0.017, 0.016, around)
    .bar([0, 0.77, -0.18], head, 0.016, 0.017, around)
    .bar(crank, [0, 0.75, 0.39], 0.02, 0.019, around)
    .bar([0, 0.7, 0.4], [0, 0.93, 0.345], 0.021, 0.021, around)
    .bar([0, 0.93, 0.345], [0, 1.02, 0.35], 0.014, 0.014, around, 0.2)
    .bar(seat, [0, 0.91, -0.22], 0.012, 0.012, around, 0.35)
    .bar([-0.27, 1.03, 0.33], [0.27, 1.03, 0.33], 0.012, 0.012, around, 0.2);
  for (const side of [-1, 1]) {
    sculpt
      .bar([side * 0.045, 0.7, 0.405], [side * 0.05, 0.33, 0.52], 0.012, 0.009, around)
      .bar([side * 0.03, 0.3, -0.06], [side * 0.05, 0.33, -0.52], 0.01, 0.008, around)
      .bar([side * 0.03, 0.75, -0.18], [side * 0.05, 0.33, -0.52], 0.009, 0.008, around)
      .bar([side * 0.27, 1.03, 0.335], [side * 0.275, 1.035, 0.22], 0.017, 0.016, around, 0.1);
  }
  const rows = pick(grain, 7, 4);
  sculpt.sheet(rows, 6, (r, c) => {
    const along = r / (rows - 1);
    const [z, angle] = [mix(-0.35, -0.08, along), (c / 6) * Math.PI * 2];
    const wide = mix(0.074, 0.02, smooth(0.1, 0.75, along)) * smooth(-0.15, 0.12, along);
    return { x: Math.sin(angle) * wide, y: 0.915 + Math.cos(angle) * 0.022 + 0.012 * along, z, tone: 0.12 };
  });
  if (grain === 'near') {
    for (const [z, from, to] of [
      [0.52, 0.2, 2.1],
      [-0.52, 1.0, 3.3],
    ]) {
      sculpt.sheet(
        8,
        3,
        (r, c) => {
          const angle = mix(from, to, r / 7);
          const lift = 0.352 + 0.006 * (1 - Math.abs(c - 1));
          return { x: (1 - c) * 0.024, y: 0.33 + Math.sin(angle) * lift, z: z + Math.cos(angle) * lift, tone: 0.14 };
        },
        false
      );
    }
    sculpt.tube(
      [-0.052, -0.044].map((x) => ({ at: [x, 0.3, -0.04] as const, rx: 0.088, ry: 0.088, tone: 0.3 })),
      12,
      'x'
    );
  }
  return sculpt.finish();
}

function pigeon(grain: Grain) {
  const body: readonly (readonly [z: number, y: number, rx: number, ry: number, tone: Tone])[] = [
    [-0.235, 0.105, 0.024, 0.005, 0.38],
    [-0.21, 0.108, 0.034, 0.008, 0.45],
    [-0.135, 0.115, 0.03, 0.022, 0.82],
    [-0.085, 0.122, 0.052, 0.045, 1.05],
    [-0.02, 0.128, 0.066, 0.06, 1],
    [0.045, 0.138, 0.062, 0.062, 0.92],
    [0.085, 0.165, 0.044, 0.05, [0.62, 0.62, 0.78]],
    [0.105, 0.198, 0.029, 0.031, [0.5, 0.74, 0.62]],
    [0.117, 0.225, 0.024, 0.025, [0.56, 0.6, 0.72]],
    [0.13, 0.247, 0.0235, 0.0235, 0.62],
    [0.15, 0.25, 0.016, 0.017, 0.62],
    [0.16, 0.248, 0.006, 0.007, 0.9],
    [0.184, 0.239, 0.003, 0.003, 0.3],
  ];
  const rings = grain === 'near' ? body : body.filter((_, i) => i % 2 === 0);
  const sculpt = new Sculpt().tube(
    rings.map(([z, y, rx, ry, tone]) => ({ at: [0, y, z] as const, rx, ry, tone })),
    pick(grain, 9, 6),
    'z'
  );
  for (const side of [-1, 1]) {
    sculpt.bar([side * 0.024, 0.085, 0.015], [side * 0.026, 0.005, 0.02], 0.008, 0.004, 4, [1.5, 0.55, 0.5]);
    if (grain === 'far') continue;
    sculpt.bar([side * 0.026, 0.006, 0.0], [side * 0.03, 0.005, 0.048], 0.003, 0.004, 3, [1.5, 0.55, 0.5]);
    sculpt.ball(side * 0.0205, 0.254, 0.138, 0.0045, 0.005, 0.005, 5, 4, [1.5, 0.4, 0.12]);
  }
  return sculpt.finish();
}

function wing(grain: Grain) {
  const [rows, columns] = [pick(grain, 7, 4), pick(grain, 5, 3)];
  return new Sculpt()
    .sheet(
      rows,
      columns,
      (r, c) => {
        const [along, back] = [r / (rows - 1), c / (columns - 1)];
        const chord = mix(0.15, 0.06, along ** 1.6);
        const lead = 0.075 - 0.06 * along ** 2;
        const bars = hill(back, 0.62, 0.09) + hill(back, 0.88, 0.07);
        return {
          x: along * 0.24,
          y: 0.012 * Math.sin(Math.PI * back) * (1 - along * 0.6),
          z: lead - back * chord,
          tone: 0.95 - 0.55 * bars * smooth(1, 0.75, along) - 0.5 * smooth(0.72, 1, along),
        };
      },
      false
    )
    .finish();
}

// A soft contact patch without a texture or an extra screen pass on phones.
function shade(grain: Grain) {
  const patch = new THREE.RingGeometry(0, 1, pick(grain, 12, 10), 3);
  const positions = patch.getAttribute('position');
  const colours = new Float32Array(positions.count * 4).fill(1);
  for (let i = 0; i < positions.count; i++) {
    const radius = Math.hypot(positions.getX(i), positions.getY(i));
    colours[i * 4 + 3] = 1 - THREE.MathUtils.smoothstep(radius, 0.08, 1);
  }
  patch.setAttribute('color', new THREE.BufferAttribute(colours, 4));
  return patch.rotateX(-Math.PI / 2);
}

export function contactMaterial() {
  return new THREE.MeshBasicMaterial({
    color: 0x080a17,
    vertexColors: true,
    opacity: 0.58,
    transparent: true,
    depthWrite: false,
  });
}

function scarf(grain: Grain) {
  const [rows, columns] = [pick(grain, 6, 4), pick(grain, 14, 8)];
  const sculpt = new Sculpt().sheet(rows, columns, (r, c) => {
    const [turn, angle] = [(r / (rows - 1)) * Math.PI * 2, (c / columns) * Math.PI * 2];
    const sag = 0.03 * Math.max(0, Math.cos(angle)) + 0.007 * Math.sin(angle * 2 + 0.7);
    const thick = 0.027 * (1 + 0.14 * Math.sin(angle * 6 + Math.sin(turn)));
    const [wide, deep] = [0.079 + Math.sin(turn) * thick, 0.082 + Math.sin(turn) * thick];
    return {
      x: Math.sin(angle) * wide,
      y: 1.485 - sag + Math.cos(turn) * thick * 1.35,
      z: Math.cos(angle) * deep - 0.006 + sag * 0.6,
      tone: 0.86 + 0.16 * Math.cos(turn) + 0.09 * Math.sin(angle * 6),
    };
  });
  for (const [x, low, lean] of [
    [0.045, 1.13, 0.03],
    [-0.03, 1.24, -0.03],
  ]) {
    sculpt.tube(
      [1.46, 1.36, mix(1.36, low, 0.5), low + 0.02, low].map((y, i) => ({
        at: [x + lean * (1.46 - y), y, mix(0.095, 0.15, smooth(1.46, 1.3, y)) - 0.02 * smooth(1.25, 1.1, y)] as const,
        rx: 0.04 + 0.004 * i,
        ry: i === 4 ? 0.004 : 0.012,
        tone: i === 3 ? 0.62 : 0.98,
      })),
      pick(grain, 8, 5)
    );
  }
  return sculpt.finish();
}

/** The top of its handle is the origin; one unit tall, to be scaled to its kind. */
function bag(grain: Grain) {
  const sculpt = new Sculpt().block([0, -1, 0], [0.32, 0.72, 0.9], { top: 0.92, belly: 0.16 });
  const steps = pick(grain, 7, 4);
  for (const side of [-1, 1]) {
    const handle = Array.from({ length: steps }, (_, i) => {
      const angle = (i / (steps - 1)) * Math.PI;
      return [side * mix(0.1, 0.02, Math.sin(angle)), -0.29 + Math.sin(angle) * 0.29, Math.cos(angle) * 0.24] as const;
    });
    for (let i = 1; i < steps; i++) sculpt.bar(handle[i - 1], handle[i], 0.02, 0.02, 3, 0.6);
  }
  if (grain === 'near') sculpt.block([0, -0.42, 0], [0.33, 0.13, 0.92], { belly: 0.02, tone: 0.78 });
  return sculpt.finish();
}

function rucksack(grain: Grain) {
  const sculpt = new Sculpt()
    .block([0, 0.98, -0.215], [0.29, 0.43, 0.17], { top: 0.88, belly: 0.1 })
    .block([0, 1.01, -0.3], [0.22, 0.2, 0.07], { belly: 0.16, tone: 0.84 });
  const strap = [
    [1.37, -0.14],
    [1.455, -0.06],
    [1.445, 0.055],
    [1.33, 0.142],
    [1.17, 0.13],
    [1.06, 0.03],
  ] as const;
  for (const side of [-1, 1]) {
    const line = grain === 'near' ? strap : strap.filter((_, i) => i !== 1);
    sculpt.sheet(
      line.length,
      2,
      (r, c) => {
        const [y, z] = line[line.length - 1 - r];
        const out = y > 1.4 ? 0.01 : 0.012;
        return {
          x: side * 0.115 + (c - 0.5) * 0.052,
          y: y + (y > 1.4 ? out : 0),
          z: z + (z > 0 ? out : -out),
          tone: 0.6,
        };
      },
      false
    );
  }
  return sculpt.finish();
}

function buggy(grain: Grain) {
  const around = pick(grain, 5, 4);
  const sculpt = new Sculpt()
    .bar([-0.24, 0, 0], [0.24, 0, 0], 0.017, 0.017, around, 0.12)
    .block([0, -0.62, 0.42], [0.4, 0.2, 0.5], { top: 1.05, belly: 0.05, tone: 0.8 });
  for (const side of [-1, 1]) {
    sculpt
      .bar([side * 0.24, 0, 0], [side * 0.24, -0.86, 0.72], 0.012, 0.012, around, 0.35)
      .bar([side * 0.24, -0.86, 0.18], [side * 0.24, -0.42, 0.42], 0.012, 0.012, around, 0.35);
    for (const [z, r] of [
      [0.2, 0.13],
      [0.76, 0.1],
    ]) {
      sculpt.tube(
        [-0.022, -0.022, 0.022, 0.022].map((x, i) => {
          const size = i % 3 === 0 ? r * 0.2 : r;
          return { at: [side * 0.26 + x, r - 1.0, z] as const, rx: size, ry: size, tone: 0.1 };
        }),
        pick(grain, 12, 7),
        'x'
      );
    }
  }
  const [rows, columns] = [pick(grain, 6, 4), pick(grain, 7, 4)];
  sculpt.sheet(
    rows,
    columns,
    (r, c) => {
      const [turn, across] = [mix(-0.25, 1.75, r / (rows - 1)), (c / (columns - 1)) * 2 - 1];
      const reach = 0.33 * (1 - 0.05 * Math.cos(r * 3));
      return {
        x: across * 0.225,
        y: -0.44 + Math.sin(turn) * reach * (1 - 0.18 * across * across),
        z: 0.42 - Math.cos(turn) * reach * (1 - 0.1 * across * across),
        tone: r % 2 ? 0.88 : 1.05,
      };
    },
    false
  );
  return sculpt.finish();
}

function suitcase(grain: Grain) {
  const sculpt = new Sculpt()
    .block([0, 0.06, 0], [0.36, 0.5, 0.21], { belly: 0.01, foot: 0.8 })
    .bar([-0.075, 1.02, -0.07], [0.075, 1.02, -0.07], 0.014, 0.014, 5, 0.12);
  for (const side of [-1, 1]) {
    sculpt.bar([side * 0.07, 0.5, -0.07], [side * 0.07, 1.02, -0.07], 0.008, 0.008, 4, 0.4);
    sculpt.tube(
      [side * 0.12, side * 0.16].map((x) => ({ at: [x, 0.035, -0.08] as const, rx: 0.036, ry: 0.036, tone: 0.1 })),
      pick(grain, 8, 5),
      'x'
    );
  }
  if (grain === 'near') for (const y of [0.2, 0.33, 0.46]) sculpt.block([0, y, 0], [0.365, 0.02, 0.215], { tone: 0.7 });
  return sculpt.finish();
}

export const SHAPES = {
  ball: (grain) => new Sculpt().ball(0, 0, 0, 1, 1, 1, pick(grain, 9, 8), pick(grain, 6, 5)).finish(),
  box: () => white(new THREE.BoxGeometry()),
  leaf: () => white(new THREE.CircleGeometry(1, 5).scale(0.7, 1, 1)),
  limb,
  head: figureHead,
  crop,
  bob,
  long,
  bun,
  tail,
  curls,
  beard,
  bowler,
  brim,
  beanie,
  cap,
  wizard,
  helmet,
  cowl,
  scarf,
  bag,
  rucksack,
  buggy,
  suitcase,
  canopy,
  bike,
  wheel,
  pigeon,
  wing,
  shade,
} satisfies Record<string, (grain: Grain) => THREE.BufferGeometry>;

export type Shape = keyof typeof SHAPES;
