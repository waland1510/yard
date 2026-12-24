import * as THREE from 'three';
import { type Coat, type Girth, type Grid, knit, plates, scales, skin, type Tube, tube, vec, woven } from './cast-hide';
import { makeRng } from './rng';
import { clay, type Field, type Limb, type Lump, sculpt } from './sculpture';
import { lit, type Point, StreetKit, shade } from './street-kit';

const SILVER = 0x9da7b0;
const BRIGHT = 0xbcc5cd;
const SOOT = 0x454c54;
const GULES = 0xb01c1c;
const MURREY = 0x3d0a0d;
const WHITE = 0xe6e1d4;
const IVORY = 0xe9dfc4;
const TALON = 0x2f353b;
const TOP = 1.86;
const FLOOR = 0.07;
const TURN = -0.4;
const LOOK = -1.15;
const ROUND = Math.PI * 2;
const HERE: Point = [0, 0, 0];
const WHOLE: Point = [1, 1, 1];
const MIRROR = new THREE.Matrix4().makeScale(-1, 1, 1);
const GAZE = new THREE.Matrix4()
  .makeRotationFromEuler(new THREE.Euler(0.1, LOOK, 0, 'YXZ'))
  .setPosition(-0.01, 2.27, 0.17);

const cast = (kit: StreetKit, geometry: THREE.BufferGeometry, colour = 0xffffff) =>
  kit.shape(geometry, 'iron', colour, HERE, WHOLE);

const SPIKE = new THREE.ConeGeometry(1, 1, 4, 1, true).translate(0, 0.5, 0);

function spike(
  kit: StreetKit,
  colour: number,
  [from, to]: readonly [THREE.Vector3, THREE.Vector3],
  [wide, thin]: readonly [number, number],
  edge = new THREE.Vector3(0.3, 0.2, 1)
) {
  const run = to.clone().sub(from);
  const across = edge
    .clone()
    .addScaledVector(run, -edge.dot(run) / run.lengthSq())
    .normalize();
  const other = new THREE.Vector3().crossVectors(across, run).normalize().multiplyScalar(-thin);
  const place = new THREE.Matrix4().makeBasis(across.multiplyScalar(wide), run, other).setPosition(from);
  kit.within(place, () => cast(kit, SPIKE, colour));
}

/** The scales of high lie on a dark ground; on low chequers stand in for them. */
function hide(kit: StreetKit, limb: Tube, { high, low }: Record<'high' | 'low', Grid>, ground = 1, hollow = 0) {
  const [sides, rings] = kit.fine ? high : low;
  const chequers = (u: number, v: number) => ((Math.round(u * sides) + Math.round(v * rings)) % 2 ? 1.15 : 0.7);
  cast(kit, skin(limb, [sides, rings], kit.fine ? () => ground : chequers, hollow), SILVER);
}

function spines(kit: StreetKit, { ring, girth }: Tube, [from, to]: readonly [number, number], every: number) {
  for (let s = from; s < to; s += every) {
    const [here, below] = [ring(s), ring(s - 0.1)];
    const back = below(Math.PI).sub(here(Math.PI));
    const tip = here(Math.PI, 0.05 + girth(s) * 0.55).addScaledVector(back, 0.6);
    spike(kit, BRIGHT, [here(Math.PI, -0.02), tip], [0.055, 0.018], back);
  }
}

function digit(kit: StreetKit, path: readonly Point[], thick: number, hook: Point) {
  const { fine } = kit;
  cast(kit, skin(tube(path, [thick, thick * 1.15, thick * 0.9]), fine ? [6, 3] : [4, 1]), SILVER);
  const [knuckle, tip] = path.slice(-2).map(vec);
  const on = tip.clone().add(tip.clone().sub(knuckle).setLength(0.055));
  const talon = [tip.lerp(knuckle, 0.25), on, on.clone().add(vec(hook))].map((at) => at.toArray());
  cast(kit, skin(tube(talon, [thick * 0.8, thick * 0.66, 0.002]), fine ? [5, 4] : [3, 1]), TALON);
}

