import * as THREE from 'three';
import type { Profile } from '../lathe';
import { every } from '../vehicle-shell';
import { EMBERS, MASONRY, NIGHT } from './whirl-chimney-night';
import { assembled, type Piece, turned } from './whirl-shapes';
import { KIT, PLACE, prop, type Skin, type Uniforms } from './whirl-shell';

const LEDGE = 2.2;
export const FLUE = { mouth: -15.6, pot: -5.4, wide: 1.8, spared: 3 * LEDGE } as const;

const PART = { bricks: 0, iron: 1, clay: 2, stack: 3 } as const;

export const HOME_POT: Profile = [
  [2.62, -5.9],
  [2.62, -5.4],
  [2.3, -5.25],
  [2.02, -4.4],
  [1.95, -1.5],
  [2.14, -1.42],
  [2.14, -1.18],
  [1.95, -1.08],
  [1.95, -0.74],
  [2.3, -0.52],
  [2.42, -0.26],
  [2.3, -0.04],
  [2.02, 0.06],
  [1.8, 0],
];

export const HOME_STACK: Profile = [
  [3.7, -26],
  [3.7, -7.2],
  [4.1, -7.2],
  [4.1, -6.6],
  [3.8, -6.6],
  [3.8, -6.05],
  [2.3, -5.6],
];

function ledges(): Profile {
  const { mouth, pot, wide } = FLUE;
  const steps = every(mouth + 2.5, pot - 1.2, LEDGE).flatMap((y): [number, number][] => [
    [wide, y],
    [wide - 0.1, y],
    [wide - 0.1, y + 0.14],
    [wide - 0.21, y + 0.14],
    [wide - 0.21, y + 0.36],
    [wide, y + 0.62],
  ]);
  const chamber: Profile = [
    [3.3, mouth - 4],
    [3.3, mouth - 0.3],
    [3.05, mouth - 0.3],
    [3.05, mouth],
  ];
  return [...chamber, [2.5, mouth + 0.5], [2.32, mouth + 0.55], [wide, mouth + 1.7], ...steps, [wide, pot]];
}

function rung(y: number, side: number): Piece[] {
  const [away, turn] = [FLUE.wide, (side / 8) * Math.PI * 2];
  const bar = (w: number, h: number, d: number, x: number, z: number) => ({
    shape: new THREE.BoxGeometry(w, h, d).translate(away + x, y, z).rotateY(-turn),
    marks: { part: [PART.iron] },
  });
  return [
    bar(0.075, 0.075, 0.92, -0.32, 0),
    bar(0.36, 0.065, 0.065, -0.16, 0.42),
    bar(0.36, 0.065, 0.065, -0.16, -0.42),
  ];
}

const VERTEX = /* glsl */ `${PLACE}
  const float POT = ${FLUE.pot.toFixed(2)};
  const float WIDE = ${FLUE.wide.toFixed(2)};
  uniform vec3 home;
  uniform vec2 shaft;
  uniform float spared;
  attribute float part;
  varying vec3 vSpot;
  varying vec3 vFacing;
  varying vec2 vAcross;
  varying float vPart;
  varying float vAway;
  void main() {
    vec3 p = position;
    if (p.y < POT && part < 1.5) {
      p.y += spared;
      if (p.y > POT) p = vec3(normalize(p.xz) * WIDE, POT).xzy;
    }
    vSpot = p;
    vFacing = normal;
    vAcross = uv;
    vPart = part;
    vAway = length(p + home - eyeAt);
    gl_Position = placed(p + home, shaft);
  }`;

