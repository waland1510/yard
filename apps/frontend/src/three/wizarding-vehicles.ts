import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { FRONT, REAR } from './bus-plan';
import { makeTextTexture, paintTexture } from './canvas-textures';
import { markLamp } from './lamp-light';
import { lathed } from './lathe';
import { BERTH, DECK, GATE } from './river-pier';
import { makeRng } from './rng';
import { brickMat, STATION_FOOTPRINT } from './station-house';
import type { TunnelStyle } from './tunnel';
import { dress, hitBox } from './vehicle-assembly';
import { cell, partsMat, placeUv, type Rect } from './vehicle-atlas';
import { BUS_CHASSIS, BUS_ENTRANCE, type BusDesign, buildBus } from './vehicle-bus';
import { type CoachKit, chamfered, coachwork, gridUv } from './vehicle-coach';
import { block, cachedTexture, type Entrance, makeHandle, type VehicleHandle } from './vehicle-kit';
import { every } from './vehicle-shell';
import { GREEN_FIRE } from './wizarding/green-fire';
import { libraryInterior } from './wizarding/room-library-bus';
import { LIBRARY_ROOM } from './wizarding/room-library-plan';
import { librarySeen } from './wizarding/room-library-windows';
import { type Whirl, whirl } from './wizarding/whirl';
import { bootLeather, buildBoot, landingStone, STONE } from './wizarding/whirl-boot';
import { CHIMNEY_POST } from './wizarding/whirl-chimney';
import { FOLDED_MAP } from './wizarding/whirl-fold';
import { understudy } from './wizarding/whirl-shell';
import { SEVEN_LEAGUES } from './wizarding/whirl-strides';
import { bootUnderstudy, heldBoot, keep, striding } from './wizarding/whirl-strides-boot';

const KNIGHT_PURPLE = 0x5a2a88;
const BRICK = 0x855243;
const FLOO_GREEN = 0x3dff72;
const EYE = 1.7;

export const FLOO_TUNNEL: TunnelStyle = {
  wall: 0x0e1a12,
  floor: 0x17231a,
  stripe: 0x2bff6a,
  light: 0x46ff7e,
  train: false,
  flue: true,
};

function animate(mesh: THREE.Mesh, fn: (t: number, away: number) => void) {
  const spot = new THREE.Vector3();
  const eye = new THREE.Vector3();
  mesh.onBeforeRender = (_renderer, _scene, camera) => {
    spot.setFromMatrixPosition(mesh.matrixWorld);
    fn(performance.now() / 1000, spot.distanceTo(eye.setFromMatrixPosition(camera.matrixWorld)));
  };
}