const SPINE: readonly Point[] = [
  [0.1, 0.06, -0.26],
  [0.09, 0.4, -0.24],
  [0.06, 0.76, -0.14],
  [0, 1.08, -0.01],
  [0, 1.34, 0.01],
  [0.1, 1.56, -0.06],
  [0.19, 1.78, -0.08],
  [0.21, 1.98, -0.02],
  [0.14, 2.14, 0.08],
  [0.01, 2.22, 0.15],
];
const BULK: readonly Girth[] = [
  [0.22, 0.2, 0.2],
  [0.3, 0.27, 0.28],
  [0.215, 0.215, 0.2],
  [0.29, 0.3, 0.25],
  [0.23, 0.22, 0.2],
  [0.155, 0.165, 0.155],
  [0.125, 0.135, 0.13],
  [0.108, 0.118, 0.115],
  [0.1, 0.108, 0.105],
  [0.096, 0.1, 0.1],
];
const CHEST = [TURN, TURN, TURN, TURN, -0.5, -0.65, -0.8, -0.95, -1.05, LOOK].map(
  (yaw): Point => [Math.sin(yaw), 0, Math.cos(yaw)]
);

function torso(kit: StreetKit) {
  const { fine } = kit;
  const trunk = tube(SPINE, BULK, CHEST);
  const { long } = trunk;
  hide(kit, trunk, { high: [10, 16], low: [8, 11] }, 0.35, 0.06);
  spines(kit, trunk, [0.4, long - 0.04], fine ? 0.1 : 0.2);
  const front: Pick<Coat, 'columns' | 'span' | 'row'> = fine
    ? { columns: 6, span: [-0.92, 0.92], row: 0.36 }
    : { columns: 2, span: [-ROUND / 8, ROUND / 8], row: 0.6 };
  cast(kit, plates(trunk, { from: 0.06, to: long - 0.06, ...front }), SILVER);
  if (fine)
    cast(kit, scales(trunk, { from: 0.14, to: long, columns: 10, span: [0.86, ROUND - 0.86], row: 0.46 }), SILVER);
}

const THIGH: readonly Point[] = [
  [0.47, 0.5, 0.22],
  [0.45, 0.56, 0.14],
  [0.38, 0.56, -0.02],
  [0.27, 0.48, -0.19],
  [0.13, 0.38, -0.31],
];
const SHIN: readonly Point[] = [
  [0.42, 0.13, -0.08],
  [0.43, 0.26, -0.03],
  [0.45, 0.42, 0.07],
  [0.45, 0.57, 0.08],
];
const FOOT: readonly Point[] = [
  [0.42, 0.2, -0.13],
  [0.42, 0.155, 0.02],
  [0.42, 0.14, 0.18],
  [0.42, 0.115, 0.29],
];

function hindLeg(kit: StreetKit) {
  const { fine } = kit;
  const thigh = tube(THIGH, [0.03, 0.115, [0.18, 0.21, 0.18], [0.21, 0.26, 0.21], 0.2]);
  const shin = tube(SHIN, [0.075, 0.064, [0.1, 0.088, 0.11], 0.1], [[0, 0, 1]]);
  hide(kit, thigh, { high: [10, 7], low: [6, 5] });
  cast(kit, skin(shin, fine ? [9, 6] : [5, 3]), SILVER);
  cast(kit, skin(tube(FOOT, [0.045, 0.065, [0.095, 0.07, 0.07], 0.05]), fine ? [9, 4] : [5, 2]), SILVER);
  for (const [x, z, yaw] of [
    [0.35, 0.2, -0.5],
    [0.42, 0.22, 0],
    [0.49, 0.2, 0.5],
  ]) {
    const [dx, dz] = [Math.sin(yaw), Math.cos(yaw)];
    const toe: Point[] = [
      [x, 0.13, z],
      [x + dx * 0.12, 0.15, z + dz * 0.12],
      [x + dx * 0.23, 0.12, z + dz * 0.23],
    ];
    digit(kit, toe, 0.05, [0, -0.085, 0]);
  }
  if (!fine) return;
  cast(kit, scales(thigh, { from: 0.1, to: thigh.long - 0.05, columns: 11, span: [0, ROUND], row: 0.42 }), SILVER);
  cast(kit, plates(shin, { from: 0.05, to: 0.36, columns: 4, span: [-1.15, 1.15], row: 0.7 }), SILVER);
}

