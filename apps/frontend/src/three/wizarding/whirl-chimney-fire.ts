import * as THREE from 'three';
import { makeRng, pickFloat } from '../rng';
import { GREEN_FIRE } from './green-fire';
import { EMBERS } from './whirl-chimney-night';
import { copies } from './whirl-shapes';
import { KIT, PLACE, prop, type Skin, type Uniforms } from './whirl-shell';

const VERTEX = /* glsl */ `
  varying vec3 vWay;
  void main() {
    vWay = position;
    gl_Position = projectionMatrix * vec4(mat3(modelViewMatrix) * position * 100.0, 1.0);
  }`;

const FRAGMENT = /* glsl */ `${KIT}${GREEN_FIRE}${EMBERS}
  uniform float fire;
  uniform float cover;
  uniform float foot;
  uniform float turned;
  uniform float soot;
  varying vec3 vWay;

  float noise3(vec3 p) {
    vec3 i = floor(p);
    vec3 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    vec2 low = i.xy + i.z * 37.0;
    vec2 high = low + 37.0;
    vec4 a = vec4(hash(low), hash(low + vec2(1.0, 0.0)), hash(low + vec2(0.0, 1.0)), hash(low + 1.0));
    vec4 b = vec4(hash(high), hash(high + vec2(1.0, 0.0)), hash(high + vec2(0.0, 1.0)), hash(high + 1.0));
    vec4 c = mix(a, b, f.z);
    vec2 d = mix(c.xz, c.yw, f.x);
    return mix(d.x, d.y, f.y);
  }

  const mat3 ASKEW = mat3(0.36, 0.48, -0.8, -0.8, 0.6, 0.0, 0.48, 0.64, 0.6);

  float puffs(vec3 dir) {
    vec3 at = ASKEW * dir * (2.4 + 1.1 * soot) + vec3(3.0, 11.0 - time * 0.22, 7.0);
    float sum = 0.0;
    float share = 0.58;
    for (int i = 0; i < 4; i++) {
      sum += share * abs(2.0 * noise3(at) - 1.0);
      at = ASKEW * at * 2.13 + 5.3;
      share *= 0.46;
    }
    return sum;
  }

  vec4 sooty(vec3 dir) {
    float here = puffs(dir);
    float lit = clamp((here - puffs(normalize(dir + vec3(-0.07, 0.1, 0.05)))) * 2.6 + 0.35, 0.0, 1.0);
    float thick = smoothstep(0.0, 0.2, here + 0.22 - 0.95 * (1.0 - soot));
    vec3 colour = mix(vec3(0.026, 0.017, 0.027), vec3(0.125, 0.09, 0.108), lit) * (0.55 + 0.9 * here);
    colour += embery(0.25) * 0.3 * smoothstep(0.35, -0.95, dir.y) * (0.4 + here) * min(soot, 1.0);
    return vec4(colour, thick);
  }

  float leaves(float round, float height, float many, float seed) {
    float deepest = -1.0;
    for (int i = 0; i < 2; i++) {
      float shift = float(i);
      float lane = round * many + 0.5 * shift + 0.35 * sin(height * 1.9 - time * 6.0 + seed) * smoothstep(foot, foot + 3.0, height);
      float which = wrapped(floor(lane), many) + 57.0 * shift;
      float luck = hash(vec2(which, seed));
      float age = fract(luck * 7.0 + time * (1.15 + 0.7 * hash(vec2(seed, which))));
      float life = smoothstep(0.0, 0.3, age) * (1.0 - smoothstep(0.62, 1.0, age));
      float tall = mix(1.05, 2.55, hash(vec2(which + 3.0, seed))) * (0.45 + 0.75 * fire) * (0.35 + 0.65 * life);
      float along = (height - foot + 0.45) / tall;
      float within = fract(lane);
      float torn = noise(vec2(within * 4.0 + which * 7.0, height * 2.6 - time * 9.0));
      torn += 0.5 * noise(vec2(within * 9.0 + which * 13.0, height * 6.0 - time * 13.0));
      float wide = 0.8 * pow(clamp(1.0 - along, 0.0, 1.0), 0.8) * (1.0 - 0.62 * torn * smoothstep(0.1, 0.9, along));
      wide = min(wide, 0.5) * (0.25 + 0.75 * life) * smoothstep(luck, luck + 0.3, fire * 1.6);
      deepest = max(deepest, wide - abs(within - 0.5));
    }
    return deepest;
  }

  float tips(float round, float height, float slow) {
    float row = round * 31.0 + 0.4 * sin(height * 2.3 - time * 7.0 + 3.0 * slow) * smoothstep(foot, foot + 2.0, height);
    float luck = hash(vec2(wrapped(floor(row), 31.0), 3.0));
    float tip = 1.0 - abs(2.0 * fract(row) - 1.0);
    return tip * tip * (0.55 + 0.45 * sin(time * (6.0 + 5.0 * luck) + luck * 40.0));
  }

  void lay(inout vec4 there, float body, float lick, float dim, float warmed, float shown) {
    float heat = clamp(body * 2.7 + 0.42 * (lick - 0.5) * smoothstep(0.0, 0.16, body), 0.0, 1.0);
    vec3 own = greenFire(heat * 0.72, clamp(heat * 0.7 + 0.3 * lick, 0.0, 1.0)).rgb;
    vec3 warm = embery(clamp(0.98 - heat * 1.25 + 0.36 * (lick - 0.5), 0.0, 1.0)) * mix(0.4, 1.25, heat);
    warm += vec3(0.85, 0.62, 0.3) * smoothstep(0.62, 1.0, heat + 0.2 * (lick - 0.5));
    float thick = smoothstep(0.0, 0.055, body) * mix(0.84, 0.97, heat) * shown;
    float whole = thick + there.a * (1.0 - thick);
    vec3 colour = mix(own, warm, warmed) * dim;
    there = vec4((colour * thick + there.rgb * there.a * (1.0 - thick)) / max(whole, 1e-3), whole);
  }

  vec4 flames(vec3 dir) {
    float across = length(dir.xz);
    float round = atan(dir.x, dir.z) / TAU + 0.5;
    float height = clamp(dir.y / max(across, 0.1), -6.0, 6.0);
    float pole = smoothstep(1.1, 2.4, abs(height));
    vec2 level2 = dir.xz / max(abs(dir.y), 0.3);
    float lick = noiseRound(vec2(round * 41.0, height * 2.6 - time * 5.0), 41.0);
    float slow = noiseRound(vec2(round * 11.0, height * 0.9 - time * 2.6), 11.0);
    slow = mix(slow, noise(level2 * 2.6 + vec2(time * 1.1, -time * 0.8)), pole);
    lick = mix(lick, noise(level2 * 7.0 + 3.0 * slow - vec2(time * 1.7, time * 2.3)), pole);
    lick = mix(lick, noiseRound(vec2(round * 130.0 + 1.6 * slow, height * 3.4 - time * 8.0), 130.0), 0.45 * (1.0 - pole));
    float warmed = max(smoothstep(-0.2, 0.2, turned * 3.2 - 0.4 - (min(height, 2.4) - foot) * 0.6 + 0.6 * (slow - 0.5)), smoothstep(0.86, 1.0, turned));
    vec3 glow = mix(vec3(0.004, 0.13, 0.04), embery(0.45 + 0.5 * slow) * 0.16, warmed);
    vec4 there = vec4(glow * (0.5 + slow + 0.5 * lick), cover);
    float bed = 0.36 * (fire - 0.42 - (height - foot) * 0.8 + 0.6 * (slow - 0.5));
    bed += 0.36 * (1.3 * tips(round, height, slow) + 0.5 * (lick - 0.5)) * (1.0 - pole);
    bed = min(bed, 0.03 + 0.42 * slow * lick + 0.05 * sin(height * 9.0 + time * 12.0) * (1.0 - pole));
    bed -= 0.36 * smoothstep(1.3, 2.7, -foot);
    float beside = 1.0 - pole;
    lay(there, max(leaves(round, height, 25.0, 9.0) * 0.8 * beside, bed), lick, mix(0.9, 0.55, beside), warmed, 1.0);
    lay(there, leaves(round, height, 15.0, 5.0) * 0.95, lick, 0.8, warmed, beside);
    lay(there, leaves(round, height, 9.0, 1.0), lick, 1.0, warmed, beside);
    there.a *= smoothstep(0.0, 0.06, max(fire, cover));
    return there;
  }

  void main() {
    vec3 dir = normalize(vWay);
    vec4 there = soot > 0.0 ? sooty(dir) : flames(dir);
    if (there.a < 0.004) discard;
    gl_FragColor = there;
  }`;

