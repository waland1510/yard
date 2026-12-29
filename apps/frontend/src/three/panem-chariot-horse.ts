import * as THREE from 'three';
import { CloseUp } from './close-up';
import { patchMaterial } from './material-patch';
import type { Gait } from './panem-chariot-gait';
import { loft, mount, type Ring, type ShowKit, type ShowPaints, showpiece } from './panem-vehicles';
import type { Point } from './street-kit';

const COAT = 0x9a5230;
const SOCK = 0xeadcc2;
const MANE = 0xf3e5c9;
const HOOF = 0x2b211c;
const TEAL = 0x17786f;
const SAFFRON = 0xf0a32e;
const COPPER = 0xd98a52;
const LEATHER = 0x3a2219;
const GOLD = 0xe2b04c;

const QUARTER = Math.PI / 2;
const SIDES = [1, -1] as const;

export const NECK: Point = [0, 1.2, 0.4];
export const DOCK: Point = [0, 1.22, -0.58];
export const TERRET: Point = [0.1, 1.385, 0.16];

const ring = (y: number, z: number, w: number, h: number, x = 0): Ring => ({ at: [x, y, z], w, h });

const BARREL = [
  ring(1.13, -0.64, 0.03, 0.05),
  ring(1.13, -0.58, 0.15, 0.18),
  ring(1.12, -0.44, 0.235, 0.27),
  ring(1.09, -0.2, 0.24, 0.255),
  ring(1.06, 0.06, 0.25, 0.265),
  ring(1.09, 0.28, 0.24, 0.285),
  ring(1.13, 0.45, 0.2, 0.27),
  ring(1.13, 0.56, 0.11, 0.18),
  ring(1.13, 0.6, 0.02, 0.05),
];

const FORELEG = [
  ring(1.02, 0.36, 0.1, 0.15),
  ring(0.78, 0.37, 0.075, 0.095),
  ring(0.62, 0.38, 0.052, 0.058),
  ring(0.54, 0.385, 0.056, 0.062),
  ring(0.45, 0.38, 0.036, 0.042),
  ring(0.2, 0.375, 0.034, 0.038),
  ring(0.13, 0.39, 0.046, 0.05),
  ring(0.07, 0.41, 0.042, 0.046),
];

/** One hoof up, as if the band had just begun. */
const PRANCING = [
  ring(1.02, 0.36, 0.1, 0.15),
  ring(0.86, 0.5, 0.075, 0.1),
  ring(0.76, 0.63, 0.052, 0.06),
  ring(0.68, 0.68, 0.056, 0.058),
  ring(0.6, 0.64, 0.037, 0.042),
  ring(0.4, 0.54, 0.034, 0.038),
  ring(0.33, 0.52, 0.046, 0.05),
  ring(0.28, 0.54, 0.042, 0.046),
];

const HINDLEG = [
  ring(1.05, -0.42, 0.12, 0.21),
  ring(0.8, -0.4, 0.095, 0.15),
  ring(0.64, -0.47, 0.058, 0.08),
  ring(0.53, -0.53, 0.052, 0.062),
  ring(0.44, -0.52, 0.038, 0.046),
  ring(0.2, -0.49, 0.035, 0.04),
  ring(0.13, -0.475, 0.047, 0.052),
  ring(0.07, -0.45, 0.043, 0.046),
];

const sheen = (x: number, y: number, z: number) =>
  0.9 + 0.16 * Math.sin(z * 4.2 + 1) * Math.sin(y * 7) + 0.05 * Math.sin(x * 21 + z * 17);

/** `NORMAL_IN_STEP` reads these from `uv.y`: on the rest of a horse that must stay below 1.5. */
const [FORE, HIND, RAISED] = [2, 3, 4];

function limb(geometry: THREE.BufferGeometry, kind: number, off: number) {
  const { count } = geometry.attributes.position;
  const marks = Array.from({ length: count * 2 }, (_, i) => (i % 2 ? kind : off));
  return geometry.setAttribute('uv', new THREE.Float32BufferAttribute(marks, 2));
}

