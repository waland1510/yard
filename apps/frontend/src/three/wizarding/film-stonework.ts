import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { BOX, GABLE, Masonry, POLE } from '../aerial-sights';
import { hazeUniforms } from '../night-scale';
import { pickFloat } from '../rng';

export type Triple = readonly [number, number, number];
type Rng = () => number;

const HAT_PROFILE: readonly (readonly [number, number])[] = [
  [1, 0],
  [0.66, 0.2],
  [0.4, 0.46],
  [0.19, 0.74],
  [0.001, 1],
];

export const SHAFT = new THREE.CylinderGeometry(1, 1, 1, 10, 1, true).translate(0, 0.5, 0);
export const RING = new THREE.CylinderGeometry(1, 0.8, 1, 10).translate(0, 0.5, 0);
export const HAT = new THREE.LatheGeometry(
  HAT_PROFILE.map(([x, y]) => new THREE.Vector2(x, y)),
  10
);

export const STONE = 0x9c8f88;
export const PALE = 0xb6a898;
export const SLATE = 0x4a4458;
export const COPPER = 0x4f7f7c;
export const BRICK = 0x8a5148;
export const TIMBER = 0x4a3438;
export const DAUB = 0xb69c8c;
export const GILT = 0xd8a04c;
export const CANDLE = 0xffa049;
export const GLOW = 1.35;

interface Tower {
  at: Triple;
  girth: number;
  tall: number;
  hat: number;
  roof?: number;
  wall?: number;
  /** Chance that a window has somebody up late behind it. */
  awake?: number;
}

export class Stonework extends Masonry {
  constructor(private readonly rng: Rng) {
    super();
  }

  private scale = 1;

  /** `scale` makes everything put down until the next stand that much larger than life. */
  override stand(at: { x: number; z: number; turn: number; scale?: number }) {
    super.stand(at);
    this.scale = at.scale ?? 1;
  }

  override put(shape: THREE.BufferGeometry, colour: number, at: Triple, size: Triple, tilt?: Triple, batch = this.lit) {
    const k = this.scale;
    super.put(shape, colour, [at[0] * k, at[1] * k, at[2] * k], [size[0] * k, size[1] * k, size[2] * k], tilt, batch);
  }

  tower({ at: [x, y, z], girth, tall, hat, roof = SLATE, wall = STONE, awake = 0.5 }: Tower) {
    this.put(SHAFT, wall, [x, y, z], [girth, tall, girth]);
    this.put(RING, PALE, [x, y + tall - girth * 0.3, z], [girth * 1.2, girth * 0.42, girth * 1.2]);
    this.put(HAT, roof, [x, y + tall + girth * 0.1, z], [girth * 1.38, hat, girth * 1.38]);
    this.put(POLE, GILT, [x, y + tall + hat, z], [0.018, girth * 0.5, 0.018]);
    const pane = Math.max(0.055, girth * 0.17);
    const storeys = Math.floor(tall / (pane * 5.4));
    for (let storey = 1; storey < storeys; storey++) {
      for (let i = 0; i < 6; i++) {
        if (this.rng() > awake) continue;
        const turn = ((i + (storey % 2) * 0.5) / 6) * Math.PI * 2;
        const up = y + (storey / storeys) * tall;
        this.lamp([x + Math.sin(turn) * girth, up, z + Math.cos(turn) * girth], [pane, pane * 2.1, 0.03], turn);
      }
    }
  }

  lamp(at: Triple, size: Triple, turn = 0, colour = CANDLE) {
    this.put(BOX, colour, at, size, [0, turn, 0], this.bright);
  }

  wall(
    [ax, az]: readonly [number, number],
    [bx, bz]: readonly [number, number],
    y: number,
    tall: number,
    thick = 0.24
  ) {
    const [dx, dz] = [bx - ax, bz - az];
    const long = Math.hypot(dx, dz);
    const turn = Math.atan2(-dz, dx);
    this.put(BOX, STONE, [(ax + bx) / 2, y, (az + bz) / 2], [long, tall, thick], [0, turn, 0]);
    const teeth = Math.floor(long / 0.3);
    for (let i = 0; i < teeth; i++) {
      const t = (i + 0.5) / teeth;
      this.put(BOX, PALE, [ax + dx * t, y + tall, az + dz * t], [0.15, 0.14, thick], [0, turn, 0]);
    }
  }