function arm(kit: StreetKit, path: readonly Point[], front: Point) {
  const limb = tube(path, [0.03, 0.068, 0.06, 0.092, 0.155, 0.15], [front]);
  const { long } = limb;
  hide(kit, limb, { high: [9, 10], low: [6, 6] });
  if (!kit.fine) return;
  cast(kit, plates(limb, { from: long * 0.24, to: long * 0.52, columns: 4, span: [-1.2, 1.2], row: 0.8 }), SILVER);
  cast(kit, scales(limb, { from: long * 0.56, to: long * 0.92, columns: 9, span: [0, ROUND], row: 0.4 }), SILVER);
}

function arms(kit: StreetKit) {
  const shielding: Point[] = [
    [0.48, 1.04, 0.63],
    [0.49, 1.055, 0.54],
    [0.53, 1.06, 0.35],
    [0.5, 1.1, 0.18],
    [0.3, 1.2, 0.1],
    [0.12, 1.24, 0.02],
  ];
  arm(kit, shielding, [0, 1, 0.3]);
  for (const x of [-0.065, 0, 0.065]) {
    const toe: Point[] = [
      [0.485 + x * 0.6, 1.05, 0.54],
      [0.48 + x, 1.07, 0.64],
      [0.48 + x * 1.2, 1.03, 0.72],
    ];
    digit(kit, toe, 0.036, [0, -0.085, -0.01]);
  }
  const raised: Point[] = [
    [-0.74, 1.47, 0.36],
    [-0.65, 1.4, 0.3],
    [-0.54, 1.19, 0.2],
    [-0.46, 1.06, 0.06],
    [-0.3, 1.18, -0.04],
    [-0.12, 1.26, -0.04],
  ];
  arm(kit, raised, [-0.2, 0, 1]);
  for (const [rise, z] of [
    [0.17, 0.3],
    [0.04, 0.37],
    [-0.09, 0.4],
  ]) {
    const toe: Point[] = [
      [-0.68, 1.43 + rise * 0.3, z],
      [-0.8 + rise * 0.2, 1.46 + rise * 0.9, z + 0.04],
      [-0.9 + rise * 0.3, 1.41 + rise * 1.3, z + 0.07],
    ];
    digit(kit, toe, 0.039, [-0.02, -0.11, 0.01]);
  }
  digit(
    kit,
    [
      [-0.63, 1.38, 0.31],
      [-0.65, 1.31, 0.36],
      [-0.71, 1.26, 0.38],
    ],
    0.032,
    [-0.04, -0.07, 0]
  );
  spike(kit, BRIGHT, [vec([-0.47, 1.06, 0.06]), vec([-0.6, 0.93, -0.06])], [0.05, 0.03]);
  spike(kit, BRIGHT, [vec([0.52, 1.08, 0.2]), vec([0.66, 1.04, 0])], [0.05, 0.03]);
}

const TAIL: readonly Point[] = [
  [-1, -0.2, 0.74],
  [-0.9, -0.38, 0.74],
  [-0.96, -0.62, 0.72],
  [-0.72, -0.84, 0.74],
  [-0.3, -0.87, 0.72],
  [0.2, -0.77, 0.72],
  [0.62, -0.6, 0.76],
  [0.9, -0.34, 0.5],
  [0.95, -0.02, 0.06],
  [0.76, 0.17, -0.38],
  [0.42, 0.27, -0.54],
  [0.13, 0.36, -0.36],
];
const TAPER = [0.026, 0.036, 0.046, 0.055, 0.062, 0.069, 0.077, 0.086, 0.096, 0.115, 0.145, 0.19];
const INWARD = TAIL.map(([x, , z], i): Point => (i > 8 ? [0, -1, 0] : [-x, -0.6, -z]));

