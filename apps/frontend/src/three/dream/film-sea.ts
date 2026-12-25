import * as THREE from 'three';
import { glsl } from '../city-look';
import { RIVER, RIVER_HALF_WIDTH } from '../night-river';

import { dollPaint, SUNDOWN, SUNSET } from './film-dusk';
import { BACKDROP, COAST, offshore } from './film-map';

export const SEA_LEVEL = 0.15;

const NOISE = `
  float hash(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
  }
  const vec2 SUNDOWN = vec2(${SUNDOWN.join(', ')});
  vec3 eveningAt(float side, float height) {
    vec3 low = mix(${glsl(SUNSET.rose)}, ${glsl(SUNSET.gold)}, side * side);
    vec3 middle = mix(${glsl(SUNSET.violet)} * 1.3, ${glsl(SUNSET.peach)}, side);
    vec3 colour = mix(low, middle, smoothstep(0.0, 9.0, height));
    colour = mix(colour, mix(${glsl(SUNSET.violet)}, ${glsl(SUNSET.rose)}, side * 0.8), smoothstep(8.0, 20.0, height));
    return mix(colour, ${glsl(SUNSET.violet)}, smoothstep(18.0, 38.0, height));
  }`;

const bearing = ({ x, z }: THREE.Vector3) => {
  const angle = Math.atan2(z, x);
  return angle > 0 ? angle - Math.PI * 2 : angle;
};
const EAST = bearing(COAST.getPointAt(0));
const SOUTH = bearing(COAST.getPointAt(1));

