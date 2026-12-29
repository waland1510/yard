import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { darker, shrub, WHOLE } from './court-kit';
import { FINE_RING } from './front-shapes';
import { BALL, FLOWER, HOOP, LEAF, PEA } from './goods-shapes';
import { makeRng } from './rng';
import { turned } from './street-furniture';
import { DOME, lit, type Point, type Shade, type StreetKit } from './street-kit';

const WARM = lit(0xffd58e, 2.3);
const RADIUS = 0.36;
const TURN = Math.PI * 2;

const TWIG = (() => {
  const [points, facing, tones, index]: number[][] = [[], [], [], []];
  const [root, tip] = [new THREE.Vector3(), new THREE.Vector3()];
  for (let i = 0; i < 26; i++) {
    const along = (i + 0.5) / 26;
    const turn = i * 2.4;
    const out = new THREE.Vector3(Math.cos(turn), 0, Math.sin(turn));
    const reach = 0.34 * (1 - along * 0.45);
    root.set(0, along * 0.86, 0);
    tip
      .copy(root)
      .addScaledVector(out, reach * 0.78)
      .setY(root.y + reach * 0.72);
    const run = tip.clone().sub(root).normalize();
    const across = new THREE.Vector3().crossVectors(run, out).normalize();
    const over = new THREE.Vector3().crossVectors(across, run);
    const from = points.length / 3;
    for (let k = 0; k < 3; k++) {
      const angle = (k / 3) * TURN;
      const side = across.clone().multiplyScalar(Math.cos(angle)).addScaledVector(over, Math.sin(angle));
      points.push(...root.clone().addScaledVector(side, 0.027).toArray());
      facing.push(...side.toArray());
      tones.push(0.5, 0.5, 0.5);
      index.push(from + k, from + ((k + 1) % 3), from + 3);
    }
    points.push(...tip.toArray());
    facing.push(...run.toArray());
    tones.push(1.25, 1.25, 1.2);
  }
  const made = new THREE.BufferGeometry();
  made.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  made.setAttribute('normal', new THREE.Float32BufferAttribute(facing, 3));
  made.setAttribute('color', new THREE.Float32BufferAttribute(tones, 3));
  made.setIndex(index);
  return made;
})();

const BOUGHS = (() => {
  const rng = makeRng(2412);
  const up = new THREE.Vector3(0, 1, 0);
  const parts: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 108; i++) {
    const angle = (i / 108) * TURN;
    const [out, on] = [
      new THREE.Vector3(Math.cos(angle), Math.sin(angle), 0),
      new THREE.Vector3(-Math.sin(angle), Math.cos(angle), 0),
    ];
    const about = (i * 2.4) % TURN;
    const way = on
      .clone()
      .addScaledVector(out, Math.cos(about) * 0.75)
      .setZ(Math.sin(about) * 0.75)
      .normalize();
    const size = 0.15 + rng() * 0.06;
    const at = out.clone().multiplyScalar(RADIUS + Math.cos(about) * 0.02);
    const lie = new THREE.Quaternion().setFromUnitVectors(up, way);
    parts.push(TWIG.clone().applyMatrix4(new THREE.Matrix4().compose(at, lie, new THREE.Vector3(size, size, size))));
  }
  return mergeGeometries(parts);
})();

type Row = readonly [middle: Point, half: Point];

function band(rows: readonly Row[]): THREE.BufferGeometry {
  const points = [1, -1].flatMap(() =>
    rows.flatMap(([[x, y, z], [a, b, c]]) => [x - a, y - b, z - c, x + a, y + b, z + c])
  );
  const index: number[] = [];
  for (let i = 0; i < rows.length - 1; i++) {
    const [a, back] = [i * 2, (rows.length + i) * 2];
    index.push(a, a + 1, a + 2, a + 1, a + 3, a + 2, back, back + 2, back + 1, back + 1, back + 2, back + 3);
  }
  const made = new THREE.BufferGeometry();
  made.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  made.setIndex(index);
  made.computeVertexNormals();
  return made;
}