const BARB = woven(
  [0, 1, 0, -0.5, -0.3, 0, 0, 0.05, 0, 0.5, -0.3, 0, 0, 0.3, 0.3, 0, 0.3, -0.3],
  [1.1, 0.95, 0.3, 0.95, 1.15, 1.15].flatMap((tone) => [tone, tone, tone]),
  [0, 1, 4, 1, 2, 4, 2, 3, 4, 3, 0, 4, 1, 0, 5, 2, 1, 5, 3, 2, 5, 0, 3, 5]
).toNonIndexed();
BARB.computeVertexNormals();

function tail(kit: StreetKit) {
  const { fine } = kit;
  const coil = tube(TAIL, TAPER, INWARD);
  const { long } = coil;
  hide(kit, coil, { high: [6, 28], low: [6, 20] }, 0.55);
  if (fine) cast(kit, scales(coil, { from: 0.06, to: long, columns: 6, span: [0.4, ROUND + 0.4], row: 0.8 }), SILVER);
  spines(kit, coil, [0.5, long - 0.3], fine ? 0.14 : 0.3);
  kit.within(new THREE.Matrix4().makeRotationZ(0.5).setPosition(-0.99, -0.22, 0.74), () =>
    kit.shape(BARB, 'iron', SILVER, HERE, [0.22, 0.27, 0.22])
  );
}

const WRIST: Point = [0.52, 0.98, -0.2];
const FINGERS: readonly (readonly [bow: Point, tip: Point])[] = [
  [
    [0.6, 1.44, -0.14],
    [0.9, 1.72, -0.12],
  ],
  [
    [0.96, 1.36, -0.08],
    [1.34, 1.24, -0.1],
  ],
  [
    [1.02, 1, -0.08],
    [1.38, 0.62, -0.12],
  ],
  [
    [0.86, 0.72, -0.12],
    [1.04, 0.1, -0.18],
  ],
];
const FLANK: readonly [Point, Point] = [
  [0.3, 0.32, -0.2],
  [0.1, -0.5, -0.12],
];

function wing(kit: StreetKit) {
  const { fine } = kit;
  const worn = (u: number) => 0.5 + 0.6 * Math.abs(Math.sin(u * ROUND));
  const bone = (path: readonly Point[], girths: readonly number[], rings: number) =>
    cast(kit, skin(tube(path, girths), [fine ? 6 : 3, rings], worn), BRIGHT);
  const ribs = [...FINGERS, FLANK].map(([bow, tip]) => new THREE.QuadraticBezierCurve3(vec(WRIST), vec(bow), vec(tip)));
  bone(
    [HERE, [0.16, 0.14, -0.1], [0.32, 0.34, -0.18], [0.45, 0.68, -0.21], WRIST],
    [0.12, 0.082, 0.064, 0.048, 0.058],
    fine ? 9 : 5
  );
  for (const rib of ribs.slice(0, FINGERS.length)) {
    const claw = rib.getPoint(1).addScaledVector(rib.getTangent(1), 0.09);
    const joints = [0, 0.22, 0.45, 0.6, 0.85].map((t) => rib.getPoint(t).toArray());
    bone([...joints, claw.toArray()], [0.052, 0.028, 0.04, 0.026, 0.02, 0.003], fine ? 10 : 4);
  }
  bone(
    [
      [0.5, 0.97, -0.17],
      [0.47, 1.12, -0.1],
      [0.5, 1.22, -0.05],
    ],
    [0.04, 0.028, 0.003],
    fine ? 4 : 2
  );
  const [red, dark, silver, soot] = [GULES, MURREY, SILVER, SOOT].map(shade);
  for (let i = 1; i < ribs.length; i++) {
    const [a, b] = [ribs[i - 1], ribs[i]];
    const pull = i === ribs.length - 1 ? 0.16 : 0.24;
    for (const inner of [true, false]) {
      const sail = (s: number, v: number) => {
        const u = inner ? s : 1 - s;
        const slack = Math.sin(Math.PI * u);
        const out = 0.03 + 0.97 * v * (1 - pull * slack);
        const at = a.getPoint(out).lerp(b.getPoint(out), u);
        at.z -= 0.13 * slack * v + (inner ? 0 : 0.012);
        return at;
      };
      const tone = (s: number, v: number) => {
        const taut = Math.min(1, Math.sin(Math.PI * s) * 1.6);
        if (inner) return dark.clone().lerp(red, 0.2 + 0.8 * taut * (0.35 + 0.65 * v));
        return soot.clone().lerp(silver, 0.35 + 0.65 * taut);
      };
      cast(kit, knit(fine ? [6, 5] : [2, 2], sail, tone));
    }
  }
}

