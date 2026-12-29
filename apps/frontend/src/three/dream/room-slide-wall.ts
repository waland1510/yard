import * as THREE from 'three';
import { MOUTH } from './room-slide-plan';

/** Must be a multiple of every period of the wall, because the ride jumps back by it. */
export const REPEAT = 40;
const ROOMY = 1.15;
const WIDENS = 5;
const WINDOWS = { first: 15, long: 9, gap: 20 };
const SHUTTER = 0.012;

export const reachAt = (s: number) => {
  const t = THREE.MathUtils.clamp(s / WIDENS, 0, 1);
  return THREE.MathUtils.lerp(MOUTH.radius, ROOMY, t * t * (3 - 2 * t));
};

export const DAY = [1.55, 1.3, 1.38] as const;

const f = (value: number) => value.toFixed(4);

const LOOK = /* glsl */ `
  uniform float rush;
  uniform float time;
  uniform float eyeAt;
  uniform float dawn;
  uniform float endAt;

  const float PI = 3.14159265;
  const vec3 HOT = vec3(0.86, 0.02, 0.22);
  const vec3 ROSE = vec3(0.86, 0.13, 0.37);
  const vec3 PETAL = vec3(0.96, 0.52, 0.68);
  const vec3 GOLD = vec3(1.0, 0.52, 0.13);
  const vec3 HAZE = vec3(1.0, 0.5, 0.68);

  float hash(vec2 p) {
    vec3 q = fract(p.xyx * 0.1031);
    q += dot(q, q.yzx + 33.33);
    return fract((q.x + q.y) * q.z);
  }
  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 t = fract(p);
    t = t * t * (3.0 - 2.0 * t);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), t.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + 1.0), t.x), t.y);
  }
  /** The share of a stretch of blur metres around at that is covered by bars of that width. */
  float covered(float at, float gap, float wide, float blur) {
    float a = (at - 0.5 * blur) / gap + 0.5;
    float b = (at + 0.5 * blur) / gap + 0.5;
    float w = wide / gap;
    float from = floor(a) * w + clamp(fract(a) - 0.5 + 0.5 * w, 0.0, w);
    float to = floor(b) * w + clamp(fract(b) - 0.5 + 0.5 * w, 0.0, w);
    return (to - from) * gap / blur;
  }
  float heartEdge(vec2 p) {
    p.x = abs(p.x);
    if (p.x + p.y > 1.0) return length(p - vec2(0.25, 0.75)) - 0.35355;
    vec2 q = p - vec2(0.0, 1.0);
    vec2 r = p - 0.5 * max(p.x + p.y, 0.0);
    return sqrt(min(dot(q, q), dot(r, r))) * sign(p.x - p.y);
  }

  vec3 outside(vec3 dir) {
    float up = dir.y;
    vec3 colour = mix(vec3(1.0, 0.36, 0.2), vec3(0.9, 0.17, 0.38), smoothstep(-0.04, 0.16, up));
    colour = mix(colour, vec3(0.17, 0.12, 0.6), smoothstep(0.1, 0.62, up));
    vec2 sun = vec2(atan(dir.x, -dir.z) - 0.25, asin(clamp(up, -1.0, 1.0)) - 0.17) * 3.6;
    colour += vec3(1.0, 0.45, 0.22) * exp(-dot(sun, sun) * 0.45) * 0.8;
    colour = mix(colour, vec3(1.9, 1.35, 0.95), smoothstep(0.03, -0.03, heartEdge(sun + vec2(0.0, 0.5))));
  #ifdef FINE
    vec2 sky = vec2(atan(dir.x, -dir.z), up) * 22.0;
    float star = hash(floor(sky) + 4.0);
    vec2 off = fract(sky) - 0.5;
    colour += step(0.84, star) * smoothstep(0.3, 0.6, up) * exp(-dot(off, off) * 110.0) * (1.3 + sin(time * 3.0 + star * 90.0));
  #endif
    float round = atan(dir.x, -dir.z);
    float drift = time * 0.012;
    float tops = 0.05 + 0.1 * noise(vec2(round * 5.0 + drift, 2.0)) + 0.05 * noise(vec2(round * 13.0 - drift, 7.0));
  #ifdef FINE
    tops += 0.022 * noise(vec2(round * 31.0, 13.0));
  #endif
    float heap = smoothstep(0.012, -0.012, up - tops);
    vec3 floss = mix(vec3(0.5, 0.13, 0.5), vec3(1.0, 0.42, 0.48), smoothstep(-0.02, 0.1, up - tops + 0.09));
    if (up < 0.0) {
      vec2 at = dir.xz * (0.8 / max(-up, 0.02)) + vec2(time * 0.04, -time * 0.22);
      float puff = noise(at) * 0.6 + noise(at * 2.3 + 5.0) * 0.4;
      vec3 sea = mix(vec3(0.3, 0.07, 0.42), vec3(0.94, 0.4, 0.5), smoothstep(0.25, 0.75, puff));
      floss = mix(floss, sea, smoothstep(0.02, 0.3, -up));
    }
    colour = mix(colour, floss + vec3(0.35, 0.16, 0.02) * exp(-sun.x * sun.x * 0.25), heap);
    return colour;
  }

  // turn is 0 at the top of the slide, along is metres down it, and dir is the way one looks.
  vec3 slideWall(float turn, float along, float reach, vec3 dir, float grain) {
    float blur = max(max(rush, grain), 0.001);
    float smear = max(fwidth(turn), 0.004);
    if (smear > 1.0) smear = 0.03;

    float band = fract(turn / PI + along / 10.0) * 4.0;
    float petal = covered(band - 1.5, 2.0, 1.0, max(smear * 1.27 + blur * 0.4, 0.004));
    vec3 hue = mix(abs(band - 2.5) < 1.0 ? ROSE : HOT, PETAL, petal);
    hue = mix(hue, GOLD, covered(band, 1.0, 0.045, max(smear * 1.27 + blur * 0.4, 0.004)));

    float from = mod(along - ${f(WINDOWS.first)}, ${f(WINDOWS.gap)});
    float window = smoothstep(0.0, blur + 0.02, from) * (1.0 - smoothstep(${f(WINDOWS.long)}, ${f(WINDOWS.long)} + blur + 0.02, from));
    window *= step(${f(WINDOWS.first)} - 0.5, along);
    float edge = along < ${f(WINDOWS.first)}
      ? ${f(WINDOWS.first)} - along
      : min(min(from, abs(from - ${f(WINDOWS.long)})), ${f(WINDOWS.gap)} - from);
    float shine = exp(-edge * edge * 0.05);
    float open = window * (1.0 - smoothstep(1.98 - smear, 1.98 + smear, abs(turn)));

    float ring = covered(along + 2.5, 5.0, 0.13, blur);
    float cuff = covered(along + 2.5, 5.0, 0.34, blur);
    float near = along + 2.5 - floor((along + 2.5) / 5.0 + 0.5) * 5.0;
    float bright = 0.52 + 1.1 * exp(-near * near * 1.1) + 0.7 * shine;
    vec3 colour = hue * bright * vec3(1.0, 0.92, 0.96);

    float crest = (abs(turn) - 0.72) * 6.0;
    float flank = (abs(turn) - 1.72) * 9.0;
    colour += (exp(-crest * crest) * 0.2 + exp(-flank * flank) * 0.12) * bright * vec3(1.0, 0.94, 0.98);

    float bed = PI - abs(turn);
    float wet = 1.0 - smoothstep(0.42 - smear, 0.42 + smear, bed);
    float flow = noise(vec2(turn * 26.0, along * 0.8 - time * 2.4)) * noise(vec2(turn * 11.0, along * 2.1 - time * 4.0));
    vec3 water = mix(vec3(0.16, 0.6, 0.78), vec3(0.9, 0.98, 1.05), smoothstep(0.12, 0.5, flow)) * (0.55 + 0.45 * bright);
    colour = mix(colour, water, wet * 0.85);
    float kerb = exp(-pow((bed - 0.46) * 26.0, 2.0));
    colour = mix(colour, GOLD * (0.5 + bright), kerb * 0.8);

    if (open > 0.0) {
      vec3 view = outside(dir);
      float hoop = covered(from - 1.5, 1.5, 0.045, blur);
      float rib = 1.0 - smoothstep(0.018, 0.018 + smear, abs(abs(turn) - 0.95) * reach);
      float glare = exp(-crest * crest * 0.5) * 0.12 + exp(-flank * flank) * 0.1;
      view += glare * vec3(1.0, 0.93, 0.98);
      view = mix(view, HOT * (0.4 + 0.6 * bright), max(hoop, rib * 0.9));
      colour = mix(colour, view, open);
    }
    float frame = covered(edge, 1000.0, 0.3, blur);
    colour = mix(colour, vec3(1.1, 0.86, 0.92), frame * (1.0 - wet));
    colour = mix(colour, HOT * 0.55, max(0.0, cuff - ring) * (1.0 - open) * 0.75);
    vec3 neon = mix(vec3(2.3, 0.75, 1.5), vec3(0.55, 2.1, 1.8), step(0.5, fract((along + 2.5) / 10.0 + 0.25)));
    colour = mix(colour, neon, ring * (1.0 - wet * 0.6));

    float bulbs = exp(-pow((abs(turn) - 1.2) * reach / 0.03, 2.0)) * covered(along, 0.5, 0.05, blur);
    colour += bulbs * vec3(2.4, 1.7, 1.2) * (1.0 - open);

    float far = along - eyeAt;
    colour = mix(colour, HAZE, smoothstep(9.0, 40.0, abs(far)) * 0.94 * (1.0 - 0.8 * open));
    vec3 day = vec3(${DAY.map(f).join(', ')});
    colour = mix(colour, day, max(smoothstep(endAt - 16.0, endAt, along), dawn));
    return colour;
  }`;