const LOOP = band(
  Array.from({ length: 15 }, (_, i): Row => {
    const t = i / 14;
    const out = Math.sin(Math.PI * t) ** 0.75;
    return [
      [out * 0.2, out * 0.05 - out ** 3 * 0.03, 0.012 + Math.sin(TURN * t) * 0.052],
      [-out * 0.008, 0.018 + out * 0.034, 0],
    ];
  })
);
const TAIL = band(
  Array.from({ length: 9 }, (_, i): Row => {
    const t = i / 8;
    return [
      [t * 0.11, -t * 0.36, 0.014 + Math.sin(t * 5) * 0.016],
      [0.016 + t * 0.024, t * 0.016, 0],
    ];
  })
);

function bow(kit: StreetKit, at: Point, ribbon: Shade) {
  kit.at(...at, 0, () => {
    for (const side of [-1, 1]) {
      kit.shape(LOOP, 'trim', ribbon, [0, 0, 0], [side, 1, 1]);
      kit.shape(TAIL, 'trim', darker(ribbon, 0.9), [0, -0.01, -0.004], [side, side > 0 ? 1 : 0.86, 1]);
    }
    kit.shape(BALL, 'trim', darker(ribbon, 0.86), [0, 0, 0.024], [0.034, 0.03, 0.024]);
  });
}

const cone = () =>
  turned(
    'pine cone',
    Array.from({ length: 19 }, (_, i) => {
      const t = i / 18;
      return [Math.max(0.002, Math.sin(Math.PI * Math.min(1, t * 0.86 + 0.12)) * (i % 2 ? 1 : 0.76)), t * 2.1] as const;
    }),
    9
  );

export function firWreath(kit: StreetKit, y: number, ribbon: Shade) {
  kit.at(0, y, 0, Math.PI / 2, () => {
    kit.shape(FINE_RING, 'trim', 0x1c3a22, [0, 0, 0], [RADIUS, RADIUS, 0.7]);
    kit.shape(BOUGHS, 'trim', 0x39764a, [0, 0, 0], WHOLE);
    for (const face of [0, Math.PI])
      kit.at(0, 0, 0, face, () => {
        const on = (angle: number, out: number, z: number): Point => [
          Math.cos(angle) * (RADIUS + out),
          Math.sin(angle) * (RADIUS + out),
          z,
        ];
        for (let i = 0; i < 5; i++) {
          const angle = -0.35 + i * 0.96;
          const ball = i % 2 ? 0xd9a441 : 0xb3202a;
          kit.shape(BALL, 'iron', ball, on(angle, i % 2 ? 0.03 : -0.03, 0.095), [0.04, 0.04, 0.04]);
          kit.rod('iron', 0xc9a85a, on(angle, i % 2 ? 0.03 : -0.03, 0.13), on(angle, 0, 0.142), 0.008);
          for (let k = 0; k < 3; k++)
            kit.shape(
              PEA,
              'iron',
              0xc4212b,
              on(angle + 0.4 + k * 0.05, (k % 2) * 0.034, 0.1 + (k % 2) * 0.008),
              [0.015, 0.015, 0.015]
            );
        }
        for (const angle of [0.62, 2.55, 4.05])
          kit.shape(
            cone(),
            'trim',
            0x6b4a30,
            on(angle, -0.02, 0.07),
            [0.03, 0.034, 0.03],
            [Math.PI / 2 - 0.35, 0, angle]
          );
        for (let i = 0; i < 12; i++)
          kit.shape(PEA, 'glow', WARM, on(i * 0.5236 + 0.2, i % 2 ? 0.055 : -0.05, 0.085), [0.012, 0.012, 0.012]);
        bow(kit, [0, -RADIUS, 0.12], ribbon);
      });
  });
}

const [WRAPS, STRIPES] = [4, 7];
const WOUND = new THREE.LatheGeometry(
  [
    [0.09, 0.002],
    [0.118, 0.004],
    [0.137, 0.022],
    [0.142, 0.042],
    [0.137, 0.062],
    [0.118, 0.08],
    [0.09, 0.082],
  ].map(([r, y]) => new THREE.Vector2(r, y)),
  5,
  0,
  TURN / STRIPES
);

