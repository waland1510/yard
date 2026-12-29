import * as THREE from 'three';
import type { Profile } from '../lathe';
import { makeRng, pickFloat } from '../rng';
import { HOME_POT, HOME_STACK } from './whirl-chimney-flue';
import { EMBERS, MASONRY, NIGHT } from './whirl-chimney-night';
import { assembled, copies, type Piece, pushed, turned } from './whirl-shapes';
import { KIT, PLACE, prop, type Skin, type Uniforms } from './whirl-shell';

const PATCH = 38;
const REACH = { fine: 2, plain: 1 };
const CLOSE = 34;

type Outline = 'home' | 'tall' | 'crown' | 'hive' | 'skirts' | 'eight' | 'hat' | 'twist';
type Shape = Outline | 'pair';

interface Pot {
  x: number;
  z: number;
  shape: Shape;
  size: number;
  high: number;
  tint: number;
}

const CLAY = [0.0, 0.2, 0.4, 0.6, 0.8] as const;

function plan(): Pot[] {
  const rng = makeRng(0xc41);
  const shapes: Shape[] = ['tall', 'crown', 'hive', 'skirts', 'eight', 'hat', 'twist', 'pair'];
  const pots: Pot[] = [];
  for (const [x, z] of [
    [0, 0],
    [2.6, 9.5],
    [-2.4, 19],
    [1.8, 28.5],
  ])
    pots.push({ x, z: z - PATCH / 2 + 1, shape: 'home', size: 1, high: 0, tint: CLAY[1] });
  for (let i = 0; i < 400 && pots.length < 17; i++) {
    const x = pickFloat(rng, -PATCH / 2 + 2, PATCH / 2 - 2);
    const z = pickFloat(rng, -PATCH / 2, PATCH / 2);
    if (Math.abs(x) < 8.2) continue;
    const apart = (at: number, other: number) => Math.min(Math.abs(at - other), PATCH - Math.abs(at - other));
    if (pots.some((pot) => Math.hypot(apart(x, pot.x), apart(z, pot.z)) < 6.6)) continue;
    pots.push({
      x,
      z,
      shape: shapes[pots.length % shapes.length],
      size: pickFloat(rng, 0.72, 1.12),
      high: pickFloat(rng, -2.4, 4.6) + Math.max(0, Math.abs(x) - 12) * 0.35,
      tint: CLAY[pots.length % CLAY.length],
    });
  }
  return pots;
}

const POTS: readonly Pot[] = plan();
const isHome = ({ shape }: Pot) => shape === 'home';
const ROUGH_STACK: Profile = [
  [3.7, -26],
  [3.9, -6.3],
  [2.3, -5.6],
];

const mouth = (wide: number): Profile => [
  [wide * 0.94, -2.3],
  [wide, 0],
];

const OUTLINES: Record<Outline, { outside: Profile; mouth: number; sides?: number }> = {
  home: { outside: HOME_POT, mouth: 1.8 },
  tall: {
    mouth: 1.05,
    outside: [
      [1.9, -9],
      [1.9, -8.4],
      [1.62, -8.2],
      [1.36, -1.3],
      [1.62, -1.1],
      [1.62, -0.8],
      [1.34, -0.6],
      [1.5, -0.1],
      [1.05, 0],
    ],
  },
  crown: {
    mouth: 1.5,
    outside: [
      [2, -6.6],
      [2, -6],
      [1.75, -5.8],
      [1.66, -2.5],
      [1.95, -2.3],
      [1.95, -1.95],
      [1.72, -1.7],
      [1.95, -0.1],
      [1.5, 0],
    ],
  },
  hive: {
    mouth: 1.25,
    outside: [
      [1.7, -6],
      [2.1, -5.2],
      [2.42, -4],
      [2.5, -3],
      [2.36, -2],
      [1.95, -1.1],
      [1.5, -0.6],
      [1.75, -0.35],
      [1.72, -0.08],
      [1.25, 0],
    ],
  },
  skirts: {
    mouth: 1.15,
    outside: [
      [1.6, -7.4],
      [1.5, -5.6],
      [2.15, -5.7],
      [1.5, -4.3],
      [1.45, -4.1],
      [2.05, -4.2],
      [1.42, -2.8],
      [1.38, -2.6],
      [1.95, -2.7],
      [1.35, -1.3],
      [1.35, -0.9],
      [1.6, -0.1],
      [1.15, 0],
    ],
  },
  eight: {
    mouth: 1.5,
    sides: 8,
    outside: [
      [2.2, -6.8],
      [2.2, -6.2],
      [1.9, -6],
      [1.72, -1.5],
      [2.1, -1.1],
      [2.2, -0.5],
      [2.05, -0.05],
      [1.5, 0],
    ],
  },
  hat: {
    mouth: 1.4,
    outside: [
      [1.9, -6.4],
      [1.9, -5.9],
      [1.7, -5.7],
      [1.62, -0.5],
      [1.8, -0.4],
      [1.8, -0.06],
      [1.4, 0],
    ],
  },
  twist: {
    mouth: 1.2,
    outside: [
      [1.95, -7.6],
      [1.95, -7],
      [1.6, -6.8],
      [1.6, -5.6],
      [1.6, -4.4],
      [1.6, -3.2],
      [1.6, -2],
      [1.6, -1.1],
      [1.9, -0.9],
      [1.9, -0.1],
      [1.2, 0],
    ],
  },
};

