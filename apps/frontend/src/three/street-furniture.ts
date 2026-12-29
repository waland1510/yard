import * as THREE from 'three';
import { bushInStreet, growBush, underLeaves } from './foliage';
import { bushColours } from './foliage-season';
import { lathed, type Profile } from './lathe';
import { onApproach } from './near-front';
import { pickFloat, pickFrom } from './rng';
import { groundMark, markMaterial, signMark, wayRect } from './street-decals';
import { type Layer, lit, type Point, type Shade, StreetKit, shade } from './street-kit';

const IRON = 0x1b1d21;
const STEEL = 0x8d9296;
const WHOLE: Point = [1, 1, 1];

export function ironMaterial(): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.46, metalness: 0.12 });
}

const FINISHES: Partial<Record<Layer, () => THREE.Material>> = {
  iron: ironMaterial,
  mark: markMaterial,
  glow: () => new THREE.MeshBasicMaterial({ vertexColors: true }),
  pulse: () => new THREE.MeshBasicMaterial({ vertexColors: true }),
};

const shapes = new Map<string, THREE.BufferGeometry>();

function kept(name: string, make: () => THREE.BufferGeometry) {
  const known = shapes.get(name);
  if (known) return known;
  const made = make();
  shapes.set(name, made);
  return made;
}

function splashed(geometry: THREE.BufferGeometry, foot: number) {
  const { position } = geometry.attributes;
  const tone = new Float32Array(position.count * 3);
  for (let i = 0; i < position.count; i++) {
    const height = Math.min(1, Math.max(0, (position.getY(i) - foot) / 0.45));
    const clean = 0.55 + 0.45 * Math.sqrt(height);
    tone.set([clean, clean * 0.99, clean * 0.97], i * 3);
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(tone, 3));
  return geometry;
}

/** Centred on the origin. The geometry is cached and shared: clone it before changing it. */
export function bevelled(w: number, h: number, d: number, edge = 0.012): THREE.BufferGeometry {
  return kept(`box ${w} ${h} ${d} ${edge}`, () => {
    const half = [w / 2, h / 2, d / 2];
    const position: number[] = [];
    const normal: number[] = [];
    const index: number[] = [];
    const corner = (axis: number, s: readonly number[]) => {
      const at = half.map((size, k) => s[k] * (k === axis ? size : size - edge));
      const facing = [0, 1, 2].map((k) => (k === axis ? s[k] : 0));
      position.push(...at);
      normal.push(...facing);
      return position.length / 3 - 1;
    };
    const signs = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => [i & 1 ? 1 : -1, i & 2 ? 1 : -1, i & 4 ? 1 : -1]);
    const at = signs.map((s) => [corner(0, s), corner(1, s), corner(2, s)]);
    const v = (i: number, k: number) => new THREE.Vector3().fromArray(position, at[i][k] * 3);
    const tri = (a: readonly [number, number], b: readonly [number, number], c: readonly [number, number]) => {
      const [p, q, r] = [a, b, c].map(([i, k]) => v(i, k));
      const outward = q.clone().sub(p).cross(r.clone().sub(p)).dot(p.clone().add(q).add(r)) > 0;
      const [i, j, k] = [a, b, c].map(([x, y]) => at[x][y]);
      index.push(i, outward ? j : k, outward ? k : j);
    };
    for (let axis = 0; axis < 3; axis++) {
      const [bit, one, two] = [1 << axis, 1 << ((axis + 1) % 3), 1 << ((axis + 2) % 3)];
      for (const side of [0, bit]) {
        const [a, b, c, e] = [side, side | one, side | one | two, side | two];
        tri([a, axis], [b, axis], [c, axis]);
        tri([a, axis], [c, axis], [e, axis]);
      }
      const [m, n] = [(axis + 1) % 3, (axis + 2) % 3];
      for (const i of [0, one, two, one | two]) {
        tri([i, m], [i | bit, m], [i, n]);
        tri([i | bit, m], [i | bit, n], [i, n]);
      }
    }
    for (let i = 0; i < 8; i++) tri([i, 0], [i, 1], [i, 2]);
    const made = new THREE.BufferGeometry();
    made.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
    made.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
    made.setIndex(index);
    return made;
  });
}

/** Cached by `name` and `sides`, so a name must stand for one profile. */
export function turned(name: string, profile: Profile, sides: number, grounded = false): THREE.BufferGeometry {
  return kept(`lathe ${name} ${sides} ${grounded}`, () => {
    const made = lathed(profile, sides);
    if (sides <= 8) made.rotateY(Math.PI / sides);
    return grounded ? splashed(made, profile[0][1]) : made;
  });
}

function pipe(name: string, points: readonly Point[], radius: number, steps: number, sides = 6) {
  return kept(`pipe ${name}`, () => {
    const path = new THREE.CatmullRomCurve3(
      points.map(([x, y, z]) => new THREE.Vector3(x, y, z)),
      false,
      'catmullrom'
    );
    return new THREE.TubeGeometry(path, steps, radius, sides);
  });
}

function put(kit: StreetKit, shape: THREE.BufferGeometry, colour: Shade, at: Point, tilt?: Point, size: Point = WHOLE) {
  kit.shape(shape, 'iron', colour, at, size, tilt);
}