function leg(kit: ShowKit, rings: readonly Ring[], x: number, kind: number, off: number) {
  const { fine } = kit;
  const sides = fine ? 8 : 5;
  const at = rings.map((each) => ({ ...each, at: [x, each.at[1], each.at[2]] as Point }));
  kit.put('satin', COAT, limb(loft(at.slice(0, 6), sides, sheen), kind, off));
  kit.put('satin', SOCK, limb(loft(at.slice(5), sides), kind, off));
  const [, y, z] = at[at.length - 1].at;
  const hoof = new THREE.CylinderGeometry(0.05, 0.068, 0.09, fine ? 12 : 6);
  kit.put('lacquer', HOOF, limb(hoof, kind, off), [x, y - 0.03, z + 0.012]);
  if (!fine) return;
  const bangle = new THREE.TorusGeometry(0.05, 0.009, 4, 12);
  kit.put('metal', COPPER, limb(bangle, kind, off), [x, at[6].at[1] + 0.045, at[6].at[2] - 0.008], [QUARTER, 0, 0]);
}

function body(kit: ShowKit, prancing: boolean) {
  const sides = kit.fine ? 16 : 9;
  kit.put('satin', COAT, loft(BARREL, sides, sheen));
  const own = prancing ? 0.58 : 0;
  leg(kit, FORELEG, 0.13, FORE, own);
  if (prancing) leg(kit, PRANCING, -0.13, RAISED, own + 0.5);
  else leg(kit, FORELEG, -0.13, FORE, own + 0.5);
  leg(kit, HINDLEG, 0.13, HIND, own + 0.5);
  leg(kit, HINDLEG, -0.13, HIND, own);

  const cloth = (grow: number, from: number, to: number, reach: number) =>
    loft(
      BARREL.slice(from, to).map(({ at, w, h }) => ({ at, w: w + grow, h: h + grow })),
      kit.fine ? 12 : 7,
      undefined,
      [-reach, reach]
    );
  kit.put('satin', SAFFRON, cloth(0.018, 2, 6, 1.92));
  kit.put('satin', TEAL, cloth(0.028, 2, 6, 1.76));
  const collar = BARREL[6];
  kit.hoop('lacquer', LEATHER, 0.25, 0.035, [0, 1.14, collar.at[2] + 0.02], [-0.18, 0, 0]);
  kit.ball('metal', COPPER, [0, 1.42, 0.42], 0.045);
  kit.hoop('satin', LEATHER, 0.262, 0.014, [0, 1.07, 0.16]);
}

function barrelAt(z: number): Ring {
  const i = Math.max(
    1,
    Math.min(
      BARREL.length - 1,
      BARREL.findIndex(({ at }) => at[2] >= z)
    )
  );
  const [a, b] = [BARREL[i - 1], BARREL[i]];
  const t = (z - a.at[2]) / (b.at[2] - a.at[2]);
  const mid = (from: number, to: number) => from + (to - from) * t;
  return ring(mid(a.at[1], b.at[1]), z, mid(a.w, b.w), mid(a.h, b.h));
}

function onBack(turn: number, z: number, grow: number): Point {
  const { at, w, h } = barrelAt(z);
  return [Math.sin(turn) * (w + grow), at[1] + Math.cos(turn) * (h + grow), z];
}

