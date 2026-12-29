import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { darker, WHOLE } from './court-kit';
import type { Profile } from './lathe';
import { modelled } from './modelled';
import { BULB, type Layer, type Point, type StreetKit } from './street-kit';
import { glazed, spun } from './wizard-lathe';

const TRUNK: Profile = [
  [0, 0.02],
  [0.07, 0.025],
  [0.155, 0.075],
  [0.214, 0.17],
  [0.238, 0.3],
  [0.23, 0.43],
  [0.2, 0.55],
  [0.172, 0.64],
  [0.13, 0.72],
  [0, 0.76],
];
const HEAD: Profile = [
  [0, -0.2],
  [0.13, -0.17],
  [0.195, -0.08],
  [0.212, 0.02],
  [0.19, 0.12],
  [0.13, 0.2],
  [0.05, 0.24],
  [0, 0.245],
];
const FAR_TRUNK: Profile = [
  [0, 0.02],
  [0.155, 0.075],
  [0.238, 0.3],
  [0.19, 0.58],
  [0, 0.76],
];
const FAR_HEAD: Profile = [
  [0, -0.2],
  [0.2, -0.06],
  [0.19, 0.12],
  [0, 0.245],
];
const FAR_FACE: Profile = [
  [0, 0],
  [0.92, 0.06],
  [1.02, 0],
];
const FACE: Profile = [
  [0, 0.022],
  [0.34, 0.018],
  [0.66, 0.02],
  [0.9, 0.034],
  [1, 0.022],
  [1.04, -0.03],
];

const grey = (tone: number) => new THREE.Color().setScalar(tone);
const front = (turn: number) => Math.cos(turn);

const trunk = (profile: Profile, sides: number) =>
  glazed(profile, sides, (up, turn) => {
    if (front(turn) > 0.25) return grey(1.34 - 0.2 * Math.abs(Math.sin(up * 19)));
    return grey(0.8 + 0.16 * Math.sin(up * 26));
  });
const head = (profile: Profile, sides: number) =>
  glazed(profile, sides, (up, turn) => grey(front(turn) > 0.5 ? 1.15 : 0.86 + 0.13 * Math.sin(up * 9 + turn * 5)));

type Tones = readonly [root: number, middle: number, tip: number];

interface Coat {
  from: number;
  to: number;
  rows: number;
  long: number;
  wide: number;
  tone: (turn: number, i: number, row: number) => Tones;
}

function feathered(
  profile: Profile,
  [rings, sides]: readonly [number, number],
  { from, to, rows, long, wide, tone }: Coat
) {
  const line = new THREE.CatmullRomCurve3(profile.map(([r, y]) => new THREE.Vector3(r, y, 0)));
  const whole = line.getLength();
  const under = glazed(
    line.getSpacedPoints(rings).map(({ x, y }) => [Math.max(0, x), y] as const),
    sides,
    (_, turn) => grey(front(turn) > 0.4 ? 1.05 : 0.5)
  );
  const [spots, tones, faces]: number[][] = [[], [], []];
  const spot = new THREE.Vector3();
  const put = (share: number, turn: number, lift: number, light: number) => {
    line.getPointAt(THREE.MathUtils.clamp(share, 0, 1), spot);
    const out = Math.max(0.004, spot.x) + lift;
    spots.push(Math.sin(turn) * out, spot.y, Math.cos(turn) * out);
    tones.push(light, light, light);
  };
  for (let row = 0; row < rows; row++) {
    const root = from + (to - from) * (row / (rows - 1));
    line.getPointAt(Math.max(0, root - (long * 0.5) / whole), spot);
    const girth = Math.max(0.03, spot.x);
    const count = Math.max(5, Math.round((Math.PI * 2 * girth) / (wide * 0.82)));
    const half = Math.PI / count / 0.82;
    for (let i = 0; i < count; i++) {
      const turn = ((i + (row % 2) * 0.5) / count) * Math.PI * 2;
      const [dark, plain, light] = tone(Math.atan2(Math.sin(turn), Math.cos(turn)), i, row);
      const first = spots.length / 3;
      const down = (share: number) => root - (share * long) / whole;
      put(down(0), turn - half * 0.7, 0.001, dark);
      put(down(0), turn + half * 0.7, 0.001, dark);
      put(down(0.62), turn - half, 0.007, plain);
      put(down(0.62), turn + half, 0.007, plain);
      put(down(1), turn, 0.014, light);
      faces.push(first, first + 2, first + 1, first + 1, first + 2, first + 3, first + 2, first + 4, first + 3);
    }
  }
  const coat = new THREE.BufferGeometry();
  coat.setAttribute('position', new THREE.Float32BufferAttribute(spots, 3));
  coat.setAttribute('color', new THREE.Float32BufferAttribute(tones, 3));
  coat.setIndex(faces);
  coat.computeVertexNormals();
  under.deleteAttribute('uv');
  const made = mergeGeometries([under, coat]);
  under.dispose();
  coat.dispose();
  return made;
}