function moulded(shape: Outline, fine: boolean): Piece[] {
  const { outside, mouth: wide, sides } = OUTLINES[shape];
  const round = sides ?? (fine ? 16 : 8);
  const flat = sides !== undefined;
  const lean = fine ? outside : outside.filter((_, i) => i === 0 || i >= outside.length - 3 || i % 3 === 0);
  const out = turned(lean, round, { flat });
  if (shape === 'crown') {
    pushed(out, (corner) => {
      if (corner.y > -0.2) corner.y += 0.62 * Math.max(0, Math.cos(Math.atan2(corner.z, corner.x) * 6));
    });
  }
  if (shape === 'twist' && fine) {
    pushed(out, (corner) => {
      if (corner.y < -6.7 || corner.y > -1) return;
      const wave = 1 + 0.13 * Math.cos(Math.atan2(corner.z, corner.x) * 4 + corner.y * 1.5);
      corner.x *= wave;
      corner.z *= wave;
    });
  }
  const pieces: Piece[] = [
    { shape: out, marks: { glow: [0] } },
    { shape: turned(mouth(wide), round, { inward: true, flat }), marks: { glow: [1] } },
    {
      shape: new THREE.CircleGeometry(wide, fine ? 12 : 6).rotateX(-Math.PI / 2).translate(0, -2.2, 0),
      marks: { glow: [2] },
    },
  ];
  if (shape === 'hat') {
    const legs = [0, 1, 2, 3].map((i) =>
      new THREE.BoxGeometry(0.16, 1.5, 0.3).translate(1.5, 0.6, 0).rotateY((i * Math.PI) / 2 + 0.4)
    );
    const roof: Profile = [
      [2.1, 1.22],
      [2.16, 1.36],
      [0, 2.5],
    ];
    pieces.push(
      ...(fine ? legs : []).map((leg) => ({ shape: leg, marks: { glow: [0.6] } })),
      { shape: turned(roof, round), marks: { glow: [0] } },
      {
        shape: turned(
          [
            [0, 1.5],
            [2.1, 1.22],
          ],
          round,
          { inward: true }
        ),
        marks: { glow: [0.8] },
      }
    );
  }
  return pieces;
}

const CORNERS = { position: 3, normal: 3, glow: 1, pot: 4, tint: 1 };
const COPIES = { tile: 3 };

function townPatch(fine: boolean): THREE.BufferGeometry {
  const pieces: Piece[] = [];
  for (const pot of POTS) {
    const { x, z, shape, size, high, tint } = pot;
    const marks = { pot: [x, z, isHome(pot) ? 0 : 1, high], tint: [tint] };
    const put = (outline: Outline, small = size, dx = 0, dy = 0) => {
      for (const { shape: piece, marks: own } of moulded(outline, fine)) {
        piece.scale(small, small, small).translate(x + dx, high + dy, z);
        pieces.push({ shape: piece, marks: { ...marks, ...own } });
      }
    };
    const foot = (outline: Outline) => OUTLINES[outline].outside[0][1];
    let base = 0;
    if (shape === 'pair') {
      const small = size * 0.74;
      put('tall', small, -1.45 * size);
      put('hive', small, 1.6 * size, (foot('tall') - foot('hive')) * small);
      base = foot('tall') * small;
    } else {
      put(shape);
      base = foot(shape) * size;
    }
    const wide = shape === 'home' ? 1 : (shape === 'pair' ? 1 : 0.76) * size;
    const block = turned(fine ? HOME_STACK : ROUGH_STACK, 4, { flat: true });
    block.scale(wide, 1, wide * 0.88).translate(x, high + base - foot('home'), z);
    pieces.push({ shape: block, marks: { ...marks, glow: [0], tint: [2] } });
  }
  return assembled(pieces, CORNERS);
}