function finery(kit: ShowKit) {
  const strip = (
    colour: number,
    [from, to]: readonly [number, number],
    [z0, z1]: readonly [number, number],
    grow = 0.036
  ) => {
    const lengths = Math.max(1, Math.round((z1 - z0) / 0.12));
    const rings = Array.from({ length: lengths + 1 }, (_, i) => {
      const { at, w, h } = barrelAt(z0 + ((z1 - z0) * i) / lengths);
      return { at, w: w + grow, h: h + grow };
    });
    kit.put('satin', colour, loft(rings, Math.max(1, Math.round((to - from) / 0.24)), undefined, [from, to]));
  };
  const [back, front] = [-0.44, 0.28];
  for (const [z0, z1] of [
    [back, back + 0.035],
    [front - 0.035, front],
  ] as const)
    strip(GOLD, [-1.78, 1.78], [z0, z1]);
  for (const side of SIDES) {
    strip(GOLD, side === 1 ? [1.66, 1.8] : [-1.8, -1.66], [back, front]);
    strip(SAFFRON, side === 1 ? [0.13, 0.19] : [-0.19, -0.13], [back, front]);
  }
  strip(LEATHER, [-0.1, 0.1], [-0.56, back], 0.012);
  strip(LEATHER, [-1.84, 1.84], [TERRET[2] - 0.04, TERRET[2] + 0.04], 0.042);
  for (const edge of [-0.046, 0.04]) strip(GOLD, [-1.84, 1.84], [TERRET[2] + edge, TERRET[2] + edge + 0.006], 0.044);

  for (const side of SIDES) {
    const sun = { turn: side * 0.98, z: -0.18 };
    const spot = (angle: number, reach: number): Point =>
      onBack(sun.turn + (Math.cos(angle) * reach) / 0.27, sun.z + Math.sin(angle) * reach, 0.037);
    const rays = 12;
    for (let i = 0; i < rays; i++) {
      const at = (i / rays) * Math.PI * 2;
      const long = i % 2 ? 0.085 : 0.115;
      kit.leaf('metal', i % 2 ? COPPER : GOLD, spot(at - 0.2, 0.052), spot(at, long), spot(at + 0.2, 0.052));
      kit.leaf('metal', GOLD, spot(at, 0.045), spot(at + Math.PI / 6, 0.045), spot(0, 0));
    }
    for (let i = 0; i < 6; i++) {
      const z = -0.4 + i * 0.13;
      const [x, y] = onBack(side * 1.8, z, 0.03);
      kit.rod('metal', GOLD, [x, y, z], [x, y - 0.035, z], 0.004);
      kit.ball('metal', GOLD, [x, y - 0.05, z], [0.02, 0.024, 0.02]);
    }
    const [tx, ty, tz] = TERRET;
    kit.hoop('metal', GOLD, 0.027, 0.006, [side * tx, ty + 0.002, tz]);
    kit.ball('metal', GOLD, [side * tx, ty - 0.03, tz], 0.014);
  }
  for (let i = -5; i <= 5; i++) {
    const [x, y, z] = onBack(i * 0.33, back - 0.004, 0.034);
    const tassel = new THREE.ConeGeometry(0.013, 0.07, 5).translate(0, -0.028, 0);
    kit.put('satin', i % 2 ? TEAL : GOLD, tassel, [x, y, z - 0.006], [0.12, 0, 0]);
  }
  for (let i = 0; i < 4; i++) {
    const [, y, z] = onBack(0, -0.535 + i * 0.03, 0.016);
    kit.ball('metal', GOLD, [0, y, z], [0.009, 0.006, 0.009]);
  }
}

function head(kit: ShowKit) {
  const { fine } = kit;
  const sides = fine ? 12 : 7;
  kit.put(
    'satin',
    COAT,
    loft(
      [
        ring(-0.12, -0.08, 0.13, 0.25),
        ring(0.08, 0.06, 0.112, 0.2),
        ring(0.27, 0.17, 0.088, 0.155),
        ring(0.43, 0.25, 0.074, 0.125),
        ring(0.53, 0.29, 0.06, 0.1),
      ],
      sides,
      sheen
    )
  );
  kit.put(
    'satin',
    COAT,
    loft(
      [
        ring(0.57, 0.2, 0.02, 0.03),
        ring(0.55, 0.25, 0.07, 0.085),
        ring(0.49, 0.36, 0.084, 0.115),
        ring(0.41, 0.47, 0.068, 0.092),
        ring(0.32, 0.57, 0.052, 0.068),
        ring(0.24, 0.65, 0.055, 0.064),
        ring(0.2, 0.69, 0.042, 0.046),
        ring(0.185, 0.705, 0.008, 0.01),
      ],
      sides,
      sheen
    )
  );
  const blaze = new THREE.SphereGeometry(1, 8, 5);
  kit.put('satin', SOCK, blaze, [0, 0.485, 0.5], [0.84, 0, 0], [0.022, 0.018, 0.17]);
  for (const side of [-1, 1]) {
    kit.put(
      'satin',
      COAT,
      new THREE.ConeGeometry(0.032, 0.13, fine ? 8 : 4),
      [side * 0.045, 0.67, 0.25],
      [0.12, 0, side * -0.16]
    );
    kit.ball('lacquer', 0x140d0a, [side * 0.076, 0.505, 0.4], [0.014, 0.024, 0.024]);
    if (!fine) continue;
    kit.ball('satin', 0x2c1a14, [side * 0.04, 0.235, 0.68], [0.012, 0.018, 0.016]);
    kit.rod('lacquer', LEATHER, [side * 0.078, 0.6, 0.27], [side * 0.058, 0.3, 0.575], 0.01);
    kit.hoop('metal', COPPER, 0.026, 0.007, [side * 0.064, 0.27, 0.6], [0, Math.PI / 2, 0]);
  }
  kit.hoop('lacquer', LEATHER, 0.066, 0.011, [0, 0.31, 0.57], [-0.85, 0, 0]);
  kit.hoop('lacquer', LEATHER, 0.088, 0.011, [0, 0.535, 0.31], [-0.5, 0, 0]);

  const locks = fine ? 10 : 5;
  for (let i = 0; i < locks; i++) {
    const t = i / (locks - 1);
    const [y, z] = [0.6 - t * 0.6, 0.16 - t * 0.26 - Math.sin(t * Math.PI) * 0.05];
    kit.put(
      'satin',
      MANE,
      new THREE.SphereGeometry(1, fine ? 6 : 5, 4),
      [0.045 + 0.02 * (i % 2), y - 0.045, z],
      [0.55, 0, 0.42],
      [0.035, 0.13 - t * 0.02, 0.055]
    );
  }
  const plumes = fine ? 7 : 3;
  for (let i = 0; i < plumes; i++) {
    const lean = (i / (plumes - 1) - 0.5) * 1.5;
    const long = 0.2 - Math.abs(lean) * 0.05;
    kit.put(
      'satin',
      i % 2 ? TEAL : SAFFRON,
      new THREE.SphereGeometry(1, fine ? 6 : 5, 4),
      [Math.sin(lean) * long, 0.66 + Math.cos(lean) * long, 0.21],
      [-0.12, 0, -lean],
      [0.042, long, 0.014]
    );
  }
  kit.ball('metal', COPPER, [0, 0.655, 0.215], 0.035);

  const [tx, ty, tz] = [TERRET[0], TERRET[1] - NECK[1], TERRET[2] - NECK[2]];
  for (const side of SIDES) {
    const rein: Point[] = [
      [side * tx, ty, tz],
      [side * 0.142, 0.2, 0.12],
      [side * 0.064, 0.27, 0.6],
    ];
    for (let i = 1; i < rein.length; i++) kit.rod('lacquer', LEATHER, rein[i - 1], rein[i], 0.007);
  }
}