function fluted(foot: number, head: number, height: number, flutes: number) {
  return kept(`flutes ${foot} ${head} ${height} ${flutes}`, () => {
    const made = new THREE.CylinderGeometry(head, foot, height, flutes * 2, 1, true);
    const { position } = made.attributes;
    for (let i = 0; i < position.count; i++) {
      if (i % 2 === 0) continue;
      position.setX(i, position.getX(i) * 0.86);
      position.setZ(i, position.getZ(i) * 0.86);
    }
    made.computeVertexNormals();
    return made.translate(0, height / 2, 0);
  });
}

const LAMP_FOOT: Profile = [
  [0.2, 0],
  [0.2, 0.09],
  [0.175, 0.12],
  [0.155, 0.15],
  [0.15, 0.4],
  [0.17, 0.43],
  [0.165, 0.47],
  [0.12, 0.54],
  [0.095, 0.64],
];
const COLLAR: Profile = [
  [0.06, 0],
  [0.098, 0.02],
  [0.105, 0.05],
  [0.088, 0.075],
  [0.06, 0.1],
];
const ROOF: Profile = [
  [0.31, 0],
  [0.315, 0.025],
  [0.22, 0.1],
  [0.13, 0.19],
];
const VENT: Profile = [
  [0.075, 0],
  [0.08, 0.075],
  [0.115, 0.09],
  [0.1, 0.12],
  [0.04, 0.15],
  [0.018, 0.17],
  [0.034, 0.2],
  [0.03, 0.225],
  [0.004, 0.3],
];

/** `height` is the foot of the lantern; its flame sits at `height` + 0.2. */
export function castLantern(kit: StreetKit, iron: Shade, glass: Shade, height: number) {
  put(kit, turned('lamp foot', LAMP_FOOT, 12, true), iron, [0, 0, 0]);
  put(kit, fluted(0.088, 0.075, 0.6, 8), iron, [0, 0.62, 0]);
  put(kit, turned('collar', COLLAR, 10), iron, [0, 1.2, 0]);
  const shaft = Math.round((height - 1.86) * 100) / 100;
  put(kit, fluted(0.07, 0.05, shaft, 8), iron, [0, 1.28, 0]);
  put(kit, turned('collar', COLLAR, 10), iron, [0, height - 0.62, 0]);
  kit.rod('iron', iron, [0, height - 0.55, 0], [0, height, 0], 0.042);
  kit.rod('iron', iron, [-0.34, height - 0.42, 0], [0.34, height - 0.42, 0], 0.017);
  for (const x of [-0.35, 0.35]) kit.ball('iron', iron, [x, height - 0.42, 0], [0.032, 0.032, 0.032]);
  const [low, high, foot, tall] = [0.125, 0.2, height + 0.03, 0.46];
  put(kit, bevelled(0.3, 0.05, 0.3, 0.014), iron, [0, height, 0]);
  for (let i = 0; i < 4; i++) {
    kit.at(0, 0, 0, (i * Math.PI) / 2, () => {
      kit.rod('iron', iron, [0, height - 0.24, 0.02], [0, height - 0.01, 0.12], 0.012);
      kit.rod('iron', iron, [low, foot, low], [high, foot + tall, high], 0.014);
      kit.rod('iron', iron, [-high, foot + tall, high], [high, foot + tall, high], 0.017);
      kit.rod('iron', iron, [0, foot + 0.3, 0.176], [0, foot + tall, high], 0.007);
      const pane = (inset: number, from: number, to: number, out: number, colour: Shade, top: Shade) => {
        const at = (t: number) => low + (high - low) * t;
        const [a, b] = [at(from), at(to)];
        const wide = (r: number) => (r - 0.008) * inset;
        const [lift, rise] = [foot + tall * from, tall * (to - from)];
        kit.sheet(
          'glow',
          colour,
          [-wide((a + b) / 2), lift, a + out],
          [wide((a + b) / 2) * 2, 0, 0],
          [0, rise, b - a],
          top
        );
      };
      const colour = shade(glass);
      pane(1, 0, 1, -0.006, colour.clone().multiplyScalar(0.86), colour.clone().multiplyScalar(0.6));
      pane(0.42, 0.16, 0.7, 0.001, colour.clone().multiplyScalar(1.35), colour.clone().multiplyScalar(1.1));
    });
  }
  put(kit, turned('lantern roof', ROOF, 4), iron, [0, foot + tall, 0]);
  put(kit, turned('lantern vent', VENT, 8), iron, [0, foot + tall + 0.18, 0]);
}

export function plainCastLantern(kit: StreetKit, iron: Shade, glass: Shade, height: number) {
  const part = (shape: THREE.BufferGeometry, at: Point) => kit.shape(shape, 'trim', iron, at, WHOLE);
  part(turned('far lamp foot', LAMP_FOOT, 7, true), [0, 0, 0]);
  part(turned('far lamp shaft', FAR_SHAFT, 6), [0, 0.62, 0]);
  kit.rod('trim', iron, [0, 1.2, 0], [0, height + 0.02, 0], 0.045);
  kit.rod('trim', iron, [-0.34, height - 0.42, 0], [0.34, height - 0.42, 0], 0.02);
  kit.shape(turned('far lantern glass', FAR_GLASS, 4), 'glow', glass, [0, height + 0.03, 0], WHOLE);
  for (const [x, z] of CORNERS) {
    kit.rod('trim', iron, [x * 0.125, height + 0.03, z * 0.125], [x * 0.2, height + 0.49, z * 0.2], 0.017);
  }
  part(turned('lantern roof', ROOF, 4), [0, height + 0.49, 0]);
  part(turned('far lantern vent', FAR_VENT, 5), [0, height + 0.67, 0]);
}

