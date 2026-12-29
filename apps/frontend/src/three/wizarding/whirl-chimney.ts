import * as THREE from 'three';
import { stillPicture, type Whirl } from './whirl';
import { createFire, createSparks, fireSkin, sparkSkin } from './whirl-chimney-fire';
import { createFlue, FLUE, flueSkin } from './whirl-chimney-flue';
import { createLostThings, lostSkin } from './whirl-chimney-lost';
import { EMBERS, NIGHT } from './whirl-chimney-night';
import { createTown, potSkin, smokeSkin } from './whirl-chimney-pots';

/** Seconds: `journey-score` roars 0.4 after the start, and repeats `THUD` from the arrival. */
const LEAVE = 1.35;
const PASS = 1.5;
const THUD = 0.35;
const PRINTED = { from: 0.22, to: 0.34 };
const COVERED = 0.56;
const RIM = 1.02;
const LANDS = 1.55;
const CLEAR = 0.8;

const RISE = { from: 0.42, pull: 16, most: 12.5 };
const UNDER = 1.3;
const FALL = 11.5;
const CRUISE = { pace: 9.5, high: 5.7 };
const REACH = { least: 11, most: 15.6 };
const KINDLES = 3.2;
const DIVE = 12;

const SKY = /* glsl */ `${NIGHT}${EMBERS}
  uniform vec3 eyeAt;
  uniform vec2 heading;
  uniform vec3 home;
  uniform float scene;
  uniform float lifted;
  uniform float bed;
  uniform float power;

  vec3 stars(vec3 dir) {
    vec3 sum = vec3(0.0);
    for (int i = 0; i < 3; i++) {
      float k = float(i);
      float big = 4.2 + 6.0 * k;
      vec3 p = dir * big + 13.0 * k;
      vec3 cell = floor(p);
      float seed = cell.x + cell.z * 31.7;
      if (hash(vec2(seed + 3.1, cell.y + 9.7)) > 0.5 + 0.08 * k) continue;
      vec3 luck = vec3(hash(vec2(seed, cell.y)), hash(vec2(seed + 7.3, cell.y)), hash(vec2(seed, cell.y + 5.1)));
      vec3 middle = cell + 0.34 + 0.32 * luck;
      vec3 rim = 0.5 - abs(normalize(middle - 13.0 * k) * big + 13.0 * k - cell - 0.5);
      float room = min(rim.x, min(rim.y, rim.z));
      if (room < 0.1) continue;
      vec3 off = p - middle;
      vec3 side = normalize(cross(dir, abs(dir.y) < 0.9 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0)));
      vec2 at = vec2(dot(off, side), dot(off, cross(side, dir)));
      float far = length(at);
      float turn = atan(at.x, at.y) + luck.y - 0.5;
      float beat = 0.8 + 0.2 * sin(time * (1.4 + 2.0 * luck.x) + luck.y * 40.0);
      float size = mix(0.035, 0.085, luck.x * luck.x) / (1.0 + 0.5 * k);
      float point = 0.5 + 0.5 * cos(turn * 5.0);
      float five = size * (0.46 + 0.72 * point * point);
      vec3 tint = mix(vec3(0.62, 0.76, 1.0), vec3(1.0, 0.8, 0.52), luck.z);
      sum += tint * beat * (1.5 * smoothstep(five, five * 0.45, far) + 0.22 * exp(-far * 7.0 / (size * 9.0)) * smoothstep(room, 0.3 * room, far));
    }
    return sum;
  }

  vec3 nightSky(vec3 dir) {
    float up = dir.y;
    vec3 colour = mix(vec3(0.034, 0.024, 0.09), vec3(0.0075, 0.0095, 0.04), smoothstep(0.05, 0.85, up));
    float band = dot(dir, normalize(vec3(0.62, 0.5, -0.6)));
    float veil = noise(dir.xy * 5.0 + dir.z * 3.0) * 0.6 + noise(dir.zy * 11.0 - dir.x * 7.0) * 0.4;
    colour += vec3(0.024, 0.022, 0.06) * exp(-band * band * 26.0) * (0.3 + 1.3 * veil);
    colour = mix(MIST, colour, smoothstep(-0.02, 0.34, up));
    colour += vec3(0.075, 0.02, 0.05) * exp(-abs(up - 0.02) * 9.0);
    return colour + stars(dir) * smoothstep(0.04, 0.3, up);
  }

  vec3 lamps(vec3 dir) {
    if (dir.y > -0.08) return vec3(0.0);
    vec3 off = vec3(dir.x * heading.x - dir.z * heading.y, dir.y, dir.x * heading.y + dir.z * heading.x);
    float far = (eyeAt.y + 26.0) / -off.y;
    vec2 at = (eyeAt.xz + off.xz * far) / 9.0;
    at += 0.9 * vec2(noise(at * 0.7), noise(at.yx * 0.7 + 31.0));
    vec2 cell = floor(at);
    vec2 spot = 0.2 + 0.6 * vec2(hash(cell), hash(cell + 17.0));
    float luck = hash(cell + 41.0);
    float glow = exp(-pow(length(fract(at) - spot) * (7.0 + 6.0 * luck), 2.0)) * step(0.5, luck);
    return vec3(0.32, 0.14, 0.05) * glow * exp(-far * 0.014) * smoothstep(-0.08, -0.2, dir.y);
  }

  vec3 farther(vec3 dir, vec3 colour) {
    float rise = dir.y / max(length(dir.xz), 1e-3) + 0.0024 * (eyeAt.y - 5.7);
    if (rise > 0.12 || dir.y < -0.5) return colour;
    float round = atan(dir.x, -dir.z) / TAU + 0.5;
    float soft = max(fwidth(rise), 0.0006);
    for (int i = 0; i < 4; i++) {
      float k = float(i);
      float many = 118.0 - 21.0 * k;
      float x = round * many + 0.31 * k;
      float which = wrapped(floor(x), many);
      float at = fract(x);
      float luck = hash(vec2(which, 3.0 + k));
      float roof = 0.022 * luck + 0.018 * (1.0 - abs(2.0 * at - 1.0)) * step(0.4, luck);
      float stack = step(abs(at - 0.28 - 0.4 * luck), 0.13);
      float pot = step(abs(fract((at - 0.28 - 0.4 * luck) * 7.7 + 0.5) - 0.5), 0.3);
      float top = 0.004 - 0.021 * k + roof + stack * (0.012 + 0.009 * pot);
      vec3 tone = mix(vec3(0.088, 0.036, 0.108), MIST * 0.72, k / 3.0);
      colour = mix(colour, mix(tone, MIST, smoothstep(0.0, 0.05, top - rise)), smoothstep(top + soft, top - soft, rise));
    }
    return colour;
  }

  vec3 stillTown(vec3 dir, vec3 colour) {
    float rise = dir.y / max(length(dir.xz), 1e-3);
    float round = atan(dir.x, -dir.z) / TAU + 0.5;
    for (int i = 0; i < 3; i++) {
      float k = float(i);
      float many = 36.0 - 11.0 * k;
      float pitch = TAU / many;
      float soft = max(fwidth(rise), 0.0006) / pitch;
      float x = round * many + 0.4 * k;
      float which = wrapped(floor(x), many);
      vec2 luck = vec2(hash(vec2(which, 11.0 + k)), hash(vec2(which, 29.0 + k)));
      vec2 at = vec2(fract(x) - 0.5 - 0.3 * (luck.x - 0.5), (rise + 0.045 + 0.17 * k) / pitch - 0.35 * luck.y);

      float sway = 0.15 * sin(at.y * 2.6 + luck.x * TAU) * min(at.y, 1.0);
      float off = (at.x - sway) / (0.06 + 0.1 * max(at.y, 0.0));
      float curl = exp(-off * off) * smoothstep(0.0, 0.05, at.y) * smoothstep(1.4, 0.05, at.y);
      vec3 tint = 0.18 + 0.42 * (0.5 + 0.5 * cos(TAU * (luck.x * 3.0 + vec3(0.0, 0.35, 0.65))));
      colour = mix(colour, tint, 0.62 * curl);

      float wide = mix(0.11, 0.165, luck.y) * (at.y > -0.07 || at.y < -0.47 ? 1.2 : 0.9 - 0.22 * at.y);
      float side = clamp(at.x / wide, -1.0, 1.0);
      float lit = 0.3 + 0.9 * max(dot(vec2(side, sqrt(1.0 - side * side)), vec2(-0.6, 0.8)), 0.0);
      vec3 clay = luck.x < 0.45 ? vec3(0.2, 0.075, 0.06) : luck.x < 0.75 ? vec3(0.06, 0.09, 0.17) : vec3(0.13, 0.11, 0.13);
      clay *= lit * (at.y > -0.1 && at.y < -0.07 ? 0.55 : 1.0);
      colour = mix(colour, mix(clay, MIST, 0.5 - 0.2 * k), smoothstep(soft, -soft, max(abs(at.x) - wide, at.y)));

      vec2 bricks = vec2(at.x * 11.0 + 0.5 * mod(floor(at.y * 16.0), 2.0), at.y * 16.0);
      vec3 stack = vec3(0.085, 0.032, 0.075) * (0.75 + 0.5 * hash(floor(bricks) + luck * 40.0));
      colour = mix(colour, mix(stack, MIST, 0.5 - 0.2 * k), smoothstep(soft, -soft, max(abs(at.x) - 0.3, at.y + 0.55)));
      float roof = at.y + 0.86 + 0.3 * abs(fract(x) - 0.5);
      vec3 tiles = vec3(0.05, 0.026, 0.085) * (0.8 + 0.4 * hash(floor(vec2(x * 14.0, roof * 18.0))));
      colour = mix(colour, mix(tiles, MIST, 0.5 - 0.2 * k), smoothstep(soft, -soft, roof));
    }
    return colour;
  }

  vec3 hearth(vec3 dir) {
    float far = max(eyeAt.y - bed, 0.4) / max(-dir.y, 0.05);
    vec2 at = dir.xz * far;
    float middle = eyeAt.y < 0.0 ? length(at) : 1.0;
    vec2 p = at * 1.9 + 1.3 * vec2(noise(at * 0.9), noise(at * 0.9 + 40.0)) + 0.3 * vec2(noise(at * 4.1), noise(at * 4.1 + 40.0));
    vec2 cell = floor(p);
    vec2 whose = cell;
    float first = 9.0;
    float second = 9.0;
    for (int i = 0; i < 9; i++) {
      vec2 c = cell + vec2(i % 3 - 1, i / 3 - 1);
      float d = length(p - c - 0.15 - 0.7 * vec2(hash(c), hash(c + 19.0)));
      if (d < first) {
        second = first;
        first = d;
        whose = c;
      } else second = min(second, d);
    }
    float gap = second - first;
    float own = hash(whose + 3.0);
    float breath = 0.55 + 0.45 * sin(time * (1.3 + 1.7 * own) + own * 40.0);
    float draught = noise(at * 0.8 + vec2(time * 0.7, -time * 1.1));
    draught = 0.12 + 1.5 * draught * draught;
    vec3 lump = embery(0.15 + 0.6 * own) * (0.03 + 0.5 * own * own * own * breath) * (1.0 - 0.6 * smoothstep(0.0, 0.6, gap));
    lump *= 0.4 + 1.2 * noise(p * 4.0 + own * 9.0);
    vec3 colour = vec3(0.014, 0.006, 0.01) + lump;
    colour += embery(0.02 + 1.5 * gap) * smoothstep(0.36, 0.0, gap) * draught;
    colour += vec3(1.1, 0.42, 0.1) * smoothstep(0.1, 0.0, gap) * draught;
    return colour * power * exp(-middle * 0.2) * exp(-far * 0.04);
  }

  bool downwards(vec3 dir) {
    if (dir.y > -0.01) return false;
    if (eyeAt.y < 0.0) return true;
    vec2 off = vec2(dir.x * heading.x - dir.z * heading.y, dir.x * heading.y + dir.z * heading.x);
    return distance(eyeAt.xz - off * eyeAt.y / dir.y, home.xz) < 1.9;
  }

  vec4 whirl(vec3 dir) {
    if (calm > 0.5) return vec4(stillTown(dir, farther(dir, nightSky(dir))), level);
    if (scene < 0.5) return vec4(seen(before, turnBefore, normalize(dir * 7.0 + vec3(0.0, lifted, 0.0)), 0.0), level);
    if (scene > 1.5) return vec4(seen(after, turnAfter, dir, 0.0), level);
    if (downwards(dir)) return vec4(hearth(dir), level);
    return vec4(farther(dir, nightSky(dir) + lamps(dir)), level);
  }`;

