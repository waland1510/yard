import * as THREE from 'three';
import { KIT, PLACE, type Skin, type Uniforms } from './whirl-shell';
import { CUT_CORNERS, THREAD } from './whirl-strides-cut';
import { THEATRE, TONED } from './whirl-strides-light';

export const STAGE = { stage: 3 };

const VERTEX = /* glsl */ `${PLACE}
  uniform float time;
  uniform float wire;
  uniform vec2 heading;
  attribute vec4 dye;
  attribute vec2 size;
  attribute vec4 move;
  attribute float how;
  attribute vec3 stage;
  varying vec3 vSpot;
  varying vec3 vFacing;
  varying vec2 vAt;
  varying vec4 vDye;
  varying vec2 vSize;

  void main() {
    vec3 p = position;
    vec3 n = normal;
    if (size.y == ${THREAD.toFixed(1)}) {
      vec2 off = p.xz - vec2(size.x, move.z);
      float far = length(vec3(size.x * stage.y, p.y, move.z + stage.x) - eyeAt);
      p.xz += off * max(0.0, far * wire / max(abs(off.x), 0.001) - 1.0);
    }
    float t = time * move.w;
    float own = dye.w * 6.2831853 + stage.z * 5.0;
    float turn = how > 2.5 && how < 3.5 ? move.w * 0.05 * sin(time * 1.3 + own) : how > 0.5 && how < 1.5 ? t : 0.0;
    if (turn != 0.0) {
      vec2 off = p.xy - move.xy;
      vec2 c = vec2(cos(turn), sin(turn));
      p.xy = move.xy + vec2(off.x * c.x - off.y * c.y, off.x * c.y + off.y * c.x);
      n.xy = vec2(n.x * c.x - n.y * c.y, n.x * c.y + n.y * c.x);
    }
    if (how > 1.5 && how < 2.5) p.xy += vec2(0.8 * sin(t + own), 0.09 * sin(1.7 * t + own));
    if (how > 3.5 && how < 4.5) p.xy += size.y * vec2(cos(t + size.x), sin(t + size.x));
    if (how > 4.5 && stage.y < 0.0) p.x = 2.0 * move.x - p.x;
    p.x *= stage.y;
    n.x *= stage.y;
    p.z += stage.x;
    vSpot = p;
    vFacing = n;
    vAt = uv;
    vDye = vec4(dye.xyz, fract(dye.w + stage.z * 0.371));
    vSize = size;
    gl_Position = placed(p, heading);
  }`;