const DYES = /* glsl */ `
  vec3 dyed(float which) {
    float k = floor(which * 7.99);
    if (k < 1.0) return vec3(0.1, 0.62, 0.56);
    if (k < 2.0) return vec3(0.95, 0.66, 0.2);
    if (k < 3.0) return vec3(0.42, 0.4, 0.95);
    if (k < 4.0) return vec3(0.24, 0.66, 0.24);
    if (k < 5.0) return vec3(0.85, 0.78, 0.66);
    if (k < 6.0) return vec3(0.18, 0.46, 0.95);
    if (k < 7.0) return vec3(0.78, 0.36, 0.86);
    return vec3(0.5, 0.74, 0.86);
  }
  float lot(vec3 tile, vec2 pot) {
    return fract(sin(dot(tile.xz * 0.37 + pot, vec2(12.9898, 78.233))) * 43758.5453);
  }
  float higher(float lot) { return (fract(lot * 7.0) - 0.5) * 2.6; }`;

const POT_VERTEX = /* glsl */ `${PLACE}${NIGHT}${DYES}
  uniform vec2 heading;
  uniform vec3 home;
  uniform vec3 called;
  attribute float glow;
  attribute vec4 pot;
  attribute float tint;
  attribute vec3 tile;
  varying vec3 vSpot;
  varying vec3 vFacing;
  varying vec3 vLight;
  varying vec3 vHow;
  varying float vAway;
  void main() {
    vec3 p = position + tile;
    vec2 middle = pot.xy + tile.xz;
    float own = lot(tile, pot.xy);
    p.y += pot.z * higher(own);
    vSpot = position - pot.xwy;
    vFacing = normal;
    vHow = vec3(glow, tint > 1.5 ? tint : fract(tint + own * 3.0 * pot.z), p.y);
    vAway = length(p - eyeAt);
    vLight = mix(dyed(own), OURS, called.z * step(distance(middle, called.xy), 1.0));
    if (distance(middle, home.xz) < 1.0) p.y -= 400.0;
    gl_Position = placed(p, heading);
  }`;

const POT_FRAGMENT = /* glsl */ `${KIT}${NIGHT}${MASONRY}
  varying vec3 vSpot;
  varying vec3 vFacing;
  varying vec3 vLight;
  varying vec3 vHow;
  varying float vAway;
  void main() {
    vec3 n = normalize(vFacing);
    vec3 colour;
    if (vHow.x > 0.1) {
      float middle = length(vSpot.xz);
      vec2 curl = vSpot.xz * mat2(cos(middle * 1.8 - time), sin(middle * 1.8 - time), -sin(middle * 1.8 - time), cos(middle * 1.8 - time));
      float curls = noise(curl * 1.7 + time * 0.5) * noise(curl.yx * 3.1 - time * 0.8);
      float deep = smoothstep(-2.2, -0.05, vSpot.y);
      float lit = vHow.x < 0.95 ? vHow.x * 0.6 : vHow.x < 1.5 ? mix(0.95, 0.04, sqrt(deep)) * (0.75 + 0.5 * noise(vSpot.xz * 5.0 + vSpot.y * 1.3)) : (0.05 + 2.6 * curls) * smoothstep(1.9, 0.3, middle);
      vec3 inside = vLight * lit;
      colour = mix(inside, MIST, misty(vHow.z, vAway));
    } else {
      vec3 base = vHow.y > 1.5 ? brickwork(vSpot, n) : clay(vHow.y, vSpot);
      vec3 rim = vLight * 0.85 * exp(-max(-vSpot.y, 0.0) * 1.6) * (0.5 + 0.5 * n.y);
      colour = nightly(base, n, vHow.z, vAway, rim);
    }
    gl_FragColor = vec4(colour, 1.0);
  }`;

