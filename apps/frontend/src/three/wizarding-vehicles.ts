// Harry Potter theme stand-ins for the street transports, each matching its themed name:
// an Apparition point (taxi), the purple triple-decker Knight Bus (bus), a Floo Network
// fireplace (underground) and a Portkey (river). Same handle contract and footprints as
// the London set, so placement, hover and rides work unchanged.

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { makeTextTexture, paintTexture } from './canvas-textures';
import { markLamp } from './lamp-light';
import { lathed } from './lathe';
import { makeRng } from './rng';
import { brickMat, STATION_FOOTPRINT } from './station-house';
import type { TunnelStyle } from './tunnel';
import { dress, hitBox } from './vehicle-assembly';
import { cell, partsMat, placeUv, type Rect } from './vehicle-atlas';
import { BUS_CHASSIS, type BusDesign, buildBus } from './vehicle-bus';
import { type CoachKit, chamfered, coachwork, gridUv } from './vehicle-coach';
import { cachedTexture, makeHandle, type VehicleHandle } from './vehicle-kit';
import { every } from './vehicle-shell';

const KNIGHT_PURPLE = 0x5a2a88;
const BRICK = 0x855243;
const FLOO_GREEN = 0x3dff72;

export const FLOO_TUNNEL: TunnelStyle = {
  wall: 0x0e1a12,
  floor: 0x17231a,
  stripe: 0x2bff6a,
  light: 0x46ff7e,
  train: false,
  flue: true,
};

/** Runs `fn(seconds)` every frame the mesh is drawn — cheap idle animation without a ticker. */
function animate(mesh: THREE.Mesh, fn: (t: number) => void) {
  mesh.onBeforeRender = () => fn(performance.now() / 1000);
}

const at = (x: number, y: number, z: number) => new THREE.Matrix4().makeTranslation(x, y, z);

function glowDiscTexture(): THREE.Texture {
  return cachedTexture('anglia-glow', () => {
    const size = 128;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
      g.addColorStop(0, 'rgba(160, 240, 255, 0.9)');
      g.addColorStop(1, 'rgba(160, 240, 255, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, size, size);
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  });
}

function runeCircleTexture(): THREE.Texture {
  return cachedTexture('apparition-runes', () => {
    const size = 512;
    const c = size / 2;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.strokeStyle = '#d8f2ff';
      ctx.fillStyle = '#d8f2ff';
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.arc(c, c, c - 12, 0, Math.PI * 2);
      ctx.stroke();
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(c, c, c - 70, 0, Math.PI * 2);
      ctx.stroke();
      const runes = 'ᚠᚢᚦᚨᚱᚲᚷᚹᚺᚾᛁᛃᛇᛈᛉᛊᛏᛒ';
      ctx.font = 'bold 40px serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      [...runes].forEach((rune, i, all) => {
        const a = (i / all.length) * Math.PI * 2;
        ctx.save();
        ctx.translate(c + Math.cos(a) * (c - 41), c + Math.sin(a) * (c - 41));
        ctx.rotate(a + Math.PI / 2);
        ctx.fillText(rune, 0, 0);
        ctx.restore();
      });
      ctx.lineWidth = 5;
      ctx.beginPath();
      for (let i = 0; i <= 5; i++) {
        const a = -Math.PI / 2 + (i * 4 * Math.PI) / 5;
        const r = c - 90;
        if (i === 0) ctx.moveTo(c + Math.cos(a) * r, c + Math.sin(a) * r);
        else ctx.lineTo(c + Math.cos(a) * r, c + Math.sin(a) * r);
      }
      ctx.stroke();
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  });
}

function buildSignpost(kit: CoachKit) {
  const { fine } = kit;
  kit.add('parts', cell(new THREE.CylinderGeometry(0.06, 0.07, 2.25, fine ? 12 : 7), 'planks'), at(1.9, 1.1, 0));
  kit.trim('wood', new THREE.ConeGeometry(0.1, 0.12, 4), at(1.9, 2.28, 0));
  kit.add('parts', cell(chamfered(1.12, 0.36, 0.06, 0.02), 'planks'), at(1.9, 1.95, 0));
  if (!fine) return;
  for (const x of [1.42, 2.38]) {
    for (const z of [-0.036, 0.036]) kit.trim('gunmetal', new THREE.SphereGeometry(0.02, 8, 5), at(x, 2.08, z));
  }
  kit.add('parts', cell(new THREE.DodecahedronGeometry(0.17, 0), 'stone'), at(1.98, 0.08, 0.08));
  kit.add('parts', cell(new THREE.DodecahedronGeometry(0.13, 0), 'stone'), at(1.78, 0.06, 0.1));
}

