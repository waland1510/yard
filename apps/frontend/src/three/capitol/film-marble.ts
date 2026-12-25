import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { BOWL, BOX, DRUM, GABLE, Masonry, POLE } from '../aerial-sights';
import { lathed, type Profile } from '../lathe';
import { hazeUniforms } from '../night-scale';
import { SITES, type Site } from './film-map';
import { HAZE } from './film-paint';

export type Triple = readonly [x: number, y: number, z: number];
type Flat = readonly [x: number, z: number];

export const MARBLE = 0xe6e8df;
export const STONE = 0xb9c2bd;
export const JET = 0x182127;
export const GOLD = 0xd9b45c;
export const VERDIGRIS = 0x4f9d96;
export const HEDGE = 0x27594c;
export const WATER = 0x3fa3ab;
export const FLAME = 0xffd873;
export const HOLOGRAM = 0x7df5ec;

const GLOW = 1.3;

/** The haze takes the sights later than the houses, so that one can tell them from far off. */
const FAR_HAZE: readonly [number, number] = [52, 210];
const KEY = new THREE.Vector3(-0.46, 0.62, 0.64).normalize();

export class Mason extends Masonry {
  private readonly rounds: number;
  private readonly plate: THREE.BufferGeometry;

  constructor(readonly fine: boolean) {
    super();
    this.rounds = fine ? 28 : 12;
    this.plate = new THREE.CylinderGeometry(1, 1, 1, fine ? 56 : 22).translate(0, 0.5, 0);
  }

  on(site: Site, turn = 0) {
    const { x, z } = SITES[site];
    this.stand({ x, z, turn });
  }

  drum = (colour: number, at: Triple, radius: number, tall: number) =>
    this.put(DRUM, colour, at, [radius, tall, radius]);

  /** Round paving, smooth at the rim however wide it is. */
  disc = (colour: number, radius: number, tall: number, y = 0) =>
    this.put(this.plate, colour, [0, y, 0], [radius, tall, radius]);

  /** Paving with a dark band in it and clipped trees round the rim. */
  plaza(radius: number, trees: number) {
    this.disc(0x8b9a94, radius, 0.03);
    this.disc(0x4f6b68, radius * 0.9, 0.034);
    this.disc(0x8b9a94, radius * 0.84, 0.038);
    this.round(trees, radius * 0.95, ([x, z], turn, i) => {
      this.put(BOWL, HEDGE, [x, 0.04, z], [0.13, 0.36, 0.13]);
      if (i % 3 === 0) this.lamp([x * 0.92, 0.03, z * 0.92], [0.05, 0.16, 0.05], FLAME, turn);
    });
  }

  post = (colour: number, at: Triple, radius: number, tall: number) =>
    this.put(POLE, colour, at, [radius, tall, radius]);

  turned(profile: Profile, colour: number, at: Triple = [0, 0, 0], bright = false) {
    const made = lathed(profile, this.rounds);
    this.put(made, colour, at, [1, 1, 1], undefined, bright ? this.bright : this.lit);
    made.dispose();
  }

  rod(colour: number, from: Triple, to: Triple, radius: number, bright = false) {
    const [dx, dy, dz] = [to[0] - from[0], to[1] - from[1], to[2] - from[2]];
    const long = Math.hypot(dx, dy, dz);
    const lean = Math.acos(THREE.MathUtils.clamp(dy / long, -1, 1));
    const turn = new THREE.Euler().setFromQuaternion(
      new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(dz, 0, -dx).normalize(), dx || dz ? lean : 0)
    );
    this.put(POLE, colour, from, [radius, long, radius], [turn.x, turn.y, turn.z], bright ? this.bright : this.lit);
  }

  lamp(at: Triple, size: Triple, colour = FLAME, turn = 0) {
    this.put(BOX, colour, at, size, [0, turn, 0], this.bright);
  }

  /** Evenly round a circle, `each` told where and facing outwards. */
  round(count: number, radius: number, each: (at: Flat, turn: number, i: number) => void, from = 0) {
    for (let i = 0; i < count; i++) {
      const turn = from + (i / count) * Math.PI * 2;
      each([Math.sin(turn) * radius, Math.cos(turn) * radius], turn, i);
    }
  }

  /** A row of columns with a pediment, facing +z. */
  portico([x, y, z]: Triple, wide: number, tall: number, columns: number, colour = MARBLE) {
    for (let i = 0; i < columns; i++)
      this.post(colour, [x + (i / (columns - 1) - 0.5) * wide, y, z], tall * 0.075, tall);
    this.box(colour, [x, y + tall, z - 0.03], [wide * 1.1, tall * 0.13, tall * 0.4]);
    this.put(GABLE, colour, [x, y + tall * 1.13, z - 0.03], [tall * 0.4, tall * 0.3, wide * 1.12], [0, Math.PI / 2, 0]);
  }

  /** `wash` is how strongly floodlights on the ground light the stone. */
  finish(wash = 0.5) {
    this.plate.dispose();
    const [lit, bright] = [this.lit, this.bright].map((batch) => (batch.empty ? null : batch.geometry()));
    if (lit) floodlight(lit, wash);
    const glows = bright?.attributes.color.array ?? [];
    for (let i = 0; i < glows.length; i++) glows[i] *= GLOW;
    const parts = [lit, bright].filter((part) => part !== null);
    const whole = mergeGeometries(parts);
    for (const part of parts) part.dispose();
    whole.deleteAttribute('uv');
    whole.deleteAttribute('normal');
    return whole;
  }
}

function floodlight(geometry: THREE.BufferGeometry, wash: number) {
  const { position, normal, color } = geometry.attributes;
  for (let i = 0; i < position.count; i++) {
    const [nx, ny, nz] = [normal.getX(i), normal.getY(i), normal.getZ(i)];
    const sky = ny * 0.5 + 0.5;
    const key = Math.max(0, nx * KEY.x + ny * KEY.y + nz * KEY.z);
    const low = wash * Math.exp(-Math.max(0, position.getY(i)) * 0.55) * (1 - Math.max(0, ny) * 0.8);
    color.setXYZ(
      i,
      color.getX(i) * (0.05 + 0.1 * sky + 0.34 * key + low),
      color.getY(i) * (0.075 + 0.17 * sky + 0.33 * key + low * 0.82),
      color.getZ(i) * (0.09 + 0.2 * sky + 0.28 * key + low * 0.48)
    );
  }
}

/** Vertex colours in the haze of this town. `clear` moves the haze away for things high up. */
export function marblePaint(clear = 1) {
  const [near, far] = FAR_HAZE;
  return new THREE.ShaderMaterial({
    vertexColors: true,
    side: THREE.DoubleSide,
    uniforms: hazeUniforms(HAZE, [near * clear, far * clear]),
    vertexShader: `
      varying vec3 vTone;
      varying float vDepth;
      void main() {
        vTone = color;
        vec4 at = vec4(position, 1.0);
        #ifdef USE_INSTANCING
          at = instanceMatrix * at;
        #endif
        vec4 view = modelViewMatrix * at;
        vDepth = -view.z;
        gl_Position = projectionMatrix * view;
      }`,
    fragmentShader: `
      uniform vec3 haze;
      uniform vec2 hazeRange;
      varying vec3 vTone;
      varying float vDepth;
      void main() {
        gl_FragColor = vec4(mix(vTone, haze, smoothstep(hazeRange.x, hazeRange.y, vDepth)), 1.0);
      }`,
  });
}
