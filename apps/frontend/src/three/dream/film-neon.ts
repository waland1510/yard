import * as THREE from 'three';
import type { AerialPlan } from '../aerial-plan';
import { paintTexture } from '../canvas-textures';
import { hazeUniforms } from '../night-scale';
import { makeRng, pickFloat, pickFrom } from '../rng';
import { CLEAR_AIR, HAZE } from './film-dusk';

type Pen = (ctx: CanvasRenderingContext2D) => void;

/** Neon tubes round the middle of a square that runs from -50 to 50, y down. */
const SIGNS: readonly (readonly [colour: string, draw: Pen])[] = [
  [
    '#ff5fae',
    (ctx) => {
      ctx.moveTo(0, 34);
      ctx.bezierCurveTo(-12, 20, -36, 8, -36, -12);
      ctx.bezierCurveTo(-36, -36, -8, -36, 0, -16);
      ctx.bezierCurveTo(8, -36, 36, -36, 36, -12);
      ctx.bezierCurveTo(36, 8, 12, 20, 0, 34);
    },
  ],
  [
    '#ffe06a',
    (ctx) => {
      for (let i = 0; i <= 10; i++) {
        const [r, a] = [i % 2 ? 15 : 36, (i * Math.PI) / 5 - Math.PI / 2];
        ctx[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r);
      }
    },
  ],
  [
    '#5cf2ff',
    (ctx) => {
      ctx.moveTo(-32, -28);
      ctx.lineTo(32, -28);
      ctx.lineTo(0, 6);
      ctx.closePath();
      ctx.moveTo(0, 6);
      ctx.lineTo(0, 34);
      ctx.moveTo(-18, 34);
      ctx.lineTo(18, 34);
      ctx.moveTo(8, -12);
      ctx.lineTo(28, -40);
    },
  ],
  [
    '#7dffc0',
    (ctx) => {
      ctx.moveTo(4, 36);
      ctx.quadraticCurveTo(10, 4, 0, -14);
      for (const [x, y] of [
        [-34, -8],
        [-24, -32],
        [6, -40],
        [34, -26],
        [32, -2],
      ]) {
        ctx.moveTo(0, -14);
        ctx.quadraticCurveTo(x * 0.6, y - 8, x, y);
      }
    },
  ],
  [
    '#c79bff',
    (ctx) => {
      ctx.moveTo(-38, 26);
      ctx.quadraticCurveTo(-34, 10, -16, 12);
      ctx.quadraticCurveTo(10, 8, 26, -30);
      ctx.quadraticCurveTo(42, -26, 34, 0);
      ctx.lineTo(34, 30);
      ctx.moveTo(34, 0);
      ctx.quadraticCurveTo(18, 6, 8, 26);
      ctx.lineTo(-38, 26);
    },
  ],
  [
    '#ff9a5c',
    (ctx) => {
      ctx.moveTo(-22, 12);
      ctx.arc(0, 12, 22, Math.PI, Math.PI * 2);
      ctx.moveTo(-42, 12);
      ctx.lineTo(42, 12);
      ctx.moveTo(-28, 26);
      ctx.lineTo(28, 26);
      for (const a of [-2.7, -2.1, -1.57, -1.04, -0.44]) {
        ctx.moveTo(Math.cos(a) * 30, 12 + Math.sin(a) * 30);
        ctx.lineTo(Math.cos(a) * 42, 12 + Math.sin(a) * 42);
      }
    },
  ],
  [
    '#ff7a7a',
    (ctx) => {
      ctx.moveTo(-40, 0);
      ctx.quadraticCurveTo(-18, -26, 0, -12);
      ctx.quadraticCurveTo(18, -26, 40, 0);
      ctx.quadraticCurveTo(0, 44, -40, 0);
      ctx.quadraticCurveTo(0, 8, 40, 0);
    },
  ],
  [
    '#fff2c8',
    (ctx) => {
      ctx.moveTo(-30, 26);
      ctx.lineTo(-34, -16);
      ctx.lineTo(-14, 6);
      ctx.lineTo(0, -28);
      ctx.lineTo(14, 6);
      ctx.lineTo(34, -16);
      ctx.lineTo(30, 26);
      ctx.closePath();
    },
  ],
];
const TILE = 128;

function signTexture() {
  return paintTexture(TILE * 4, TILE * 2, (ctx) => {
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    SIGNS.forEach(([colour, draw], i) => {
      ctx.save();
      ctx.translate(((i % 4) + 0.5) * TILE, (Math.floor(i / 4) + 0.5) * TILE);
      ctx.shadowColor = colour;
      for (const [width, blur, ink] of [
        [8, 14, colour],
        [7, 0, colour],
        [2.5, 0, '#fff4ee'],
      ] as const) {
        ctx.beginPath();
        draw(ctx);
        ctx.lineWidth = width;
        ctx.shadowBlur = blur;
        ctx.strokeStyle = ink;
        ctx.stroke();
      }
      ctx.restore();
    });
  });
}