const CORNERS = [
  [-1, -1],
  [1, -1],
  [1, 1],
  [-1, 1],
] as const;
const FAR_SHAFT: Profile = [
  [0.088, 0],
  [0.075, 0.58],
  [0.1, 0.6],
  [0.1, 0.68],
  [0.055, 0.7],
];
const FAR_GLASS: Profile = [
  [0.165, 0],
  [0.27, 0.46],
];
const FAR_VENT: Profile = [
  [0.08, 0],
  [0.11, 0.09],
  [0.03, 0.17],
  [0.004, 0.3],
];

const alongTheFish = () => {
  const at = (t: number) => {
    const angle = t * Math.PI * 2.6;
    const out = 0.2 - 0.09 * t;
    return new THREE.Vector3(Math.cos(angle) * out, 0.13 + 1.25 * t ** 0.9, Math.sin(angle) * out);
  };
  return new THREE.CatmullRomCurve3(Array.from({ length: 24 }, (_, i) => at(i / 23)));
};

const wound = () =>
  kept('wound fish', () => {
    const [rings, sides] = [44, 10];
    const path = alongTheFish();
    const made = new THREE.TubeGeometry(path, rings, 1, sides, false);
    const { position } = made.attributes;
    const [spot, middle] = [new THREE.Vector3(), new THREE.Vector3()];
    for (let i = 0; i <= rings; i++) {
      const t = i / rings;
      path.getPointAt(t, middle);
      const girth = 0.015 + 0.105 * Math.sin(Math.PI * Math.min(1, t * 0.86 + 0.14) ** 0.72);
      for (let k = 0; k <= sides; k++) {
        const v = i * (sides + 1) + k;
        spot.fromBufferAttribute(position, v).sub(middle).multiplyScalar(girth).add(middle);
        position.setXYZ(v, spot.x, spot.y, spot.z);
      }
    }
    made.computeVertexNormals();
    return made;
  });

const TAIL_FIN = [
  [-0.012, -0.05],
  [0.02, -0.05],
  [0.05, 0.05],
  [0.13, 0.13],
  [0.17, 0.25],
  [0.085, 0.195],
  [0.006, 0.125],
  [-0.07, 0.17],
  [-0.15, 0.2],
  [-0.115, 0.1],
  [-0.045, 0.04],
] as const;

const tailFin = () =>
  kept('fish tail', () => {
    const outline = new THREE.Shape(TAIL_FIN.map(([x, y]) => new THREE.Vector2(x, y)));
    const [depth, bevelThickness] = [0.008, 0.007];
    const made = new THREE.ExtrudeGeometry(outline, {
      depth,
      bevelThickness,
      bevelSize: 0.008,
      bevelOffset: -0.008,
      bevelSegments: 1,
    }).translate(0, 0, -depth / 2);
    const path = alongTheFish();
    const [end, up] = [path.getPointAt(1), path.getTangentAt(1).normalize()];
    const out = new THREE.Vector3(end.x, 0, end.z).normalize();
    const across = out.clone().addScaledVector(up, -out.dot(up)).normalize();
    const frame = new THREE.Matrix4().makeBasis(across, up, across.clone().cross(up)).setPosition(end);
    return made.applyMatrix4(frame);
  });

const PLINTH: Profile = [
  [0.47, 0],
  [0.47, 0.1],
  [0.42, 0.14],
  [0.42, 0.36],
  [0.46, 0.39],
  [0.46, 0.43],
  [0.001, 0.44],
];

export function fishLamp(kit: StreetKit, iron: Shade) {
  kit.shape(turned('fish plinth', PLINTH, 4, true), 'solid', 0x9a968c, [0, 0, 0], WHOLE);
  kit.at(0, 0.43, 0, 0, () => {
    put(kit, wound(), iron, [0, 0, 0]);
    put(kit, tailFin(), iron, [0, 0, 0]);
    put(kit, fluted(0.085, 0.06, 2.9, 8), iron, [0, 0, 0]);
  });
  put(kit, turned('collar', COLLAR, 10), iron, [0, 2.35, 0]);
  put(kit, turned('globe cup', GLOBE_CUP, 12), iron, [0, 3.3, 0]);
  kit.shape(opalGlobe(), 'glow', 0xfff4d8, [0, 3.76, 0], [0.27, 0.28, 0.27]);
  put(kit, turned('globe crown', GLOBE_CROWN, 10), iron, [0, 4.01, 0]);
}

const GLOBE_CUP: Profile = [
  [0.06, 0],
  [0.1, 0.03],
  [0.075, 0.07],
  [0.16, 0.16],
  [0.21, 0.23],
  [0.2, 0.26],
];
const GLOBE_CROWN: Profile = [
  [0.13, 0],
  [0.135, 0.03],
  [0.07, 0.06],
  [0.03, 0.1],
  [0.045, 0.14],
  [0.001, 0.2],
];

const BAND: Profile = [
  [0.051, 0],
  [0.051, 0.3],
];

const opalGlobe = () => kept('opal globe', () => new THREE.SphereGeometry(1, 16, 10));

const beaconGlobe = () =>
  kept('beacon globe', () => {
    const made = new THREE.SphereGeometry(0.19, 18, 12);
    const { normal } = made.attributes;
    const tone = new Float32Array(normal.count * 3);
    for (let i = 0; i < normal.count; i++) tone.fill(0.62 + 0.5 * Math.max(-0.7, normal.getY(i)), i * 3, i * 3 + 3);
    made.setAttribute('color', new THREE.BufferAttribute(tone, 3));
    return made;
  });