const breast = feathered(TRUNK, [8, 12], {
  from: 0.2,
  to: 0.98,
  rows: 9,
  long: 0.15,
  wide: 0.105,
  tone: (turn, i, row) =>
    Math.abs(turn) < 1.05
      ? [1.02, 1.36, (i + row) % 2 ? 0.7 : 1.24]
      : [0.4, 0.74 + ((i * 5 + row * 3) % 4) * 0.05, 1.12],
});
const crown = feathered(HEAD, [6, 12], {
  from: 0.3,
  to: 0.97,
  rows: 6,
  long: 0.1,
  wide: 0.085,
  tone: (_, i, row) => [0.46, 0.78 + ((i * 3 + row) % 3) * 0.06, 1.1],
});
const face = (profile: Profile, sides: number) =>
  glazed(profile, sides, (up, turn) =>
    grey(up > 0.9 ? 0.5 : up < 0.05 ? 0.55 : 1.34 - 0.13 * Math.abs(Math.sin(turn * 4)))
  ).rotateX(Math.PI / 2);
const eye = (near: boolean) =>
  spun(
    near
      ? [
          [1, 0],
          [0.72, 0.62],
          [0, 0.9],
        ]
      : [
          [1, 0],
          [0, 0.9],
        ],
    near ? 8 : 5
  ).rotateX(Math.PI / 2);

const MADE = {
  near: { trunk: breast, head: crown, face: face(FACE, 14), eye: eye(true) },
  far: { trunk: trunk(FAR_TRUNK, 7), head: head(FAR_HEAD, 7), face: face(FAR_FACE, 7), eye: eye(false) },
} as const;

const radiusAt = (y: number) => {
  const next = TRUNK.findIndex(([, up]) => up > y);
  const [[r0, y0], [r1, y1]] = [TRUNK[next - 1], TRUNK[next]];
  return THREE.MathUtils.lerp(r0, r1, (y - y0) / (y1 - y0));
};

const onWing = (side: 1 | -1, u: number, v: number, lift: number): Point => {
  const y = 0.64 - v * 0.62;
  const [from, to] = [0.95 + v * 1.45, 2.5 + v * 0.35];
  const turn = from + (to - from) * u;
  const swell = 0.036 * Math.sin(Math.PI * Math.min(1, u * 0.86 + 0.14)) * (1 - v * 0.3);
  const out = radiusAt(Math.max(0.05, y)) + 0.004 + swell + lift;
  return [side * Math.sin(turn) * out, y, Math.cos(turn) * out * 0.94];
};