function water(steps: number): THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial> {
  const [positions, shores, index]: [number[], number[], number[]] = [[], [], []];
  const near = [-0.5, 0.5, 2.5, 7];
  const far = [0.12, 0.3, 0.6, 1];
  const ring = near.length + far.length;
  const at = new THREE.Vector3();
  for (let i = 0; i <= steps; i++) {
    const share = i / steps;
    const angle = bearing(COAST.getPointAt(share));
    const edge = new THREE.Vector3(Math.cos(angle) * (BACKDROP + 1), 0, Math.sin(angle) * (BACKDROP + 1));
    for (const out of near) {
      const { x, z } = offshore(share, out);
      positions.push(x, SEA_LEVEL, z);
      shores.push(out);
    }
    const last = offshore(share, near[near.length - 1]);
    for (const reach of far) {
      at.copy(last).lerp(edge, reach);
      positions.push(at.x, SEA_LEVEL, at.z);
      shores.push(near[near.length - 1] + last.distanceTo(at));
    }
    if (i === steps) continue;
    for (let k = 0; k < ring - 1; k++) {
      const a = i * ring + k;
      index.push(a, a + 1, a + ring, a + 1, a + ring + 1, a + ring);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('shore', new THREE.Float32BufferAttribute(shores, 1));
  geometry.setIndex(index);
  const material = new THREE.ShaderMaterial({
    transparent: true,
    side: THREE.DoubleSide,
    uniforms: { time: { value: 0 } },
    vertexShader: `
      attribute float shore;
      varying float vShore;
      varying vec3 vAt;
      void main() {
        vShore = shore;
        vAt = position;
        gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      uniform float time;
      varying float vShore;
      varying vec3 vAt;
      ${NOISE}
      void main() {
        vec3 ray = vAt - cameraPosition;
        float reach = length(ray);
        ray /= reach;
        vec2 ahead = ray.xz / max(length(ray.xz), 0.001);
        float side = dot(ahead, SUNDOWN) * 0.5 + 0.5;
        float calm = smoothstep(20.0, 110.0, reach);
        float swell = noise(vAt.xz * vec2(0.7, 1.1) + vec2(time * 0.25, -time * 0.18));
        float chop = mix(noise(vAt.xz * vec2(2.6, 3.4) + vec2(-time * 0.5, time * 0.35)), 0.5, calm);
        float ripple = swell * 0.55 + chop * 0.45;
        vec3 deep = mix(vec3(0.03, 0.3, 0.38), vec3(0.05, 0.13, 0.3), smoothstep(4.0, 34.0, vShore));
        vec3 colour = mix(vec3(0.16, 0.66, 0.62), deep, smoothstep(0.4, 6.0, vShore)) * (0.75 + 0.5 * ripple);
        float graze = pow(clamp(1.0 + ray.y, 0.0, 1.0), 4.0);
        colour = mix(colour, eveningAt(side, 2.0 + 10.0 * ripple), clamp(graze * (0.7 + 0.7 * ripple), 0.0, 0.92));
        float off = ahead.x * SUNDOWN.y - ahead.y * SUNDOWN.x;
        float path = exp(-off * off * 34.0) * step(0.5, side);
        float glint = smoothstep(0.5, 0.86, ripple + 0.12 * path);
        colour += vec3(1.0, 0.6, 0.28) * path * (0.12 + 1.5 * glint) * smoothstep(0.02, 0.4, graze);
        float wave = vShore - 0.62 - 0.3 * sin(time * 0.7 + noise(vAt.xz * 0.5) * 6.0);
        float foam = (1.0 - smoothstep(0.0, 0.2, abs(wave))) * (0.45 + 0.55 * chop);
        colour = mix(colour, vec3(0.95, 0.86, 0.84), foam * 0.8 * (1.0 - calm));
        colour = mix(colour, eveningAt(side, 0.0), smoothstep(60.0, 175.0, reach) * 0.75);
        gl_FragColor = vec4(colour, smoothstep(-0.5, 0.5, vShore));
      }`,
  });
  const sea = new THREE.Mesh(geometry, material);
  sea.name = 'sea';
  sea.renderOrder = 1;
  return sea;
}

function evening(): THREE.Mesh {
  const [positions, shares, index]: [number[], number[], number[]] = [[], [], []];
  const [steps, top] = [64, 52];
  for (let i = 0; i <= steps; i++) {
    const angle = THREE.MathUtils.lerp(EAST, SOUTH, i / steps);
    const [x, z] = [Math.cos(angle) * BACKDROP, Math.sin(angle) * BACKDROP];
    positions.push(x, 0, z, x, top, z);
    shares.push(i / steps, i / steps);
    if (i < steps) index.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('share', new THREE.Float32BufferAttribute(shares, 1));
  geometry.setIndex(index);
  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    vertexShader: `
      attribute float share;
      varying float vShare;
      varying vec3 vAt;
      void main() {
        vShare = share;
        vAt = position;
        gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      varying float vShare;
      varying vec3 vAt;
      ${NOISE}
      void main() {
        vec2 ahead = normalize(vAt.xz);
        float side = dot(ahead, SUNDOWN) * 0.5 + 0.5;
        float along = (ahead.x * SUNDOWN.y - ahead.y * SUNDOWN.x) * ${BACKDROP.toFixed(1)};
        float height = vAt.y;
        vec3 colour = eveningAt(side, height);
        vec2 from = vec2(along, height - 6.5) / 15.0;
        float away = length(from);
        float facing = step(0.5, side);
        colour += vec3(1.0, 0.46, 0.2) * exp(-away * 1.5) * 0.55 * facing;
        vec3 disc = mix(vec3(1.5, 0.2, 0.26), vec3(1.7, 0.95, 0.2), smoothstep(0.0, 24.0, height));
        float low = clamp(1.0 - height / 12.0, 0.0, 1.0);
        float slit = abs(fract(height / 2.7) - 0.5);
        float blind = low > 0.0 ? 1.0 - smoothstep(low * 0.3 - 0.03, low * 0.3 + 0.03, slit) : 0.0;
        colour = mix(colour, disc, (1.0 - smoothstep(0.97, 1.0, away)) * facing * (1.0 - blind * 0.85));
        float streak = noise(vec2(along * 0.035 + 7.0, height * 0.42)) * 0.65 + noise(vec2(along * 0.11, height * 1.1)) * 0.35;
        float cloud = smoothstep(0.52, 0.72, streak) * smoothstep(0.5, 3.0, height) * (1.0 - smoothstep(16.0, 34.0, height));
        vec3 lit = mix(vec3(0.62, 0.3, 0.52), vec3(1.0, 0.44, 0.4), smoothstep(0.55, 0.95, side));
        colour = mix(colour, lit, cloud * 0.72);
        float ends = smoothstep(0.0, 0.14, vShare) * (1.0 - smoothstep(0.86, 1.0, vShare));
        gl_FragColor = vec4(colour, ends * (1.0 - smoothstep(26.0, 50.0, height)));
      }`,
  });
  const sky = new THREE.Mesh(geometry, material);
  sky.name = 'evening';
  sky.renderOrder = -1;
  return sky;
}

function beach(steps: number): THREE.Mesh {
  const course = RIVER.getSpacedPoints(500);
  const profile = [
    [-5.5, 0.02],
    [-1.5, 0.03],
    [-0.9, 0.05],
    [-0.1, 0.12],
    [1.1, 0.16],
  ] as const;
  const [positions, colours, index]: [number[], number[], number[]] = [[], [], []];
  const [inland, dry, wet] = [0xa8606f, 0xf6d8b4, 0xc79aa0].map((colour) => new THREE.Color(colour));
  for (let i = 0; i <= steps; i++) {
    const middle = offshore(i / steps, 0);
    profile.forEach(([out, y], k) => {
      const at = offshore(i / steps, out + (k > 1 ? 0 : Math.sin(i * 0.7) * 0.5));
      positions.push(at.x, y, at.z);
      colours.push(...[inland, dry, dry, dry, wet][k].toArray());
    });
    const mouth = course.some((p) => Math.hypot(p.x - middle.x, p.z - middle.z) < RIVER_HALF_WIDTH + 0.3);
    if (i === steps || mouth) continue;
    for (let k = 0; k < profile.length - 1; k++) {
      const a = i * profile.length + k;
      index.push(a, a + 1, a + profile.length, a + 1, a + profile.length + 1, a + profile.length);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute(
    'normal',
    new THREE.Float32BufferAttribute(
      positions.map((_, i) => (i % 3 === 1 ? 1 : 0)),
      3
    )
  );
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
  geometry.setIndex(index);
  const sand = new THREE.Mesh(geometry, dollPaint());
  sand.name = 'beach';
  return sand;
}

export function buildSea(group: THREE.Group, fine: boolean) {
  const sea = water(fine ? 200 : 90);
  group.add(beach(fine ? 420 : 160), sea, evening());
  return (t: number) => {
    sea.material.uniforms.time.value = t;
  };
}