const SKULL: (Lump | Limb)[] = [
  { at: [0, 0.03, -0.02], size: [0.115, 0.1, 0.16] },
  { from: [0, 0.015, 0.1], to: [0, 0, 0.36], thick: [0.085, 0.05] },
  { at: [0.036, 0.045, 0.355], size: [0.03, 0.036, 0.042] },
  { at: [0, -0.03, 0.405], size: [0.034, 0.06, 0.032] },
  { from: [0.066, 0.085, 0.19], to: [0.112, 0.14, -0.07], thick: [0.02, 0.036] },
  { from: [0.06, 0.02, 0.28], to: [0.105, 0.005, 0.06], thick: [0.012, 0.03] },
  { at: [0.09, -0.05, -0.01], size: [0.045, 0.085, 0.085] },
  { from: [0.066, -0.038, 0.08], to: [0.042, -0.043, 0.34], thick: [0.024, 0.018] },
  { from: [0.06, -0.1, 0], to: [0.03, -0.3, 0.27], thick: [0.04, 0.026] },
  { at: [0, -0.31, 0.29], size: [0.042, 0.034, 0.036] },
  { from: [0, -0.12, 0], to: [0, -0.32, 0.25], thick: [0.04, 0.022] },
  { at: [0, -0.09, 0.05], size: [0.05, 0.06, 0.07] },
];

function skullField(): Field {
  const bone = clay(SKULL, 0.026);
  return (x, y, z) => {
    const side = Math.abs(x);
    const socket = Math.sqrt((side - 0.105) ** 2 + (y - 0.066) ** 2 + (z - 0.12) ** 2);
    const nostril = Math.sqrt((side - 0.052) ** 2 + (y - 0.05) ** 2 + (z - 0.385) ** 2);
    const pits = 0.03 * Math.max(0, 1 - socket / 0.045) + 0.02 * Math.max(0, 1 - nostril / 0.024);
    return bone(side, y, z) + pits;
  };
}

const skull = skullField();

function redThroat(geometry: THREE.BufferGeometry): THREE.BufferGeometry {
  const { position, normal, color } = geometry.attributes;
  const [red, dark] = [shade(GULES), shade(MURREY)];
  for (let i = 0; i < position.count; i++) {
    const [y, z] = [position.getY(i), position.getZ(i)];
    if (z < 0.03 || z > 0.36 || y > -0.03) continue;
    const aboveJaw = (y + 0.1) * 0.8 + z * 0.6 > 0.004;
    const intoGape = y < -0.1 ? normal.getY(i) * 0.8 + normal.getZ(i) * 0.6 : -normal.getY(i);
    if (z < 0.12 ? !aboveJaw || y > -0.05 : intoGape < 0.55) continue;
    const { r, g, b } = dark.clone().lerp(red, z * 2);
    color.setXYZ(i, r, g, b);
  }
  return geometry;
}

const HORN: readonly Point[] = [
  [0.06, 0.1, -0.05],
  [0.1, 0.19, -0.16],
  [0.13, 0.23, -0.31],
  [0.14, 0.33, -0.45],
];
const TONGUE: readonly Point[] = [
  [0, -0.12, 0.06],
  [0, -0.17, 0.2],
  [0, -0.19, 0.34],
  [0, -0.15, 0.44],
  [0, -0.08, 0.47],
];
const EAR: Point = [0.1, -0.02, -0.05];
const RAYS: readonly Point[] = [
  [0.2, 0.15, -0.27],
  [0.25, 0.01, -0.32],
  [0.2, -0.13, -0.26],
];