export const fireSkin = (uniforms: Uniforms): Skin => ({
  material: new THREE.ShaderMaterial({
    uniforms,
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    side: THREE.BackSide,
    transparent: true,
    depthFunc: THREE.AlwaysDepth,
    depthWrite: false,
  }),
  corners: { position: 3 },
});

export function createFire(skin: Skin): THREE.Mesh {
  const ball = new THREE.SphereGeometry(1, 16, 10);
  const shape = new THREE.BufferGeometry();
  shape.setAttribute('position', ball.getAttribute('position'));
  shape.setIndex(ball.getIndex());
  return prop(shape, skin, 6);
}

const SPARK_VERTEX = /* glsl */ `${PLACE}
  uniform vec2 shaft;
  uniform vec2 heading;
  uniform vec3 left;
  uniform float pace;
  uniform float sparked;
  uniform float burst;
  attribute vec4 spark;
  varying vec2 vAt;
  varying vec2 vKind;
  void main() {
    float luck = fract(spark.w * 37.0);
    float share = fract(spark.w + sparked * spark.z);
    vec3 near = vec3(cos(spark.x) * spark.y, (share - 0.5) * 9.0, sin(spark.x) * spark.y);
    near.xz += 0.16 * vec2(sin(sparked * 5.0 + spark.w * 60.0), cos(sparked * 4.3 + spark.w * 80.0));
    float flung = step(0.0001, burst);
    vec3 over = left.xzy * vec3(1.0, 0.0, 1.0) - eyeAt + near * vec3(1.0 + burst * 1.6, 1.0, 1.0 + burst * 1.6);
    over.y += burst * (5.0 + 8.0 * luck) - 3.4 * burst * burst;
    vec3 seen = mat3(modelViewMatrix) * mix(headed(near, shaft), headed(over, heading), flung);
    vec2 up = normalize((mat3(modelViewMatrix) * vec3(0.0, 1.0, 0.0)).xy + vec2(0.0001, 0.0));
    float size = mix(0.007, 0.02, luck * luck) * (1.0 + 1.6 * flung);
    float tall = 1.0 + (1.0 - flung) * abs(pace) * 0.36;
    seen.xy += vec2(up.y, -up.x) * position.x * size + up * position.y * size * tall;
    vAt = position.xy;
    vKind = vec2(luck, mix(smoothstep(0.0, 1.2, min(share, 1.0 - share) * 9.0), smoothstep(2.6 + luck, 0.6, burst), flung));
    gl_Position = projectionMatrix * vec4(seen, 1.0);
  }`;