export function belisha(kit: StreetKit) {
  put(
    kit,
    turned(
      'beacon foot',
      [
        [0.1, 0],
        [0.1, 0.04],
        [0.06, 0.07],
      ],
      12,
      true
    ),
    IRON,
    [0, 0, 0]
  );
  for (let i = 0; i < 7; i++)
    put(kit, turned('beacon band', BAND, 12), i % 2 ? 0xe9e4d8 : 0x17181b, [0, 0.005 + i * 0.295, 0]);
  put(
    kit,
    turned(
      'beacon collar',
      [
        [0.05, 0],
        [0.075, 0.01],
        [0.075, 0.05],
        [0.05, 0.06],
      ],
      12
    ),
    0x9a9da0,
    [0, 2.05, 0]
  );
  kit.shape(beaconGlobe(), 'pulse', lit(0xff8f1c, 1.5), [0, 2.28, 0], WHOLE);
}

export const BOX_BODY: Profile = [
  [0.245, 0.2],
  [0.236, 0.23],
  [0.236, 1.255],
  [0.236, 1.255],
  [0.25, 1.266],
  [0.268, 1.284],
  [0.268, 1.284],
  [0.276, 1.29],
  [0.276, 1.346],
  [0.276, 1.346],
  [0.27, 1.353],
  [0.262, 1.353],
  [0.262, 1.353],
  [0.244, 1.392],
  [0.2, 1.43],
  [0.14, 1.455],
  [0.07, 1.469],
  [0.001, 1.473],
];
export const BOX_FOOT: Profile = [
  [0.275, 0],
  [0.275, 0.13],
  [0.262, 0.17],
  [0.245, 0.2],
];

export function castPillarBox(kit: StreetKit, x: number, z: number) {
  const red = 0xb01c1e;
  kit.at(x, 0, z, 0, () => {
    put(kit, turned('box foot', BOX_FOOT, 20, true), 0x202126, [0, 0, 0]);
    put(kit, turned('box body', BOX_BODY, 20), red, [0, 0, 0]);
    put(kit, bevelled(0.3, 0.035, 0.06, 0.01), red, [0, 1.19, 0.235], [0.3, 0, 0]);
    put(kit, bevelled(0.25, 0.034, 0.03, 0.006), 0x090909, [0, 1.15, 0.222]);
    signMark(kit, 'plate', [0, 0.93, 0.243], [0.15, 0.17]);
    for (const [dy, w] of [
      [1.07, 0.3],
      [0.34, 0.3],
    ])
      put(kit, bevelled(w, 0.008, 0.02, 0.002), 0x5e0f11, [0, dy, 0.218]);
    for (const dx of [-0.15, 0.15]) put(kit, bevelled(0.008, 0.73, 0.02, 0.002), 0x5e0f11, [dx, 0.705, 0.18]);
    put(kit, bevelled(0.03, 0.05, 0.02, 0.006), 0xb59a4e, [0.11, 0.74, 0.212]);
  });
}

export function castPhoneBox(kit: StreetKit, x: number, z: number, shine: number, hollow = false) {
  const red = 0xb3191b;
  const deep = 0x8a1416;
  const night = shine > 1;
  const half = 0.43;
  kit.at(x, 0, z, 0, () => {
    put(
      kit,
      kept('booth plinth', () => splashed(bevelled(0.98, 0.09, 0.98, 0.015).clone(), -0.12)),
      0x3a3735,
      [0, 0.045, 0]
    );
    put(kit, bevelled(0.96, 0.24, 0.96, 0.02), red, [0, 2.2, 0]);
    put(kit, bevelled(1, 0.045, 1, 0.016), red, [0, 2.07, 0]);
    put(kit, bevelled(1.02, 0.05, 1.02, 0.018), red, [0, 2.335, 0]);
    put(
      kit,
      turned(
        'booth dome',
        [
          [0.62, 0],
          [0.6, 0.05],
          [0.48, 0.12],
          [0.3, 0.17],
          [0.001, 0.19],
        ],
        4
      ),
      red,
      [0, 2.36, 0]
    );
    if (!hollow)
      kit.slab(
        night ? 'glow' : 'solid',
        night ? lit(0xffdf9e, shine * 0.55) : 0x44545a,
        [0, 1.27, 0],
        [half * 2 - 0.1, 1.6, half * 2 - 0.1]
      );
    for (const dx of [-half, half])
      for (const dz of [-half, half]) put(kit, bevelled(0.1, 2, 0.1, 0.016), red, [dx, 1.08, dz]);
    for (let side = 0; side < 4; side++) {
      kit.at(0, 0, 0, (side * Math.PI) / 2, () => {
        put(kit, bevelled(0.78, 0.36, 0.05, 0.01), red, [0, 0.27, half - 0.01]);
        put(kit, bevelled(0.6, 0.2, 0.03, 0.012), deep, [0, 0.27, half + 0.008]);
        put(kit, bevelled(0.78, 0.07, 0.05, 0.01), red, [0, 2.02, half - 0.01]);
        kit.slab(
          night ? 'glow' : 'solid',
          night ? lit(0xfff0cc, 1.15) : 0xe8e0cc,
          [0, 2.21, 0.478],
          [0.66, 0.115, 0.012]
        );
        signMark(kit, 'telephone', [0, 2.21, 0.4865], [0.78, 0.1]);
        if (side === 2) {
          put(kit, bevelled(0.78, 1.56, 0.04, 0.01), red, [0, 1.23, half - 0.012]);
          put(kit, bevelled(0.62, 1.4, 0.03, 0.012), deep, [0, 1.23, half + 0.002]);
          put(kit, bevelled(0.54, 1.32, 0.03, 0.012), red, [0, 1.23, half + 0.006]);
          return;
        }
        for (const dx of [-0.35, 0.35]) put(kit, bevelled(0.07, 1.56, 0.05, 0.01), red, [dx, 1.23, half - 0.01]);
        for (let i = 1; i < 8; i++)
          put(kit, bevelled(0.66, 0.022, 0.03, 0.006), red, [0, 0.45 + (i * 1.54) / 8, half - 0.02]);
        for (const dx of [-0.215, 0.215]) put(kit, bevelled(0.022, 1.56, 0.03, 0.006), red, [dx, 1.23, half - 0.02]);
        if (side === 0) put(kit, bevelled(0.03, 0.16, 0.05, 0.008), 0xb8a060, [0.33, 1.1, half + 0.03]);
      });
    }
  });
}

