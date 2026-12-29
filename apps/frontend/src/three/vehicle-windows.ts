import * as THREE from 'three';
import { bench, riderFromSide, seatFromSide } from './cabin-passengers';
import { paintTexture } from './canvas-textures';
import { patchMaterial } from './material-patch';
import { makeRng } from './rng';
import type { CoachKit } from './vehicle-coach';
import { cachedTexture, type Mat, nightLit, reflective, vehicleNight } from './vehicle-kit';
import type { Outline, Shell, ShellFace } from './vehicle-shell';

export interface Furniture {
  wall: readonly [string, string, string, string];
  side: (ctx: Ink, deck: number) => void;
  end: (ctx: Ink, view: number) => void;
}

export interface CabinPlan {
  key: string;
  halfWidth: number;
  rear: number;
  front: number;
  /** Bottom up, three at most, equally tall and spaced. */
  decks: readonly (readonly [floor: number, ceiling: number])[];
  /** Distance from the middle line to the middle of a seat. */
  aisle: number;
  rows: readonly [first: number, pitch: number];
  lining: number;
  ceiling: number;
  upholstery: string;
  lit: boolean;
  riders: number;
  furniture?: Furniture;
}

const LIT = ['#2b2320', '#8a6540', '#f0cf92', '#fff0c8'];
const UNLIT = ['#2b2320', '#2e3a45', '#6d8496', '#3a4650'];
const STRIPS = 4;
const END_VIEWS = 4;

type Ink = CanvasRenderingContext2D;

function within(ctx: Ink, wide: number, tall: number, draw: () => void) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, wide, tall);
  ctx.clip();
  draw();
  ctx.restore();
}