function ear(kit: StreetKit) {
  const root = vec(EAR);
  for (const ray of RAYS) spike(kit, BRIGHT, [root, vec(ray)], [0.026, 0.02]);
  const fan = new THREE.CatmullRomCurve3(RAYS.map(vec));
  for (const way of [1, -1]) {
    const web = (s: number, v: number) => {
      const u = way > 0 ? s : 1 - s;
      return root.clone().lerp(fan.getPoint(u), v * (0.62 + 0.14 * Math.cos(u * 4 * Math.PI)));
    };
    cast(
      kit,
      knit([kit.fine ? 8 : 4, 1], web, (_, v) => 0.35 + 0.65 * v),
      GULES
    );
  }
}

function head(kit: StreetKit) {
  const { fine } = kit;
  const bone = sculpt(skull, {
    low: [-0.17, -0.38, -0.22],
    high: [0.17, 0.2, 0.47],
    cell: fine ? 0.027 : 0.06,
    colour: shade(BRIGHT),
    patina: shade(SOOT),
  });
  cast(kit, redThroat(bone));
  const lick: Girth[] = [0.03, [0.036, 0.018, 0.018], [0.032, 0.015, 0.015], [0.02, 0.012, 0.012], 0.011];
  cast(kit, skin(tube(TONGUE, lick), fine ? [7, 10] : [4, 4]), 0xc4201f);
  spike(kit, 0xc4201f, [vec([0, -0.09, 0.468]), vec([0, 0.005, 0.482])], [0.034, 0.014], vec([0, 0, 1]));
  spike(kit, BRIGHT, [vec([0, 0.04, 0.32]), vec([0, 0.13, 0.345])], [0.028, 0.02]);
  spike(kit, BRIGHT, [vec([0, -0.32, 0.29]), vec([0, -0.43, 0.24])], [0.026, 0.02]);
  for (const z of [0.06, -0.06]) spike(kit, BRIGHT, [vec([0, 0.11, z]), vec([0, 0.21, z - 0.07])], [0.03, 0.014]);
  for (const place of [new THREE.Matrix4(), MIRROR]) {
    kit.within(place, () => {
      const rings = [0.046, 0.036, 0.042, 0.033, 0.038, 0.029, 0.032, 0.022, 0.014, 0.003];
      cast(kit, skin(tube(HORN, fine ? rings : [0.044, 0.036, 0.026, 0.003]), fine ? [7, 18] : [4, 4]), BRIGHT);
      ear(kit);
      spike(kit, BRIGHT, [vec([0.09, -0.11, -0.03]), vec([0.13, -0.21, -0.12])], [0.03, 0.02]);
      spike(kit, IVORY, [vec([0.036, -0.045, 0.37]), vec([0.034, -0.135, 0.375])], [0.015, 0.015]);
      spike(kit, IVORY, [vec([0.028, -0.285, 0.285]), vec([0.032, -0.2, 0.305])], [0.014, 0.014]);
      if (!fine) return;
      for (const z of [0.3, 0.245, 0.19, 0.14])
        spike(kit, IVORY, [vec([0.05, -0.045, z]), vec([0.048, -0.094, z + 0.004])], [0.012, 0.012]);
      for (const t of [0.72, 0.54]) {
        const from = vec([0.052 - 0.02 * t, -0.08 - 0.2 * t, 0.27 * t]);
        spike(kit, IVORY, [from, from.clone().add(vec([0.004, 0.055, 0.025]))], [0.011, 0.011]);
      }
    });
  }
}

const HEATER: readonly Point[] = [
  [0, 0, 0],
  [0.12, 0.13, 0],
  [0.21, 0.28, 0],
  [0.265, 0.46, 0],
  [0.28, 0.64, 0],
  [0.28, 0.82, 0],
];