const BENCH_ARM: readonly Point[] = [
  [0, 0, 0.27],
  [0, 0.28, 0.21],
  [0, 0.5, 0.25],
  [0, 0.62, 0.19],
  [0, 0.63, -0.05],
  [0, 0.6, -0.2],
];
const BENCH_BACK: readonly Point[] = [
  [0, 0, -0.27],
  [0, 0.25, -0.2],
  [0, 0.46, -0.19],
  [0, 0.92, -0.32],
];

export function slattedBench(kit: StreetKit, x: number, z: number, wood: Shade) {
  kit.at(x, 0, z, 0, () => {
    for (const dx of [-0.78, 0, 0.78]) {
      put(kit, pipe('bench arm', BENCH_ARM, 0.021, 12), IRON, [dx, 0, 0]);
      put(kit, pipe('bench back', BENCH_BACK, 0.021, 9), IRON, [dx, 0, 0]);
      put(kit, bevelled(0.035, 0.03, 0.44, 0.008), IRON, [dx, 0.415, 0.01]);
    }
    const plank = bevelled(1.74, 0.032, 0.082, 0.008);
    const worn = (i: number) =>
      shade(wood)
        .clone()
        .multiplyScalar(0.84 + ((i * 7) % 5) * 0.07);
    for (let i = 0; i < 5; i++)
      kit.shape(plank, 'solid', worn(i), [0, 0.447 - Math.abs(i - 2) * 0.004, 0.19 - i * 0.094], WHOLE);
    for (let i = 0; i < 4; i++) {
      const y = 0.55 + i * 0.105;
      kit.shape(plank, 'solid', worn(i + 3), [0, y, -0.172 - (y - 0.46) * 0.28], WHOLE, [Math.PI / 2 - 0.26, 0, 0]);
    }
  });
}

const BIN_BODY: Profile = [
  [0.235, 0],
  [0.245, 0.05],
  [0.225, 0.08],
  [0.245, 0.12],
  [0.255, 0.7],
  [0.272, 0.72],
  [0.272, 0.76],
  [0.25, 0.78],
];
const BIN_LID: Profile = [
  [0.25, 1],
  [0.278, 1.01],
  [0.278, 1.04],
  [0.23, 1.1],
  [0.12, 1.15],
  [0.001, 1.165],
];

export function castBin(kit: StreetKit, x: number, z: number) {
  kit.at(x, 0, z, 0, () => {
    put(kit, turned('bin body', BIN_BODY, 16, true), IRON, [0, 0, 0]);
    put(kit, turned('bin lid', BIN_LID, 16), IRON, [0, 0, 0]);
    put(
      kit,
      turned(
        'bin liner',
        [
          [0.2, 0.74],
          [0.21, 1.02],
        ],
        10
      ),
      0x08090a,
      [0, 0, 0]
    );
    put(
      kit,
      turned(
        'bin band',
        [
          [0.258, 0.6],
          [0.262, 0.61],
          [0.262, 0.63],
          [0.259, 0.64],
        ],
        16
      ),
      0xb08a3c,
      [0, 0, 0]
    );
    for (let i = 0; i < 4; i++) {
      const angle = (i + 0.5) * (Math.PI / 2);
      put(
        kit,
        bevelled(0.05, 0.25, 0.05, 0.01),
        IRON,
        [Math.sin(angle) * 0.24, 0.89, Math.cos(angle) * 0.24],
        [0, angle, 0]
      );
      kit.at(0, 0, 0, angle + Math.PI / 4, () => signMark(kit, 'bin', [0, 0.45, 0.256], [0.3, 0.075]));
    }
  });
}

const BOLLARD: Profile = [
  [0.115, 0],
  [0.115, 0.09],
  [0.09, 0.13],
  [0.075, 0.17],
  [0.068, 0.62],
  [0.085, 0.64],
  [0.085, 0.67],
  [0.066, 0.69],
  [0.064, 0.78],
  [0.09, 0.8],
  [0.095, 0.83],
  [0.075, 0.87],
  [0.085, 0.92],
  [0.06, 0.97],
  [0.001, 0.985],
];

export function castBollard(kit: StreetKit, x: number, z: number, band: Shade) {
  put(kit, turned('bollard', BOLLARD, 10, true), IRON, [x, 0, z]);
  put(
    kit,
    turned(
      'bollard band',
      [
        [0.0685, 0.7],
        [0.0685, 0.77],
      ],
      10
    ),
    band,
    [x, 0, z]
  );
}

