import * as THREE from 'three';
import { makeRng, pickFloat } from '../rng';
import { DAM, outOfTown, SPUR } from './film-map';
import { marblePaint } from './film-marble';
import { HAZE } from './film-paint';

const KEY = new THREE.Vector3(-0.5, 0.62, -0.32).normalize();
const FILL = new THREE.Vector3(0.62, 0.5, 0.6).normalize();
const ROCK = new THREE.Color(0.12, 0.2, 0.2);
const WOOD = new THREE.Color(0.05, 0.15, 0.115);
const SNOW = new THREE.Color(0.66, 0.74, 0.72);
const LAST_LIGHT = new THREE.Color(1.15, 0.98, 0.72);

/** Peaks of different heights with straight sides between them, once round the horizon. */
function ridge(seed: number) {
  const rng = makeRng(seed);
  const layers = [11, 27, 61].map((count, i) => ({
    count,
    share: [0.5, 0.32, 0.18][i],
    peaks: Array.from({ length: count }, () => pickFloat(rng, i ? 0 : 0.2, 1)),
  }));
  return (turn: number) =>
    layers.reduce((sum, { count, share, peaks }) => {
      const along = (((turn / (Math.PI * 2)) % 1) + 1) * count;
      const [i, t] = [Math.floor(along), along % 1];
      return sum + share * THREE.MathUtils.lerp(peaks[i % count], peaks[(i + 1) % count], t);
    }, 0);
}

/** Foothills, a steep face, a summit and the far side of it. */
const PROFILE = (out: number) =>
  out < 0.62 ? (out / 0.62) ** 1.5 : 1 - 0.45 * THREE.MathUtils.smoothstep(out, 0.62, 1);

/** The hill in the north-east that the ring line goes through. */
function spur(fine: boolean, face: (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3) => void) {
  const rng = makeRng(0x5b);
  const [around, rows] = [fine ? 26 : 16, fine ? 6 : 4];
  const spots = Array.from({ length: around * rows }, (_, n) => {
    const [i, k] = [n % around, Math.floor(n / around)];
    const [turn, out] = [((i + pickFloat(rng, -0.3, 0.3)) / around) * Math.PI * 2, 1 - k / rows];
    const tall = k ? 11 * (1 - out * out) * pickFloat(rng, 0.75, 1.2) : -0.3;
    return new THREE.Vector3(
      SPUR.x + Math.cos(turn) * out * SPUR.radius,
      tall,
      SPUR.z + Math.sin(turn) * out * SPUR.radius
    );
  });
  const summit = new THREE.Vector3(SPUR.x + 0.6, 13, SPUR.z - 0.4);
  for (let k = 0; k < rows; k++) {
    for (let i = 0; i < around; i++) {
      const [a, b] = [spots[k * around + i], spots[k * around + ((i + 1) % around)]];
      if (k === rows - 1) {
        face(a, b, summit);
        continue;
      }
      const [c, d] = [spots[(k + 1) * around + i], spots[(k + 1) * around + ((i + 1) % around)]];
      face(a, b, d);
      face(a, d, c);
    }
  }
}

/** The river leaves through a gap in the east and comes in through a gorge behind the dam. */
function valley(x: number, z: number) {
  const east = x > 0 ? 1 - THREE.MathUtils.smoothstep(Math.abs(z + 5), 7, 24) : 0;
  const west = x < 0 ? 1 - THREE.MathUtils.smoothstep(Math.abs(z - 42), 5, 13) : 0;
  return 1 - Math.max(east, west * THREE.MathUtils.smoothstep(-x, 60, 84));
}

