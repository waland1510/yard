import * as THREE from 'three';
import { JOURNEY_TIMING } from '../core/journey-timing';
import type { Place, TunnelStyle } from './tunnel';
import { CHUTE_LENGTH, CHUTE_SLOPE, rideChute, slid } from './tunnel-chute';

const RADIUS = 2.1;
const SHUTTER = 0.014;

const HEAD = /* glsl */ `
  uniform vec3 wall;
  uniform vec3 stripe;
  uniform vec3 light;
  uniform float eyeZ;
  uniform float rush;
  uniform float time;
  varying vec3 vAt;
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
  float sum(float x, float wide) { return floor(x) * wide + clamp(fract(x) - 0.5 + 0.5 * wide, 0.0, wide); }
  float ring(float z, float gap, float wide, float blur) {
    float from = (z - 0.5 * blur) / gap + 0.5, to = (z + 0.5 * blur) / gap + 0.5;
    return (sum(to, wide / gap) - sum(from, wide / gap)) * gap / blur;
  }`;

const SLIDE = /* glsl */ `
  float swirl = sin(turn * 2.0 - z * 0.36);
  float soft = 0.06 + min(fwidth(turn), fwidth(mod(turn, 6.2832))) * 3.0 + blur * 0.3;
  vec3 hue = mix(wall * 1.6 + 0.02, stripe * 0.8, smoothstep(-soft, soft, swirl));
  float opening = z - floor(z / 9.0 + 0.5) * 9.0;
  float daylight = exp(-opening * opening * 0.16);
  vec3 lit = vec3(0.2, 0.17, 0.2) + vec3(1.0, 0.95, 0.97) * daylight * (0.45 + 1.15 * (1.0 - high));
  vec3 colour = hue * lit;
  float seam = ring(z, 2.25, 0.07, blur), lip = ring(z - 0.07, 2.25, 0.06, blur);
  colour *= 1.0 - seam * 0.5;
  colour += (lip * 0.14 + 0.02) * lit;
  float crest = (turn - 1.57 + 0.5 * sin(z * 0.23)) * 5.0, flank = (abs(turn + 0.5) - 1.25) * 9.0;
  float gleam = exp(-crest * crest) * 0.24 + exp(-flank * flank) * 0.12;
  colour += gleam * lit * vec3(1.0, 0.94, 0.97);
  float wet = 1.0 - smoothstep(0.05, 0.17, high);
  float run = noise(vec2(turn * 30.0, z * 0.7 + time * 3.0)) * noise(vec2(turn * 13.0, z * 1.9 + time * 5.0));
  colour = mix(colour, colour * 0.75 + lit * vec3(0.5, 0.66, 0.72) * smoothstep(0.12, 0.62, run) * 0.4, wet);
  float hatch = (1.0 - smoothstep(1.2, 1.35, abs(opening))) * (1.0 - smoothstep(0.42, 0.5, abs(turn - 1.5708)));
  float rim = (1.0 - smoothstep(1.35, 1.5, abs(opening))) * (1.0 - smoothstep(0.5, 0.58, abs(turn - 1.5708))) - hatch;
  colour = mix(colour, vec3(0.62, 0.8, 1.0) * 1.35, hatch);
  colour += rim * vec3(0.3, 0.22, 0.26);`;