const HOOP: readonly Point[] = [
  [-0.35, 0, 0],
  [-0.35, 0.4, 0],
  [-0.34, 0.68, 0],
  [-0.24, 0.79, 0],
  [0, 0.8, 0],
  [0.24, 0.79, 0],
  [0.34, 0.68, 0],
  [0.35, 0.4, 0],
  [0.35, 0, 0],
];

const wheel = () => kept('bicycle tyre', () => new THREE.TorusGeometry(0.325, 0.017, 5, 22));

export function cycleWheel(kit: StreetKit, x: number, r = 0.34) {
  put(kit, wheel(), 0x141416, [x, r, 0]);
  kit.shape(wheel(), 'iron', 0xb9bdc0, [x, r, 0], [0.93, 0.93, 0.5]);
  for (let i = 0; i < 7; i++) {
    const angle = (i * Math.PI) / 7;
    const [c, s] = [Math.cos(angle) * 0.31, Math.sin(angle) * 0.31];
    kit.rod('iron', 0xc9ccd0, [x - c, r - s, 0], [x + c, r + s, 0], 0.0028);
  }
  put(
    kit,
    turned(
      'hub',
      [
        [0.02, -0.04],
        [0.02, 0.04],
      ],
      6
    ),
    STEEL,
    [x, r, 0],
    [Math.PI / 2, 0, 0]
  );
}

export function bicycle(kit: StreetKit, paint: Shade) {
  const [rear, front, r] = [-0.51, 0.52, 0.34];
  const [crank, seat, head] = [
    [-0.08, 0.3, 0],
    [-0.23, 0.78, 0],
    [0.35, 0.82, 0],
  ] as const;
  const tube = (a: Point, b: Point, radius = 0.014, colour: Shade = paint) => kit.rod('iron', colour, a, b, radius);
  for (const x of [rear, front]) cycleWheel(kit, x, r);
  tube(crank, seat);
  tube(crank, [0.37, 0.76, 0]);
  tube([-0.22, 0.74, 0], head);
  tube(head, [front, r, 0.05], 0.011);
  tube(head, [front, r, -0.05], 0.011);
  for (const z of [-0.05, 0.05]) {
    tube(crank, [rear, r, z], 0.009);
    tube([-0.225, 0.76, 0], [rear, r, z], 0.008);
  }
  tube(seat, [-0.255, 0.88, 0], 0.012, STEEL);
  put(kit, bevelled(0.26, 0.05, 0.13, 0.022), 0x23201d, [-0.25, 0.9, 0], [0, 0, 0.05]);
  tube(head, [0.33, 0.98, 0], 0.012, STEEL);
  put(
    kit,
    pipe(
      'handlebar',
      [
        [0.02, 0, -0.27],
        [0.1, 0.03, -0.2],
        [0.12, 0, 0],
        [0.1, 0.03, 0.2],
        [0.02, 0, 0.27],
      ],
      0.011,
      12
    ),
    0x2a2b2e,
    [0.27, 0.97, 0]
  );
  put(
    kit,
    kept('chainring', () => new THREE.CylinderGeometry(0.09, 0.09, 0.012, 14)),
    0x7d8286,
    [-0.08, 0.3, 0.05],
    [Math.PI / 2, 0, 0]
  );
  tube([-0.08, 0.3, 0.06], [-0.02, 0.15, 0.09], 0.01, STEEL);
  tube([-0.08, 0.3, -0.06], [-0.14, 0.45, -0.09], 0.01, STEEL);
}

export const CYCLE_PAINTS = [0x24566a, 0x7c2430, 0x2d5a3c, 0x1f2023, 0xb7a068, 0x4a6f8f] as const;

export function cycleStands(kit: StreetKit, count = 2) {
  for (let i = 0; i < count; i++) {
    const x = (i - (count - 1) / 2) * 1.85;
    put(kit, pipe('cycle hoop', HOOP, 0.024, 22), STEEL, [x, 0, 0]);
    if (kit.extra() < 0.25) continue;
    const back = kit.extra() < 0.4;
    kit.at(x + pickFloat(kit.extra, -0.12, 0.12), 0.01, 0.1, back ? Math.PI : 0, () =>
      bicycle(kit, pickFrom(kit.extra, CYCLE_PAINTS))
    );
  }
}

export function cabinet(kit: StreetKit, x: number, z: number, paint: Shade = 0x3f5a4a) {
  kit.at(x, 0, z, Math.PI, () => {
    put(
      kit,
      kept('cabinet foot', () => splashed(bevelled(0.8, 0.12, 0.4, 0.01).clone(), -0.1)),
      0x6d6a64,
      [0, 0.06, 0]
    );
    put(
      kit,
      kept('cabinet body', () => splashed(bevelled(0.76, 1.12, 0.36, 0.014).clone(), -0.6)),
      paint,
      [0, 0.68, 0]
    );
    put(kit, bevelled(0.8, 0.05, 0.42, 0.018), paint, [0, 1.26, 0]);
    for (const dx of [-0.19, 0.19]) {
      put(kit, bevelled(0.35, 1, 0.02, 0.006), paint, [dx, 0.68, 0.18]);
      for (let i = 0; i < 4; i++) put(kit, bevelled(0.2, 0.012, 0.012, 0.003), 0x20261f, [dx, 1.03 + i * 0.03, 0.19]);
      put(kit, bevelled(0.02, 0.07, 0.03, 0.005), STEEL, [dx * 0.35, 0.72, 0.197]);
    }
    signMark(kit, 'plate', [-0.23, 0.86, 0.193], [0.1, 0.1]);
  });
}