const { clamp, smoothstep } = THREE.MathUtils;
const START = FLUE.mouth - UNDER;
const HEARTH = START + FLUE.spared;
const STEP = 1 / 120;

function risen(t: number): { up: number; pace: number } {
  const since = Math.max(0, t - RISE.from);
  const gather = RISE.most / RISE.pull;
  if (since < gather) return { up: (RISE.pull * since * since) / 2, pace: RISE.pull * since };
  return { up: RISE.most * (since - gather / 2), pace: RISE.most };
}

function glide(t: number, long: number, [a, va]: Moving, [b, vb]: Moving, to: Moving) {
  const s = t / long;
  const [s2, s3] = [s * s, s * s * s];
  to[0]
    .copy(a)
    .multiplyScalar(2 * s3 - 3 * s2 + 1)
    .addScaledVector(va, (s3 - 2 * s2 + s) * long)
    .addScaledVector(b, 3 * s2 - 2 * s3)
    .addScaledVector(vb, (s3 - s2) * long);
  to[1]
    .copy(a)
    .multiplyScalar((6 * s2 - 6 * s) / long)
    .addScaledVector(va, 3 * s2 - 4 * s + 1)
    .addScaledVector(b, (6 * s - 6 * s2) / long)
    .addScaledVector(vb, 3 * s2 - 2 * s);
}
type Moving = readonly [at: THREE.Vector3, speed: THREE.Vector3];

