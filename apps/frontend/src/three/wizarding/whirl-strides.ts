import * as THREE from 'three';
import { stillPicture, type Whirl } from './whirl';
import { cloudSkin, createClouds } from './whirl-strides-clouds';
import { arc, bend, gait, LEAVE, landing, STAMP, STRIDE } from './whirl-strides-gait';
import { createLand, LANDINGS, STAGE_LONG } from './whirl-strides-land';
import { THEATRE } from './whirl-strides-light';
import { paperSkin } from './whirl-strides-paper';
import { createSnow, snowSkin } from './whirl-strides-snow';

/** `journey-score` repeats it, in seconds from the arrival. */
export const THUD = 1.1;
const PRINTED = { from: 0.32, to: 0.46 };
const REST = 0.5;

const { clamp, smoothstep } = THREE.MathUtils;
const EYE = 1.7;
const HIGHEST = 14.6;
const BANK = 0.7;
const WITHIN = 0.45;
const CUTTING_MS = 3;
const LANDED = 2;

const CLOTH = /* glsl */ `${THEATRE}
  uniform vec2 heading;
  uniform vec3 eyeAt;
  uniform float scene;
  uniform float up;

  vec3 above(vec3 dir) {
    float wall = 15.0 / max(length(dir.xz), 1e-3);
    float ground = dir.y < 0.0 ? (1.7 + up) / -dir.y : 1e4;
    return normalize(dir * min(wall, ground) + vec3(0.0, up, 0.0));
  }

  float bumps(float round, float many, float seed) {
    float x = round * many;
    float off = fract(x) * 2.0 - 1.0;
    return sqrt(max(0.0, 1.0 - off * off)) * (0.55 + 0.6 * hash(vec2(wrapped(floor(x), many), seed)));
  }

  vec3 skirted(vec3 dir, vec3 colour) {
    float turned = atan(dir.x, -dir.z) / TAU + 0.5;
    float rise = dir.y / max(length(dir.xz), 1e-3);
    float soft = max(fwidth(rise), 0.0008);
    vec3 air = airy(vec3(dir.x, 0.0, dir.z));
    float far = 420.0;
    for (int i = 0; i < 6; i++) {
      float k = float(i);
      float height = eyeAt.y + rise * far;
      float top;
      float lights = 0.0;
      float own = 1.0;
      if (i % 2 == 0) {
        float many = 11.0 + 2.0 * k;
        top = mix(9.0 + 44.0 * noiseRound(vec2(turned * many, k), many), 5.0 + 12.0 * noiseRound(vec2(turned * many * 2.0, k), many * 2.0), smoothstep(0.0, 2.0, k));
        top += 1.6 * noiseRound(vec2(turned * 97.0, k), 97.0);
      } else {
        float many = floor(TAU * far / 5.2);
        float x = turned * many;
        float luck = hash(vec2(wrapped(floor(x), many), k));
        float slope = 1.0 - abs(2.0 * fract(x) - 1.0);
        float eaves = 5.0 + 3.6 * fract(luck * 7.0);
        top = eaves + mix(2.3 * slope, 9.0 * slope * slope, step(0.88, luck));
        vec2 pane = vec2(fract(x) * 5.0, height * 0.46);
        vec2 off = abs(fract(pane) - 0.5) * vec2(1.04, 2.17) - vec2(0.24, 0.42);
        lights = step(1.0, pane.x) * step(pane.x, 4.0) * step(height + 0.7, eaves) * step(2.2, height) * step(0.4, hash(floor(pane) + luck * 57.0));
        lights *= smoothstep(0.5 * soft * far, -0.5 * soft * far, max(off.x, off.y));
        own = 0.82 + 0.4 * fract(luck * 13.0);
      }
      top = (top - eyeAt.y) / far;
      vec3 tone = air * (1.26 - 0.055 * k) * own;
      tone = mix(tone, tone * 1.35 + 0.03, smoothstep(0.005, 0.0015, top - rise)) + lights * 0.07 * k * vec3(1.0, 0.56, 0.17);
      float covers = smoothstep(top + soft, top - soft, rise);
      colour *= 1.0 - 0.22 * smoothstep(top + 0.035, top, rise) * (1.0 - covers);
      colour = mix(colour, tone * fibre(vec2(turned * 40.0, rise * 6.0) + k), covers);
      far *= 0.706;
    }
    return mix(colour, airy(dir), smoothstep(-0.12, -0.24, rise));
  }

  vec3 cloth(vec3 dir) {
    if (dir.y < -0.3) return airy(dir);
    float away = acos(clamp(dot(dir, MOON), -1.0, 1.0));
    vec3 side = normalize(cross(MOON, vec3(0.0, 1.0, 0.0)));
    float round = atan(dot(dir, side), dot(dir, cross(side, MOON))) / TAU + 0.5;
    float soft = max(fwidth(away), 0.001);
    vec3 colour = mix(vec3(1.2, 0.76, 0.34), vec3(0.86, 0.48, 0.19), smoothstep(0.14, 0.36, away));
    float hole = 0.31;
    for (int i = 0; i < 7; i++) {
      float k = float(i);
      float edge = hole - (0.045 + 0.045 * hole) * bumps(round + 0.171 * k, 9.0 + 2.0 * mod(k * 2.0, 5.0), k);
      vec3 tone = i == 0 ? vec3(0.7, 0.31, 0.13) : i == 1 ? vec3(0.53, 0.175, 0.125) : i == 2 ? vec3(0.34, 0.1, 0.17)
        : i == 3 ? vec3(0.175, 0.07, 0.19) : i == 4 ? vec3(0.085, 0.062, 0.19) : i == 5 ? vec3(0.042, 0.052, 0.155) : vec3(0.022, 0.034, 0.108);
      float covers = smoothstep(edge - soft, edge + soft, away);
      colour *= 1.0 - 0.34 * smoothstep(edge - 0.12 - 0.03 * k, edge, away) * (1.0 - covers);
      tone *= 0.93 + 0.4 * exp(-max(away - edge, 0.0) * 9.0);
      tone = mix(tone, tone * 1.4 + 0.07, smoothstep(0.013, 0.004, away - edge));
      colour = mix(colour, tone, covers);
      hole = hole * 1.26 + 0.1;
    }
    colour *= fibre(vec2(round * 30.0, away * 9.0));

    vec3 p = dir * 11.0;
    vec3 cell = floor(p);
    vec3 off = fract(p) - 0.5 - 0.5 * (vec3(hash(cell.xy + cell.z * 7.0), hash(cell.yz + cell.x * 5.0), hash(cell.zx + cell.y * 3.0)) - 0.5);
    float pin = length(off - dir * dot(off, dir));
    float pricked = step(0.52, hash(cell.xz + cell.y * 13.0)) * smoothstep(1.0, 1.25, away) * smoothstep(0.08, 0.3, dir.y);
    float beat = 0.75 + 0.25 * sin(time * 1.7 + cell.x * 3.0 + cell.y * 5.0);
    colour += pricked * beat * vec3(1.5, 1.15, 0.7) * (smoothstep(0.055, 0.03, pin) + 0.1 * exp(-pin * 14.0));

    float disc = 0.15;
    vec2 at = vec2(sin(round * TAU), cos(round * TAU)) * away / disc;
    vec3 moon = mix(vec3(1.32, 1.12, 0.78), vec3(1.0, 0.75, 0.45), smoothstep(0.84, 0.88, length(at - vec2(0.24, -0.18))));
    moon = mix(moon, vec3(0.96, 0.7, 0.4), 0.8 * (smoothstep(0.23, 0.2, length(at - vec2(-0.3, 0.32))) + smoothstep(0.15, 0.12, length(at - vec2(0.36, 0.3))) + smoothstep(0.17, 0.14, length(at - vec2(-0.1, -0.42)))));
    float whole = smoothstep(disc + soft, disc - soft, away);
    colour *= 1.0 - 0.22 * smoothstep(disc + 0.07, disc, away) * (1.0 - whole);
    colour = mix(colour, moon, whole);
    float thread = abs(dot(dir, side)) / soft;
    colour = mix(colour, vec3(0.3, 0.12, 0.13), 0.7 * smoothstep(1.4, 0.5, thread) * step(disc, away) * step(0.0, dot(dir, cross(side, MOON))) * step(0.0, dot(dir, MOON)));
    return skirted(dir, colour);
  }

  vec4 whirl(vec3 dir) {
    if (calm < 0.5 && scene < 0.5) return vec4(seen(before, turnBefore, above(dir), 0.0), level);
    if (calm < 0.5 && scene > 1.5) return vec4(seen(after, turnAfter, above(dir), 0.0), level);
    return vec4(cloth(vec3(dir.x * heading.x - dir.z * heading.y, dir.y, dir.x * heading.y + dir.z * heading.x)), level);
  }`;

