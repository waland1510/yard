import * as THREE from 'three';
import { darker, peg, WHOLE } from '../court-kit';
import { DISC, RING } from '../front-shapes';
import { BALL } from '../goods-shapes';
import type { Profile } from '../lathe';
import type { UvRect } from '../mesh-batch';
import { sawn } from '../pub-signs';
import { bevelled, turned } from '../street-furniture';
import { lit, type Point, type StreetKit } from '../street-kit';

type Knot = readonly [x: number, value: number];

const SIDES = [-1, 1] as const;
const [TAIL, NOSE] = [-2.24, 2.32];
const AXLES = [-1.4, 1.42] as const;
const WHEEL = { y: 0.335, radius: 0.335, arch: 0.4 } as const;
const [BLACK, GLASS, RIM] = [0x17181b, 0x1b2530, 0xc3c9ce];

const line = (knots: readonly Knot[]) => (x: number) => {
  const last = knots.length - 1;
  const next = Math.min(last, Math.max(1, knots.findIndex(([at]) => at >= x) + (x > knots[last][0] ? last + 1 : 0)));
  const slope = (i: number) => {
    const [a, b] = [knots[Math.max(0, i - 1)], knots[Math.min(last, i + 1)]];
    return (b[1] - a[1]) / (b[0] - a[0]);
  };
  const [[x0, y0], [x1, y1]] = [knots[next - 1], knots[next]];
  const wide = x1 - x0;
  const t = Math.min(1, Math.max(0, (x - x0) / wide));
  const [s, u] = [t * t * (3 - 2 * t), t * (1 - t)];
  return y0 + (y1 - y0) * s + wide * u * (slope(next - 1) * (1 - t) - slope(next) * t);
};

const half = line([
  [TAIL, 0.9],
  [-1.9, 0.98],
  [-1.4, 1.01],
  [-0.6, 0.96],
  [0.5, 0.94],
  [1.42, 0.97],
  [1.95, 0.88],
  [2.2, 0.74],
  [NOSE, 0.6],
]);
const shoulder = line([
  [TAIL, 0.88],
  [-1.9, 0.94],
  [-1.4, 0.96],
  [-0.6, 0.86],
  [0.4, 0.8],
  [1, 0.79],
  [1.42, 0.8],
  [1.9, 0.62],
  [2.2, 0.47],
  [NOSE, 0.4],
]);
const spine = line([
  [TAIL, 0.88],
  [-1.6, 0.9],
  [-0.6, 0.9],
  [0.4, 0.84],
  [1, 0.77],
  [1.42, 0.67],
  [1.9, 0.54],
  [2.2, 0.44],
  [NOSE, 0.38],
]);
const sill = line([
  [TAIL, 0.34],
  [-1.9, 0.2],
  [1.9, 0.19],
  [2.2, 0.24],
  [NOSE, 0.29],
]);

function hem(x: number): number {
  const over = AXLES.map((axle) => WHEEL.arch ** 2 - (x - axle) ** 2).find((left) => left > 0);
  return over ? Math.max(sill(x), WHEEL.y + Math.sqrt(over)) : sill(x);
}

const lean = (up: number) => (up < 0.55 ? 0.93 + 0.07 * (up / 0.55) : 1 - 0.09 * ((up - 0.55) / 0.45) ** 1.5);

function flank(x: number, share: number): Point {
  const [low, high] = [hem(x), shoulder(x)];
  const y = low + (high - low) * share;
  return [x, y, half(x) * lean((y - sill(x)) / (high - sill(x)))];
}

function deck(x: number, share: number): Point {
  const [edge, middle] = [shoulder(x), spine(x)];
  const wide = half(x) * lean(1);
  const roll = THREE.MathUtils.smoothstep(Math.abs(share), 0.5, 0.94);
  return [x, middle + (edge - middle) * roll, wide * share];
}