const SMOKE_VERTEX = /* glsl */ `${PLACE}${NIGHT}${DYES}
  uniform vec2 heading;
  uniform vec3 left;
  uniform vec3 called;
  attribute vec4 pot;
  attribute vec3 tile;
  varying vec2 vAt;
  varying vec3 vDye;
  varying vec2 vKind;
  varying vec2 vWhere;
  void main() {
    vec2 middle = pot.xy + tile.xz;
    float own = lot(tile, pot.xy);
    float up = position.y;
    float ours = max(called.z * step(distance(middle, called.xy), 1.0), left.z * step(distance(middle, left.xy), 1.0));
    vec3 foot = vec3(middle.x, pot.w + pot.z * higher(own) - 0.5, middle.y);
    float tall = mix(9.0 + 5.0 * fract(own * 13.0), 17.0, ours);
    vec3 axis = vec3(0.34 * up, 1.0, 0.16 * up);
    vec3 p = foot + axis * up * tall;
    vec3 across = normalize(cross(axis, eyeAt - p));
    p += across * position.x * mix(5.2, 6.8, ours);
    vAt = vec2(position.x * 2.0, up);
    vKind = vec2(own, ours);
    vDye = dyed(own);
    vWhere = vec2(length(p - eyeAt), smoothstep(2.2, 7.5, min(distance(eyeAt.xz, p.xz), distance(eyeAt.xz, middle))));
    gl_Position = placed(p, heading);
  }`;

const SMOKE_FRAGMENT = /* glsl */ `${KIT}${NIGHT}${EMBERS}
  varying vec2 vAt;
  varying vec3 vDye;
  varying vec2 vKind;
  varying vec2 vWhere;
  void main() {
    float y = vAt.y;
    float seed = vKind.x;
    float t = time * 0.5 + seed * 40.0;
    float x = vAt.x - 0.2 * y * sin(y * 4.0 - t * 1.1 + seed * 9.0);
    float body = 0.0;
    float light = 0.0;
    for (int i = 0; i < 3; i++) {
      float k = float(i);
      float phase = k * 2.094 + y * (10.0 - 4.0 * y) - t * 2.0;
      float side = cos(phase);
      float wide = (0.12 + 0.3 * y) * (0.8 + 0.2 * side);
      float off = (x - (0.06 + 0.42 * y) * sin(phase)) / wide;
      float strand = exp(-off * off * 2.4) * (0.5 + 0.6 * noise(vec2(y * 6.0 - t * 1.5 + k * 7.0, off * 1.3 + seed * 20.0)));
      body += strand * (0.7 + 0.3 * side);
      light += strand * side;
    }
    float wisps = noise(vec2(x * 4.0 + seed * 30.0, y * 7.0 - t * 1.7));
    float thick = clamp(body * (0.85 - 0.45 * y) - 0.55 * y * wisps, 0.0, 0.92);
    thick *= smoothstep(0.0, 0.05, y) * smoothstep(1.0, 0.55, y) * smoothstep(1.6, 6.0, vWhere.x) * vWhere.y * smoothstep(1.0, 0.75, abs(vAt.x));
    if (thick < 0.004) discard;
    vec3 dye = mix(vDye, embery(clamp(y * 1.05 + 0.12 * light, 0.0, 1.0)) * 1.45, vKind.y);
    vec3 colour = dye * (0.34 + 0.2 * light) + vec3(0.03, 0.03, 0.07) * (1.0 - 0.8 * vKind.y);
    colour += dye * (1.5 + vKind.y) * exp(-y * 13.0);
    float far = misty(6.0, vWhere.x) * (1.0 - 0.6 * vKind.y);
    gl_FragColor = vec4(mix(colour, MIST * 1.2, far), thick * (1.0 - 0.7 * far));
  }`;

export const potSkin = (uniforms: Uniforms): Skin => ({
  material: new THREE.ShaderMaterial({
    uniforms,
    vertexShader: POT_VERTEX,
    fragmentShader: POT_FRAGMENT,
    transparent: true,
    blending: THREE.NoBlending,
  }),
  corners: CORNERS,
  copies: COPIES,
});

const WISP = { position: 3 };
const WISPS = { pot: 4, tile: 3 };