function shield(kit: StreetKit) {
  const { fine } = kit;
  const outline = new THREE.CatmullRomCurve3(HEATER.map(vec));
  const bowed = (x: number, y: number, out = 0.05) => new THREE.Vector3(x, y, out - x * x * 1.1);
  const field = (u: number, v: number) => {
    const { x, y } = outline.getPoint(v);
    return bowed((u * 2 - 1) * x, y);
  };
  const bar = (x0: number, y0: number, x1: number, y1: number) => (u: number, v: number) =>
    bowed(x0 + (x1 - x0) * u, y0 + (y1 - y0) * v, 0.062);
  const rim = (path: THREE.Vector3[], rings: number) => {
    const bead = tube(
      path.map((at) => at.toArray()),
      [0.022, 0.022],
      [[0, 0, -1]]
    );
    cast(kit, skin(bead, [fine ? 5 : 3, rings]), SILVER);
  };
  cast(
    kit,
    knit(fine ? [8, 8] : [4, 5], field, (_, v) => 0.72 + 0.28 * v),
    WHITE
  );
  cast(kit, knit([2, 1], bar(-0.055, 0.06, 0.055, 0.82)), GULES);
  cast(kit, knit([6, 1], bar(-0.262, 0.44, 0.262, 0.55)), GULES);
  const edge = (side: number) => HEATER.map(([x, y]) => bowed(side * x, y));
  rim([...edge(-1).slice(1).reverse(), ...edge(1)], fine ? 18 : 8);
  rim([bowed(-0.28, 0.82), bowed(0, 0.82), bowed(0.28, 0.82)], fine ? 4 : 2);
}

const MASSES: readonly (readonly [...Point, reach: number])[] = [
  [0.09, 0.4, -0.24, 0.28],
  [0.06, 0.76, -0.14, 0.2],
  [0, 1.1, 0, 0.27],
  [0.04, 1.42, -0.02, 0.18],
  [0.19, 1.78, -0.08, 0.12],
  [-0.01, 2.27, 0.17, 0.15],
  [0.31, 0.54, 0.15, 0.17],
  [-0.31, 0.54, -0.1, 0.17],
];

/** Only walls cast shadows on a wet night, so the statue carries its own. */
function sooted(geometry: THREE.BufferGeometry): THREE.BufferGeometry {
  const { position, normal, color } = geometry.attributes;
  const [at, facing, tone] = [position.array, normal.array, color.array];
  for (let i = 0; i < at.length; i += 3) {
    let shut = Math.max(0, -facing[i + 1]) * 0.3;
    for (const [x, y, z, reach] of MASSES) {
      const dx = x - at[i];
      const dy = y - at[i + 1];
      const dz = z - at[i + 2];
      const toward = dx * facing[i] + dy * facing[i + 1] + dz * facing[i + 2];
      const far = Math.sqrt(dx * dx + dy * dy + dz * dz);
      if (toward > 0 && far > reach * 1.04) shut += (toward * reach * reach) / far ** 3;
    }
    const open = 1 - 0.75 * Math.min(1, shut);
    for (let k = i; k < i + 3; k++) tone[k] *= open;
  }
  return geometry;
}

function statue(fine: boolean): THREE.BufferGeometry {
  const kit = new StreetKit(fine);
  kit.box('iron', 0x59616a, HERE, [1.42, FLOOR, 1.36], 0x3c4249);
  torso(kit);
  kit.at(0, 0, 0, TURN, () => {
    hindLeg(kit);
    kit.within(MIRROR, () => hindLeg(kit));
  });
  arms(kit);
  tail(kit);
  kit.at(0.24, 1.34, -0.14, 0, () => wing(kit));
  kit.within(MIRROR.clone().setPosition(-0.1, 1.34, -0.22), () => wing(kit));
  kit.within(GAZE, () => head(kit));
  kit.at(0.46, FLOOR, 0.6, 0.12, () => shield(kit));
  return sooted(kit.layer('iron').geometry());
}

type Profile = readonly (readonly [half: number, y: number])[];