export function woundScarf(kit: StreetKit, stripes: readonly [Shade, Shade]) {
  for (let i = 0; i < WRAPS; i++)
    for (let k = 0; k < STRIPES; k++)
      kit.shape(WOUND, 'trim', stripes[(i + k) % 2], [0, 1.4 + i * 0.066, 0], WHOLE, [
        0.07 - i * 0.045,
        i * 1.3 + (k * TURN) / STRIPES,
        0.05,
      ]);
  for (const [x, long, lean] of [
    [-0.03, 8, 0.05],
    [0.075, 5, -0.09],
  ]) {
    const [wide, step] = [0.12, 0.07];
    kit.within(new THREE.Matrix4().makeRotationZ(lean).setPosition(x, 1.47, 0.135), () => {
      for (let i = 0; i < long; i++) {
        const [y, z] = [-i * step, Math.sin(i * 0.9) * 0.006];
        kit.slab('trim', stripes[i % 2], [0, y - step / 2, z], [wide, step, 0.022]);
        for (let k = 0; k < 5; k++)
          kit.slab(
            'trim',
            darker(stripes[i % 2], 0.84),
            [(k / 4 - 0.5) * wide * 0.8, y - step / 2, z + 0.0112],
            [0.005, step, 0.002]
          );
      }
      const foot = -long * step;
      for (let k = 0; k < 9; k++) {
        const at = (k / 8 - 0.5) * (wide - 0.012);
        kit.rod('trim', stripes[(long + 1) % 2], [at, foot, 0], [at * 1.12, foot - 0.055, 0.004], 0.005);
      }
    });
  }
}

const GREENS = [0x4f7d38, 0x6a9a48, 0x3f6a30];

export function hungBasket(kit: StreetKit, x: number, y: number, blooms: readonly number[]) {
  const rng = makeRng(Math.round(Math.abs(x) * 900) + 7);
  kit.rod('iron', 0x1b1d20, [0, y + 0.52, 0], [x, y + 0.52, 0], 0.014);
  for (let i = 0; i < 3; i++) {
    const angle = (i / 3) * TURN;
    kit.rod('iron', 0x1b1d20, [x, y + 0.52, 0], [x + Math.cos(angle) * 0.21, y, Math.sin(angle) * 0.21], 0.005);
  }
  kit.shape(DOME, 'trim', 0x6b4f33, [x, y, 0], [0.22, 0.2, 0.22], [Math.PI, 0, 0]);
  for (const [r, drop] of [
    [0.224, 0],
    [0.19, 0.1],
  ])
    kit.shape(HOOP, 'iron', 0x1b1d20, [x, y - drop, 0], [r, r, 0.08], [Math.PI / 2, 0, 0]);
  shrub(kit, rng, { size: [0.3, 0.17, 0.3], colours: GREENS, cards: 90, leaf: 0.13 }, [x, y + 0.08, 0]);
  shrub(kit, rng, { size: [0.32, 0.2, 0.32], colours: GREENS, spray: 'broad', cards: 34, leaf: 0.12 }, [
    x,
    y - 0.12,
    0,
  ]);
  for (let i = 0; i < 26; i++) {
    const angle = i * 2.399;
    const reach = 0.3 * Math.sqrt((i + 0.5) / 26);
    const size = 0.036 + rng() * 0.016;
    const at: Point = [x + Math.cos(angle) * reach, y + 0.27 - reach * reach * 2.7, Math.sin(angle) * reach];
    const tilt: Point = [Math.sin(angle) * reach * 3, 0, -Math.cos(angle) * reach * 3];
    kit.shape(FLOWER, 'trim', darker(blooms[i % blooms.length], 0.85 + rng() * 0.2), at, [size, size, size], tilt);
    kit.shape(PEA, 'trim', 0xf0cf62, [at[0], at[1] + size * 0.16, at[2]], [size * 0.2, size * 0.16, size * 0.2]);
  }
}

export function leafGarland(kit: StreetKit, tones: readonly number[]) {
  const rng = makeRng(1031);
  for (let i = 0; i < 104; i++) {
    const t = i / 104;
    const angle = t * TURN * 3.4;
    const size = 0.1 + rng() * 0.06;
    const r = 0.1 + rng() * 0.05;
    kit.shape(
      LEAF,
      'trim',
      darker(tones[i % tones.length], 0.8 + rng() * 0.35),
      [Math.cos(angle) * r, 0.95 + t * 1.75, Math.sin(angle) * r],
      [size, size, size],
      [0.5 - rng() * 1.6, Math.PI / 2 - angle + (rng() - 0.5) * 1.4, rng() - 0.5]
    );
  }
}