const FRAGMENT = /* glsl */ `${KIT}${THEATRE}${TONED}
  uniform vec3 eyeAt;
  varying vec3 vSpot;
  varying vec3 vFacing;
  varying vec2 vAt;
  varying vec4 vDye;
  varying vec2 vSize;

  float box(vec2 at, vec2 half2, float soft) {
    vec2 off = abs(at) - half2;
    return smoothstep(soft, -soft, max(off.x, off.y));
  }

  vec4 house(vec3 base, float soft) {
    float eaves = vSize.y;
    vec2 at = vAt;
    vec3 colour = base * (0.86 + 0.14 * smoothstep(0.0, eaves, at.y));
    float glows = 0.0;
    if (at.y > eaves) {
      vec2 tile = vec2(at.x / 0.3, (at.y - eaves) / 0.24);
      tile.x += 0.5 * mod(floor(tile.y), 2.0);
      float scale = length(vec2(fract(tile.x) - 0.5, fract(tile.y) - 0.95) * vec2(1.0, 0.9));
      colour = base * mix(0.52, 0.74, smoothstep(0.42, 0.5, scale + soft)) * (0.9 + 0.2 * hash(floor(tile) + vDye.w));
      float attic = length(at - vec2(0.0, eaves + 0.42));
      glows = smoothstep(0.17 + soft, 0.17 - soft, attic) * smoothstep(0.012, 0.012 + soft, min(abs(at.x), abs(at.y - eaves - 0.42)));
    } else {
      float many = max(1.0, floor((vSize.x - 0.25) / 0.72));
      float pitch = (vSize.x - 0.25) / many;
      vec2 cell = vec2((at.x + 0.5 * (vSize.x - 0.25)) / pitch, (at.y - 0.95) / 0.95);
      vec2 which = floor(cell);
      vec2 in2 = (fract(cell) - vec2(0.5, 0.42)) * vec2(pitch, 0.95);
      float there = step(0.0, cell.x) * step(cell.x, many) * step(0.0, cell.y) * step(at.y + 0.5, eaves);
      float pane = box(in2, vec2(0.19, 0.27), soft);
      float arch = smoothstep(0.24 + soft, 0.24 - soft, length(in2 - vec2(0.0, 0.06)) - 0.06);
      float bars = smoothstep(0.012, 0.012 + soft, min(abs(in2.x), abs(in2.y - 0.05)));
      float awake = step(0.3, hash(which + vDye.w * 91.0));
      glows = there * min(pane, arch) * bars * (0.08 + awake * (0.75 + 0.35 * hash(which + vDye.w * 37.0)));
      float door = box(at - vec2(0.0, 0.34), vec2(0.21, 0.36), soft);
      colour = mix(colour, base * 0.42, door);
      glows = max(glows, 0.7 * smoothstep(0.1 + soft, 0.1 - soft, length(at - vec2(0.0, 0.62))) * door);
      colour *= 1.0 - 0.45 * smoothstep(0.3, 0.0, eaves - at.y);
    }
    return vec4(colour, glows);
  }

  void main() {
    vec3 dir = vSpot - eyeAt;
    float far = length(dir);
    dir /= far;
    vec3 n = normalize(vFacing);
    n = faceforward(n, dir, n);
    float soft = clamp(fwidth(vAt.x) + fwidth(vAt.y), 0.004, 0.4);
    vec3 base = toned(vDye.x);
    float glows = 0.0;
    float through = 0.42;
    int print = int(vDye.y + 0.5);
    float edge = vDye.z;
    if (print == 0 || edge > 0.5) base *= 0.92 + 0.16 * vDye.w;
    else if (print == 1) {
      vec4 there = house(base * (0.8 + 0.4 * vDye.w), soft);
      base = there.rgb;
      glows = there.a;
    } else if (print == 2) {
      vec2 tile = vAt / vec2(0.36, 0.3);
      tile.x += 0.5 * mod(floor(tile.y), 2.0);
      float scale = length(vec2(fract(tile.x) - 0.5, fract(tile.y) - 0.98));
      base *= mix(0.55, 1.0, smoothstep(0.5, 0.42, scale)) * (0.75 + 0.5 * hash(floor(tile) + 3.0));
    } else if (print == 3) {
      vec2 at = vAt * 3.1 + vDye.w * 20.0;
      vec2 in2 = fract(at) - 0.5;
      float leaf = length(in2 * vec2(1.0, 0.6)) + 0.12 * hash(floor(at));
      base *= mix(1.16, 0.84, smoothstep(0.24, 0.3, leaf)) * (0.85 + 0.3 * vDye.w);
    } else if (print == 4) {
      vec2 plot = vec2(vAt.x * 0.11 + 0.05 * sin(vAt.y * 0.3), vAt.y * 0.14 + 0.09 * sin(vAt.x * 0.23));
      vec2 which = floor(plot + vec2(0.37 * floor(plot.y), 0.0));
      float luck = hash(which + 11.0);
      float turned = luck * 3.1416;
      float row = sin(dot(vAt, vec2(cos(turned), sin(turned))) * 5.5);
      base = mix(vec3(0.075, 0.17, 0.09), luck > 0.66 ? vec3(0.4, 0.27, 0.07) : luck > 0.33 ? vec3(0.17, 0.3, 0.1) : vec3(0.06, 0.22, 0.16), 0.8);
      base *= 0.84 + 0.22 * smoothstep(-0.4, 0.4, row);
      vec2 rim = abs(fract(plot + vec2(0.37 * floor(plot.y), 0.0)) - 0.5);
      base *= 1.0 - 0.5 * smoothstep(0.46, 0.485, max(rim.x, rim.y));
    } else if (print == 5) {
      base *= 0.8 + 0.3 * noise(vAt * 0.6);
      glows = 0.1 + 0.16 * noise(vAt * 0.35 + 7.0);
    } else if (print == 6) {
      float crest = sin(vAt.x * 1.1 + 2.0 * sin(vAt.y * 0.7 + time * 0.5) + time * 0.7 + vAt.y * 2.2);
      base *= 0.8 + 0.5 * smoothstep(0.55, 0.75, crest);
      glows = 0.1 + 0.05 * crest;
    } else if (print == 7) {
      base = mix(base, toned(7.0), step(0.5, fract((vAt.x / max(vSize.x - 0.16 * vAt.y, 0.3)) * 3.5 + 0.25)));
    } else if (print == 8) {
      glows = 1.0;
    } else if (print == 9) {
      vec2 block = vAt / vec2(0.9, 0.42);
      block.x += 0.5 * mod(floor(block.y), 2.0);
      vec2 rim = (0.5 - abs(fract(block) - 0.5)) * vec2(0.9, 0.42);
      base *= mix(0.6, 1.0, smoothstep(0.02, 0.05, min(rim.x, rim.y))) * (0.82 + 0.36 * hash(floor(block)));
    } else {
      float r = length(vAt);
      float turned = atan(vAt.x, vAt.y) / TAU;
      float marks = smoothstep(0.02, 0.0, abs(fract(turned * 12.0 + 0.5) - 0.5) - 0.06) * step(0.62, r) * step(r, 0.8);
      float hands = max(box(vAt - vec2(0.0, 0.24), vec2(0.035, 0.28), soft), box(vAt - vec2(0.17, 0.0), vec2(0.2, 0.04), soft));
      base = mix(vec3(1.0, 0.86, 0.6), vec3(0.06, 0.04, 0.09), max(marks, hands));
      glows = 0.75 * (1.0 - max(marks, hands));
    }
    base *= fibre(vAt);

    float facing = dot(n, MOON);
    vec3 light = vec3(0.17, 0.2, 0.42) * (0.75 + 0.25 * n.y);
    light += vec3(1.25, 0.82, 0.5) * max(facing, 0.0) + vec3(0.8, 0.38, 0.2) * max(-facing, 0.0) * through;
    light += vec3(0.24, 0.2, 0.3) * max(n.y, 0.0);
    vec3 colour = base * light;
    if (edge > 0.5) colour = mix(colour, (base * 0.4 + 0.42) * (light * 0.75 + vec3(0.16, 0.13, 0.12)), 0.75);
    else colour += glows * (print == 6 ? vec3(0.03, 0.34, 0.62) : print == 8 ? base * 1.35 : vec3(1.3, 0.66, 0.17));
    float veil = max(1.0 - exp(-far * far / 2300.0), smoothstep(42.0, 56.0, far));
    gl_FragColor = vec4(mix(colour, airy(dir), veil), 1.0);
  }`;

export const paperSkin = (uniforms: Uniforms): Skin => ({
  material: new THREE.ShaderMaterial({
    uniforms,
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    side: THREE.DoubleSide,
    transparent: true,
    blending: THREE.NoBlending,
  }),
  corners: CUT_CORNERS,
  copies: STAGE,
});