/** Fades close to the eye, where the near plane would cut it off. */
function hoop(emissive: number, strength: number): THREE.MeshStandardMaterial {
  const light = new THREE.MeshStandardMaterial({
    color: 0x0c1a28,
    emissive,
    emissiveIntensity: strength,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  light.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `#include <opaque_fragment>
      gl_FragColor.a *= smoothstep(0.3, 1.1, vViewPosition.z);`
    );
  };
  light.customProgramCacheKey = () => 'hoop';
  return light;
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

  const ringMat = hoop(0x9fdcff, 2.2);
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
    radius: 0.55 + ((i * 0.37) % 1) * 0.75,
  }));
  const sparkGeo = new THREE.BufferGeometry();
  sparkGeo.setAttribute('position', new THREE.BufferAttribute(sparkPositions, 3));
  const sparks = new THREE.Points(
    sparkGeo,
    new THREE.PointsMaterial({
      map: glowDiscTexture(),
      color: 0xd6f4ff,
      size: 0.085,
      transparent: true,
      opacity: 0.95,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  sparks.frustumCulled = false;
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

  const rush = { value: 0 };
  let phase = (targetNodeId % 5) * 0.83;
  let last = 0;
  animate(disc, (t, away) => {
    phase += Math.min(0.1, t - last) * (1 + 4 * rush.value);
    last = t;
    const thick = THREE.MathUtils.lerp(0.3, 1, THREE.MathUtils.smoothstep(away, 2, 9));
    disc.rotation.z = phase * 0.35;
    discMat.color.setHex(0x9fd8ff).multiplyScalar(1 + 1.2 * rush.value);
    rings.forEach((ring, i) => {
      const u = (phase * 0.45 + i / RING_COUNT) % 1;
      ring.position.y = 0.05 + u * COLUMN_HEIGHT;
      ring.scale.setScalar(1.25 * (1 - u * 0.4) * (1 - 0.5 * rush.value));
      ring.scale.z = thick;
      ring.rotation.z = phase * 1.5 + i;
    });
    ringMat.opacity = 0.85 * THREE.MathUtils.lerp(0.12, 1, THREE.MathUtils.smoothstep(away, 1.9, 3.4));
    sparkSeeds.forEach((seed, i) => {
      const u = (phase * 0.3 + seed.offset) % 1;
      const a = seed.angle + phase * 2.2;
      const r = seed.radius * (1 - u * 0.35) * (1 - 0.4 * rush.value);
      sparkPositions[i * 3] = Math.cos(a) * r;
      sparkPositions[i * 3 + 1] = u * COLUMN_HEIGHT;
      sparkPositions[i * 3 + 2] = Math.sin(a) * r;
    });
    sparkGeo.attributes.position.needsUpdate = true;
  });

  // Any wider, it would hide the next circle from whoever has just stepped out of this one.
  const hit = new THREE.Mesh(
    new THREE.CylinderGeometry(1.25, 1.25, 3, 12),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hit.position.y = 1.5;
  hit.userData.vehicleRoot = group;
  group.add(hit);

  const handle = makeHandle(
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
  group.add(understudy(FOLDED_MAP, fine));
  handle.entrance = CIRCLE_ENTRANCE;
  handle.travel = (stage) => whirl(stage, { ...FOLDED_MAP, join: stirring([0, 0.5], [0.1, 0.9]) });
  stirs.set(handle, rush);
  return handle;
}

/** Not through the signpost, which stands at +x. */
const CIRCLE_ENTRANCE: Entrance = {
  way: ({ x, z }) => {
    const turn = Math.atan2(z, x);
    const past = Math.abs(turn) < 0.35 ? Math.sign(z || 1) * 0.35 : turn;
    return [new THREE.Vector3(Math.cos(past) * 1.8, EYE, Math.sin(past) * 1.8)];
  },
  inside: () => [new THREE.Vector3(0, EYE, 0)],
  solids: [block(1.82, 0, -0.08, 1.98, 2.3, 0.08)],
};

type Span = readonly [from: number, to: number];

const stirs = new WeakMap<VehicleHandle, { value: number }>();

function stirring(rise: Span, fall: Span): NonNullable<Whirl['join']> {
  return (vehicle, coming) => {
    const stir = stirs.get(vehicle) ?? { value: 0 };
    stir.value = coming ? 1 : 0;
    return {
      stir(part, t) {
        if (part === 'leave') stir.value = THREE.MathUtils.smoothstep(t, ...rise);
        if (part === 'arrive') stir.value = 1 - THREE.MathUtils.smoothstep(t, ...fall);
      },
      end() {
        stir.value = 0;
      },
    };
  };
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
  wooden: true,
  cabin: { aisle: 1.02, rows: [1.51, 1.72], lining: 0xbfa468, ceiling: 0xa98d60, furniture: librarySeen },
  saloon: { interior: libraryInterior, room: LIBRARY_ROOM },
};
const KNIGHT_ENTRANCE: Entrance = { ...BUS_ENTRANCE, roof: block(-1.25, 0, REAR, 1.25, 5.8, FRONT) };

export function createKnightBus(targetNodeId: number, fine = true): VehicleHandle {
  const { group, paint, lamps, room } = buildBus(targetNodeId, KNIGHT_BUS, fine);
  const handle = makeHandle(
    group,
    hitBox(group, [2.8, 6.1, 8.3], 3.05),
    'bus',
    targetNodeId,
    { tint: [paint], tintColor: KNIGHT_BUS.tint, glow: [lamps] },
    { rideOffsetY: 2.95, rideForwardLocal: new THREE.Vector3(0, 0, 1) }
  );
  handle.chassis = BUS_CHASSIS;
  handle.entrance = KNIGHT_ENTRANCE;
  handle.room = room;
  return handle;
}

const HEARTH = { half: 1.4, spring: 2, floor: 0.25, depth: 2.6 };

const LOGS: readonly (readonly [from: Triple, to: Triple, thick: number])[] = [
  [[-0.95, 0.38, -2.62], [0.45, 0.44, -2.7], 0.11],
  [[-0.3, 0.38, -2.86], [1.0, 0.36, -2.8], 0.12],
  [[-0.75, 0.6, -2.78], [0.85, 0.66, -2.66], 0.1],
  [[-1.18, 0.36, -2.15], [-1.22, 0.4, -0.85], 0.1],
  [[1.2, 0.36, -2.2], [1.17, 0.38, -1.05], 0.11],
  [[1.26, 0.56, -2.0], [1.22, 0.55, -1.0], 0.08],
];

const FLAME_VERTEX = /* glsl */ `
  attribute vec4 blaze;
  varying vec2 spot;
  varying vec4 sheet;
  void main() {
    spot = uv;
    sheet = blaze;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const FLAME_FRAGMENT = /* glsl */ `
  uniform float time;
  uniform float surge;
  varying vec2 spot;
  varying vec4 sheet;
  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
  }
  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + 1.0), u.x), u.y);
  }
  ${GREEN_FIRE}
  void main() {
    vec2 at = vec2(spot.x * sheet.x * 2.5 + sheet.z, spot.y * sheet.y * 1.3 - time * 1.8);
    at.x += (0.2 + 0.8 * spot.y) * (noise(at * vec2(0.45, 0.7) + 40.0) - 0.5);
    float lick = noise(at) * 0.46 + noise(at * vec2(2.3, 1.9) + 7.0) * 0.3 + noise(at * vec2(5.9, 3.9)) * 0.24;
    float middle = mix(1.0 - pow(abs(spot.x * 2.0 - 1.0), 2.6), 0.86, sheet.w);
    float body = middle * (1.35 - spot.y * 1.35) - (1.0 - lick) * (0.62 + spot.y * 0.72) + surge * 0.34 * (1.0 - spot.y);
    gl_FragColor = greenFire(body, lick) * vec4(1.0, 1.0, 1.0, 1.0 - 0.3 * sheet.w);
  }