/** The mountains round the town, and a paler, higher range behind them. */
export function buildPeaks(group: THREE.Group, fine: boolean) {
  const rng = makeRng(0x9ea);
  const [positions, colours]: [number[], number[]] = [[], []];
  const [side, other, normal, tone, haze] = [
    new THREE.Vector3(),
    new THREE.Vector3(),
    new THREE.Vector3(),
    new THREE.Color(),
    new THREE.Color(HAZE),
  ];
  const face = (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, tall: number, mist: number) => {
    normal.crossVectors(side.copy(b).sub(a), other.copy(c).sub(a)).normalize();
    if (normal.y < 0) normal.negate();
    const middle = (a.y + b.y + c.y) / 3;
    const white = THREE.MathUtils.smoothstep(middle / tall + normal.y * 0.35, 0.78, 0.92);
    const wood = 1 - THREE.MathUtils.smoothstep(middle / tall, 0.1, 0.3);
    const light = 0.34 + 0.42 * Math.max(0, normal.dot(FILL));
    const glow = 0.8 * Math.max(0, normal.dot(KEY));
    for (const { x, y, z } of [a, b, c]) {
      tone.copy(ROCK).lerp(WOOD, wood).lerp(SNOW, white);
      tone.setRGB(
        tone.r * (light * 0.86 + glow * LAST_LIGHT.r),
        tone.g * (light + glow * LAST_LIGHT.g),
        tone.b * (light * 1.08 + glow * LAST_LIGHT.b)
      );
      tone.lerp(haze, Math.max(mist, 0.45 * (1 - THREE.MathUtils.smoothstep(y, 0, tall * 0.3))));
      positions.push(x, y, z);
      colours.push(tone.r, tone.g, tone.b);
    }
  };
  for (const { from, to, tall, mist, seed, wild } of [
    { from: 1.02, to: 1.74, tall: 27, mist: 0.04, seed: 0x31, wild: 0.3 },
    { from: 1.6, to: 2.3, tall: 47, mist: 0.55, seed: 0x72, wild: 0.18 },
  ]) {
    const crest = ridge(seed);
    const [around, rows] = [fine ? 220 : 120, fine ? 9 : 6];
    const spots: THREE.Vector3[] = [];
    for (let k = 0; k <= rows; k++) {
      for (let i = 0; i < around; i++) {
        const inner = k > 0 && k < rows;
        const turn = ((i + (inner ? pickFloat(rng, -0.4, 0.4) : 0)) / around) * Math.PI * 2;
        const [dx, dz] = [Math.cos(turn), Math.sin(turn)];
        const reach = (from + (k / rows) * (to - from)) / outOfTown(dx, dz);
        const [x, z] = [dx * reach, dz * reach];
        const height = PROFILE(k / rows) * crest(turn) ** 1.35 * (inner ? pickFloat(rng, 1 - wild, 1 + wild) : 1);
        spots.push(new THREE.Vector3(x, k ? tall * 1.35 * height * valley(x, z) : -0.4, z));
      }
    }
    for (let k = 0; k < rows; k++) {
      for (let i = 0; i < around; i++) {
        const [a, b] = [spots[k * around + i], spots[k * around + ((i + 1) % around)]];
        const [c, d] = [spots[(k + 1) * around + i], spots[(k + 1) * around + ((i + 1) % around)]];
        face(a, b, d, tall, mist);
        face(a, d, c, tall, mist);
      }
    }
  }
  spur(fine, (a, b, c) => face(a, b, c, 27, 0.04));
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
  const peaks = new THREE.Mesh(geometry, marblePaint(1.7));
  peaks.name = 'peaks';
  group.add(peaks);
}

const SPILLWAYS = 5;
export const DAM_TALL = 7.4;
/** The wall bends towards the mountains, which is what holds the lake back. */
export const damAt = (share: number, out = 0) => {
  const bend = (share - 0.5) * 1.5;
  const radius = 11 + out;
  return { x: DAM.x + 7.5 - Math.cos(bend) * radius, z: DAM.z + Math.sin(bend) * radius, turn: Math.PI / 2 + bend };
};

/** White water through the sluices, with a cloud of spray where it lands. */
export function buildFalls(group: THREE.Group) {
  const geometry = new THREE.PlaneGeometry(1.25, 1, 1, 8).translate(0, 0.5, 0);
  const { position } = geometry.attributes;
  for (let i = 0; i < position.count; i++) position.setZ(i, 0.95 * (1 - position.getY(i)) ** 2);
  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: { time: { value: 0 } },
    vertexShader: `
      varying vec2 vUv;
      varying float vSeed;
      void main() {
        vUv = uv;
        vSeed = instanceMatrix[3].z;
        gl_Position = projectionMatrix * viewMatrix * modelMatrix * instanceMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      uniform float time;
      varying vec2 vUv;
      varying float vSeed;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
      float noise(vec2 p) {
        vec2 i = floor(p), f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
      }
      void main() {
        float drop = 1.0 - vUv.y;
        float strands = noise(vec2(vUv.x * 13.0 + vSeed, vUv.y * 3.0 + time * 2.6));
        float foam = noise(vec2(vUv.x * 29.0 - vSeed, vUv.y * 8.0 + time * 4.1));
        float edge = smoothstep(0.0, 0.12, vUv.x) * smoothstep(0.0, 0.12, 1.0 - vUv.x);
        vec3 water = mix(vec3(0.2, 0.55, 0.6), vec3(0.8, 0.93, 0.93), strands * 0.6 + foam * 0.4 * drop);
        gl_FragColor = vec4(water, edge * (0.55 + 0.45 * strands) * (1.0 - 0.35 * smoothstep(0.85, 1.0, drop)));
      }`,
  });
  const falls = new THREE.InstancedMesh(geometry, material, SPILLWAYS);
  falls.name = 'falls';
  falls.frustumCulled = false;
  const pose = new THREE.Object3D();
  for (let i = 0; i < SPILLWAYS; i++) {
    const { x, z, turn } = damAt(0.5 + (i - (SPILLWAYS - 1) / 2) * 0.115, -0.75);
    pose.position.set(x, 0.05, z);
    pose.rotation.set(0, turn, 0);
    pose.scale.set(1, DAM_TALL * 0.72, 1);
    pose.updateMatrix();
    falls.setMatrixAt(i, pose.matrix);
  }
  group.add(falls);
  return (t: number) => {
    material.uniforms.time.value = t;
  };
}