export const CHIMNEY_POST: Whirl = {
  glsl: SKY,
  uniforms: () => ({
    eyeAt: { value: new THREE.Vector3(0, CRUISE.high, 0) },
    heading: { value: new THREE.Vector2(1, 0) },
    shaft: { value: new THREE.Vector2(1, 0) },
    home: { value: new THREE.Vector3() },
    left: { value: new THREE.Vector3(0, 0, 1) },
    called: { value: new THREE.Vector3() },
    scene: { value: 0 },
    lifted: { value: 0 },
    fireAt: { value: START },
    bed: { value: START },
    power: { value: 0 },
    pace: { value: 0 },
    spared: { value: 0 },
    haze: { value: 1 / 3600 },
    open: { value: 0 },
    drift: { value: 0 },
    sparked: { value: 0 },
    burst: { value: 0 },
    sparks: { value: 0 },
    fire: { value: 0 },
    cover: { value: 0 },
    foot: { value: -1.1 },
    turned: { value: 0 },
    soot: { value: 0 },
  }),
  skins: (uniforms) => ({
    flue: flueSkin(uniforms),
    pots: potSkin(uniforms),
    smoke: smokeSkin(uniforms),
    lost: lostSkin(uniforms),
    sparks: sparkSkin(uniforms),
    fire: fireSkin(uniforms),
  }),
  seconds: { leave: LEAVE, pass: PASS, arrive: LANDS + CLEAR },
  bends: PRINTED.from,
  cue: LANDS - THUD,
  facing: new THREE.Vector3(0, 0, 1),
  play({ common, setSolid, look, sink, set, skins, fine }, uniforms) {
    if (common.calm.value === 1) return stillPicture();
    const { heading, shaft, home, left, called, scene, lifted, fireAt, bed, power } = uniforms;
    const { pace, spared, haze, open, drift, sparked, burst, sparks, fire, cover, foot, turned, soot } = uniforms;

    const flue = createFlue(skins.flue, fine);
    const town = createTown({ pots: skins.pots, smoke: skins.smoke }, fine);
    const lost = createLostThings(skins.lost, fine);
    const embers = createSparks(skins.sparks, fine);
    const curtain = createFire(skins.fire);
    set.add(flue, ...town.parts, lost, embers, curtain);
    /** Without depth of its own it would show the contact shadows of what it hides. */
    const draw = (thick: number) => {
      curtain.visible = Math.max(fire.value, soot.value) > 0;
      skins.fire.material.depthWrite = thick > 0.4;
    };
    haze.value = fine ? 1 / 3600 : 1 / 1500;

    const [first] = town.homes;
    const eye: THREE.Vector3 = uniforms.eyeAt.value;
    eye.set(first.x, START, first.y);
    home.value.set(first.x, 0, first.y);
    left.value.set(first.x, first.y, 1);

    const speed = new THREE.Vector3();
    const from = [new THREE.Vector3(), new THREE.Vector3()] as const;
    let target: THREE.Vector2 | null = null;
    let clock = 0;
    let free = 0;
    let sailing = 0;

    function aimed(way: THREE.Vector2) {
      const { x, z } = look();
      const flat = Math.hypot(x, z);
      if (flat > 0.15) way.set(-z / flat, -x / flat);
    }
    function show(inTown: boolean, inFlue: boolean) {
      flue.visible = inTown || inFlue;
      lost.visible = flue.visible;
      embers.visible = flue.visible;
      for (const part of town.parts) part.visible = inTown;
      if (!inTown) return;
      const { x, y, z } = look();
      const { x: cos, y: sin } = heading.value;
      town.surround(eye, new THREE.Vector3(x * cos - z * sin, y, x * sin + z * cos));
    }
    function stir(dt: number) {
      drift.value += dt;
      sparked.value += dt;
      pace.value = speed.y;
    }

    function sail(dt: number) {
      for (let rest = dt; rest > 1e-6; rest -= STEP) {
        const h = Math.min(rest, STEP);
        free += h;
        if (sailing > 0 || speed.y <= 0) sailing += h;
        const high = CRUISE.high + 0.7 * Math.sin(sailing * 1.1);
        speed.y += h * (sailing > 0 ? (high - eye.y) * 2.6 - speed.y * 2.4 : -FALL);
        speed.z += h * 2.2 * (-CRUISE.pace - speed.z);
        speed.x += h * ((0.9 * Math.sin(free * 0.6) - eye.x) * 0.9 - speed.x * 1.6);
        eye.addScaledVector(speed, h);
      }
    }
    function rise() {
      const { up, pace: quick } = risen(clock);
      eye.y = START + up;
      speed.set(0, quick, 0);
      if (eye.y < -3.2) aimed(heading.value);
    }

    show(false, false);
    curtain.visible = true;
    return {
      leave(t, dt) {
        clock = t;
        rise();
        common.level.value = smoothstep(t, PRINTED.from, PRINTED.to);
        setSolid(common.level.value === 1);
        const covered = t >= COVERED;
        if (!covered) aimed(shaft.value);
        scene.value = covered ? 1 : 0;
        lifted.value = eye.y - START;
        fire.value = 1.1 * smoothstep(t, 0, COVERED - 0.06) * (1 - smoothstep(t, COVERED + 0.06, 1.1));
        cover.value = smoothstep(t, 0.36, COVERED - 0.02) * (1 - smoothstep(t, COVERED + 0.02, 0.8));
        foot.value = -(1.7 + lifted.value) / 1.5;
        turned.value = clamp((t - 0.12) / 0.4, 0, 1);
        power.value = smoothstep(t, 0.2, 0.6);
        sparks.value = smoothstep(t, 0.3, 0.7);
        fireAt.value = eye.y - 2.6;
        draw(cover.value);
        show(false, covered);
        stir(dt);
      },
      pass(_t, dt) {
        clock += dt;
        if (eye.y < 0.1) rise();
        else {
          sail(dt);
          burst.value = Math.max(free, 1e-3);
          open.value = smoothstep(free, 0.05, 1.1);
        }
        curtain.visible = false;
        fireAt.value = Math.min(eye.y, 0) - 2.6;
        if (target) called.value.z = Math.min(1, called.value.z + dt * KINDLES);
        show(eye.y > -3.2, true);
        stir(dt);
      },
      mayArrive() {
        if (free < 0.5) return false;
        if (!target) {
          target = town.ahead(eye, REACH.least + CRUISE.pace / KINDLES);
          called.value.set(target.x, target.y, 0);
        }
        return called.value.z === 1 && eye.z - target.y < REACH.most;
      },
      arrive(t, dt) {
        if (!target) return;
        if (from[0].lengthSq() === 0) {
          from[0].copy(eye);
          from[1].copy(speed);
          home.value.set(target.x, 0, target.y);
          shaft.value.copy(heading.value);
          spared.value = FLUE.spared;
          bed.value = HEARTH - 0.5;
        }
        called.value.z = Math.min(1, called.value.z + dt * KINDLES);
        if (t < RIM) {
          const rim = [home.value, new THREE.Vector3(0, -DIVE, 0)] as const;
          glide(t, RIM, from, rim, [eye, speed]);
        } else {
          const [since, long] = [Math.min(t, LANDS) - RIM, LANDS - RIM];
          const pull = (2 * (-HEARTH - DIVE * long)) / long ** 2;
          eye.set(target.x, -DIVE * since - (pull * since * since) / 2, target.y);
          speed.set(0, -DIVE - pull * since, 0);
        }
        burst.value = 0;
        open.value = 1 - smoothstep(t, RIM - 0.5, RIM);
        fireAt.value = Math.max(bed.value, Math.min(eye.y, 0) - 3);
        const landed = t >= LANDS;
        scene.value = landed ? 2 : 1;
        soot.value = landed
          ? 1.05 * (1 - smoothstep(t, LANDS - 0.1, LANDS + CLEAR))
          : 1.05 * smoothstep(t, LANDS - 0.24, LANDS - 0.02);
        draw(soot.value);
        common.level.value = 1 - smoothstep(t, LANDS + 0.06, LANDS + 0.2);
        setSolid(common.level.value === 1);
        sink(-0.32 * smoothstep(t, LANDS - 0.02, LANDS + 0.12) * (1 - smoothstep(t, LANDS + 0.14, LANDS + 0.6)));
        show(!landed && eye.y > -3.2, !landed);
        stir(dt);
      },
    };
  },
};