const SPARK_FRAGMENT = /* glsl */ `${KIT}${EMBERS}
  uniform float turned;
  uniform float sparks;
  varying vec2 vAt;
  varying vec2 vKind;
  void main() {
    float far = length(vAt);
    float there = smoothstep(1.0, 0.25, far) * vKind.y * sparks;
    if (there < 0.004) discard;
    float beat = 0.75 + 0.25 * sin(time * (9.0 + 14.0 * vKind.x) + vKind.x * 50.0);
    vec3 warm = embery(vKind.x * 0.72) * 1.6 + vec3(1.2, 0.8, 0.4) * smoothstep(0.6, 0.0, far);
    gl_FragColor = vec4(mix(vec3(0.3, 1.4, 0.45), warm, turned) * beat, there);
  }`;

export const sparkSkin = (uniforms: Uniforms): Skin => ({
  material: new THREE.ShaderMaterial({
    uniforms,
    vertexShader: SPARK_VERTEX,
    fragmentShader: SPARK_FRAGMENT,
    transparent: true,
    depthWrite: false,
  }),
  corners: { position: 3 },
  copies: { spark: 4 },
});

export function createSparks(skin: Skin, fine: boolean): THREE.Mesh {
  const rng = makeRng(0x59a2);
  const plane = new THREE.PlaneGeometry(2, 2);
  const shape = new THREE.BufferGeometry();
  shape.setAttribute('position', plane.getAttribute('position'));
  shape.setIndex(plane.getIndex());
  const many = fine ? 260 : 110;
  return prop(
    copies(shape, { spark: 4 }, many, (i) => ({
      spark: [i * 2.4, 0.55 + 1.05 * Math.sqrt(rng()), pickFloat(rng, -0.14, 0.34), rng()],
    })),
    skin,
    4
  );
}