function tail(kit: ShowKit) {
  const strands = [
    ring(0, 0.04, 0.03, 0.03),
    ring(0.01, -0.06, 0.042, 0.045),
    ring(-0.12, -0.16, 0.055, 0.06),
    ring(-0.36, -0.2, 0.062, 0.07),
    ring(-0.6, -0.17, 0.042, 0.055),
    ring(-0.76, -0.13, 0.008, 0.01),
  ];
  kit.hoop('metal', COPPER, 0.052, 0.012, [0, -0.06, -0.12], [0.9, 0, 0]);
  if (!kit.fine) {
    kit.put('satin', MANE, loft(strands, 5));
    return;
  }
  const [locks, spread] = [5, [0, 0.014, 0.034, 0.06, 0.085, 0.06]];
  for (let i = 0; i < locks; i++) {
    const turn = (i / locks) * Math.PI * 2;
    const [long, curl] = [1 - (i % 3) * 0.07, i % 2 ? 0.02 : -0.016];
    const lock = strands.map(({ at: [, y, z], w, h }, k) =>
      ring(
        y * long,
        z + Math.cos(turn) * spread[k] * 0.9,
        w * 0.66,
        h * 0.62,
        Math.sin(turn) * spread[k] + curl * Math.sin(k * 1.6)
      )
    );
    kit.put(
      'satin',
      MANE,
      loft(lock, 5, (_, y) => 1.02 - (i % 3) * 0.13 + 0.12 * y)
    );
  }
  kit.ball('satin', MANE, [0, 0, 0.03], 0.034);
  const [y, z] = [-0.06, -0.195];
  for (const side of SIDES) {
    const colour = side === 1 ? SAFFRON : TEAL;
    kit.leaf('satin', colour, [0, y, z], [side * 0.062, y + 0.034, z - 0.012], [side * 0.06, y - 0.024, z - 0.02]);
    kit.leaf('satin', colour, [0, y, z], [side * 0.046, y - 0.1, z - 0.04], [side * 0.02, y - 0.115, z - 0.04]);
  }
  kit.ball('satin', SAFFRON, [0, y, z], [0.02, 0.018, 0.014]);
}

export const horseBody = (fine: boolean, prancing: boolean) =>
  showpiece(`horse-body-${prancing}`, fine, (kit) => body(kit, prancing));
export const horseHead = (fine: boolean) => showpiece('horse-head', fine, head);
export const horseTail = (fine: boolean) => showpiece('horse-tail', fine, tail);