function patch(
  across: readonly number[],
  up: readonly number[],
  spot: (u: number, v: number) => Point,
  turned = false
): THREE.BufferGeometry {
  const position = up.flatMap((v) => across.flatMap((u) => spot(u, v)));
  const uv = up.flatMap((_, j) => across.flatMap((_u, i) => [i / across.length, j / up.length]));
  const index: number[] = [];
  const wide = across.length;
  for (let j = 0; j + 1 < up.length; j++)
    for (let i = 0; i + 1 < wide; i++) {
      const [a, b, c, d] = [j * wide + i, j * wide + i + 1, (j + 1) * wide + i, (j + 1) * wide + i + 1];
      index.push(...(turned ? [a, c, b, b, c, d] : [a, b, c, b, d, c]));
    }
  const made = new THREE.BufferGeometry();
  made.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  made.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  made.setIndex(index);
  made.computeVertexNormals();
  return made;
}

const steps = (from: number, to: number, count: number) =>
  Array.from({ length: count + 1 }, (_, i) => from + ((to - from) * i) / count);

const alongArch = (axle: number) => [
  axle - WHEEL.arch - 0.004,
  ...steps(-1, 1, 14).map((turn) => axle + Math.sin((turn * Math.PI) / 2) * (WHEEL.arch - 0.003)),
  axle + WHEEL.arch + 0.004,
];

const LENGTHS = [
  ...steps(TAIL, AXLES[0] - WHEEL.arch - 0.004, 5).slice(0, -1),
  ...alongArch(AXLES[0]),
  ...steps(AXLES[0] + WHEEL.arch + 0.004, AXLES[1] - WHEEL.arch - 0.004, 12).slice(1, -1),
  ...alongArch(AXLES[1]),
  ...steps(AXLES[1] + WHEEL.arch + 0.004, NOSE, 8).slice(1),
];

const mirrored = (spot: (u: number, v: number) => Point) => (u: number, v: number) => {
  const [x, y, z] = spot(u, v);
  return [x, y, -z] as const;
};

const [SCREEN_FOOT, SCREEN_TOP, REAR_TOP, REAR_FOOT] = [1.12, 0.3, -0.5, -1.62];
const ROOF = 1.16;
const eave = (x: number) => ROOF - 0.05 * ((x + 0.1) / 0.4) ** 2;
const roofHalf = (x: number) => 0.58 - 0.05 * Math.abs(x + 0.1);
const beltHalf = (x: number) => half(x) * 0.88;
const belt = (x: number) => shoulder(x) - 0.015;

const sheet = (a: Point, b: Point, c: Point, d: Point) =>
  patch([0, 1], [0, 1], (u, v) => {
    const mix = (i: number) => (a[i] * (1 - u) + b[i] * u) * (1 - v) + (d[i] * (1 - u) + c[i] * u) * v;
    return [mix(0), mix(1), mix(2)];
  });

const inward = ([ax, ay, az]: Point, [bx, by, bz]: Point, by_: number): Point => [
  ax + (bx - ax) * by_,
  ay + (by - ay) * by_,
  az + (bz - az) * by_,
];

function greenhouse(kit: StreetKit, paint: number) {
  const put = (part: THREE.BufferGeometry, colour: number, lift: Point = [0, 0, 0]) => {
    kit.shape(part, 'iron', colour, lift, WHOLE);
    part.dispose();
  };
  const foot = (x: number, side: number): Point => [x, belt(x), side * beltHalf(x)];
  const top = (x: number, side: number): Point => [x, eave(x), side * roofHalf(x)];
  put(
    patch(steps(REAR_TOP, SCREEN_TOP, 6), steps(1, -1, 8), (x, v) => [
      x,
      eave(x) + 0.03 * (1 - v * v),
      v * roofHalf(x),
    ]),
    paint
  );
  const screen = [foot(SCREEN_FOOT, 1), foot(SCREEN_FOOT, -1), top(SCREEN_TOP, -1), top(SCREEN_TOP, 1)] as const;
  put(sheet(...screen), GLASS);
  const back = [foot(REAR_FOOT, -1), foot(REAR_FOOT, 1), top(REAR_TOP, 1), top(REAR_TOP, -1)] as const;
  put(sheet(...back), paint);
  for (const side of SIDES) {
    const [a, b, c, d] = [foot(SCREEN_FOOT, side), foot(REAR_FOOT, side), top(REAR_TOP, side), top(SCREEN_TOP, side)];
    put(side > 0 ? sheet(b, a, d, c) : sheet(a, b, c, d), GLASS);
    for (const [from, to, thick] of [
      [a, d, 0.024],
      [b, c, 0.05],
      [d, c, 0.022],
      [foot(-0.62, side), top(-0.42, side), 0.036],
    ] as const)
      peg(kit, 'iron', paint, from, to, thick);
    for (let x = REAR_FOOT; x < SCREEN_FOOT - 0.05; x += 0.274)
      peg(kit, 'iron', BLACK, foot(x, side), foot(x + 0.274, side), 0.012);
  }
  peg(kit, 'iron', BLACK, inward(screen[0], screen[1], 0.03), inward(screen[1], screen[0], 0.03), 0.018);
  peg(kit, 'iron', paint, screen[3], screen[2], 0.024);
  for (const at of [0.3, 0.62]) {
    const from: Point = [SCREEN_FOOT - 0.03, belt(SCREEN_FOOT) + 0.03, (0.5 - at) * 1.2];
    peg(kit, 'iron', BLACK, from, [from[0] - 0.42, from[1] + 0.185, from[2] - 0.3], 0.008);
  }
  for (let slat = 0; slat < 7; slat++) {
    const [low, high] = [inward(back[0], back[3], 0.1 + slat * 0.12), inward(back[1], back[2], 0.1 + slat * 0.12)];
    const wide = (high[2] - low[2]) * 0.78;
    kit.slab('iron', BLACK, [low[0] - 0.015, low[1] + 0.028, 0], [0.105, 0.016, wide], [0, 0, 0.42]);
  }
}