function folded(side: 1 | -1, [rows, columns]: readonly [number, number], near: boolean) {
  const [at, tones, index]: number[][] = [[], [], []];
  const put = (u: number, v: number, lift: number, tone: number) => {
    at.push(...onWing(side, u, v, lift));
    tones.push(tone, tone, tone);
    return at.length / 3 - 1;
  };
  const face = (a: number, b: number, c: number) => index.push(a, ...(side > 0 ? [c, b] : [b, c]));
  for (let i = 0; i <= rows; i++)
    for (let k = 0; k <= columns; k++) {
      const here = put(k / columns, i / rows, 0, near ? 0.46 : 0.94 - 0.3 * (i / rows) - 0.16 * (k % 2));
      if (i === rows || k === columns) continue;
      const below = here + columns + 1;
      face(here, here + 1, below);
      face(here + 1, below + 1, below);
    }
  const feather = (u: number, v: number, long: number, wide: number, lift: number, bars: readonly number[]) => {
    const steps = bars.length - 1;
    const spine = bars.map((tone, i) => {
      const [down, across] = [v + (long * i) / steps, i === steps ? 0.12 : 1 - 0.3 * (1 - i / steps) ** 2];
      return [-1, 1].map((way) => put(u + way * wide * across, down, lift + 0.004 * (i / steps), tone));
    });
    for (let i = 0; i < steps; i++) {
      face(spine[i][0], spine[i][1], spine[i + 1][0]);
      face(spine[i][1], spine[i + 1][1], spine[i + 1][0]);
    }
  };
  if (near) {
    for (let i = 0; i < 6; i++)
      feather(0.12 + i * 0.15, 0.46, 0.5 + i * 0.012, 0.085, 0.004, [0.5, 0.96, 0.58, 1.04, 0.72]);
    for (let row = 3; row >= 0; row--)
      for (let i = 0; i < 6; i++)
        feather(0.1 + (i + (row % 2) * 0.5) * 0.155, 0.05 + row * 0.115, 0.17, 0.09, 0.012 - row * 0.002, [
          0.44,
          0.8 + ((i * 5 + row) % 3) * 0.07,
          1.2,
        ]);
  }
  const wing = new THREE.BufferGeometry();
  wing.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
  wing.setAttribute('color', new THREE.Float32BufferAttribute(tones, 3));
  wing.setIndex(index);
  wing.computeVertexNormals();
  return wing;
}
const WINGS = {
  near: [folded(-1, [5, 4], true), folded(1, [5, 4], true)],
  far: [folded(-1, [3, 2], false), folded(1, [3, 2], false)],
} as const;

const TAIL = (() => {
  const bars = [0.5, 0.98, 0.56, 1.02, 0.6, 1.16];
  const [at, tones, index]: number[][] = [[], [], []];
  for (const side of [1, -1]) {
    const first = at.length / 3;
    bars.forEach((tone, i) => {
      const down = i / (bars.length - 1);
      const half = 0.026 + 0.016 * down - (down === 1 ? 0.03 : 0);
      for (const way of [-1, 1]) {
        at.push(way * half, -0.34 * down, -0.012 * Math.sin(down * 2) - side * 0.002);
        tones.push(tone, tone, tone);
      }
      if (i === bars.length - 1) return;
      const a = first + i * 2;
      if (side > 0) index.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
      else index.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
    });
  }
  const made = new THREE.BufferGeometry();
  made.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
  made.setAttribute('color', new THREE.Float32BufferAttribute(tones, 3));
  made.setIndex(index);
  made.computeVertexNormals();
  return made;
})();
const THIGH = spun(
  [
    [0.026, -0.085],
    [0.05, -0.03],
    [0.056, 0.02],
    [0, 0.07],
  ],
  7
);
const [HORN, YOLK, PUPIL] = [0xc98f38, 0xf0b428, 0x0e0b0c];

interface Look {
  feathers: number;
  tufts: boolean;
  asleep: boolean;
}