  /** `at` is the middle of its floor and it runs along x. */
  hall([x, y, z]: Triple, [long, tall, deep]: Triple, roof: number, { wall = STONE, slates = SLATE, turn = 0 } = {}) {
    this.put(BOX, wall, [x, y, z], [long, tall, deep], [0, turn, 0]);
    this.put(GABLE, slates, [x, y + tall, z], [long * 1.02, roof / 0.866, deep * 1.14], [0, turn, 0]);
  }

  chimney([x, y, z]: Triple, tall: number, wide = 0.09) {
    const lean = pickFloat(this.rng, -0.12, 0.12);
    this.put(BOX, 0x7a5058, [x, y, z], [wide, tall, wide], [lean * 0.6, 0, lean]);
    this.put(BOX, 0x9a6c6c, [x - Math.sin(lean) * tall, y + tall, z], [wide * 1.4, wide * 0.5, wide * 1.4]);
  }

  finish(moon: THREE.Vector3, lantern = 0.42) {
    const [lit, bright] = [this.lit, this.bright].map((batch) => (batch.empty ? null : batch.geometry()));
    if (lit) moonlit(lit, moon, lantern);
    const glows = bright?.attributes.color;
    if (glows) for (let i = 0; i < glows.array.length; i++) glows.array[i] *= GLOW;
    const parts = [lit, bright].filter((part) => part !== null);
    const whole = mergeGeometries(parts);
    for (const part of parts) part.dispose();
    whole.deleteAttribute('uv');
    whole.deleteAttribute('normal');
    return whole;
  }
}

/** Moonlight from above and a little lantern light from the ground, both painted into the vertices. */
export function moonlit(geometry: THREE.BufferGeometry, moon: THREE.Vector3, lantern: number) {
  const { position, normal, color } = geometry.attributes;
  for (let i = 0; i < position.count; i++) {
    const [nx, ny, nz] = [normal.getX(i), normal.getY(i), normal.getZ(i)];
    const sky = ny * 0.5 + 0.5;
    const ray = Math.max(0, nx * moon.x + ny * moon.y + nz * moon.z);
    const low = lantern * Math.exp(-position.getY(i) * 1.3) * (1 - Math.max(0, ny));
    color.setXYZ(
      i,
      color.getX(i) * (0.07 + 0.13 * sky + 0.44 * ray + low),
      color.getY(i) * (0.066 + 0.125 * sky + 0.44 * ray + low * 0.5),
      color.getZ(i) * (0.088 + 0.165 * sky + 0.52 * ray + low * 0.24)
    );
  }
  return geometry;
}

/** The mist takes landmarks later than houses, so that they can be told from far off. */
/** Tall things stay visible long after the houses round them are gone. */
export const FAR_HAZE: readonly [number, number] = [38, 190];

export function stoneMaterial(haze: number, range = FAR_HAZE) {
  return new THREE.ShaderMaterial({
    vertexColors: true,
    uniforms: { ...hazeUniforms(haze), tallRange: { value: new THREE.Vector2(...range) } },
    vertexShader: `
      varying vec3 vColour;
      varying float vDepth;
      varying float vTall;
      void main() {
        vColour = color;
        vec4 at = vec4(position, 1.0);
        #ifdef USE_INSTANCING
          at = instanceMatrix * at;
        #endif
        vTall = smoothstep(0.05, 0.8, at.y);
        vec4 view = modelViewMatrix * at;
        vDepth = -view.z;
        gl_Position = projectionMatrix * view;
      }`,
    fragmentShader: `
      uniform vec3 haze;
      uniform vec2 hazeRange;
      uniform vec2 tallRange;
      varying vec3 vColour;
      varying float vDepth;
      varying float vTall;
      void main() {
        vec2 range = mix(hazeRange, tallRange, vTall);
        gl_FragColor = vec4(mix(vColour, haze, smoothstep(range.x, range.y, vDepth)), 1.0);
      }`,
  });
}