// ---------------------------------------------------------------------------
// APPARITION POINT — a glowing rune circle on the road with rings of light spiralling up
// out of it and a wooden "Apparate" signpost. Step in and you're gone.
// ---------------------------------------------------------------------------
export function createApparitionPoint(targetNodeId: number, fine = true): VehicleHandle {
  const RING_COUNT = 4;
  const COLUMN_HEIGHT = 2.8;
  const SPARKS = 70;

  const group = new THREE.Group();
  group.name = `apparition-${targetNodeId}`;

  const discMat = new THREE.MeshBasicMaterial({
    map: runeCircleTexture(),
    color: 0x9fd8ff,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const disc = new THREE.Mesh(new THREE.CircleGeometry(1.45, 48), discMat);
  disc.rotation.x = -Math.PI / 2;
  disc.position.y = 0.03;
  group.add(disc);

  const haloMat = new THREE.MeshBasicMaterial({
    map: glowDiscTexture(),
    transparent: true,
    depthWrite: false,
    opacity: 0.5,
  });
  const halo = new THREE.Mesh(new THREE.CircleGeometry(2.3, 40), haloMat);
  halo.rotation.x = -Math.PI / 2;
  halo.position.y = 0.02;
  group.add(halo);

  const ringMat = new THREE.MeshStandardMaterial({
    color: 0x10202c,
    emissive: 0x9fdcff,
    emissiveIntensity: 2.2,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const rings: THREE.Mesh[] = [];
  for (let i = 0; i < RING_COUNT; i++) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1, 0.025, 8, 48), ringMat);
    ring.rotation.x = Math.PI / 2;
    group.add(ring);
    rings.push(ring);
  }

  const sparkPositions = new Float32Array(SPARKS * 3);
  const sparkSeeds = Array.from({ length: SPARKS }, (_, i) => ({
    angle: (i / SPARKS) * Math.PI * 2 * 3.7,
    offset: (i * 0.618) % 1,
    radius: 0.35 + ((i * 0.37) % 1) * 0.8,
  }));
  const sparkGeo = new THREE.BufferGeometry();
  sparkGeo.setAttribute('position', new THREE.BufferAttribute(sparkPositions, 3));
  const sparks = new THREE.Points(
    sparkGeo,
    new THREE.PointsMaterial({
      color: 0xd6f4ff,
      size: 0.07,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  group.add(sparks);

  markLamp(group, { colour: 0x8fd0ff, intensity: 0.2, reach: 6, size: 0.6 }, { x: 0, y: 1, z: 0 });

  const wood = partsMat(fine);
  dress(group, coachwork('signpost', fine, buildSignpost), { parts: wood });
  const plaqueTex = cachedTexture('apparition-plaque', () =>
    makeTextTexture('APPARATE', { width: 384, height: 96, bg: '#3a2616', fg: '#f0d58a', fontPx: 60 })
  );
  const plaqueMat = new THREE.MeshStandardMaterial({
    map: plaqueTex,
    emissive: 0xffe0a0,
    emissiveMap: plaqueTex,
    emissiveIntensity: 0.9,
  });
  for (const flip of [0, Math.PI]) {
    const plaque = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.26), plaqueMat);
    plaque.position.set(1.9, 1.95, flip === 0 ? 0.071 : -0.071);
    plaque.rotation.y = flip;
    group.add(plaque);
  }

  const phase = (targetNodeId % 5) * 0.37;
  animate(disc, (t) => {
    disc.rotation.z = t * 0.35;
    rings.forEach((ring, i) => {
      const u = (t * 0.45 + phase + i / RING_COUNT) % 1;
      ring.position.y = 0.05 + u * COLUMN_HEIGHT;
      const r = 1.25 * (1 - u * 0.65);
      ring.scale.set(r, r, r);
      ring.rotation.z = t * 1.5 + i;
    });
    ringMat.opacity = 0.85;
    sparkSeeds.forEach((seed, i) => {
      const u = (t * 0.3 + seed.offset) % 1;
      const a = seed.angle + t * 2.2;
      const r = seed.radius * (1 - u * 0.5);
      sparkPositions[i * 3] = Math.cos(a) * r;
      sparkPositions[i * 3 + 1] = u * COLUMN_HEIGHT;
      sparkPositions[i * 3 + 2] = Math.sin(a) * r;
    });
    sparkGeo.attributes.position.needsUpdate = true;
  });

  const hit = new THREE.Mesh(new THREE.BoxGeometry(3.0, 3.0, 3.0), new THREE.MeshBasicMaterial({ visible: false }));
  hit.position.y = 1.5;
  hit.userData.vehicleRoot = group;
  group.add(hit);

  return makeHandle(
    group,
    hit,
    'taxi',
    targetNodeId,
    {
      tint: [wood],
      tintColor: 0x9fdcff,
      glow: [ringMat, plaqueMat],
    },
    {
      rideOffsetY: 1.7,
      rideForwardLocal: new THREE.Vector3(0, 0, 1),
    }
  );
}

const KNIGHT_BUS: BusDesign = {
  key: 'knight-bus',
  decks: 3,
  colour: KNIGHT_PURPLE,
  metalness: 0.25,
  tint: 0xb07cff,
  trim: 'brass',
  bright: 'brass',
  rim: 'wireRim',
  boards: ['knightName', 'knightName'],
  boardReach: 1.26,
  blind: { cell: 'knightName', height: 0.18 },
  grime: 0.6,
};

export function createKnightBus(targetNodeId: number, fine = true): VehicleHandle {
  const { group, paint, lamps } = buildBus(targetNodeId, KNIGHT_BUS, fine);
  const handle = makeHandle(
    group,
    hitBox(group, [2.8, 6.1, 8.3], 3.05),
    'bus',
    targetNodeId,
    { tint: [paint], tintColor: KNIGHT_BUS.tint, glow: [lamps] },
    { rideOffsetY: 2.95, rideForwardLocal: new THREE.Vector3(0, 0, 1) }
  );
  handle.chassis = BUS_CHASSIS;
  return handle;
}

const HEARTH = { half: 1.4, spring: 2, floor: 0.25, depth: 2.6 };

const FLAME_VERTEX = /* glsl */ `
  varying vec2 spot;
  void main() {
    spot = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const FLAME_FRAGMENT = /* glsl */ `
  uniform float time;
  uniform float seed;
  varying vec2 spot;
  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
  }
  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + 1.0), u.x), u.y);
  }
  void main() {
    vec2 at = vec2(spot.x * 5.0 + seed, spot.y * 3.0 - time * 1.9);
    float lick = noise(at) * 0.6 + noise(at * 2.3) * 0.3 + noise(at * 4.7) * 0.15;
    float middle = 1.0 - pow(abs(spot.x * 2.0 - 1.0), 2.4);
    float body = middle * (1.15 - spot.y * 1.15) - (1.0 - lick) * (0.35 + spot.y * 0.55);
    float heat = smoothstep(0.0, 0.85, body) * (0.45 + lick * 0.8);
    vec3 colour = mix(vec3(0.0, 0.2, 0.05), vec3(0.06, 0.85, 0.24), smoothstep(0.05, 0.5, heat));
    colour += vec3(0.75, 0.9, 0.55) * pow(clamp(heat, 0.0, 1.0), 3.5);
    gl_FragColor = vec4(colour * 1.5, smoothstep(0.0, 0.3, body));
  }