export function planter(kit: StreetKit, x: number, z: number, blooms: readonly number[], tub: Shade = 0x3d4145) {
  kit.at(x, 0, z, 0, () => {
    put(
      kit,
      kept('planter', () => splashed(bevelled(1.5, 0.46, 0.46, 0.018).clone(), -0.23)),
      tub,
      [0, 0.25, 0]
    );
    put(kit, bevelled(1.56, 0.045, 0.52, 0.014), tub, [0, 0.485, 0]);
    kit.box('solid', 0x2c241d, [0, 0.47, 0], [1.42, 0.03, 0.4]);
    const bush = { size: [0.68, 0.26, 0.24], colours: [0x4d6f3a, 0x64823f], cards: 70, leaf: 0.3 } as const;
    bushInStreet(kit, kit.extra, bush, [0, 0.62, 0]);
    for (let i = 0; i < 4; i++) {
      const spot = [(i - 1.5) * 0.36, 0.76 + kit.extra() * 0.08, (kit.extra() - 0.5) * 0.24] as const;
      const bloom = { size: [0.18, 0.1, 0.13], colours: blooms, spray: 'blossom', cards: 12, leaf: 0.17 } as const;
      bushInStreet(kit, kit.extra, bloom, spot);
    }
  });
}

const SCROLL: readonly Point[] = [
  [0, -0.42, 0.02],
  [0, -0.36, 0.13],
  [0, -0.2, 0.19],
  [0, -0.07, 0.3],
  [0, -0.05, 0.43],
  [0, -0.13, 0.5],
  [0, -0.21, 0.44],
  [0, -0.19, 0.36],
  [0, -0.13, 0.37],
];

/** Frame only: the caller draws the picture, `w` by `h`, starting 0.25 out from the wall. */
export function signBracket(kit: StreetKit, x: number, y: number, w: number, h: number, frame: Shade) {
  const arm = y + h + 0.17;
  const middle = 0.25 + w / 2;
  put(kit, bevelled(0.09, 0.62, 0.03, 0.01), frame, [x, arm - 0.2, 0.015]);
  kit.rod('iron', frame, [x, arm, 0], [x, arm, w + 0.4], 0.02);
  kit.ball('iron', frame, [x, arm, w + 0.42], [0.04, 0.04, 0.04]);
  put(kit, pipe('sign scroll', SCROLL, 0.012, 26, 5), frame, [x, arm, 0]);
  for (const z of [0.25 + w * 0.14, 0.25 + w * 0.86]) kit.rod('iron', frame, [x, arm, z], [x, y + h + 0.02, z], 0.009);
  kit.slab('solid', frame, [x, y + h / 2, middle], [0.07, h, w]);
  for (const edge of [-0.025, h + 0.025])
    put(kit, bevelled(0.11, 0.07, 1, 0.015), frame, [x, y + edge, middle], undefined, [1, 1, w + 0.12]);
  for (const edge of [0.225, w + 0.275])
    put(kit, bevelled(0.11, 1, 0.07, 0.015), frame, [x, y + h / 2, edge], undefined, [1, h, 1]);
}

export function windowBox(
  kit: StreetKit,
  rng: () => number,
  [x, y, z]: Point,
  width: number,
  blooms: readonly number[]
) {
  kit.box('solid', 0x34322f, [x, y, z], [width, 0.2, 0.24]);
  kit.box('solid', 0x3d3a36, [x, y + 0.17, z], [width + 0.03, 0.035, 0.27]);
  const greens = { size: [width * 0.42, 0.11, 0.12], colours: [0x4d7038, 0x64823f] } as const;
  bushInStreet(kit, rng, { ...greens, cards: Math.round(width * 26), leaf: 0.2 }, [x, y + 0.27, z + 0.01]);
  const heads = Math.max(3, Math.round(width / 0.24));
  for (let i = 0; i < heads; i++) {
    const spot = [
      x + ((i + 0.5) / heads - 0.5) * width * 0.94,
      y + pickFloat(rng, 0.31, 0.4),
      z + pickFloat(rng, -0.02, 0.09),
    ] as const;
    const colours = [pickFrom(rng, blooms)];
    bushInStreet(kit, rng, { size: [0.1, 0.07, 0.09], colours, spray: 'blossom', cards: 6, leaf: 0.13 }, spot);
  }
}

const TUB: Profile = [
  [0.27, 0],
  [0.29, 0.05],
  [0.3, 0.32],
  [0.335, 0.35],
  [0.335, 0.41],
  [0.29, 0.42],
];

export function clipped(kit: StreetKit, x: number, y: number, z: number, tub: Shade, tiers: boolean) {
  const greens = bushColours([0x5c8a48, 0x6c9a50, 0x4d7a3e]);
  kit.at(x, 0, z, 0, () =>
    onApproach(kit, (own, close) => {
      own.shape(turned('tub', TUB, 4, true), 'solid', tub, [0, y, 0], WHOLE);
      own.slab('solid', 0x2c241d, [0, y + 0.4, 0], [0.4, 0.02, 0.4]);
      own.rod('solid', 0x4e3d2c, [0, y + 0.4, 0], [0, y + (tiers ? 1.4 : 0.6), 0], 0.022);
      let at = y + 0.5;
      for (const r of tiers ? [0.27, 0.21, 0.15] : [0.33]) {
        at += r;
        if (close) shorn(own, [0, at, 0], r, greens);
        else {
          own.ball('solid', underLeaves(greens[0]), [0, at, 0], [r * 0.82, r * 0.82, r * 0.82]);
          const cards = tiers ? 44 : 70;
          bushInStreet(own, own.extra, { size: [r, r, r], colours: [0x5c8a48, 0x6c9a50], cards, leaf: r * 0.62 }, [
            0,
            at,
            0,
          ]);
        }
        at += r * 0.86;
      }
    })
  );
}

