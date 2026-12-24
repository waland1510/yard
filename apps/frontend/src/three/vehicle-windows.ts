import * as THREE from 'three';
import { paintTexture } from './canvas-textures';
import { patchMaterial } from './material-patch';
import { makeRng } from './rng';
import type { CoachKit } from './vehicle-coach';
import { cachedTexture, type Mat, nightLit, reflective, vehicleNight } from './vehicle-kit';
import type { Outline, Shell, ShellFace } from './vehicle-shell';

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
}

const COATS = ['#2b3147', '#4a2f2a', '#3d4a3a', '#5a4a34', '#22262e', '#6a3038', '#39505e'];
const SKINS = ['#c79a7b', '#8d6348', '#d8b08e', '#6d4a36'];
const HAIR = ['#241a15', '#4a3323', '#7b7469', '#15120f', '#6b4a24'];
const STRIPS = 4;
const END_VIEWS = 4;

type Ink = CanvasRenderingContext2D;

function oval(ctx: Ink, fill: string, x: number, y: number, rx: number, ry: number) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function seated(ctx: Ink, rng: () => number, x: number, facing: 0 | 1) {
  const seat = 0.46;
  const pick = <T>(all: readonly T[]) => all[Math.floor(rng() * all.length)];
  const [coat, skin, hair] = [pick(COATS), pick(SKINS), pick(HAIR)];
  const head = seat + 0.66 + rng() * 0.07;
  oval(ctx, coat, x, seat + 0.2, facing ? 0.15 : 0.23, 0.33);
  if (facing) {
    ctx.fillStyle = coat;
    ctx.fillRect(x, seat - 0.02, 0.34, 0.13);
  }
  ctx.fillStyle = skin;
  ctx.fillRect(x - 0.05, seat + 0.45, 0.1, 0.14);
  oval(ctx, skin, x + facing * 0.02, head, 0.09, 0.12);
  oval(ctx, hair, x - facing * 0.03, head + 0.045, facing ? 0.09 : 0.1, 0.1);
  if (rng() < 0.3) {
    ctx.fillStyle = coat;
    ctx.fillRect(x - 0.13, head + 0.06, 0.28, 0.035);
    ctx.fillRect(x - 0.08, head + 0.06, 0.18, 0.1);
  }
  if (facing && rng() < 0.35) {
    ctx.fillStyle = '#d9d2bd';
    ctx.fillRect(x + 0.24, seat + 0.24, 0.04, 0.26);
  }
}