`;

type Triple = readonly [number, number, number];
type Mason = (size: Triple, at: Triple, lean?: number) => void;

function mason(kit: CoachKit, wall = new THREE.Matrix4()): Mason {
  return (size, at, lean = 0) => {
    const block = kit.fine ? chamfered(...size, 0.02) : new THREE.BoxGeometry(...size);
    // 4 is the width of the atlas cell `stone` over its height.
    const share = Math.min(1, size[0] / size[1] / 4);
    const from = THREE.MathUtils.euclideanModulo(at[0] * 3.7 + at[1] * 1.9, 1) * (1 - share);
    const uv = block.getAttribute('uv');
    for (let i = 0; i < uv.count; i++) uv.setX(i, from + uv.getX(i) * share);
    const place = new THREE.Matrix4().makeRotationZ(lean).setPosition(...at);
    kit.add('parts', cell(block, 'stone'), place.premultiply(wall));
  };
}

function arch(stone: Mason, [x, spring, z]: Triple, radius: number, count: number, [tall, key, thick]: Triple) {
  for (const i of every(0, count - 1, 1)) {
    const turn = ((i + 0.5) / count) * Math.PI;
    stone(
      [((Math.PI * radius) / count) * 0.96, i === (count - 1) / 2 ? key : tall, thick],
      [x + Math.cos(turn) * radius, spring + Math.sin(turn) * radius, z],
      turn - Math.PI / 2
    );
  }
}

const flankWall = (side: number) =>
  new THREE.Matrix4()
    .makeRotationY((side * Math.PI) / 2)
    .setPosition((side * STATION_FOOTPRINT.width) / 2, 0, -STATION_FOOTPRINT.depth / 2);

const POSTER = { width: 1.06, height: 1.59, y: 1.72, half: 0.72, spring: 2.6 };
const LANCET = { half: 0.2, sill: 1.2, spring: 2.35, at: [-1.55, 1.55] };

function buildFlank(kit: CoachKit, side: number) {
  const { fine } = kit;
  const { depth: D } = STATION_FOOTPRINT;
  const wall = flankWall(side);
  const stone = mason(kit, wall);
  const on = (x: number, y: number, z: number) => at(x, y, z).premultiply(wall);
  stone([D, 0.5, 0.14], [0, 0.25, 0.03]);
  stone([D, 0.14, 0.16], [0, 3.72, 0.03]);
  stone([D, 0.1, 0.12], [0, 4.9, 0.02]);
  for (const x of fine ? every(-1.61, 1.61, 0.46) : []) stone([0.16, 0.2, 0.14], [x, 5.06, 0.03]);
  for (const end of fine ? [-1, 1] : []) {
    for (const i of every(0, 8, 1)) {
      const long = i % 2 ? 0.34 : 0.5;
      stone([long, 0.52, 0.08], [end * (D / 2 - long / 2), 0.4 + i * 0.58, 0.02]);
    }
  }

  const { half, spring } = POSTER;
  arch(stone, [0, spring, 0.03], half + 0.11, fine ? 11 : 7, [0.22, 0.34, 0.14]);
  for (const edge of [-1, 1]) {
    for (const i of every(0, 4, 1)) {
      const long = i % 2 ? 0.22 : 0.3;
      stone([long, 0.41, 0.14], [edge * (half + long / 2), 0.71 + i * 0.42, 0.03]);
    }
  }
  kit.trim('wood', new THREE.BoxGeometry(POSTER.width + 0.14, POSTER.height + 0.14, 0.07), on(0, POSTER.y, 0.035));

  const tall = LANCET.spring - LANCET.sill;
  for (const x of LANCET.at) {
    arch(stone, [x, LANCET.spring, 0.02], LANCET.half + 0.07, fine ? 7 : 3, [0.14, 0.2, 0.12]);
    for (const edge of [-1, 1]) {
      stone([0.14, tall, 0.12], [x + edge * (LANCET.half + 0.07), LANCET.sill + tall / 2, 0.02]);
    }
    stone([0.72, 0.1, 0.2], [x, LANCET.sill - 0.05, 0.05]);
  }
}

function buildHearthHouse(kit: CoachKit) {
  const { fine } = kit;
  const { width: W, depth: D } = STATION_FOOTPRINT;
  const H = 5.4;
  const { half, spring, floor, depth } = HEARTH;
  const brick = (geometry: THREE.BufferGeometry, x: number, y: number, z: number) =>
    kit.add('paint', gridUv(geometry.applyMatrix4(at(x, y, z))));
  const stone = mason(kit);

  const facade = new THREE.Shape();
  facade.moveTo(-W / 2, 0);
  facade.lineTo(W / 2, 0);
  facade.lineTo(W / 2, H);
  facade.lineTo(-W / 2, H);
  const opening = new THREE.Path();
  opening.moveTo(-half, floor);
  opening.lineTo(half, floor);
  opening.lineTo(half, spring);
  opening.absarc(0, spring, half, 0, Math.PI, false);
  facade.holes.push(opening);
  const curveSegments = fine ? 20 : 8;
  brick(new THREE.ExtrudeGeometry(facade, { depth: 0.5, bevelEnabled: false, curveSegments }), 0, 0, -0.5);
  for (const side of [-1, 1]) brick(new THREE.BoxGeometry(0.4, H, D), side * (W / 2 - 0.2), H / 2, -D / 2);
  brick(new THREE.BoxGeometry(W, H, 0.4), 0, H / 2, -D + 0.2);
  brick(new THREE.BoxGeometry(1.1, 2.2, 1.1), 1.9, H + 1.1, -D / 2);
  kit.box('gunmetal', [W + 0.3, 0.25, D + 0.3], [0, H + 0.12, -D / 2], { round: 0.05 });
  stone([1.3, 0.2, 1.3], [1.9, H + 2.3, -D / 2]);
  if (fine) {
    for (const x of [1.68, 2.12]) {
      kit.trim('red', new THREE.CylinderGeometry(0.13, 0.16, 0.42, 12).translate(x, H + 2.6, -D / 2));
    }
  }

  arch(stone, [0, spring, 0.04], half + 0.17, fine ? 15 : 9, [0.36, 0.5, 0.2]);
  for (const side of [-1, 1]) {
    buildFlank(kit, side);
    for (const i of every(0, 3, 1))
      stone([i % 2 ? 0.3 : 0.4, 0.42, 0.18], [side * (half + 0.17), 0.46 + i * 0.44, 0.03]);
    for (const i of fine ? every(0, 8, 1) : []) {
      stone([i % 2 ? 0.34 : 0.5, 0.52, 0.08], [side * (W / 2 - (i % 2 ? 0.15 : 0.23)), 0.4 + i * 0.58, 0.02]);
    }
    brick(new THREE.BoxGeometry(0.1, 3.6, depth), side * half, 1.8, -0.5 - depth / 2);
    const lamp = side * 2.35;
    kit.box('gunmetal', [0.3, 0.05, 0.3], [lamp, 2.84, 0.2], { round: 0.015 });
    kit.box('gunmetal', [0.3, 0.05, 0.3], [lamp, 2.38, 0.2], { round: 0.015 });
    for (const [x, z] of [
      [-0.12, -0.12],
      [0.12, -0.12],
      [-0.12, 0.12],
      [0.12, 0.12],
    ]) {
      kit.box('gunmetal', [0.025, 0.44, 0.025], [lamp + x, 2.61, 0.2 + z]);
    }
    kit.add('accent', new THREE.BoxGeometry(0.22, 0.4, 0.22), at(lamp, 2.61, 0.2));
  }
  brick(new THREE.BoxGeometry(half * 2, 3.6, 0.1), 0, 1.8, -0.5 - depth);
  kit.box('underside', [half * 2, 0.1, depth], [0, spring + half, -0.5 - depth / 2]);
  stone([half * 2, floor, depth + 0.5], [0, floor / 2, -depth / 2 - 0.25]);
  stone([3.8, floor, 1.0], [0, floor / 2, 0.5]);
  for (const [i, from, to] of [
    [0, -0.95, 0.35],
    [1, -0.25, 1.0],
    [2, -0.7, 0.75],
  ]) {
    const [y, z] = [floor + (i === 2 ? 0.36 : 0.2), -1.12 - i * 0.12];
    kit.rod('wood', new THREE.Vector3(from, y, z), new THREE.Vector3(to, y + 0.06 - i * 0.05, z - 0.1), 0.1);
  }
  const grate = -0.92;
  for (const y of [0.12, 0.4]) {
    kit.rod('gunmetal', new THREE.Vector3(-1.05, floor + y, grate), new THREE.Vector3(1.05, floor + y, grate), 0.022);
  }
  for (const x of every(-1.05, 1.05, 0.21)) {
    kit.rod('gunmetal', new THREE.Vector3(x, floor, grate), new THREE.Vector3(x, floor + 0.46, grate), 0.016);
  }
  stone([4.0, 0.22, 0.55], [0, 3.78, 0.2]);
  for (const side of [-1, 1]) stone([0.24, 0.4, 0.36], [side * 1.75, 3.5, 0.12]);
  kit.add('accent', new THREE.CylinderGeometry(0.12, 0.15, 0.3, fine ? 14 : 7).translate(1.5, 4.04, 0.2));
  kit.box('wood', [3.6, 0.55, 0.08], [0, 4.42, 0.06], { round: 0.02 });
}

const PRINTS = {
  sign: [0, 0, 512, 96],
  clearly: [0, 112, 256, 384],
  soot: [256, 112, 256, 384],
  lancet: [512, 0, 128, 496],
} as const satisfies Record<string, Rect>;
const PRINT_SHEET = [640, 512] as const;

function lancetGlass(ctx: CanvasRenderingContext2D, [x, y, w, h]: Rect) {
  const fire = ctx.createLinearGradient(0, y, 0, y + h);
  fire.addColorStop(0, '#0b2a18');
  fire.addColorStop(0.45, '#1c7a40');
  fire.addColorStop(0.8, '#5fd98a');
  fire.addColorStop(1, '#d2ffd8');
  ctx.fillStyle = fire;
  ctx.fillRect(x, y, w, h);
  const rng = makeRng(1863);
  const step = w / 3;
  for (let row = -1; row * step < h; row++) {
    for (let i = 0; i < 4; i++) {
      const [cx, cy] = [x + (i + (row % 2 ? 0.5 : 0)) * step, y + row * step];
      ctx.fillStyle = rng() > 0.5 ? `rgba(4,20,10,${rng() * 0.45})` : `rgba(225,255,215,${rng() * 0.16})`;
      ctx.beginPath();
      ctx.moveTo(cx, cy - step);
      ctx.lineTo(cx + step / 2, cy);
      ctx.lineTo(cx, cy + step);
      ctx.lineTo(cx - step / 2, cy);
      ctx.fill();
      ctx.strokeStyle = '#0a0f0c';
      ctx.lineWidth = 5;
      ctx.closePath();
      ctx.stroke();
    }
  }
  ctx.strokeStyle = '#0a0f0c';
  ctx.lineWidth = 14;
  ctx.strokeRect(x, y, w, h);
}

function flameNotice(ctx: CanvasRenderingContext2D, [x, y, w, h]: Rect, title: readonly string[], line: string) {
  const middle = x + w / 2;
  ctx.strokeStyle = '#e8c565';
  ctx.lineWidth = 4;
  ctx.strokeRect(x + 12, y + 12, w - 24, h - 24);
  for (const [size, ink] of [
    [1, '#1f8f46'],
    [0.62, '#5fe08a'],
    [0.3, '#eafbd2'],
  ] as const) {
    const [foot, wide, tall] = [y + 290, 62 * size, 132 * size];
    ctx.fillStyle = ink;
    ctx.beginPath();
    ctx.moveTo(middle + wide * 0.1, foot - tall);
    ctx.bezierCurveTo(
      middle + wide * 0.2,
      foot - tall * 0.6,
      middle + wide * 1.3,
      foot - tall * 0.5,
      middle + wide * 0.7,
      foot
    );
    ctx.lineTo(middle - wide * 0.7, foot);
    ctx.bezierCurveTo(
      middle - wide * 1.4,
      foot - tall * 0.6,
      middle - wide * 0.2,
      foot - tall * 0.5,
      middle + wide * 0.1,
      foot - tall
    );
    ctx.fill();
  }
  ctx.fillStyle = '#e8c565';
  ctx.font = '700 44px Georgia, "Times New Roman", serif';
  title.forEach((words, i) => {
    ctx.fillText(words, middle, y + 56 + i * 48, w - 48);
  });
  ctx.font = 'italic 25px Georgia, "Times New Roman", serif';
  ctx.fillText(line, middle, y + 336, w - 48);
}

function flooPrints(): THREE.Texture {
  return cachedTexture('floo-prints', () =>
    paintTexture(...PRINT_SHEET, (ctx) => {
      ctx.fillStyle = '#16301f';
      ctx.fillRect(0, 0, ...PRINT_SHEET);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#e8c565';
      ctx.font = '700 64px Helvetica, Arial, sans-serif';
      ctx.fillText('FLOO NETWORK', 256, 50, 460);
      flameNotice(ctx, PRINTS.clearly, ['SPEAK', 'CLEARLY'], 'or enjoy Slough');
      flameNotice(ctx, PRINTS.soot, ['MIND', 'THE SOOT'], 'Brushes by the door');
      ctx.beginPath();
      ctx.rect(...PRINTS.lancet);
      ctx.clip();
      lancetGlass(ctx, PRINTS.lancet);
    })
  );
}

function hangPrints(): THREE.BufferGeometry {
  const print = (width: number, height: number, name: keyof typeof PRINTS, place: THREE.Matrix4) =>
    placeUv(new THREE.PlaneGeometry(width, height), PRINTS[name], ...PRINT_SHEET).applyMatrix4(place);
  const poster = (name: keyof typeof PRINTS, side: number) =>
    print(POSTER.width, POSTER.height, name, at(0, POSTER.y, 0.075).premultiply(flankWall(side)));
  const pane = new THREE.Shape();
  pane.moveTo(-LANCET.half, LANCET.sill);
  pane.lineTo(LANCET.half, LANCET.sill);
  pane.lineTo(LANCET.half, LANCET.spring);
  pane.absarc(0, LANCET.spring, LANCET.half, 0, Math.PI, false);
  const lancet = (side: number, x: number) => {
    const glass = new THREE.ShapeGeometry(pane, 6);
    const uv = glass.getAttribute('uv');
    const tall = LANCET.spring + LANCET.half - LANCET.sill;
    for (let i = 0; i < uv.count; i++) {
      uv.setXY(i, 0.5 + uv.getX(i) / LANCET.half / 2, (uv.getY(i) - LANCET.sill) / tall);
    }
    placeUv(glass, PRINTS.lancet, ...PRINT_SHEET);
    return glass.applyMatrix4(at(x, 0, 0.012).premultiply(flankWall(side)));
  };
  const sides = [-1, 1].flatMap((side) => [
    poster(side < 0 ? 'clearly' : 'soot', side),
    ...LANCET.at.map((x) => lancet(side, x)),
  ]);
  return mergeGeometries([
    print(3.4, 0.44, 'sign', at(0, 4.42, 0.105)).toNonIndexed(),
    ...sides.map((each) => each.toNonIndexed()),
  ]);
}

export function createFlooFireplace(targetNodeId: number, fine = true): VehicleHandle {
  const { width: W, depth: D } = STATION_FOOTPRINT;
  const H = 5.4;
  const group = new THREE.Group();
  group.name = `floo-${targetNodeId}`;
  const brick = brickMat(BRICK);
  const lantern = new THREE.MeshStandardMaterial({ color: 0x173d22, emissive: FLOO_GREEN, emissiveIntensity: 1.4 });
  dress(group, coachwork('floo', fine, buildHearthHouse), { paint: brick, parts: partsMat(fine), accent: lantern });

  const prints = flooPrints();
  const signMat = new THREE.MeshStandardMaterial({
    map: prints,
    emissive: 0xffe6a0,
    emissiveMap: prints,
    emissiveIntensity: 1.1,
  });
  group.add(new THREE.Mesh(hangPrints(), signMat));

  const fire = markLamp(group, { colour: FLOO_GREEN, intensity: 0.4, reach: 7, size: 0.8 }, { x: 0, y: 1.3, z: 0.4 });
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const time = { value: targetNodeId % 7 };
  for (const [z, width, height, seed] of [
    [-2.1, 2.75, 2.9, 3.7],
    [-1.42, 2.6, 2.0, 0],
  ]) {
    const flame = new THREE.Mesh(
      new THREE.PlaneGeometry(width, height).translate(0, HEARTH.floor + height / 2, z),
      new THREE.ShaderMaterial({
        uniforms: { time, seed: { value: seed } },
        vertexShader: FLAME_VERTEX,
        fragmentShader: FLAME_FRAGMENT,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
      })
    );
    if (!still) {
      animate(flame, (t) => {
        time.value = t + (targetNodeId % 7);
        fire.intensity = 0.4 + Math.sin(t * 9.7) * 0.08 + Math.sin(t * 15.3) * 0.04;
      });
    }
    group.add(flame);
  }

  return makeHandle(
    group,
    hitBox(group, [W + 0.4, H + 0.6, D + 1.6], H / 2, -D / 2 + 0.6),
    'underground',
    targetNodeId,
    { tint: [brick], tintColor: 0x7dff9e, glow: [signMat, lantern] },
    { rideOffsetY: 0.4, rideForwardLocal: new THREE.Vector3(0, 0, -1), tunnelStyle: FLOO_TUNNEL }
  );
}

function buildPlinth(kit: CoachKit) {
  const { fine } = kit;
  const outline = [
    [0.02, 0.76],
    [0.98, 0.76],
    [1.05, 0.71],
    [1.05, 0.63],
    [0.93, 0.58],
    [0.96, 0.2],
    [1.02, 0.1],
    [1.16, 0.04],
    [1.2, -0.25],
  ] as const;
  const drum = lathed([...outline].reverse(), fine ? 40 : 14);
  kit.add('parts', cell(drum, 'stone'));
  if (!fine) return;
  for (const i of every(0, 7, 1)) {
    const block = chamfered(0.5, 0.3, 0.05, 0.02);
    const turn = new THREE.Matrix4().makeRotationY((i / 8) * Math.PI * 2);
    kit.add('parts', cell(block, 'stone'), turn.multiply(new THREE.Matrix4().makeTranslation(0, 0.4, 0.93)));
  }
}

function buildBoot(kit: CoachKit) {
  const { fine } = kit;
  const around = fine ? 22 : 9;
  const shaft = lathed(
    [
      [0.205, -0.2],
      [0.19, -0.05],
      [0.168, 0.04],
      [0.182, 0.1],
      [0.165, 0.17],
      [0.186, 0.25],
      [0.182, 0.36],
      [0.205, 0.5],
      [0.215, 0.52],
      [0.2, 0.53],
      [0.17, 0.4],
      [0.02, 0.2],
    ],
    around
  );
  const { position } = shaft.attributes;
  for (let i = 0; i < position.count; i++) {
    const up = Math.max(0, position.getY(i));
    const droop = position.getX(i) > 0 ? 0.1 : 0;
    position.setZ(i, position.getZ(i) * 1.12 - 0.12 - up * up * 0.18);
    position.setY(i, position.getY(i) - up * up * droop);
  }
  shaft.computeVertexNormals();
  kit.trim('leather', shaft);

  const foot = new THREE.SphereGeometry(1, fine ? 24 : 10, fine ? 14 : 6);
  const toe = foot.attributes.position;
  for (let i = 0; i < toe.count; i++) {
    const z = toe.getZ(i);
    const height = 0.15 - Math.max(0, z) * 0.035 + (z > 0.35 ? (z - 0.35) * 0.05 : 0);
    toe.setXYZ(i, toe.getX(i) * (0.17 + z * 0.012), Math.max(-0.24, toe.getY(i) * height - 0.1), z * 0.36 + 0.08);
  }
  foot.computeVertexNormals();
  kit.trim('leather', foot);
  kit.box('rubber', [0.37, 0.05, 0.74], [0, -0.25, 0.08], { round: 0.02 });
  kit.box('rubber', [0.3, 0.11, 0.2], [0, -0.32, -0.17], { round: 0.02 });
  if (!fine) return;
  for (const i of every(0, 4, 1)) {
    const [y, z] = [-0.02 + i * 0.075, 0.19 - i * 0.045];
    kit.rod('cream', new THREE.Vector3(-0.07, y, z), new THREE.Vector3(0.07, y + 0.04, z - 0.015), 0.009);
    kit.rod('cream', new THREE.Vector3(0.07, y, z), new THREE.Vector3(-0.07, y + 0.04, z - 0.015), 0.009);
    for (const x of [-0.075, 0.075]) kit.trim('brass', new THREE.SphereGeometry(0.014, 6, 4).translate(x, y, z));
  }
  kit.trim('leather', new THREE.TorusGeometry(0.05, 0.014, 5, 12).translate(0, 0.44, -0.34));
}

// ---------------------------------------------------------------------------
// PORTKEY — a battered old boot hovering and turning above a stone plinth in the river,
// ringed by blue light. Touch it and it whisks you away.
// ---------------------------------------------------------------------------
export function createPortkey(targetNodeId: number, fine = true): VehicleHandle {
  const HOVER = 1.45;
  const BOOT_SCALE = 1.8;

  const group = new THREE.Group();
  group.name = `portkey-${targetNodeId}`;

  const parts = partsMat(fine);
  dress(group, coachwork('portkey-plinth', fine, buildPlinth), { parts });

  const boot = new THREE.Group();
  boot.position.y = HOVER;
  boot.scale.setScalar(BOOT_SCALE);
  group.add(boot);
  dress(boot, coachwork('portkey-boot', fine, buildBoot), { parts });
  boot.rotation.set(0.25, 0, 0.35);

  const ringMat = new THREE.MeshStandardMaterial({
    color: 0x0b1a2e,
    emissive: 0x6fb8ff,
    emissiveIntensity: 2.4,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.05, 0.035, 8, 48), ringMat);
  ring.position.y = HOVER;
  group.add(ring);

  const halo = new THREE.Mesh(
    new THREE.CircleGeometry(2.6, 40),
    new THREE.MeshBasicMaterial({ map: glowDiscTexture(), transparent: true, depthWrite: false, opacity: 0.45 })
  );
  halo.rotation.x = -Math.PI / 2;
  halo.position.y = 0.04;
  group.add(halo);

  markLamp(group, { colour: 0x6fb8ff, intensity: 0.22, reach: 6, size: 0.6 }, { x: 0, y: HOVER, z: 0 });

  const phase = (targetNodeId % 3) * 1.1;
  animate(ring, (t) => {
    boot.position.y = HOVER + Math.sin(t * 1.4 + phase) * 0.1;
    boot.rotation.y = t * 0.6;
    ring.position.y = boot.position.y;
    ring.rotation.set(Math.PI / 2 + Math.sin(t * 0.9) * 0.4, Math.cos(t * 0.7) * 0.4, t * 0.8);
  });

  const hit = new THREE.Mesh(new THREE.BoxGeometry(2.6, 3.0, 2.6), new THREE.MeshBasicMaterial({ visible: false }));
  hit.position.y = 1.4;
  hit.userData.vehicleRoot = group;
  group.add(hit);

  return makeHandle(
    group,
    hit,
    'river',
    targetNodeId,
    {
      tint: [parts],
      tintColor: 0x7fd0ff,
      glow: [ringMat],
    },
    {
      rideOffsetY: 1.8,
      rideForwardLocal: new THREE.Vector3(0, 0, 1),
    }
  );
}