const VERTEX = /* glsl */ `
  attribute vec2 place;
  varying vec2 vPlace;
  varying vec3 vAt;
  varying vec3 vEye;
  void main() {
    vPlace = place;
    vAt = position;
    vEye = (inverse(modelMatrix) * vec4(cameraPosition, 1.0)).xyz;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }`;

const FRAGMENT = /* glsl */ `
  uniform float picture;
  varying vec2 vPlace;
  varying vec3 vAt;
  varying vec3 vEye;
  ${LOOK}

  float reachAt(float s) {
    return mix(${f(MOUTH.radius)}, ${f(ROOMY)}, smoothstep(0.0, ${f(WIDENS)}, s));
  }

  void main() {
    vec3 dir = normalize(vAt - vEye);
    if (picture < 0.5) {
      vec3 wall = slideWall(vPlace.x, vPlace.y, reachAt(vPlace.y), dir, fwidth(vPlace.y) * 1.2);
      gl_FragColor = vec4(wall, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      return;
    }
    // Seen from in front of its mouth: where this look would meet the wall of a straight slide.
    float across = max(dot(dir.xy, dir.xy), 1e-6);
    float along = dot(vAt.xy, dir.xy);
    float t = 0.0;
    for (int i = 0; i < 7; i++) {
      float r = reachAt(-dir.z * t);
      t = (-along + sqrt(max(along * along - across * (dot(vAt.xy, vAt.xy) - r * r), 0.0))) / across;
    }
    vec3 at = vAt + dir * t;
    float s = -at.z;
    vec3 colour = slideWall(atan(at.x, at.y), s, reachAt(s), dir, max(fwidth(s) * 1.2, 0.01));
    colour = mix(colour, vec3(0.62, 0.05, 0.24), 0.55 * smoothstep(0.38, 0.5, length(vAt.xy)));
    gl_FragColor = vec4(colour, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;

export interface SlideWall {
  material: THREE.ShaderMaterial;
  pass: (s: number, pace: number) => void;
  tick: (seconds: number) => void;
  end: (s: number) => void;
  dawn: (level: number) => void;
}

const FAR_AWAY = 1e4;

export function slideWall(fine: boolean, picture: boolean): SlideWall {
  const uniforms = {
    rush: { value: 0 },
    time: { value: 0 },
    eyeAt: { value: 0 },
    dawn: { value: 0 },
    endAt: { value: FAR_AWAY },
    picture: { value: picture ? 1 : 0 },
  };
  const material = new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms,
    defines: fine ? { FINE: '' } : {},
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
  });
  return {
    material,
    pass(s, pace) {
      uniforms.eyeAt.value = s;
      uniforms.rush.value = Math.abs(pace) * SHUTTER;
    },
    tick(seconds) {
      uniforms.time.value = seconds % 1000;
    },
    end(s) {
      uniforms.endAt.value = s;
    },
    dawn(level) {
      uniforms.dawn.value = level;
    },
  };
}

export function slideMouth(fine: boolean): THREE.Mesh {
  const disc = new THREE.CircleGeometry(MOUTH.radius + 0.02, fine ? 40 : 20);
  const { count } = disc.attributes.position;
  disc.setAttribute('place', new THREE.Float32BufferAttribute(new Float32Array(count * 2), 2));
  const { material, tick } = slideWall(fine, true);
  const mouth = new THREE.Mesh(disc, material);
  mouth.position.set(0, MOUTH.y, MOUTH.z + 0.004);
  mouth.onBeforeRender = () => tick(performance.now() / 1000);
  mouth.name = 'mouth';
  return mouth;
}