const TREAD: Profile = [
  [0.2, -0.12],
  [0.3, -0.12],
  [WHEEL.radius, -0.09],
  [WHEEL.radius, 0.07],
  [0.326, 0.102],
];
const SIDEWALL: Profile = [
  [0.326, 0.102],
  [0.3, 0.12],
  [0.245, 0.122],
  [0.21, 0.105],
];
const DISH: Profile = [
  [0.236, 0.106],
  [0.228, 0.118],
  [0.214, 0.112],
  [0.205, 0.09],
  [0.2, 0.02],
  [0, 0.02],
];
const SPOKE = [
  [-0.052, 0.03],
  [0.052, 0.03],
  [0.03, 0.21],
  [0.012, 0.21],
  [0.006, 0.09],
  [-0.006, 0.09],
  [-0.012, 0.21],
  [-0.03, 0.21],
] as const;

function wheel(kit: StreetKit) {
  const out: Point = [Math.PI / 2, 0, 0];
  // `glow` takes no snow, and the tread lies under the wing.
  kit.shape(turned('supercar tread', TREAD, 32), 'glow', 0x111214, [0, 0, 0], WHOLE, out);
  kit.shape(turned('supercar sidewall', SIDEWALL, 32), 'solid', 0x1d1e21, [0, 0, 0], WHOLE, out);
  kit.shape(turned('supercar dish', DISH, 28), 'iron', 0x4a4f55, [0, 0, 0], WHOLE, out);
  kit.shape(DISC, 'iron', 0x8d9398, [0, 0, 0.03], [0.165, 0.165, 1]);
  kit.slab('iron', 0xc4202a, [-0.13, 0.05, 0.045], [0.07, 0.15, 0.04], [0, 0, 0.3]);
  for (let i = 0; i < 5; i++)
    kit.shape(sawn('supercar spoke', SPOKE, 0.026, 0.005), 'iron', RIM, [0, 0, 0.098], WHOLE, [
      0,
      0,
      (i / 5) * Math.PI * 2,
    ]);
  kit.shape(BALL, 'iron', RIM, [0, 0, 0.104], [0.05, 0.05, 0.022]);
  for (let i = 0; i < 5; i++) {
    const turn = ((i + 0.5) / 5) * Math.PI * 2;
    kit.shape(BALL, 'iron', BLACK, [Math.sin(turn) * 0.034, Math.cos(turn) * 0.034, 0.12], [0.007, 0.007, 0.006]);
  }
}