/** `roomPeople` and `Glazier.sheet` count on this layout: one strip per deck, then one of end views. */
function furnish(ctx: Ink, plan: CabinPlan, width: number, height: number, backdrop: boolean) {
  const rng = makeRng(plan.key.length * 131 + 7);
  let who = Math.floor(rng() * 12);
  const next = () => {
    who += 5;
    return who;
  };
  const strip = height / STRIPS;
  const pitch = plan.rows[1];
  const length = plan.front - plan.rear;
  ctx.clearRect(0, 0, width, height);
  const level = (i: number, tall: number) => {
    ctx.setTransform(1, 0, 0, -strip / tall, 0, (i + 1) * strip);
    if (!backdrop) return;
    const wall = ctx.createLinearGradient(0, 0, 0, tall);
    const inks = plan.furniture?.wall ?? (plan.lit ? LIT : UNLIT);
    for (const [i, share] of [0, 0.45, 0.85, 1].entries()) wall.addColorStop(share, inks[i]);
    ctx.fillStyle = wall;
    ctx.fillRect(0, 0, width, tall);
  };
  for (let i = 0; i < STRIPS - 1; i++) {
    const [floor, ceiling] = plan.decks[Math.min(i, plan.decks.length - 1)];
    const tall = ceiling - floor;
    level(i, tall);
    ctx.transform(width / length, 0, 0, 1, 0, 0);
    if (plan.furniture) {
      within(ctx, length, tall, () => {
        ctx.translate(-plan.rear, -floor);
        plan.furniture?.side(ctx, i);
      });
      continue;
    }
    for (let z = plan.rows[0]; z < length - 0.5; z += pitch) {
      seatFromSide(ctx, plan.upholstery, z);
      if (rng() < plan.riders) riderFromSide(ctx, z, next());
    }
  }
  const [floor, ceiling] = plan.decks[0];
  level(STRIPS - 1, ceiling - floor);
  const across = plan.halfWidth * 2;
  ctx.transform(width / END_VIEWS / across, 0, 0, 1, 0, 0);
  for (let view = 0; view < END_VIEWS; view++) {
    if (plan.furniture) {
      ctx.save();
      ctx.translate(view * across, 0);
      within(ctx, across, ceiling - floor, () => {
        ctx.translate(plan.halfWidth, 0);
        plan.furniture?.end(ctx, view);
      });
      ctx.restore();
      continue;
    }
    for (const side of [-1, 1]) {
      const x = (view + 0.5) * across + side * plan.aisle;
      const wide = Math.min(0.84, (plan.halfWidth - plan.aisle) * 2 - 0.02);
      const places = plan.aisle > 0.4 ? [-0.21, 0.21] : [0];
      const riders = places.filter(() => rng() < plan.riders).map((place) => [x + place, next()] as const);
      bench(ctx, plan.upholstery, x, wide, riders, view >= END_VIEWS / 2);
    }
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
}

const ROOM_VARYINGS = /* glsl */ `
varying vec3 vRoomAt;
varying vec3 vRoomEye;
varying float vRoomFlank;
`;

const ROOM_FRAGMENT = /* glsl */ `
uniform vec3 roomLow;
uniform vec3 roomHigh;
uniform vec4 roomDecks;
uniform vec4 roomSeats;
uniform vec3 roomLining;
uniform vec3 roomCeiling;
uniform float roomLit;
uniform float roomGlazed;
uniform float roomNight;
${ROOM_VARYINGS}
vec4 roomPeople(vec3 at, float level, float tall, float across, float shift, mat2x3 grain) {
  float up = clamp(at.y / tall, 0.02, 0.98);
  if (up > 0.97) return vec4(0.0);
  vec3 span = roomHigh - roomLow;
  vec2 spot = across < 0.5
    ? vec2((at.z - roomLow.z) / span.z, 1.0 - (level + 1.0 - up) / ${STRIPS}.0)
    : vec2((clamp((at.x - roomLow.x) / span.x, 0.01, 0.99) + shift) / ${END_VIEWS}.0, up / ${STRIPS}.0);
  mat2x3 share = mat2x3(grain[0] / span, grain[1] / span);
  vec2 rise = vec2(grain[0].y, grain[1].y) / tall / ${STRIPS}.0;
  vec2 run = across < 0.5 ? vec2(share[0].z, share[1].z) : vec2(share[0].x, share[1].x) / ${END_VIEWS}.0;
  return textureGrad(emissiveMap, spot, vec2(run.x, rise.x), vec2(run.y, rise.y));
}
vec3 roomBehind() {
  vec3 way = normalize(vRoomAt - vRoomEye);
  way += vec3(lessThan(abs(way), vec3(1e-4))) * 1e-4;
  float level = floor(clamp((vRoomAt.y - roomDecks.x) / roomDecks.z, 0.0, ${STRIPS - 2}.0));
  float ground = roomDecks.x + level * roomDecks.z;
  vec3 low = vec3(roomLow.x, ground, roomLow.z);
  vec3 high = vec3(roomHigh.x, ground + roomDecks.y, roomHigh.z);
  vec3 reach = max((mix(low, high, step(0.0, way)) - vRoomAt) / way, 0.0);
  float far = min(reach.x, min(reach.y, reach.z));
  vec3 end = vRoomAt + way * far;
  float along = end.z - roomLow.z;
  vec3 warm = mix(vec3(0.34, 0.37, 0.4), mix(vec3(0.5, 0.5, 0.56), vec3(1.0, 0.76, 0.44), roomLit), roomNight);
  mat2x3 grain = mat2x3(dFdx(vRoomAt), dFdy(vRoomAt));
  float soft = max(0.002, (length(grain[0]) + length(grain[1])) * 0.5 * (1.0 + far / max(0.3, length(vRoomAt - vRoomEye))));
  vec3 room;
  if (far == reach.y) {
    float lamps = (1. - smoothstep(0.05 - soft, 0.05 + soft, abs(abs(end.x) - roomHigh.x * 0.5) - 0.02)) * step(0.35, fract(along / 1.05));
    float rail = 1. - smoothstep(0.0, soft, abs(abs(end.x) - 0.3) - 0.012);
    float slat = 0.75 + 0.25 * smoothstep(-soft, soft, abs(fract(end.x * 9.0) - 0.5) / 9.0 - 0.012);
    room = way.y > 0.0
      ? mix(roomCeiling * (0.75 + lamps * 1.6 * (roomLit - roomDecks.w) * roomNight), vec3(0.62), rail * 0.7)
      : vec3(0.15, 0.105, 0.075) * slat;
  } else {
    bool side = far == reach.x;
    float up = end.y - ground;
    float run = side ? along + 0.42 : end.x;
    float each = side ? 1.05 : max(0.6, roomHigh.x);
    vec2 pane = abs(vec2((fract(run / each) - 0.5) * each, up - roomDecks.y * 0.64)) - vec2(each * 0.5 - 0.07, roomDecks.y * 0.21);
    float edge = max(pane.x, pane.y);
    float waist = roomDecks.y * 0.37;
    room = roomLining * mix(0.5, 0.95, up / roomDecks.y);
    room = mix(roomLining * vec3(0.4, 0.2, 0.17), room, smoothstep(-soft, soft, up - waist));
    room = mix(room, vec3(0.36, 0.2, 0.1), 1. - smoothstep(-soft, soft, abs(up - waist) - 0.02));
    room = mix(room, roomCeiling * 0.9, 1. - smoothstep(-soft, soft, edge - 0.03));
    room = mix(room, vec3(0.03), 1. - smoothstep(-soft, soft, edge - 0.008));
    vec2 lights = vec2(floor(run * 19.0), floor(up * 15.0));
    float lit = step(0.92, fract(sin(dot(lights, vec2(12.99, 78.23))) * 43758.5)) * step(up, roomDecks.y * 0.68);
    vec3 beyond = mix(vec3(0.7, 0.78, 0.85), vec3(0.02, 0.03, 0.065) + vec3(0.34, 0.2, 0.08) * lit, roomNight);
    beyond += roomCeiling * 0.05 * smoothstep(0.0, 0.4, fract((run + up) * 0.8));
    room = mix(room, beyond, 1. - smoothstep(-soft, soft, edge));
  }
  room *= 1.0 - 0.45 * clamp(far / 5.0, 0.0, 1.0);
  for (float k = 2.0; k >= 0.0; k -= 1.0) {
    float across = 1.0 - vRoomFlank;
    float t = vRoomFlank > 0.5
      ? (sign(vRoomAt.x) * roomSeats.x * (1.0 - min(k, 1.0) * 2.0) - vRoomAt.x) / way.x
      : (roomSeats.y + k * roomSeats.z) / abs(way.z);
    if (vRoomFlank * k > 1.5 || t <= 0.0 || t >= far) continue;
    vec3 at = vRoomAt + way * t;
    at.y -= ground;
    float view = way.z > 0.0 ? ${END_VIEWS / 2}.0 + mod(k + level, ${END_VIEWS / 2}.0) : min(k + level, ${END_VIEWS / 2 - 1}.0);
    vec4 seen = roomPeople(at, level, roomDecks.y, across, view, grain);
    room = mix(room, seen.rgb * (0.95 - k * 0.2) * mix(0.55, 1.0, at.y / roomDecks.y), seen.a);
  }
  return room * warm;
}
vec3 roomSheen(vec3 facing) {
  #ifdef USE_FOG
    vec3 way = normalize(-vViewPosition);
    float glance = 0.05 + 0.95 * pow(1.0 - min(1.0, abs(dot(way, facing))), 5.0);
    vec3 off = inverseTransformDirection(reflect(way, facing), viewMatrix);
    return fogColor * glance * (0.35 + smoothstep(0.0, 0.5, off.y)) * smoothstep(-0.12, 0.02, off.y);
  #else
    return vec3(0.0);
  #endif
}
`;

const rgb = (hex: number) => new THREE.Color(hex);

export function cabinGlass(plan: CabinPlan, fine: boolean, glazed = true): Mat {
  const picture = cachedTexture(`cabin-${plan.key}-${fine ? 'fine' : 'plain'}`, () => {
    const [width, height] = fine ? [2048, 2048] : [512, 256];
    return paintTexture(width, height, (ctx) => furnish(ctx, plan, width, height, !fine));
  });
  const glass = reflective(
    new THREE.MeshStandardMaterial({
      color: 0x0b0e13,
      roughness: glazed ? 0.05 : 1,
      emissive: 0xffffff,
      emissiveMap: picture,
    }),
    glazed ? (fine ? 1.5 : 1.1) : 0
  );
  nightLit(glass, plan.lit ? { night: 1.15, day: 0.4 } : { night: 0.75, day: 0.45 });
  if (!fine) return glass;
  const [floor, ceiling] = plan.decks[0];
  const storey = plan.decks.length > 1 ? plan.decks[1][0] - floor : 100;
  const uniforms = {
    roomLow: { value: new THREE.Vector3(-plan.halfWidth, floor, plan.rear) },
    roomHigh: { value: new THREE.Vector3(plan.halfWidth, ceiling, plan.front) },
    roomDecks: { value: new THREE.Vector4(floor, ceiling - floor, storey, Number(!!plan.furniture)) },
    roomSeats: { value: new THREE.Vector4(plan.aisle, ...plan.rows, 0) },
    roomLining: { value: rgb(plan.lining) },
    roomCeiling: { value: rgb(plan.ceiling) },
    roomLit: { value: Number(plan.lit) },
    roomGlazed: { value: Number(glazed) },
    roomNight: vehicleNight,
  };
  return patchMaterial(glass, 'vehicle-room', (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader.replace('#include <common>', `#include <common>${ROOM_VARYINGS}`).replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
      vRoomAt = position;
      vRoomEye = (inverse(modelViewMatrix) * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
      vRoomFlank = step(0.5, abs(normal.x));`
    );
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <clipping_planes_pars_fragment>', `#include <clipping_planes_pars_fragment>${ROOM_FRAGMENT}`)
      .replace(
        '#include <emissivemap_fragment>',
        '#include <emissivemap_fragment>\n totalEmissiveRadiance = emissive * roomBehind() + roomSheen(normal) * roomGlazed;'
      );
  });
}

export class Glazier {
  constructor(
    private readonly kit: CoachKit,
    private readonly plan: CabinPlan
  ) {}

  pane(shell: Shell, face: ShellFace, outline: Outline, seal = 0.012, rings = 2): this {
    const { kit } = this;
    this.sheet(shell.patch(face, outline, 0.004, kit.fine ? rings : 1), face === 'left' || face === 'right');
    if (seal > 0) kit.trim('rubber', shell.bead(face, outline, seal, { sides: 3, closed: true }));
    return this;
  }

  sheet(geometry: THREE.BufferGeometry, flank: boolean, place?: THREE.Matrix4): this {
    if (place) geometry.applyMatrix4(place);
    const { halfWidth, rear, front, decks } = this.plan;
    const { position, uv } = geometry.attributes;
    geometry.computeBoundingBox();
    const middle = geometry.boundingBox?.getCenter(new THREE.Vector3()) ?? new THREE.Vector3();
    const level = Math.max(0, decks.filter(([floor]) => middle.y > floor).length - 1);
    const [floor, ceiling] = decks[level];
    const isTail = geometry.attributes.normal.getZ(0) < 0;
    const view = isTail ? END_VIEWS / 2 + (level % (END_VIEWS / 2)) : Math.min(level, END_VIEWS / 2 - 1);
    for (let i = 0; i < position.count; i++) {
      const up = THREE.MathUtils.clamp((position.getY(i) - floor) / (ceiling - floor), 0.02, 0.98);
      const along = THREE.MathUtils.clamp((position.getZ(i) - rear) / (front - rear), 0, 1);
      const across = THREE.MathUtils.clamp((position.getX(i) + halfWidth) / (halfWidth * 2), 0, 1);
      if (flank) uv.setXY(i, along, 1 - (level + 1 - up) / STRIPS);
      else uv.setXY(i, (across + view) / END_VIEWS, up / STRIPS);
    }
    this.kit.add('glass', geometry);
    return this;
  }
}