const FRAGMENT = /* glsl */ `${KIT}${NIGHT}${MASONRY}${EMBERS}
  uniform float pace;
  uniform float fireAt;
  uniform float power;
  varying vec3 vSpot;
  varying vec3 vFacing;
  varying vec2 vAcross;
  varying float vPart;
  varying float vAway;

  const vec2 BRICK = vec2(0.7, 0.27);
  const vec3 MORTAR = vec3(0.085, 0.07, 0.076);
  const float JOINT = 0.016;
  const float LIP = 0.09;

  vec4 laid(vec2 at, float trail) {
    float wide = min(trail + fwidth(at.y), BRICK.y);
    float seam = floor(at.y / BRICK.y + 0.5);
    vec2 ends = at.y - seam * BRICK.y + vec2(-0.5, 0.5) * wide;
    float soft = 0.012 + fwidth(at.x);
    vec3 wall = vec3(0.0);
    for (int i = 0; i < 2; i++) {
      float row = seam - 1.0 + float(i);
      float x = at.x / BRICK.x + 0.5 * mod(row, 2.0) + 0.13 * hash(vec2(row, 2.0));
      vec2 brick = vec2(floor(x), row);
      float own = hash(brick * 0.37 + 5.0);
      vec3 one = mix(vec3(0.07, 0.034, 0.056), vec3(0.235, 0.108, 0.14), own * own);
      one = mix(one, vec3(0.03, 0.016, 0.022), step(0.84, hash(brick * 0.71)) * 0.75);
      float gap = 1.0 - smoothstep(JOINT - soft, JOINT + soft, (0.5 - abs(fract(x) - 0.5)) * BRICK.x);
      float upper = clamp(ends.y / wide, 0.0, 1.0);
      wall += mix(one, MORTAR, gap * 0.8) * (i == 0 ? 1.0 - upper : upper);
    }
    vec2 joint = clamp(ends, -JOINT, JOINT);
    vec2 lit = clamp(ends - JOINT, 0.0, LIP);
    lit -= lit * lit / (2.0 * LIP);
    return vec4(mix(wall, MORTAR, 0.8 * (joint.y - joint.x) / wide), (lit.y - lit.x) / wide);
  }

  vec3 inside(vec3 n) {
    float round = atan(vSpot.z, vSpot.x) / TAU;
    float trail = abs(pace) / 50.0;
    float still = 1.0 - min(1.0, trail * 6.0);
    float lip = 0.0;
    vec3 base;
    float soot = 0.6 * noiseRound(vec2(round * 9.0, vSpot.y * 0.22), 9.0) + 0.4 * noiseRound(vec2(round * 37.0, vSpot.y * 0.5), 37.0);
    if (vPart < 0.5) {
      vec4 wall = laid(vec2(vAcross.x + 3.0 * wrapped(floor(round * 8.0 + 0.5), 8.0), vAcross.y), trail);
      base = wall.rgb * (1.0 + 0.6 * still * (noise(vSpot.xz * 9.0 + vSpot.y * vec2(11.0, 7.0)) - 0.5));
      base *= mix(0.16, 1.25, smoothstep(0.22, 0.72, soot));
      lip = wall.a;
    } else if (vPart < 1.5) {
      base = vec3(0.12, 0.1, 0.105) * (0.4 + noise(vSpot.xy * 14.0 + vSpot.z * 9.0));
    } else {
      float turns = 0.5 + 0.5 * sin(vSpot.y * 34.0 + 2.0 * noiseRound(vec2(round * 12.0, vSpot.y), 12.0));
      float runs = 0.5 * noiseRound(vec2(round * 47.0, vSpot.y * 0.3), 47.0);
      runs += 0.3 * noiseRound(vec2(round * 190.0, vSpot.y * 0.35), 190.0);
      runs += 0.2 * noiseRound(vec2(round * 620.0, vSpot.y * 0.5), 620.0);
      base = mix(vec3(0.2, 0.1, 0.075), vec3(0.34, 0.17, 0.1), runs) * (0.7 + 0.3 * mix(0.5, turns, still));
      base *= mix(0.95, smoothstep(0.3, 0.75, 0.5 * soot + 0.5 * runs) * 0.8 + 0.08, smoothstep(1.2, -1.6, vSpot.y));
    }
    vec3 to = vec3(0.35 * sin(time * 7.0), fireAt, 0.35 * cos(time * 5.7)) - vSpot;
    float far = length(to);
    float gust = noiseRound(vec2(round * 5.0, vSpot.y * 0.45 - time * 5.0), 5.0);
    vec3 fire = mix(embery(clamp(0.055 * far - 0.02 + 0.4 * (gust - 0.45), 0.0, 1.0)), vec3(1.0, 0.62, 0.4), 0.25);
    fire *= power * (5.0 + 6.0 * gust) / (1.0 + 0.3 * far * far);
    vec3 light = fire * (max(dot(n, to / far), 0.0) + 0.1 + lip * 0.9);
    light += vec3(0.13, 0.16, 0.36) * smoothstep(-7.0, 0.0, vSpot.y) * (0.25 + max(n.y, 0.0) + max(dot(n.xz, vec2(-0.7, 0.6)), 0.0));
    return mix(vec3(0.004, 0.002, 0.005), base * (light + vec3(0.02, 0.014, 0.026)), exp(-vAway * 0.075));
  }

  void main() {
    vec3 n = normalize(vFacing);
    vec3 colour;
    if (vPart < 1.5 || (vPart < 2.5 && dot(n.xz, vSpot.xz) < 0.02 && vSpot.y < 0.03)) colour = inside(n);
    else {
      vec3 base = vPart > 2.5 ? brickwork(vSpot, n) : clay(0.2, vSpot);
      vec3 rim = OURS * 0.85 * exp(-max(-vSpot.y, 0.0) * 1.6) * (0.5 + 0.5 * n.y);
      colour = nightly(base, n, vSpot.y, vAway, rim);
    }
    gl_FragColor = vec4(colour, 1.0);
  }`;

const CORNERS = { position: 3, normal: 3, uv: 2, part: 1 };

export const flueSkin = (uniforms: Uniforms): Skin => ({
  material: new THREE.ShaderMaterial({
    uniforms,
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    transparent: true,
    blending: THREE.NoBlending,
  }),
  corners: CORNERS,
});

export function createFlue(skin: Skin, fine: boolean): THREE.Mesh {
  const part = (kind: keyof typeof PART) => ({ part: [PART[kind]] });
  const sides = fine ? 24 : 14;
  const corner = FLUE.wide / Math.cos(Math.PI / 8) + 0.06;
  const inner: Profile = [
    [corner, FLUE.pot],
    [1.7, FLUE.pot],
    [1.7, -3],
    [1.76, -2.9],
    [1.72, -1],
    [1.8, 0],
  ];
  const pieces: Piece[] = [
    { shape: turned(ledges(), 8, { inward: true, flat: true }), marks: part('bricks') },
    { shape: turned(inner, sides, { inward: true }), marks: part('clay') },
    { shape: turned(HOME_POT, sides), marks: part('clay') },
    { shape: turned(HOME_STACK, 4, { flat: true }), marks: part('stack') },
    ...every(FLUE.mouth + 1.9, FLUE.pot - 0.5, fine ? 1.16 : 2.32).flatMap((y) => [...rung(y, 7), ...rung(y, 3)]),
  ];
  return prop(assembled(pieces, CORNERS), skin);
}