export interface Hoarding {
  x: number;
  y: number;
  z: number;
  turn: number;
  size: number;
}

/** Pictures in neon on the roofs. Each has its own bad contact. */
function pictures(places: readonly Hoarding[], map: THREE.Texture) {
  const rng = makeRng(0x4e0);
  const geometry = new THREE.PlaneGeometry(1, 1);
  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: { time: { value: 0 }, map: { value: map }, ...hazeUniforms(HAZE) },
    vertexShader: `
      uniform float time;
      attribute vec2 kind;
      varying vec2 vUv;
      varying float vLight;
      varying float vDepth;
      void main() {
        vUv = (uv + vec2(mod(kind.x, 4.0), 1.0 - floor(kind.x / 4.0))) / vec2(4.0, 2.0);
        float beat = fract(time * 0.23 + kind.y);
        float flicker = step(0.5, fract(beat * 40.0));
        vLight = beat < 0.05 ? 0.25 + 0.75 * flicker : 1.0;
        vec4 view = viewMatrix * modelMatrix * instanceMatrix * vec4(position, 1.0);
        vDepth = -view.z;
        gl_Position = projectionMatrix * view;
      }`,
    fragmentShader: `
      uniform sampler2D map;
      uniform vec2 hazeRange;
      varying vec2 vUv;
      varying float vLight;
      varying float vDepth;
      void main() {
        vec4 ink = texture2D(map, vUv);
        gl_FragColor = vec4(ink.rgb * ink.a * 1.15 * vLight * (1.0 - smoothstep(hazeRange.x, hazeRange.y, vDepth)), 1.0);
      }`,
  });
  const signs = new THREE.InstancedMesh(geometry, material, places.length);
  signs.name = 'neon-signs';
  signs.frustumCulled = false;
  const pose = new THREE.Object3D();
  const kinds = new Float32Array(places.length * 2);
  places.forEach(({ x, y, z, turn, size }, i) => {
    pose.position.set(x, y + size * 0.42, z);
    pose.rotation.set(0, turn, 0);
    pose.scale.setScalar(size);
    pose.updateMatrix();
    signs.setMatrixAt(i, pose.matrix);
    kinds.set([Math.floor(rng() * SIGNS.length), rng()], i * 2);
  });
  material.uniforms.hazeRange.value.multiplyScalar(CLEAR_AIR);
  geometry.setAttribute('kind', new THREE.InstancedBufferAttribute(kinds, 2));
  return { signs, material };
}

const TUBES = [
  [0.25, 1.7, 1.9],
  [1.9, 1.35, 0.5],
  [1.05, 0.6, 1.95],
  [1.95, 0.85, 0.42],
  [1.9, 1.75, 1.5],
] as const;

/** A neon line along the front of the boulevards. */
function cornices({ frontages }: AerialPlan) {
  const rng = makeRng(0xc02);
  const lit = frontages.filter(() => rng() < 0.62);
  const geometry = new THREE.PlaneGeometry(1, 0.04);
  const material = new THREE.ShaderMaterial({
    uniforms: hazeUniforms(HAZE),
    vertexShader: `
      attribute vec3 tube;
      varying vec3 vTone;
      varying float vDepth;
      void main() {
        vTone = tube;
        vec4 view = viewMatrix * modelMatrix * instanceMatrix * vec4(position, 1.0);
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
  const lines = new THREE.InstancedMesh(geometry, material, lit.length);
  lines.name = 'neon-lines';
  lines.frustumCulled = false;
  const [pose, tubes] = [new THREE.Object3D(), new Float32Array(lit.length * 3)];
  lit.forEach(({ x, z, turn, wide, deep, tall }, i) => {
    const out = deep / 2 + 0.014;
    pose.position.set(x + Math.sin(turn) * out, tall * 0.8, z + Math.cos(turn) * out);
    pose.rotation.set(0, turn, 0);
    pose.scale.set(wide * 0.97, 1, 1);
    pose.updateMatrix();
    lines.setMatrixAt(i, pose.matrix);
    tubes.set(pickFrom(rng, TUBES), i * 3);
  });
  material.uniforms.hazeRange.value.multiplyScalar(CLEAR_AIR);
  geometry.setAttribute('tube', new THREE.InstancedBufferAttribute(tubes, 3));
  return lines;
}

export function buildNeon(
  group: THREE.Group,
  plan: AerialPlan | null,
  roofs: readonly Hoarding[],
  keep: <T extends THREE.Texture>(texture: T) => T
) {
  const rng = makeRng(0xb1b);
  const places = plan
    ? plan.frontages
        .filter(({ wide }) => wide > 0.9 && rng() < 0.085)
        .map(({ x, z, turn, tall }) => ({ x, y: tall * 1.12, z, turn, size: pickFloat(rng, 1.15, 1.7) }))
    : roofs;
  const { signs, material } = pictures(places, keep(signTexture()));
  group.add(signs);
  if (plan) group.add(cornices(plan));
  return (t: number) => {
    material.uniforms.time.value = t;
  };
}