function shorn(kit: StreetKit, at: Point, r: number, colours: readonly number[]) {
  kit.ball('solid', underLeaves(colours[0]), at, [r * 0.72, r * 0.72, r * 0.72]);
  for (const [share, up] of [
    [1, 0],
    [0.72, 0.36],
    [0.72, -0.34],
  ]) {
    const size = r * share;
    const cards = Math.round(4200 * size * size) + 40;
    const leaves = growBush(kit.extra, { size: [size, size * 0.9, size], colours, cards, leaf: 0.13 });
    kit.shape(leaves, 'leaf', 0xffffff, [at[0], at[1] + up * r, at[2]], WHOLE);
    leaves.dispose();
  }
}

export function aBoard(kit: StreetKit, x: number, z: number) {
  const lean = 0.2;
  kit.at(x, 0, z, Math.PI / 2, () => {
    for (const yaw of [0, Math.PI]) {
      kit.at(0, 0, 0, yaw, () => {
        kit.shape(bevelled(0.58, 0.94, 0.03, 0.008), 'solid', 0x5b3c26, [0, 0.47, 0.1], WHOLE, [-lean, 0, 0]);
        signMark(kit, 'menu', [0, 0.5, 0.114], [0.48, 0.74], lean);
      });
    }
  });
}

export function newsStand(kit: StreetKit, x: number, z: number) {
  kit.at(x, 0, z, 0, () => {
    put(kit, bevelled(0.62, 0.72, 0.34, 0.014), 0x7a1f24, [0, 0.36, 0]);
    kit.shape(bevelled(0.66, 0.03, 0.4, 0.008), 'solid', 0x3b2c20, [0, 0.735, 0], WHOLE);
    for (let i = 0; i < 2; i++)
      for (let k = 0; k < 7; k++)
        kit.slab(
          'trim',
          k % 3 ? 0xded8c8 : 0xc9c2b0,
          [i * 0.29 - 0.145, 0.76 + k * 0.012, (kit.extra() - 0.5) * 0.02],
          [0.25, 0.011, 0.32],
          [0, (kit.extra() - 0.5) * 0.12, 0]
        );
    for (const yaw of [0, Math.PI]) kit.at(0, 0, 0, yaw, () => signMark(kit, 'news', [0, 0.4, 0.174], [0.52, 0.44]));
  });
}

export function parkingSign(kit: StreetKit, x: number, z: number) {
  kit.at(x, 0, z, 0, () => {
    put(
      kit,
      turned(
        'sign pole',
        [
          [0.032, 0],
          [0.032, 2.6],
          [0.001, 2.61],
        ],
        8,
        true
      ),
      0x77797b,
      [0, 0, 0]
    );
    for (const yaw of [Math.PI / 2, -Math.PI / 2])
      kit.at(0, 0, 0, yaw, () => {
        put(kit, bevelled(0.3, 0.45, 0.012, 0.003), 0x9a9c9e, [0, 2.28, 0.036]);
        signMark(kit, 'parking', [0, 2.28, 0.044], [0.29, 0.435]);
      });
  });
}

export function fingerPost(kit: StreetKit, x: number, z: number, iron: Shade = IRON) {
  kit.at(x, 0, z, 0, () => {
    put(kit, turned('lamp foot', LAMP_FOOT, 12, true), iron, [0, 0, 0]);
    kit.rod('iron', iron, [0, 0.6, 0], [0, 2.9, 0], 0.045);
    put(kit, turned('lantern vent', VENT, 8), iron, [0, 2.88, 0]);
    for (let i = 0; i < 3; i++) {
      kit.at(0, 2.32 + i * 0.19, 0, pickFloat(kit.extra, -0.5, 0.5) + i * 1.9, () => {
        put(kit, bevelled(0.86, 0.145, 0.03, 0.006), 0x1d3a2c, [0.49, 0.07, 0]);
        for (const yaw of [0, Math.PI])
          kit.at(0.49, 0, 0, yaw, () => signMark(kit, wayRect(i), [0, 0.07, 0.0165], [0.74, 0.121]));
      });
    }
  });
}

export function treePit(kit: StreetKit, x: number, z: number) {
  groundMark(kit, 'pit', [x, 0.012, z], [1.15, 1.15]);
}

export function standalone(draw: (kit: StreetKit) => void, addMat: <T extends THREE.Material>(made: T) => T) {
  const kit = new StreetKit(true);
  draw(kit);
  const group = new THREE.Group();
  for (const [layer, batch] of kit.layers) {
    const made = FINISHES[layer]?.() ?? new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78 });
    const mesh = new THREE.Mesh(batch.geometry(), addMat(made));
    mesh.castShadow = layer === 'iron';
    group.add(mesh);
  }
  return group;
}

export function nearKerb(kit: StreetKit, pieces: readonly (() => void)[]) {
  pickFrom(kit.extra, pieces)();
}