const FLUE = /* glsl */ `
  vec2 course = vec2(turn * ${RADIUS.toFixed(1)} / 0.23, z / 0.085);
  course.x += 0.5 * mod(floor(course.y), 2.0);
  float still = 1.0 - smoothstep(0.03, 0.2, blur);
  vec2 bond = abs(fract(course) - 0.5);
  float joint = max(smoothstep(0.44, 0.48, bond.x), smoothstep(0.36, 0.44, bond.y)) * still;
  float soot = noise(vec2(turn * 3.0, z * 0.5)) * 0.6 + noise(vec2(turn * 9.0, z * 1.7)) * 0.4;
  vec3 brick = mix(vec3(0.17, 0.1, 0.075), vec3(0.05, 0.045, 0.045), soot) * (0.75 + 0.5 * hash(floor(course)) * still);
  brick = mix(brick, vec3(0.03), joint * 0.6);
  float bend = turn + z * 0.13;
  vec2 up = vec2(cos(bend), sin(bend)) * 1.7;
  float tongue = noise(up + vec2(z * 0.22 - time * 2.2, 4.0)) * 0.55 + noise(up * 2.3 + vec2(z * 0.6 - time * 3.4, 9.0)) * 0.3 + noise(up * 5.0 + vec2(z * 1.3 - time * 5.0, 2.0)) * 0.15;
  float flame = smoothstep(0.44, 0.78, tongue);
  float grate = z - floor(z / 13.0 + 0.5) * 13.0;
  float side = mod(floor(z / 13.0 + 0.5), 2.0) * 3.1416;
  float mouth = abs(mod(turn - side + 3.1416, 6.2832) - 3.1416);
  float hearth = exp(-grate * grate * 0.12) * exp(-mouth * mouth * 0.9);
  vec3 colour = brick * (stripe * (0.5 + 2.6 * flame) + light * 0.12 + vec3(1.0, 0.55, 0.2) * hearth * 5.0);
  colour += mix(stripe * 0.5, light * 1.25, flame * flame) * flame * 0.85;
  float room = (1.0 - smoothstep(0.52, 0.62, abs(mouth))) * (1.0 - smoothstep(0.86, 1.0, abs(grate)));
  colour = mix(colour, vec3(1.0, 0.56, 0.22) * (0.75 + 0.5 * noise(vec2(z * 2.0, turn * 6.0))), room);
  vec2 spark = vec2(turn * 15.0, z * 0.42 - time * 1.4);
  float ember = step(0.93, hash(floor(spark))) * (1.0 - smoothstep(0.1, 0.5, abs(fract(spark.x) - 0.5) * 2.6)) * (1.0 - smoothstep(0.0, 0.5, abs(fract(spark.y) - 0.5)));
  colour += ember * light * 1.4;`;

export function buildFlume(group: THREE.Group, style: TunnelStyle, steady: boolean): Place {
  const uniforms = {
    wall: { value: new THREE.Color(style.wall) },
    stripe: { value: new THREE.Color(style.stripe) },
    light: { value: new THREE.Color(style.light) },
    eyeZ: { value: 0 },
    rush: { value: 0 },
    time: { value: 0 },
  };
  const tube = new THREE.CylinderGeometry(RADIUS, RADIUS, CHUTE_LENGTH, 72, 1, true).rotateX(Math.PI / 2);
  tube.translate(0, 0, CHUTE_LENGTH / 2 - 2);
  const flume = new THREE.Mesh(
    tube,
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      uniforms,
      vertexShader: `
        varying vec3 vAt;
        void main() {
          vAt = position;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }`,
      fragmentShader: `
        ${HEAD}
        void main() {
          float turn = atan(vAt.y, vAt.x), z = vAt.z, high = 0.5 + 0.5 * vAt.y / ${RADIUS.toFixed(1)};
          float far = max(0.0, z - eyeZ);
          float blur = max(rush, fwidth(z) * 1.2);
          ${style.flue ? FLUE : SLIDE}
          colour = mix(colour, light * 0.9, smoothstep(24.0, 82.0, far) * 0.92);
          gl_FragColor = vec4(colour, 1.0);
        }`,
    })
  );
  const end = new THREE.Mesh(
    new THREE.CircleGeometry(RADIUS, 40).rotateY(Math.PI),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(style.light).multiplyScalar(0.95), fog: false })
  );
  end.position.z = CHUTE_LENGTH - 3;
  const slope = new THREE.Group();
  slope.rotation.x = CHUTE_SLOPE;
  slope.add(flume, end);
  group.add(slope);

  const ride = rideChute(steady);
  const seconds = JOURNEY_TIMING.underground.rideMs / 1000;
  return (t, eye, target, camera) => {
    const metresPerSecond = (slid(Math.min(1, t + 0.01)) - slid(t)) / (0.01 * seconds);
    uniforms.eyeZ.value = slid(t);
    uniforms.rush.value = Math.max(0, metresPerSecond) * SHUTTER;
    uniforms.time.value = steady ? 0 : t * seconds;
    return ride(t, eye, target, camera);
  };
}