function arch(kit: StreetKit, axle: number, side: number) {
  const reach = half(axle);
  const lining = (x: number, depth: number): Point => {
    const [px, py, pz] = flank(x, 0);
    return [px, py, side * (pz - depth)];
  };
  const well = patch(alongArch(axle), [0, 0.36], lining, side > 0);
  kit.shape(well, 'solid', 0x0e0f11, [0, 0, 0], WHOLE);
  well.dispose();
  kit.shape(
    DISC,
    'solid',
    0x0b0c0e,
    [axle, WHEEL.y, side * (reach - 0.35)],
    [WHEEL.arch, WHEEL.arch, 1],
    [0, side < 0 ? Math.PI : 0, 0]
  );
  kit.at(axle, WHEEL.y, side * (reach - 0.115), side < 0 ? Math.PI : 0, () => wheel(kit));
}

function lights(kit: StreetKit, paint: number) {
  for (const side of SIDES) {
    const at = (x: number, z: number, lift: number): Point => {
      const [px, py, pz] = deck(x, (side * z) / (half(x) * lean(1)));
      return [px, py + lift, pz];
    };
    const lamp = sheet(
      ...((side > 0
        ? [at(1.78, 0.74, 0.012), at(2.1, 0.62, 0.012), at(2.08, 0.36, 0.012), at(1.76, 0.4, 0.012)]
        : [at(1.76, 0.4, 0.012), at(2.08, 0.36, 0.012), at(2.1, 0.62, 0.012), at(1.78, 0.74, 0.012)]) as [
        Point,
        Point,
        Point,
        Point,
      ])
    );
    kit.shape(lamp, 'iron', 0x20262c, [0, 0, 0], WHOLE);
    lamp.dispose();
    for (const z of [0.46, 0.6]) {
      const [lx, ly, lz] = at(1.93, z, 0.012);
      kit.shape(BALL, 'glow', lit(0xfff4d0, 2.3), [lx, ly, lz], [0.07, 0.014, 0.055], [0, 0, -0.38]);
    }
    kit.shape(BALL, 'pulse', lit(0xffa21c, 2.6), [2.1, 0.4, side * 0.72], [0.05, 0.026, 0.06], [0, side * -0.7, 0]);
    kit.slab('iron', BLACK, [TAIL - 0.012, 0.73, side * 0.52], [0.03, 0.15, 0.6]);
    for (const z of [0.36, 0.52, 0.68])
      kit.slab('glow', lit(z > 0.6 ? 0xffa21c : 0xff3524, 1.8), [TAIL - 0.03, 0.73, side * z], [0.02, 0.09, 0.13]);
    for (const z of [0.16, 0.3]) {
      peg(kit, 'iron', 0x9aa1a6, [TAIL + 0.1, 0.36, side * z], [TAIL - 0.08, 0.36, side * z], 0.055);
      kit.shape(DISC, 'solid', 0x0b0c0e, [TAIL - 0.082, 0.36, side * z], [0.043, 0.043, 1], [0, -Math.PI / 2, 0]);
    }
    kit.slab('iron', BLACK, [2.27, 0.27, side * 0.34], [0.1, 0.075, 0.34], [0, side * -0.22, 0]);
    kit.slab('iron', BLACK, [2.17, 0.258, side * 0.35], [0.38, 0.03, 0.72], [0, side * -0.2, 0.1]);
    const [mx, mz] = [0.92, side * beltHalf(0.92)];
    peg(kit, 'iron', BLACK, [mx, belt(mx), mz], [mx - 0.02, belt(mx) + 0.09, mz + side * 0.13], 0.013);
    kit.shape(bevelled(0.11, 0.095, 0.19, 0.028), 'iron', paint, [mx - 0.03, belt(mx) + 0.11, mz + side * 0.18], WHOLE);
    kit.slab('iron', 0xa9b4bc, [mx - 0.088, belt(mx) + 0.11, mz + side * 0.18], [0.004, 0.066, 0.15]);
  }
  kit.slab('iron', BLACK, [TAIL + 0.02, 0.42, 0], [0.09, 0.3, 1.5]);
  for (const z of [-0.6, -0.45, 0.45, 0.6]) kit.slab('iron', 0x2a2c30, [TAIL - 0.02, 0.31, z], [0.16, 0.16, 0.02]);
}