`;

const GLOW_VERTEX = /* glsl */ `
  varying vec3 spot;
  varying vec3 facing;
  void main() {
    spot = position;
    facing = normal;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

/** Blended with `DstColorFactor`, so the bricks are lit in their own colour. */
const GLOW_FRAGMENT = /* glsl */ `
  uniform float time;
  uniform float surge;
  varying vec3 spot;
  varying vec3 facing;
  float from(vec3 fire) {
    vec3 way = fire - spot;
    float away = dot(way, way);
    return max(dot(facing, way) / sqrt(away), 0.0) / (away + 0.35);
  }
  void main() {
    float light = 1.5 * from(vec3(0.0, 1.0, -2.2)) + from(vec3(0.0, 0.7, -1.1));
    light += 0.2 * (1.0 - smoothstep(0.3, 3.2, spot.y));
    light = 1.0 - exp(-0.8 * light);
    // The slab underfoot is far paler than the bricks.
    light *= 1.0 - 0.68 * max(facing.y, 0.0);
    light *= 0.94 + 0.06 * sin(time * 9.7) * sin(time * 5.1) + 0.5 * surge;
    gl_FragColor = vec4(light * vec3(0.2, 4.4, 1.7), 1.0);
  }
`;

function hearthLining(): THREE.BufferGeometry {
  const { half, spring, floor, depth } = HEARTH;
  const [wide, tall, deep] = [half - 0.065, spring + half - 0.07, depth + 0.4];
  const wall = (w: number, h: number) => new THREE.PlaneGeometry(w, h);
  const middle = (floor + tall) / 2;
  return mergeGeometries([
    wall(wide * 2, tall - floor).translate(0, middle, -0.5 - depth + 0.065),
    wall(deep, tall - floor)
      .rotateY(Math.PI / 2)
      .translate(-wide, middle, -deep / 2 - 0.02),
    wall(deep, tall - floor)
      .rotateY(-Math.PI / 2)
      .translate(wide, middle, -deep / 2 - 0.02),
    wall(wide * 2, deep)
      .rotateX(-Math.PI / 2)
      .translate(0, floor + 0.012, -deep / 2 - 0.02),
    wall(wide * 2, deep)
      .rotateX(Math.PI / 2)
      .translate(0, tall, -deep / 2 - 0.02),
  ]);
}

const AMID = -1.3;

function flameSheets(): THREE.BufferGeometry {
  const sheet = (geometry: THREE.BufferGeometry, wide: number, tall: number, seed: number, around = 0) => {
    const { count } = geometry.attributes.position;
    const blaze = new Float32Array(count * 4);
    for (let i = 0; i < count; i++) blaze.set([wide, tall, seed, around], i * 4);
    return geometry.setAttribute('blaze', new THREE.BufferAttribute(blaze, 4));
  };
  const upright = (wide: number, tall: number, seed: number, [x, z]: readonly [number, number], turn = 0) =>
    sheet(
      new THREE.PlaneGeometry(wide, tall)
        .translate(0, tall / 2, 0)
        .rotateY(turn)
        .translate(x, HEARTH.floor, z),
      wide,
      tall,
      seed
    );
  const ring = new THREE.CylinderGeometry(0.66, 0.58, 1, 28, 1, true).translate(0, HEARTH.floor + 0.5, AMID);
  return mergeGeometries([
    upright(2.7, 2.9, 3.7, [0, -2.42]),
    upright(2, 2.3, 11.3, [-0.98, -1.75], 1.15),
    upright(2, 2.2, 17.9, [0.98, -1.75], -1.15),
    sheet(ring, 3.9, 1, 29, 1),
    upright(2.6, 0.85, 0, [0, -0.62]),
  ]);
}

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
  const sill = floor - 0.06;
  opening.moveTo(-half, sill);
  opening.lineTo(half, sill);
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
  for (const [from, to, thick] of LOGS) {
    kit.rod('wood', new THREE.Vector3(...from), new THREE.Vector3(...to), thick);
  }
  const grate = -2.34;
  for (const y of [0.12, 0.4]) {
    kit.rod('gunmetal', new THREE.Vector3(-0.95, floor + y, grate), new THREE.Vector3(0.95, floor + y, grate), 0.022);
  }
  for (const x of every(-0.95, 0.95, 0.19)) {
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
  const surge = { value: 0 };
  const flames = new THREE.Mesh(
    flameSheets(),
    new THREE.ShaderMaterial({
      uniforms: { time, surge },
      vertexShader: FLAME_VERTEX,
      fragmentShader: FLAME_FRAGMENT,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );
  const glow = new THREE.Mesh(
    hearthLining(),
    new THREE.ShaderMaterial({
      uniforms: { time, surge },
      vertexShader: GLOW_VERTEX,
      fragmentShader: GLOW_FRAGMENT,
      transparent: true,
      depthWrite: false,
      blending: THREE.CustomBlending,
      blendSrc: THREE.DstColorFactor,
      blendDst: THREE.OneFactor,
    })
  );
  // Before the flames, or it would light them as it lights the bricks.
  glow.renderOrder = -1;
  group.add(glow);
  if (!still) {
    animate(flames, (t) => {
      time.value = t + (targetNodeId % 7);
      fire.intensity = 0.4 + Math.sin(t * 9.7) * 0.08 + Math.sin(t * 15.3) * 0.04;
    });
  }
  group.add(flames);

  const handle = makeHandle(
    group,
    hitBox(group, [W + 0.4, H + 0.6, D + 1.6], H / 2, -D / 2 + 0.6),
    'underground',
    targetNodeId,
    { tint: [brick], tintColor: 0x7dff9e, glow: [signMat, lantern] },
    { rideOffsetY: 0.4, rideForwardLocal: new THREE.Vector3(0, 0, -1), tunnelStyle: FLOO_TUNNEL }
  );
  group.add(understudy(CHIMNEY_POST, fine));
  handle.entrance = HEARTH_ENTRANCE;
  handle.travel = (stage) => whirl(stage, { ...CHIMNEY_POST, join: stirring([0.15, 0.7], [0.4, 1.3]) });
  stirs.set(handle, surge);
  return handle;
}

const HEARTH_ENTRANCE: Entrance = {
  way: ({ x, z }) => [
    ...(Math.abs(x) > 2 && z < 1.4 ? [new THREE.Vector3(Math.sign(x) * 2.4, EYE, 1.9)] : []),
    new THREE.Vector3(0, EYE, 1.5),
  ],
  inside: () => [new THREE.Vector3(0, HEARTH.floor + EYE, 0.3), new THREE.Vector3(0, HEARTH.floor + EYE, AMID)],
  solids: [
    block(-1.9, 0, 0, 1.9, HEARTH.floor, 1),
    block(-HEARTH.half, 0, -3.1, HEARTH.half, HEARTH.floor, 0),
    ...[-1, 1].flatMap((side) => [
      block(side * HEARTH.half, 0, -STATION_FOOTPRINT.depth, (side * STATION_FOOTPRINT.width) / 2, 5.4, 0),
      block(side * 1.05, HEARTH.floor, -2.3, side * HEARTH.half, 0.75, -0.8),
    ]),
    block(-HEARTH.half, 0, -STATION_FOOTPRINT.depth, HEARTH.half, 5.4, -3.05),
    block(-1.1, HEARTH.floor, -3.05, 1.1, 0.85, -2.3),
  ],
  roof: block(-HEARTH.half, 0, -3.1, HEARTH.half, 3.4, 0.2),
};

const PLATE = { x: 0.9, y: 1.72, z: -0.52, tall: 0.24 };

function plateTexture(): THREE.Texture {
  return cachedTexture('portkey-plate', () =>
    paintTexture(384, 256, (ctx) => {
      const brass = ctx.createLinearGradient(0, 0, 384, 256);
      for (const [share, ink] of [
        [0, '#c79a45'],
        [0.35, '#e9c877'],
        [0.7, '#b98a38'],
        [1, '#d8b060'],
      ] as const)
        brass.addColorStop(share, ink);
      ctx.fillStyle = brass;
      ctx.fillRect(0, 0, 384, 256);
      ctx.strokeStyle = '#4a3412';
      ctx.lineWidth = 5;
      ctx.strokeRect(14, 14, 356, 228);
      ctx.fillStyle = '#2c1e08';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '700 58px Georgia, "Times New Roman", serif';
      ctx.fillText('PORTKEY', 192, 78, 330);
      ctx.font = 'italic 33px Georgia, "Times New Roman", serif';
      ctx.fillText('Take hold of the boot', 192, 146, 330);
      ctx.fillText('and do not let go', 192, 190, 330);
    })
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
  landingStone(kit);
  const { x, y, z, tall } = PLATE;
  kit.rod('brass', new THREE.Vector3(x, STONE.top, z), new THREE.Vector3(x, y, z), 0.018);
  kit.add('parts', cell(chamfered(0.028, tall + 0.04, tall * 1.5 + 0.04, 0.01), 'planks'), at(x, y, z));
  if (!fine) return;
  for (const i of every(0, 7, 1)) {
    const block = chamfered(0.5, 0.3, 0.05, 0.02);
    const turn = new THREE.Matrix4().makeRotationY((i / 8) * Math.PI * 2);
    kit.add('parts', cell(block, 'stone'), turn.multiply(new THREE.Matrix4().makeTranslation(0, 0.4, 0.93)));
  }
}

export function createPortkey(targetNodeId: number, fine = true): VehicleHandle {
  const HOVER = 1.9;
  const BOOT_SCALE = 1.4;

  const group = new THREE.Group();
  group.name = `portkey-${targetNodeId}`;

  const parts = partsMat(fine);
  dress(group, coachwork('portkey-plinth', fine, buildPlinth), { parts });

  // An LOD, because the outline of a vehicle leaves those out: it would not turn along with the boot.
  const boot = new THREE.LOD();
  boot.position.y = HOVER;
  boot.scale.setScalar(BOOT_SCALE);
  boot.rotation.set(0.25, 0, 0.35);
  const leather = new THREE.Group();
  dress(leather, coachwork('old-boot', fine, buildBoot), { accent: bootLeather() });
  boot.addLevel(leather);
  group.add(boot);

  const ringMat = hoop(0x6fb8ff, 2.4);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.84, 0.03, 8, 48), ringMat);
  ring.position.y = HOVER;
  group.add(ring);

  const runes = new THREE.Mesh(
    new THREE.CircleGeometry(0.93, 40),
    new THREE.MeshBasicMaterial({
      map: runeCircleTexture(),
      color: 0x5f9fe0,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  runes.rotation.x = -Math.PI / 2;
  runes.position.y = 0.772;
  group.add(runes);

  const halo = new THREE.Mesh(
    new THREE.CircleGeometry(2.6, 40),
    new THREE.MeshBasicMaterial({ map: glowDiscTexture(), transparent: true, depthWrite: false, opacity: 0.45 })
  );
  halo.rotation.x = -Math.PI / 2;
  halo.position.y = 0.04;
  group.add(halo);

  const plate = new THREE.Mesh(
    new THREE.PlaneGeometry(PLATE.tall * 1.5, PLATE.tall),
    new THREE.MeshStandardMaterial({
      map: plateTexture(),
      emissive: 0xffffff,
      emissiveMap: plateTexture(),
      emissiveIntensity: 0.35,
      roughness: 0.35,
      metalness: 0.4,
    })
  );
  plate.rotation.y = Math.PI / 2;
  plate.position.set(PLATE.x + 0.016, PLATE.y, PLATE.z);
  group.add(plate);

  markLamp(group, { colour: 0x6fb8ff, intensity: 0.22, reach: 6, size: 0.6 }, { x: 0, y: HOVER, z: 0 });

  const stirred = { value: 0 };
  const held = heldBoot(fine, stirred);
  group.add(held);
  const phase = (targetNodeId % 3) * 1.1;
  animate(ring, (t) => {
    boot.position.y = HOVER + Math.sin(t * 1.4 + phase) * 0.07;
    boot.rotation.y = t * 0.6;
    ring.position.y = boot.position.y;
    ring.rotation.set(Math.PI / 2 + Math.sin(t * 0.9) * 0.4, Math.cos(t * 0.7) * 0.4, t * 0.8);
    ring.scale.setScalar(1 + 1.3 * stirred.value);
    ringMat.opacity = (1 - 0.85 * stirred.value) ** 2;
    runes.rotation.z = t * 0.12;
  });

  const hit = new THREE.Mesh(new THREE.BoxGeometry(2.6, 3.0, 2.6), new THREE.MeshBasicMaterial({ visible: false }));
  hit.position.y = 1.4;
  hit.userData.vehicleRoot = group;
  group.add(hit);

  const handle = makeHandle(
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
      rideForwardLocal: new THREE.Vector3(-1, 0, 0),
    }
  );
  group.add(understudy(SEVEN_LEAGUES, fine), bootUnderstudy(held));
  handle.entrance = PLINTH_ENTRANCE;
  handle.travel = (stage) => whirl(stage, { ...SEVEN_LEAGUES, join: striding });
  keep(handle, { parked: boot, held, stirred });
  return handle;
}

const PLINTH_ENTRANCE: Entrance = {
  way: ({ x, z }) => {
    const pier = -BERTH.x;
    if (x < pier - 0.5 && Math.abs(z) < 0.8) return [new THREE.Vector3(1.9, 0.75 + EYE, 0)];
    const shore = -(GATE.from + GATE.to) / 2;
    const onPier = Math.abs(x - pier) < 1.3 && z > shore;
    return [
      ...(onPier ? [] : [new THREE.Vector3(pier, 1.8, shore)]),
      // Not across the posts at the foot of the gangplank.
      new THREE.Vector3(pier + 0.05, DECK + EYE, THREE.MathUtils.clamp(z, -0.25, 0.25)),
      new THREE.Vector3(pier - 0.35, DECK + EYE, 0),
    ];
  },
  inside: () => [new THREE.Vector3(1.6, 0.89 + EYE, 0), new THREE.Vector3(1.13, STONE.top + EYE, 0)],
  solids: [
    block(-1, -0.3, -0.45, 1, 0.76, 0.45),
    block(-0.45, -0.3, -1, 0.45, 0.76, 1),
    block(-0.76, -0.3, -0.76, 0.76, 0.76, 0.76),
    block(STONE.x[0], -0.3, -STONE.half, STONE.x[1], STONE.top, STONE.half),
    block(-0.42, 0.76, -0.42, 0.42, 2.7, 0.42),
    block(PLATE.x - 0.03, STONE.top, PLATE.z - 0.1, PLATE.x + 0.03, 1.9, PLATE.z + 0.1),
  ],
};