function looking(kit: StreetKit, { feathers, tufts, asleep }: Look, near: boolean) {
  const { head, face, eye: ball } = MADE[near ? 'near' : 'far'];
  kit.shape(head, 'solid', feathers, [0, 0, 0], [1, 1, 0.94]);
  for (const side of [-1, 1]) {
    const eye: Point = [side * 0.09, -0.002, 0.188];
    kit.shape(face, 'solid', feathers, [side * 0.086, -0.012, 0.156], [0.112, 0.13, 1], [0, side * 0.34, side * 0.12]);
    if (asleep) {
      kit.slab('solid', darker(feathers, 0.4), eye, [0.066, 0.01, 0.01], [0, side * 0.36, side * -0.18]);
    } else {
      kit.shape(ball, 'solid', YOLK, [eye[0], eye[1], eye[2] - 0.012], [0.05, 0.05, 0.03], [0, side * 0.26, 0]);
      kit.shape(ball, 'solid', PUPIL, [eye[0], eye[1], eye[2] + 0.003], [0.03, 0.03, 0.022], [0, side * 0.26, 0]);
    }
    if (near)
      kit.slab(
        'solid',
        darker(feathers, 0.62),
        [side * 0.085, 0.075, 0.186],
        [0.12, 0.022, 0.03],
        [0.2, side * 0.3, side * 0.42]
      );
    if (tufts)
      kit.shape(
        BULB,
        'solid',
        darker(feathers, 0.7),
        [side * 0.135, 0.205, 0.03],
        [0.034, 0.1, 0.03],
        [0.1, 0, side * -0.4]
      );
  }
  kit.shape(BULB, 'solid', HORN, [0, -0.058, 0.208], [0.024, 0.06, 0.036], [0.35, 0, 0]);
}

const perched = new Map<string, THREE.BufferGeometry>();

function sitting(look: Look, turn: number, near: boolean) {
  const key = `${look.feathers} ${look.tufts} ${look.asleep} ${turn} ${near}`;
  const known = perched.get(key);
  if (known) return known;
  const { feathers } = look;
  const made = modelled((kit) => {
    kit.shape(MADE[near ? 'near' : 'far'].trunk, 'solid', feathers, [0, 0, 0], [1, 1, 0.94]);
    for (const wing of WINGS[near ? 'near' : 'far']) kit.shape(wing, 'solid', feathers, [0, 0, 0], [1, 1, 1]);
    if (near) {
      for (const i of [-2, 2, -1, 1, 0])
        kit.shape(
          TAIL,
          'solid',
          darker(feathers, 0.86 + (i % 2) * 0.12),
          [i * 0.03, 0.12, -0.17 + Math.abs(i) * 0.005],
          [1, 1 - Math.abs(i) * 0.06, 1],
          [0.16, i * -0.1, i * 0.09]
        );
      for (const side of [-1, 1]) kit.shape(THIGH, 'solid', darker(feathers, 1.2), [side * 0.088, 0.1, 0.085], WHOLE);
    } else kit.slab('solid', darker(feathers, 0.58), [0, -0.018, -0.17], [0.18, 0.26, 0.022], [0.14, 0, 0]);
    for (const side of [-1, 1])
      for (const toe of near ? [-1, 0, 1] : [0])
        kit.rod('solid', HORN, [side * 0.09, 0.05, 0.1], [side * 0.09 + toe * 0.042, 0.008, 0.19], near ? 0.014 : 0.03);
    kit.at(0, 0.78, 0.012, turn, () => looking(kit, look, near));
  });
  perched.set(key, made);
  return made;
}

interface Perched {
  feathers: number;
  tufts?: boolean;
  asleep?: boolean;
  look?: number;
  tall?: number;
}

export function perchedOwl(
  kit: StreetKit,
  at: Point,
  yaw: number,
  { feathers, tufts = false, asleep = false, look = 0, tall = 0.4 }: Perched,
  near = kit.fine,
  layer: Layer = 'solid'
) {
  const shape = sitting({ feathers, tufts, asleep }, Math.round(look * 10) / 10, near);
  kit.at(...at, yaw, () => kit.shape(shape, layer, 0xffffff, [0, 0, 0], [tall, tall, tall]));
}

const [PAPER, WAX] = [0xf4e9cd, 0xa3222c];