/** `roomPeople` and `Glazier.sheet` count on this layout: one strip per deck, then one of end views. */
function furnish(ctx: Ink, plan: CabinPlan, width: number, height: number, backdrop: boolean) {
  const rng = makeRng(plan.key.length * 131 + 7);
  const strip = height / STRIPS;
  const pitch = plan.rows[1];
  const length = plan.front - plan.rear;
  ctx.clearRect(0, 0, width, height);
  const level = (i: number, tall: number) => {
    ctx.setTransform(1, 0, 0, -strip / tall, 0, (i + 1) * strip);
    if (!backdrop) return;
    const wall = ctx.createLinearGradient(0, 0, 0, tall);
    wall.addColorStop(0, '#2b2320');
    wall.addColorStop(0.45, plan.lit ? '#8a6540' : '#2e3a45');
    wall.addColorStop(0.85, plan.lit ? '#f0cf92' : '#6d8496');
    wall.addColorStop(1, plan.lit ? '#fff0c8' : '#3a4650');
    ctx.fillStyle = wall;
    ctx.fillRect(0, 0, width, tall);
  };
  for (let i = 0; i < STRIPS - 1; i++) {
    const [floor, ceiling] = plan.decks[Math.min(i, plan.decks.length - 1)];
    const tall = ceiling - floor;
    level(i, tall);
    ctx.transform(width / length, 0, 0, 1, 0, 0);
    for (let z = plan.rows[0]; z < length - 0.5; z += pitch) {
      ctx.fillStyle = plan.upholstery;
      ctx.beginPath();
      ctx.roundRect(z - 0.32, 0.36, 0.14, 0.66, 0.05);
      ctx.roundRect(z - 0.3, 0.32, 0.5, 0.16, 0.05);
      ctx.fill();
      ctx.fillStyle = '#c9ab62';
      ctx.fillRect(z - 0.33, 0.98, 0.16, 0.035);
      if (rng() < plan.riders) seated(ctx, rng, z, 1);
    }
  }
  const [floor, ceiling] = plan.decks[0];
  level(STRIPS - 1, ceiling - floor);
  const across = plan.halfWidth * 2;
  ctx.transform(width / END_VIEWS / across, 0, 0, 1, 0, 0);
  for (let view = 0; view < END_VIEWS; view++) {
    for (const side of [-1, 1]) {
      const x = (view + 0.5) * across + side * plan.aisle;
      for (const place of plan.aisle > 0.4 ? [-0.21, 0.21] : [0]) {
        if (rng() < plan.riders) seated(ctx, rng, x + place, 0);
      }
      ctx.fillStyle = plan.upholstery;
      ctx.beginPath();
      ctx.roundRect(x - 0.42, 0.2, 0.84, 0.76, 0.08);
      ctx.fill();
      ctx.fillStyle = '#c9ab62';
      ctx.fillRect(x - 0.4, 0.97, 0.8, 0.035);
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
  vec3 room;
  if (far == reach.y) {
    float lamps = (1. - smoothstep(0.05, 0.1, abs(abs(end.x) - roomHigh.x * 0.5))) * step(0.35, fract(along / 1.05));
    room = way.y > 0.0 ? roomCeiling * (0.75 + lamps * 1.6 * roomLit * roomNight) : vec3(0.09, 0.075, 0.07);
  } else {
    float up = (end.y - ground) / roomDecks.y;
    room = roomLining * mix(0.35, 0.95, up);
    float pane = smoothstep(0.42, 0.46, up) * (1. - smoothstep(0.84, 0.88, up)) * step(0.12, fract(along / 1.05 + 0.4));
    if (far == reach.x) room = mix(room, mix(vec3(0.75, 0.82, 0.88), vec3(0.03, 0.04, 0.075), roomNight), pane);
  }
  room *= 1.0 - 0.45 * clamp(far / 5.0, 0.0, 1.0);
  mat2x3 grain = mat2x3(dFdx(vRoomAt), dFdy(vRoomAt));
  for (float k = 2.0; k >= 0.0; k -= 1.0) {
    float across = 1.0 - vRoomFlank;
    float t = vRoomFlank > 0.5
      ? (sign(vRoomAt.x) * roomSeats.x * (1.0 - min(k, 1.0) * 2.0) - vRoomAt.x) / way.x
      : (roomSeats.y + k * roomSeats.z) / abs(way.z);
    if (vRoomFlank * k > 1.5 || t <= 0.0 || t >= far) continue;
    vec3 at = vRoomAt + way * t;
    at.y -= ground;
    vec4 seen = roomPeople(at, level, roomDecks.y, across, mod(k + level, ${END_VIEWS}.0), grain);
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

export function cabinGlass(plan: CabinPlan, fine: boolean): Mat {
  const picture = cachedTexture(`cabin-${plan.key}-${fine ? 'fine' : 'plain'}`, () => {
    const [width, height] = fine ? [1024, 512] : [512, 256];
    return paintTexture(width, height, (ctx) => furnish(ctx, plan, width, height, !fine));
  });
  const glass = reflective(
    new THREE.MeshStandardMaterial({
      color: 0x0b0e13,
      roughness: 0.05,
      emissive: 0xffffff,
      emissiveMap: picture,
    }),
    fine ? 1.5 : 1.1
  );
  nightLit(glass, plan.lit ? { night: 1.15, day: 0.4 } : { night: 0.75, day: 0.45 });
  if (!fine) return glass;
  const [floor, ceiling] = plan.decks[0];
  const storey = plan.decks.length > 1 ? plan.decks[1][0] - floor : 100;
  const uniforms = {
    roomLow: { value: new THREE.Vector3(-plan.halfWidth, floor, plan.rear) },
    roomHigh: { value: new THREE.Vector3(plan.halfWidth, ceiling, plan.front) },
    roomDecks: { value: new THREE.Vector4(floor, ceiling - floor, storey, 0) },
    roomSeats: { value: new THREE.Vector4(plan.aisle, ...plan.rows, 0) },
    roomLining: { value: rgb(plan.lining) },
    roomCeiling: { value: rgb(plan.ceiling) },
    roomLit: { value: Number(plan.lit) },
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
        '#include <emissivemap_fragment>\n totalEmissiveRadiance = emissive * roomBehind() + roomSheen(normal);'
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
    for (let i = 0; i < position.count; i++) {
      const up = THREE.MathUtils.clamp((position.getY(i) - floor) / (ceiling - floor), 0.02, 0.98);
      const along = THREE.MathUtils.clamp((position.getZ(i) - rear) / (front - rear), 0, 1);
      const across = THREE.MathUtils.clamp((position.getX(i) + halfWidth) / (halfWidth * 2), 0, 1);
      if (flank) uv.setXY(i, along, 1 - (level + 1 - up) / STRIPS);
      else uv.setXY(i, (across + (level % END_VIEWS)) / END_VIEWS, up / STRIPS);
    }
    this.kit.add('glass', geometry);
    return this;
  }
}