const FOOTING: Profile = [
  [0.85, 0],
  [0.85, 0.15],
  [0.82, 0.18],
  [0.77, 0.2],
  [0.77, 0.36],
  [0.795, 0.385],
  [0.79, 0.42],
  [0.75, 0.45],
  [0.7, 0.465],
  [0.67, 0.5],
  [0.64, 0.55],
];
const DIE: Profile = [0.55, 0.67, 0.7, 0.95, 1.18, 1.29, 1.32, 1.44].map((y) => [0.64, y]);
const CORNICE: Profile = [
  [0.64, 1.44],
  [0.67, 1.455],
  [0.675, 1.485],
  [0.65, 1.51],
  [0.665, 1.55],
  [0.72, 1.59],
  [0.78, 1.63],
  [0.8, 1.68],
  [0.8, 1.78],
  [0.77, 1.81],
  [0.71, TOP],
  [0, TOP],
];
const ROUGH: Profile = [
  [0.85, 0],
  [0.85, 0.15],
  [0.77, 0.2],
  [0.77, 0.36],
  [0.795, 0.4],
  [0.64, 0.55],
  [0.64, 1.44],
  [0.675, 1.47],
  [0.65, 1.51],
  [0.8, 1.66],
  [0.8, 1.78],
  [0.71, TOP],
];
const PLAIN = [0, 0.36, 0.7];
const PANELLED = [0, 0.14, 0.18, 0.34, 0.5, 0.66, 0.82, 0.86];

function dressed(profile: Profile, stops: readonly number[], sunk = 0): THREE.BufferGeometry {
  const rng = makeRng(profile.length * 31 + stops.length);
  const grid = [stops.length * 4, profile.length - 1] as const;
  const washed = Array.from({ length: grid[0] }, () => 0.35 + 0.65 * rng());
  const [stone, moss] = [new THREE.Color(1, 1, 1), new THREE.Color(0.55, 0.66, 0.5)];
  const node = (u: number, v: number) => {
    const [i, j] = [Math.round(u * grid[0]), Math.round(v * grid[1])];
    return { i, j, stop: i % stops.length };
  };
  const block = knit(
    grid,
    (u, v) => {
      const { i, j, stop } = node(u, v);
      const [half, y] = profile[j];
      const inset = sunk && stop > 1 && stop < stops.length - 1 && j > 1 && j < grid[1] - 1 ? sunk : 0;
      const turn = Math.floor(i / stops.length) * (Math.PI / 2);
      return new THREE.Vector3((stops[stop] * 2 - 1) * half, y, half - inset).applyAxisAngle(
        THREE.Object3D.DEFAULT_UP,
        turn
      );
    },
    (u, v) => {
      const { i, j } = node(u, v);
      const [, y] = profile[j];
      const damp = THREE.MathUtils.smoothstep(0.5 - y, 0, 0.5);
      const drip = y > 0.6 && y < 1.5 ? 1 - (1 - washed[i]) * ((y - 0.6) / 0.85) : 1;
      return stone
        .clone()
        .lerp(moss, damp * washed[i] * 0.7)
        .multiplyScalar(drip * (1 - 0.3 * damp) * (0.72 + 0.3 * washed[(i * 7 + j * 3) % washed.length]));
    },
    true
  ).toNonIndexed();
  block.computeVertexNormals();
  return block;
}

const PLINTH = {
  high: [dressed(FOOTING, PLAIN), dressed(DIE, PANELLED, 0.03), dressed(CORNICE, PLAIN)],
  low: [dressed(ROUGH, [0])],
};

const statues = new Map<boolean, THREE.BufferGeometry>();

export function cityDragon(kit: StreetKit): void {
  const { fine } = kit;
  for (const block of PLINTH[fine ? 'high' : 'low']) kit.shape(block, 'trim', 0xb5ad9e, HERE, WHOLE);
  const known = statues.get(fine) ?? statue(fine);
  statues.set(fine, known);
  kit.at(0, TOP, 0, 0, () => {
    kit.shape(known, fine ? 'iron' : 'solid', 0xffffff, HERE, WHOLE);
    kit.within(GAZE, () => {
      for (const x of [-0.088, 0.088]) kit.bud('glow', lit(0xffa01c, 1.5), [x, 0.064, 0.124], 0.021, 0.3);
    });
  });
}