const QUILL = (() => {
  const blade = new THREE.BufferGeometry();
  const outline = [
    [0, 0],
    [0.4, 0.075],
    [0.86, 0.082],
    [1, 0.02],
    [0.9, -0.07],
    [0.4, -0.055],
  ];
  blade.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(
      outline.flatMap(([x, z]) => [x, 0, -z]),
      3
    )
  );
  const tones = [0.75, 1, 0.95, 0.5, 0.6, 0.8];
  blade.setAttribute(
    'color',
    new THREE.Float32BufferAttribute(
      tones.flatMap((tone) => [tone, tone, tone]),
      3
    )
  );
  blade.setIndex([0, 1, 5, 1, 4, 5, 1, 2, 4, 2, 3, 4]);
  blade.computeVertexNormals();
  return blade;
})();

function spread(kit: StreetKit, feathers: number, pale: number) {
  for (const side of [-1, 1]) {
    const put = ([x, y, z]: Point, turn: number, long: number, wide: number, colour: number) =>
      kit.shape(QUILL, 'solid', colour, [side * x, y, z], [side * long, 1, wide], [0, side * turn, 0]);
    for (let i = 0; i < 6; i++)
      put(
        [0.62 - i * 0.012, 0.004 - i * 0.004, 0.06 - i * 0.03],
        i * 0.24 - 0.12,
        0.62 - i * 0.035,
        1.05,
        i % 2 ? pale : feathers
      );
    for (let i = 0; i < 5; i++) put([0.5 - i * 0.1, -0.022, 0.0], 1.32 + i * 0.07, 0.36, 1.25, i % 2 ? feathers : pale);
    for (let i = 0; i < 5; i++)
      put([0.56 - i * 0.1, 0.012, 0.09], 1.2 + i * 0.05, 0.22, 1.25, darker(feathers, i % 2 ? 0.8 : 1.1).getHex());
    kit.rod('solid', darker(feathers, 0.85), [side * 0.08, 0.012, 0.09], [side * 0.62, 0.012, 0.11], 0.034);
  }
}

export function flyingOwl(feathers: number, fine: boolean): THREE.BufferGeometry {
  const pale = darker(feathers, 1.45).getHex();
  const near = MADE[fine ? 'near' : 'far'];
  const body = modelled((kit) => {
    kit.shape(near.trunk, 'solid', feathers, [0, -0.02, -0.34], [0.86, 0.86, 0.78], [Math.PI / 2 - 0.08, 0, 0]);
    kit.at(0, 0.05, 0.27, 0, () => looking(kit, { feathers, tufts: true, asleep: false }, fine));
    for (let i = 0; i < 5; i++) {
      const turn = (i - 2) * 0.17;
      kit.shape(
        QUILL,
        'solid',
        i % 2 ? pale : feathers,
        [Math.sin(turn) * 0.05, -0.03 - Math.abs(i - 2) * 0.006, -0.32],
        [0.34, 1, 1.15],
        [0, Math.PI / 2 - turn, 0]
      );
    }
    for (const side of [-1, 1]) kit.rod('solid', HORN, [side * 0.05, -0.14, -0.02], [side * 0.05, -0.235, 0.03], 0.02);
    kit.slab('solid', PAPER, [0, -0.25, 0.05], [0.36, 0.014, 0.24], [0.2, 0, 0.1]);
    kit.slab('solid', darker(PAPER, 0.72), [0, -0.244, 0.09], [0.25, 0.014, 0.012], [0.2, 0.52, 0.1]);
    kit.slab('solid', darker(PAPER, 0.72), [0.02, -0.26, 0.05], [0.3, 0.014, 0.012], [0.2, -0.5, 0.1]);
    kit.post('solid', WAX, [0, -0.272, 0.05], 0.034, 0.034);
  });
  const wings = modelled((kit) => spread(kit, feathers, pale));
  const parts = [body, wings];
  for (const part of parts) {
    const { position } = part.attributes;
    const out = Array.from({ length: position.count }, (_, i) => (part === wings ? position.getX(i) : 0));
    part.setAttribute('wing', new THREE.Float32BufferAttribute(out, 1));
  }
  const whole = mergeGeometries(parts);
  for (const part of parts) part.dispose();
  return whole;
}