export const smokeSkin = (uniforms: Uniforms): Skin => ({
  material: new THREE.ShaderMaterial({
    uniforms,
    vertexShader: SMOKE_VERTEX,
    fragmentShader: SMOKE_FRAGMENT,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  }),
  corners: WISP,
  copies: WISPS,
});

interface Town {
  parts: THREE.Object3D[];
  homes: THREE.Vector2[];
  surround: (eye: THREE.Vector3, look: THREE.Vector3) => void;
  ahead: (eye: THREE.Vector3, least: number) => THREE.Vector2;
}

export function createTown(skins: { pots: Skin; smoke: Skin }, fine: boolean): Town {
  const reach = fine ? REACH.fine : REACH.plain;
  const most = (reach * 2 + 1) ** 2;
  const nowhere = () => ({ tile: [0, 0, 0], pot: [0, 0, 0, 0] });
  const close = copies(townPatch(fine), COPIES, most, nowhere);
  const far = copies(townPatch(false), COPIES, most, nowhere);
  const strip = new THREE.PlaneGeometry(1, 1, 1, 10).translate(0, 0.5, 0);
  const wisps = copies(strip, WISPS, most * POTS.length, nowhere);
  const sheet = new THREE.InstancedBufferGeometry();
  sheet.setAttribute('position', wisps.getAttribute('position'));
  sheet.setIndex(wisps.getIndex());
  for (const name of Object.keys(WISPS)) sheet.setAttribute(name, wisps.getAttribute(name));
  for (const all of [close, far, sheet]) all.instanceCount = 0;

  function lay(geometry: THREE.InstancedBufferGeometry, tiles: readonly THREE.Vector2[]) {
    const tile = geometry.getAttribute('tile');
    tiles.forEach(({ x, y }, i) => tile.setXYZ(i, x, 0, y));
    tile.needsUpdate = true;
    geometry.instanceCount = tiles.length;
  }

  const homes = POTS.filter(isHome).map(({ x, z }) => new THREE.Vector2(x, z));
  return {
    homes,
    parts: [prop(close, skins.pots), prop(far, skins.pots), prop(sheet, skins.smoke, 3)],
    surround(eye, look) {
      const [cx, cz] = [Math.round(eye.x / PATCH), Math.round(eye.z / PATCH)];
      const tiles: THREE.Vector2[] = [];
      const flat = Math.hypot(look.x, look.z);
      for (let i = -reach; i <= reach; i++) {
        for (let j = -reach; j <= reach; j++) {
          const tile = new THREE.Vector2((cx + i) * PATCH, (cz + j) * PATCH);
          const [x, z] = [tile.x - eye.x, tile.y - eye.z];
          const ahead = (x * look.x + z * look.z) / Math.max(flat, 0.01);
          const aside = Math.abs(x * look.z - z * look.x) / Math.max(flat, 0.01);
          const unseen = flat > 0.35 ? ahead < aside * 0.62 - PATCH * 1.05 : Math.hypot(x, z) > PATCH * 1.6;
          if (unseen) continue;
          tiles.push(tile);
        }
      }
      const isClose = ({ x, y }: THREE.Vector2) => Math.hypot(x - eye.x, y - eye.z) < CLOSE;
      lay(close, tiles.filter(isClose));
      lay(
        far,
        tiles.filter((tile) => !isClose(tile))
      );
      const [pot, tile] = [sheet.getAttribute('pot'), sheet.getAttribute('tile')];
      const smoking = fine ? tiles : tiles.filter(isClose);
      let next = 0;
      for (const { x, y } of smoking) {
        for (const each of POTS) {
          pot.setXYZW(next, each.x, each.z, isHome(each) ? 0 : 1, each.high);
          tile.setXYZ(next, x, 0, y);
          next += 1;
        }
      }
      pot.needsUpdate = true;
      tile.needsUpdate = true;
      sheet.instanceCount = next;
    },
    ahead(eye, least) {
      const row = Math.round(eye.z / PATCH);
      let best = new THREE.Vector2(0, Number.NEGATIVE_INFINITY);
      for (let j = row - 2; j <= row + 1; j++) {
        for (const { x, y } of homes) {
          const at = y + j * PATCH;
          if (at < eye.z - least && at > best.y) best = new THREE.Vector2(x, at);
        }
      }
      return best;
    },
  };
}