function high(nth: number, last: number): number {
  return nth < 1 || nth >= last ? 0 : LANDINGS[(nth - 1) % LANDINGS.length].high;
}

export const SEVEN_LEAGUES: Whirl = {
  glsl: CLOTH,
  uniforms: () => ({
    eyeAt: { value: new THREE.Vector3(0, EYE, 0) },
    heading: { value: new THREE.Vector2(1, 0) },
    scene: { value: 0 },
    up: { value: 0 },
    bank: { value: new THREE.Vector2(0, 1) },
    puff: { value: new THREE.Vector4(0, 0, 0, 9) },
    falls: { value: 1 },
    clock: { value: 0 },
    wire: { value: 0 },
  }),
  skins: (uniforms) => ({ paper: paperSkin(uniforms), snow: snowSkin(uniforms), clouds: cloudSkin(uniforms) }),
  seconds: { leave: LEAVE, pass: landing(LANDED) - LEAVE - 0.12, arrive: STRIDE + REST },
  bends: PRINTED.from,
  cue: STRIDE - THUD,
  facing: new THREE.Vector3(0.45, 0, -0.89),
  notInPicture: (part) => part instanceof THREE.Mesh && part.geometry instanceof THREE.TorusGeometry,
  play({ common, setSolid, look, sink, set, skins, fine }, uniforms) {
    const { heading, scene, up, bank, puff, falls } = uniforms;
    const eye: THREE.Vector3 = uniforms.eyeAt.value;
    function aim() {
      const { x, z } = look();
      const flat = Math.hypot(x, z);
      if (flat > 0.15) heading.value.set(-z / flat, -x / flat);
    }
    if (common.calm.value === 1) {
      eye.y = HIGHEST;
      return stillPicture(aim);
    }
    const land = createLand(skins.paper, fine);
    uniforms.wire.value = fine ? 0.0005 : 0.001;
    const snow = createSnow(skins.snow, fine);
    const clouds = createClouds(skins.clouds);
    set.add(...land.parts, snow, clouds);

    let clock = 0;
    let begun = Number.POSITIVE_INFINITY;
    let last = Number.POSITIVE_INFINITY;
    let stepped = false;

    function stride() {
      uniforms.clock.value = Math.min(clock, landing(last));
      const { done, down, air } = gait(clock);
      const [from, to] = [high(done, last), high(done + 1, last)];
      const rise = air > 0 ? arc(air) * (HIGHEST - (from + to) / 2) : -0.42 * bend(down);
      eye.y = EYE + THREE.MathUtils.lerp(from, to, smoothstep(air, 0.1, 0.9)) + rise;
      const along = air > 0 ? 0.012 + 0.976 * air : 0.012 * (2 * down - 1);
      eye.z = -STAGE_LONG * Math.max(0, done + along);
      const since = clock - landing(done);
      puff.value.set(
        0,
        high(done, last) + 0.05,
        -STAGE_LONG * done,
        done > 0 ? since : clock > STAMP - 0.02 ? clock - STAMP + 0.02 : 9
      );
      return { done, air };
    }
    function show(paper: boolean, otherwise: number) {
      scene.value = paper ? 1 : otherwise;
      falls.value = paper ? 1 : 0;
      snow.visible = paper || puff.value.w < 2;
      land.grow(paper ? Number.POSITIVE_INFINITY : CUTTING_MS);
      const { x, y, z } = look();
      const { x: cos, y: sin } = heading.value;
      land.surround(eye, paper ? new THREE.Vector3(x * cos - z * sin, y, x * sin + z * cos) : null);
    }
    function fly(through: number, way: 1 | -1) {
      bank.value.set(through, way);
      clouds.visible = through > 0 && through < 1;
    }

    fly(0, 1);
    show(false, 0);
    return {
      leave(t) {
        clock = t;
        if (t < STAMP - 0.1) aim();
        common.level.value = smoothstep(t, PRINTED.from, PRINTED.to);
        setSolid(common.level.value === 1);
        stride();
        up.value = eye.y - EYE;
        const through = clamp((t - STAMP) / BANK, 0, 1);
        fly(through, 1);
        show(through > WITHIN, 0);
      },
      pass(_t, dt) {
        const before = gait(clock).done;
        clock += dt;
        stepped = stride().done > before;
        fly(1, 1);
        show(true, 1);
      },
      mayArrive: () => stepped && gait(clock).done >= LANDED,
      arrive(t) {
        if (begun === Number.POSITIVE_INFINITY) {
          begun = clock;
          last = gait(clock).done + 1;
        }
        clock = begun + t;
        const { done, air } = stride();
        const home = done >= last;
        if (home) eye.set(0, EYE, -STAGE_LONG * last);
        up.value = Math.max(0, eye.y - EYE);
        const flown = home ? 1 : air;
        const through = clamp((flown - 0.46) / 0.46, 0, 1);
        fly(through, -1);
        show(through < WITHIN, 2);
        const landed = clock - landing(last);
        common.level.value = 1 - smoothstep(landed, 0.02, 0.16);
        setSolid(common.level.value === 1);
        sink(home ? -0.3 * Math.sin(Math.PI * Math.min(1, landed / 0.46) ** 0.7) : 0);
      },
    };
  },
};