function doors(kit: StreetKit) {
  for (const side of SIDES) {
    const on = (x: number, share: number): Point => {
      const [px, py, pz] = flank(x, share);
      return [px, py, side * (pz + 0.001)];
    };
    for (const [x0, x1] of [
      [0.86, 0.78],
      [-0.44, -0.34],
    ])
      for (let i = 0; i < 5; i++)
        peg(
          kit,
          'iron',
          BLACK,
          on(x0 + ((x1 - x0) * i) / 5, i / 5),
          on(x0 + ((x1 - x0) * (i + 1)) / 5, (i + 1) / 5),
          0.006
        );
    const vent = sawn(
      'supercar vent',
      [
        [-0.32, 0.12],
        [0.34, -0.02],
        [0.2, -0.13],
        [-0.3, -0.1],
      ],
      0.02,
      0.004
    );
    kit.shape(vent, 'iron', BLACK, on(-0.68, 0.62), WHOLE);
    for (let i = 0; i < 4; i++) {
      const [vx, vy, vz] = on(-0.88 + i * 0.13, 0.6);
      kit.slab('iron', 0x34373c, [vx, vy, vz + side * 0.012], [0.014, 0.17 - i * 0.02, 0.018], [0, 0, 0.35]);
    }
    const [hx, hy, hz] = on(-0.26, 0.72);
    kit.shape(bevelled(0.16, 0.022, 0.02, 0.006), 'iron', BLACK, [hx, hy, hz + side * 0.008], WHOLE);
    for (let x = AXLES[0] + WHEEL.arch + 0.05; x < AXLES[1] - WHEEL.arch - 0.2; x += 0.3) {
      const [ax, , az] = flank(x, 0);
      const [bx, , bz] = flank(x + 0.3, 0);
      peg(kit, 'iron', BLACK, [ax, 0.2, side * az], [bx, 0.2, side * bz], 0.035);
    }
  }
}

export function supercar(kit: StreetKit, paint: number, plate: UvRect) {
  const shares = steps(0, 1, 7);
  const across = steps(-1, 1, 20);
  for (const [part, colour] of [
    [patch(LENGTHS, shares, flank), paint],
    [patch(LENGTHS, shares, mirrored(flank), true), paint],
    [patch(steps(TAIL, NOSE, 34), across, deck, true), paint],
    [
      patch(
        steps(-1, 1, 8),
        [0, 0.5, 1],
        (u, v) => [NOSE, sill(NOSE) + (deck(NOSE, u)[1] - sill(NOSE)) * v, half(NOSE) * lean(v) * u],
        true
      ),
      paint,
    ],
    [
      patch(steps(-1, 1, 8), [0, 0.5, 1], (u, v) => [
        TAIL,
        sill(TAIL) + (deck(TAIL, u)[1] - sill(TAIL)) * v,
        half(TAIL) * lean(v) * u,
      ]),
      paint,
    ],
    [patch(steps(TAIL, NOSE, 20), [-1, 1], (x, v) => [x, sill(x), v * half(x) * 0.93]), BLACK],
  ] as const) {
    kit.shape(part, 'iron', colour, [0, 0, 0], WHOLE);
    part.dispose();
  }
  for (const axle of AXLES) for (const side of SIDES) arch(kit, axle, side);
  greenhouse(kit, paint);
  lights(kit, paint);
  doors(kit);
  for (const side of SIDES) {
    peg(kit, 'iron', BLACK, [-1.86, 0.9, side * 0.52], [-2.02, 1.21, side * 0.52], 0.026);
    kit.shape(bevelled(0.46, 0.14, 0.022, 0.008), 'iron', paint, [-2.02, 1.23, side * 0.96], WHOLE, [0, 0, 0.1]);
  }
  kit.shape(bevelled(0.4, 0.035, 1.92, 0.014), 'iron', darker(paint, 0.94), [-2.02, 1.23, 0], WHOLE, [0, 0, 0.1]);
  kit.at(TAIL - 0.034, 0.52, 0, -Math.PI / 2, () => {
    kit.shape(bevelled(0.44, 0.17, 0.02, 0.006), 'solid', 0xf6f2e6, [0, 0, 0], WHOLE);
    kit.pane(plate, 0, -0.07, 0.012, 0.42, 0.14);
  });
  const [bx, by] = deck(2.12, 0);
  kit.shape(RING, 'iron', RIM, [bx, by + 0.006, 0], [0.045, 0.045, 0.06], [-Math.PI / 2 + 0.3, 0, 0]);
}