const WITH_TROT = /* glsl */ `
#include <common>
uniform vec2 trot;
vec2 swung(vec2 at, vec2 joint, float turn) {
  float c = cos(turn);
  float s = sin(turn);
  at -= joint;
  return joint + vec2(c * at.x - s * at.y, s * at.x + c * at.y);
}`;
/** `hip` and `knee` repeat the z and y of the first and the fourth ring of the legs above. */
const NORMAL_IN_STEP = /* glsl */ `
#include <beginnormal_vertex>
float walks = step(1.5, uv.y);
float hind = walks * step(2.5, uv.y) * step(uv.y, 3.5);
float raised = step(3.5, uv.y);
float beat = 6.2831853 * (trot.x + uv.x);
vec2 hip = mix(vec2(0.36, 1.02), vec2(-0.42, 1.05), hind);
vec2 knee = mix(mix(vec2(0.385, 0.54), vec2(-0.53, 0.53), hind), vec2(0.68, 0.68), raised);
float lifted = max(0.0, cos(beat));
float swings = walks * trot.y * (sin(beat) * 0.46 - raised * 0.75);
float folds = walks * trot.y * (lifted * lifted * mix(1.25, 0.85, hind) - raised * 1.08);
folds *= 1.0 - smoothstep(knee.y - 0.035, knee.y + 0.035, position.y);
objectNormal.zy = swung(objectNormal.zy, vec2(0.0), swings - folds);`;
const PLACE_IN_STEP = /* glsl */ `
#include <begin_vertex>
transformed.zy = swung(swung(transformed.zy, knee, -folds), hip, swings);`;

export function trotting(paints: ShowPaints): { paints: ShowPaints; trot: { value: THREE.Vector2 } } {
  const trot = { value: new THREE.Vector2() };
  const own = (paint: THREE.MeshStandardMaterial) =>
    patchMaterial(paint.clone(), 'panem-trot', (shader) => {
      shader.uniforms.trot = trot;
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', WITH_TROT)
        .replace('#include <beginnormal_vertex>', NORMAL_IN_STEP)
        .replace('#include <begin_vertex>', PLACE_IN_STEP);
    });
  const { satin, lacquer, metal } = paints;
  return { trot, paints: { ...paints, satin: own(satin), lacquer: own(lacquer), metal: own(metal) } };
}

export interface Horse {
  group: THREE.Group;
  move: (seconds: number, gait: Gait) => void;
}

const ADMIRED = 9;

/** `legs` has to come from `trotting`, or the legs never move. */
export function paradeHorse(
  fine: boolean,
  paints: ShowPaints,
  legs: ShowPaints,
  prancing: boolean,
  phase: number
): Horse {
  const group = new THREE.Group();
  const trunk = new THREE.Group();
  mount(trunk, horseBody(fine, prancing), legs);
  if (fine)
    trunk.add(
      new CloseUp(ADMIRED, () => {
        const dressed = new THREE.Group();
        mount(dressed, showpiece('horse-finery', true, finery), paints);
        return [dressed];
      })
    );
  const crest = new THREE.Group();
  crest.position.set(...NECK);
  mount(crest, horseHead(fine), paints);
  const brush = new THREE.Group();
  brush.position.set(...DOCK);
  mount(brush, horseTail(fine), paints);
  const whole = new THREE.Group();
  whole.add(trunk, crest, brush);
  group.add(whole);
  crest.rotation.set(0.04 * Math.sin(phase * 3), 0.12 * Math.sin(phase * 5), 0);
  const own = prancing ? 0.58 : 0;

  return {
    group,
    move: (seconds, { stride, vigour }) => {
      const t = seconds + phase * 7;
      const beat = (stride + own) * Math.PI * 2;
      const breath = Math.sin(t * 1.7);
      trunk.scale.set(1 + breath * 0.008, 1, 1);
      whole.position.y = vigour * 0.05 * Math.sin(beat) ** 2;
      whole.rotation.x = vigour * 0.012 * Math.sin(beat * 2 + 0.8);
      const toss = (1 - vigour) * Math.max(0, Math.sin(t * 0.53)) ** 14;
      const nod = vigour * (0.05 + 0.055 * Math.sin(beat * 2 + 0.6));
      crest.rotation.x = breath * 0.018 - toss * 0.3 + toss * Math.sin(t * 13) * 0.07 + nod;
      crest.rotation.y = Math.sin(t * 0.37) * 0.14 * (1 - 0.6 * vigour);
      const flick = Math.max(0, Math.sin(t * 0.71 + 2)) ** 10;
      brush.rotation.z = Math.sin(t * 1.1) * 0.06 + flick * Math.sin(t * 9) * 0.55 + vigour * 0.16 * Math.sin(beat);
      brush.rotation.x = 0.05 + flick * 0.25 + vigour * (0.42 + 0.08 * Math.sin(beat * 2));
    },
  };
}
