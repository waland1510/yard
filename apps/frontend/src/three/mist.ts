import * as THREE from 'three';
import { AIR_UNIFORMS, HAZE } from './air';
import { markRestless } from './mesh-flags';
import { ACCENTS, easeHues, huesOf, type StreetHues, WALLS } from './mist-hues';
import { FRONTAGE, ROAD_HALF } from './street-plan';

export interface MistLook {
  ground: 'street' | 'water';
  snowing: boolean;
  lamp: THREE.Color;
}

export interface Mist {
  set: THREE.Object3D;
  surround: (vehicle: THREE.Object3D) => void;
  thicken: (level: number) => void;
  roll: (metres: number, pace: number) => void;
  tick: (dt: number) => void;
  dispose: () => void;
}

/** Step by step out from the hull: with a single wall the mist would cut through whoever stands in it. */
const LAYERS = { high: [0.35, 0.9, 1.7, 2.8, 4.4], low: [0.35, 1.3, 3.2] } as const;
const LOWEST = 0.13;
/** After all that is transparent in the street: the dome in sky-dome.ts has 1000. */
export const MIST_ORDER = 1002;
const CLEARS = 2.4;
const WATER = 0x1c2b3a;
const BLUR = 0.014;
const DAYLIGHT = { from: 0.3, to: 0.6 };
const SOLID = 0.999;
const CORNERS = 36;
const IN_LANE = 3.4;

const daylight = ([r, g, b]: ArrayLike<number> & Iterable<number>) =>
  THREE.MathUtils.smoothstep(0.2126 * r + 0.7152 * g + 0.0722 * b, DAYLIGHT.from, DAYLIGHT.to);

const VERTEX = /* glsl */ `
  uniform vec3 eye;
  uniform vec2 heading;
  attribute vec2 layer;
  varying vec3 vRay;
  varying vec3 vOut;
  varying vec2 vLayer;
  void main() {
    vRay = position - eye;
    vLayer = layer;
    vec3 way = mat3(modelMatrix) * vRay;
    vOut = vec3(way.x * heading.x + way.z * heading.y, way.y, way.z * heading.x - way.x * heading.y);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }`;

const FRAGMENT = /* glsl */ `
  uniform vec3 eye;
  uniform float level;
  uniform float run;
  uniform float rush;
  uniform float time;
  uniform float snow;
  uniform vec3 lamp;
  uniform float day;
  uniform float beam;
  uniform float aside;
  uniform float sunny;
  uniform vec3 hullFrom;
  uniform vec3 hullTo;
  uniform vec3 walls[${WALLS}];
  uniform vec3 accents[${ACCENTS}];
  uniform vec3 trim;
  uniform vec3 leaf;
  uniform vec3 floorHue;
  varying vec3 vRay;
  varying vec3 vOut;
  varying vec2 vLayer;
  ${HAZE}

  const float KERB = ${ROAD_HALF.toFixed(1)};
  const float LINE = KERB + 0.55;
  const float FRONT = ${FRONTAGE.toFixed(1)};
  const float PLOT = 7.2;
  const float APART = 6.5;

  float hash(vec2 p) {
    vec3 q = fract(p.xyx * 0.1031);
    q += dot(q, q.yzx + 33.33);
    return fract((q.x + q.y) * q.z);
  }
  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + 1.0), f.x), f.y);
  }
  float pane(vec2 at, vec2 size, vec2 soft) {
    vec2 d = 1.0 - smoothstep(-soft, soft, abs(at) - size);
    return d.x * d.y;
  }
  float band(float at, float from, float to, float soft) {
    return smoothstep(from - soft, from + soft, at) * (1.0 - smoothstep(to - soft, to + soft, at));
  }

  #ifdef AFLOAT
  // Waves too small for the screen would only sparkle.
  float waves(vec2 p, float footprint) {
    return (noise(p) - 0.5) * (1.0 - smoothstep(0.5, 1.6, footprint));
  }
  vec3 water(vec3 dir, vec3 air, float away) {
    vec2 p = vec2(eye.x + dir.x * away, eye.z + dir.z * away + run);
    float pixel = length(fwidth(p));
    float swell = waves(p * 0.16 + vec2(time * 0.11, time * 0.07), pixel * 0.16);
    float chop = waves(p * 0.53 + vec2(-time * 0.31, time * 0.23) + swell, pixel * 0.53);
    float ripple = waves(p * 1.9 + vec2(time * 0.6, -time * 0.8) + chop, pixel * 1.9);
    ripple += 0.6 * waves(p * 5.3 + vec2(-time * 1.7, time * 1.3) + ripple, pixel * 5.3);
    float tilt = swell * 0.5 + chop * 0.7 + ripple * 0.6;
    float mirror = 0.03 + 0.97 * pow(1.0 - clamp(0.1 - dir.y + tilt * 0.22, 0.0, 1.0), 5.0);
    vec3 sky = air * mix(vec3(1.0), vec3(0.42, 0.58, 0.82), smoothstep(-0.35, 0.45, tilt));
    vec3 seen = mix(floorHue * max(0.2, 0.85 + 2.8 * tilt), sky, mirror);
    float wash = exp(-1.3 * max(0.0, abs(p.x) - beam)) * min(1.0, rush * 9.0);
    float foam = 0.6 * noise(p * vec2(2.1, 0.55)) + 0.5 * noise(p * vec2(6.0, 2.1));
    return mix(seen, air * 1.3 + 0.05, wash * smoothstep(0.45, 0.75, foam));
  }
  #endif

  #ifndef AFLOAT
  vec4 houseAt(vec2 at, float side, vec2 soft, vec3 air, vec3 light) {
    float house = floor(at.x / PLOT) + side * 57.0;
    float x = fract(at.x / PLOT) * PLOT;
    float luck = hash(vec2(house, 1.0));
    float trade = hash(vec2(house, 2.0));
    float tall = 4.35 + 3.05 * floor(1.7 + 1.9 * hash(vec2(house, 5.0)));
    vec3 wall = walls[int(luck * ${WALLS - 0.01})];
    vec3 accent = accents[int(trade * ${ACCENTS - 0.01})];
    vec3 paint = wall * (0.94 + 0.12 * noise(at * vec2(0.9, 0.5)));
    paint *= 1.0 - 0.22 * (1.0 - smoothstep(0.03, 0.1 + soft.x, min(x, PLOT - x)));

    vec2 cell = vec2(PLOT / 3.0, 3.05);
    vec2 up = vec2(x, at.y - 3.75) / cell;
    vec2 within = (fract(up) - vec2(0.5, 0.52)) * cell;
    float upper = step(3.75, at.y) * step(at.y, tall - 0.5);
    float frame = pane(within, vec2(0.6, 1.02), soft) * upper;
    float glass = pane(within, vec2(0.45, 0.86), soft) * upper;
    float who = hash(floor(up) + vec2(house * 3.0, 7.0));

    float shop = step(0.34, trade);
    vec2 below = vec2(x - PLOT * 0.5, at.y - 1.6);
    float bay = abs(fract(x / 1.44) - 0.5) * 1.44;
    glass += shop * pane(below, vec2(2.96, 1.0), soft) * smoothstep(0.03, 0.05 + soft.x, 0.72 - bay);
    vec2 beside = vec2(x - 4.7, at.y - 1.75);
    frame += (1.0 - shop) * pane(beside, vec2(1.5, 0.98), soft);
    glass += (1.0 - shop) * pane(beside, vec2(1.34, 0.82), soft);
    float bars = (1.0 - smoothstep(0.02, 0.03 + soft.x, abs(within.x))) + (1.0 - smoothstep(0.02, 0.03 + soft.y, abs(within.y)));

    paint = mix(paint, trim, min(1.0, frame + band(at.y, tall - 0.5, tall - 0.1, soft.y) + 0.8 * band(at.y, 3.5, 3.72, soft.y)));
    paint = mix(paint, accent, (1.0 - shop) * pane(vec2(x - 1.4, at.y - 1.2), vec2(0.52, 1.15), soft));
    paint = mix(paint, accent * 0.8, shop * band(at.y, 0.0, 3.5, soft.y) * (1.0 - glass));
    float lit = step(mix(0.52, 1.1, day), who) * upper + shop * (1.0 - upper) * mix(1.0, 0.35, day);
    vec3 inside = mix(air * vec3(0.2, 0.26, 0.34) * (0.7 + 0.6 * who), lamp * (0.5 + 0.35 * who), lit);
    vec3 colour = paint * light * (0.72 + 0.28 * smoothstep(0.0, 4.0, at.y));
    colour = mix(colour, mix(inside, trim * light * 0.8, 0.7 * min(1.0, bars) * upper), min(1.0, glass));
    float awning = shop * step(0.5, luck) * band(at.y, 2.35, 3.0, soft.y);
    vec3 stripe = mix(accent, trim, smoothstep(-soft.x, soft.x, abs(fract(x / 0.9) - 0.5) * 0.9 - 0.225));
    colour = mix(colour, stripe * light, awning);
    vec3 slate = mix(vec3(0.16, 0.17, 0.2), vec3(0.72, 0.78, 0.88), snow) * light;
    colour = mix(colour, slate, smoothstep(tall - soft.y, tall + soft.y, at.y));
    float top = tall + 1.5 * step(0.42, luck);
    return vec4(colour, 1.0 - smoothstep(top - soft.y, top + soft.y, at.y));
  }

  vec3 groundAt(vec2 at, vec2 soft, vec3 light) {
    float lane = abs(at.x);
    float worn = noise(at * vec2(1.3, 0.35)) * 0.6 + noise(at * 2.6) * 0.4;
    float road = 1.0 - smoothstep(KERB - soft.x, KERB + soft.x, lane);
    vec3 tar = floorHue * (0.8 + 0.4 * worn);
    float dash = (1.0 - smoothstep(0.07, 0.07 + soft.x, lane)) * band(fract(at.y / 6.0), 0.0, 0.42, 0.02 + soft.y * 0.17);
    float edge = band(lane, KERB - 0.42, KERB - 0.32, soft.x);
    tar = mix(tar, vec3(0.7, 0.69, 0.66), 0.85 * max(dash, edge));
    float joint = max(
      1.0 - smoothstep(0.012, 0.02 + soft.x, abs(fract((lane - KERB) / 0.8) - 0.5) * 0.8),
      1.0 - smoothstep(0.012, 0.02 + soft.y, abs(fract(at.y / 1.2) - 0.5) * 1.2)
    );
    vec3 stone = mix(vec3(0.36, 0.35, 0.33), trim, 0.25) * (0.86 + 0.28 * worn) * (1.0 - 0.3 * joint / (1.0 + 20.0 * soft.y));
    stone = mix(stone, vec3(0.46, 0.44, 0.41), 1.0 - smoothstep(0.24, 0.26 + soft.x, lane - KERB));
    vec2 ruts = (lane - vec2(1.6, 3.3)) * 2.4;
    float driven = max(exp(-ruts.x * ruts.x), exp(-ruts.y * ruts.y));
    float lies = smoothstep(0.4, 0.62, worn + 0.3 * smoothstep(3.6, 4.8, lane) - 0.32 * driven);
    vec3 colour = mix(stone, tar, road);
    colour = mix(colour, vec3(0.7, 0.76, 0.85) * (0.88 + 0.16 * worn), snow * mix(0.94, 0.8 * lies, road));
    float dark = 1.0 - 0.3 * smoothstep(FRONT - 1.4, FRONT, lane);
    return colour * light * dark;
  }
  #endif

  /** Flakes in a sheet beside the vehicle, drawn out by its speed. */
  float flakes(vec3 dir, float side, float away) {
    float far = (away - side * eye.x) / max(abs(dir.x), 0.03);
    vec2 at = vec2(eye.z + dir.z * far + run, eye.y + dir.y * far + time * 0.8);
    at.x += 0.12 * sin(at.y * 1.7 + away * 4.0);
    vec2 cell = vec2(0.62 + rush, 0.34);
    vec2 which = floor(at / cell) + side * 131.0 + away * 17.0;
    vec2 off = (fract(at / cell) - 0.5 - (vec2(hash(which), hash(which + 5.3)) - 0.5) * vec2(0.3, 0.7)) * cell;
    float size = 0.007 + 0.006 * hash(which + 2.1) + far * 0.0014;
    float reach = length(vec2(max(abs(off.x) - rush * 0.5, 0.0), off.y));
    return (1.0 - smoothstep(size * 0.35, size, reach)) * step(0.42, hash(which + 9.7)) * exp(-far * 0.2);
  }

  void main() {
    vec3 dir = normalize(vRay);
    vec3 way = normalize(vOut);
    float side = dir.x > 0.0 ? 1.0 : -1.0;
    float broad = max(abs(dir.x), 0.0005);
    vec3 from = vec3(eye.x - aside, eye.y, eye.z + run);
    float toFloor = dir.y < -0.001 ? from.y / -dir.y : 100000.0;
    #ifdef AFLOAT
      float toWall = 1000.0;
    #else
      float toWall = (FRONT - side * from.x) / broad;
    #endif
    float reach = min(min(toWall, toFloor), 70.0);

    float here = length(vRay);
    vec3 within = mix(hullFrom - vLayer.x, hullTo + vLayer.x, step(0.0, dir));
    #ifndef AFLOAT
      within.y = max(within.y, ${LOWEST.toFixed(2)});
    #endif
    vec3 leaves = (within - eye) / dir;
    float before = vLayer.x > 0.0 ? min(leaves.x, min(leaves.y, leaves.z)) : here - 0.5;
    float dense = 0.012 * exp(level * 4.6);
    float alpha = 1.0 - exp(-dense * max(mix(here, max(here, reach), vLayer.y) - before, 0.0));
    alpha = max(alpha, smoothstep(0.86, 1.0, level)) * smoothstep(0.0, 0.06, level);
    if (alpha < 0.004) discard;

    float rise = max(way.y, 0.0);
    vec3 air = hazeTowards(normalize(vec3(way.x, rise * 0.2, way.z)));
    float grey = dot(air, vec3(0.2126, 0.7152, 0.0722));
    air = mix(vec3(grey), air, 0.7);
    float drift = noise(vec2((from.z + dir.z * 5.0) * 0.21, from.y * 0.3 + dir.y * 3.0 + time * 0.06));
    air *= 0.92 + 0.14 * drift;
    vec3 colour = mix(air, hazeTowards(normalize(vec3(way.x, rise * 0.85, way.z))), smoothstep(0.02, 0.3, rise));

    #ifdef AFLOAT
    if (toFloor < toWall) colour = mix(colour, water(dir, air, toFloor), exp(-toFloor * 0.045));
    #else
    float murk = mix(mix(0.034, 0.02, day), 0.13, 1.0 - smoothstep(0.45, 0.95, level));
    vec3 pale = mix(vec3(grey), air, 0.4);
    vec3 light = mix(pale * 1.6 + 0.05, 0.3 + pale * 0.85, day);
    vec2 smear = vec2(0.012 + rush * 0.22, 0.012);

    if (toFloor < toWall) {
      vec2 at = vec2(from.x + dir.x * toFloor, from.z + dir.z * toFloor);
      vec2 soft = fwidth(at) * 0.7 + vec2(0.01, 0.01 + rush * 0.3);
      float post = abs(mod(at.y + (side > 0.0 ? APART : 0.0) + APART, APART * 2.0) - APART);
      vec2 lit = vec2(post, abs(at.x) - LINE);
      float pool = exp(-0.1 * dot(lit, lit));
      vec3 seen = groundAt(at, soft, light + lamp * (1.0 - day) * pool * 0.7);
      colour = mix(air, seen, exp(-toFloor * murk));
    } else {
      vec2 at = vec2(from.z + dir.z * toWall, from.y + dir.y * toWall);
      vec2 soft = fwidth(at) * 0.7 + smear;
      float shade = mix(1.0, 0.86 - 0.3 * side * sunny, day);
      float post = abs(mod(at.x + (side > 0.0 ? APART : 0.0) + APART, APART * 2.0) - APART);
      vec2 lit = vec2(post, 0.8 * (at.y - 3.6));
      float pool = exp(-0.09 * (dot(lit, lit) + 4.0));
      vec4 seen = houseAt(at, side, soft, air, light * shade + lamp * (1.0 - day) * pool * 0.7);
      colour = mix(colour, mix(air, seen.rgb, exp(-toWall * murk)), seen.a * (1.0 - smoothstep(60.0, 130.0, toWall)));
    }

    float flat_ = max(length(dir.xz), 0.001);
    vec2 on = dir.xz / flat_;
    float heads = dir.z < 0.0 ? -1.0 : 1.0;
    float enters = max(0.0, (LINE - 2.0 - side * from.x) / broad);
    float turn = side > 0.0 ? 1.0 : 0.0;
    float first = heads * ceil(heads * (from.z + dir.z * enters) / APART - 0.3);
    for (int i = POSTS - 1; i >= 0; i--) {
      float which = first + heads * float(i);
      vec2 to = vec2(side * LINE - from.x, which * APART - from.z);
      float away = dot(to, on);
      if (away < 0.4) continue;
      float across = to.x * on.y - to.y * on.x;
      float high = from.y + dir.y * away / flat_;
      float fine = away * 0.0016 + 0.006 + rush * 0.04;
      float clear = exp(-away * murk);
      float ahead = step(away / flat_, reach + 0.6);
      if (mod(which + turn, 2.0) < 0.5) {
        float post = band(high, 0.0, 3.75, fine) * (1.0 - smoothstep(0.05, 0.05 + fine, abs(across)));
        post += band(high, 0.0, 0.7, fine) * (1.0 - smoothstep(0.1, 0.1 + fine, abs(across)));
        float head = pane(vec2(across, high - 4.05), vec2(0.17, 0.26), vec2(fine));
        colour = mix(colour, mix(air, vec3(0.03, 0.035, 0.04) + light * 0.05, clear), min(1.0, post) * ahead);
        colour = mix(colour, mix(air, mix(lamp * 2.2, trim * light, day), clear), head * ahead);
        float off = length(vec2(across, high - 4.05));
        colour += lamp * (1.0 - day) * (0.9 * exp(-off * off * 7.0) + 0.34 * exp(-off * 1.2)) * clear * ahead;
      } else {
        float bole = band(high, 0.0, 3.4, fine) * (1.0 - smoothstep(0.11, 0.11 + fine, abs(across) + 0.02 * high));
        vec2 spot = vec2(across, high - 4.7);
        vec2 grain = spot * 2.3 + which * 7.3;
        float ragged = noise(grain) * 0.65 + noise(grain * 2.7) * 0.35;
        float wide = length(spot * vec2(1.0, 1.12));
        float full = 1.0 - smoothstep(-0.12, 0.12 + fine * 2.0, wide - 1.25 - 0.95 * ragged);
        float twigs = (1.0 - smoothstep(0.03, 0.09, abs(ragged - 0.5))) * (1.0 - smoothstep(1.2, 2.1, wide)) * 0.7;
        vec3 bark = mix(vec3(0.09, 0.065, 0.05), vec3(0.5, 0.54, 0.6), snow * 0.25) * light;
        vec3 crown = leaf * light * (0.62 + 0.5 * ragged + 0.16 * spot.y);
        colour = mix(colour, mix(air, bark, clear), bole * ahead);
        colour = mix(colour, mix(air, mix(crown, bark, snow), clear), mix(full, twigs, snow) * ahead);
      }
    }
    #endif

    if (snow > 0.0) {
      float flying = flakes(dir, side, 2.1) + 0.8 * flakes(dir, side, 3.4) + 0.6 * flakes(dir, side, 5.6);
      colour += (air * 1.4 + 0.08) * min(1.0, flying) * snow;
    }
    gl_FragColor = vec4(colour, alpha);
  }`;

const isPlain = (scene: THREE.Object3D) =>
  scene instanceof THREE.Scene && scene.fog !== null && !('isFogExp2' in scene.fog);

function rootOf(object: THREE.Object3D): THREE.Object3D {
  let root = object;
  while (root.parent) root = root.parent;
  return root;
}

/** The outermost first: three.js draws them in this order, and each has to cover the one behind it. */
function shells(hull: THREE.Box3, steps: readonly number[], floating: boolean): THREE.BufferGeometry {
  const size = hull.getSize(new THREE.Vector3());
  const { x, y, z } = hull.getCenter(new THREE.Vector3());
  const positions: number[] = [];
  const layers: number[] = [];
  for (let k = steps.length - 1; k >= 0; k--) {
    const grown = steps[k] * 2;
    const box = new THREE.BoxGeometry(size.x + grown, size.y + grown, size.z + grown).translate(x, y, z).toNonIndexed();
    const { position } = box.attributes;
    for (let i = 0; i < position.count; i++) {
      const low = floating ? position.getY(i) : Math.max(LOWEST - k * 0.004, position.getY(i));
      positions.push(position.getX(i), low, position.getZ(i));
      layers.push(steps[k - 1] ?? 0, k === steps.length - 1 ? 1 : 0);
    }
    box.dispose();
  }
  return new THREE.BufferGeometry()
    .setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
    .setAttribute('layer', new THREE.Float32BufferAttribute(layers, 2));
}

export function createMist(hull: THREE.Box3, { ground, snowing, lamp }: MistLook): Mist {
  const floating = ground === 'water';
  const air = AIR_UNIFORMS.skyAir.value;
  const own = air.slice();
  const eye = new THREE.Vector3();
  const spot = new THREE.Vector3();
  const hues = huesOf(null);
  let wanted: StreetHues | null = null;
  const uniforms = {
    skyAir: { value: own },
    eye: { value: eye },
    heading: { value: new THREE.Vector2(1, 0) },
    level: { value: 0 },
    run: { value: 0 },
    rush: { value: 0 },
    time: { value: 0 },
    snow: { value: snowing ? 1 : 0 },
    lamp: { value: lamp },
    day: { value: daylight(own) },
    beam: { value: (hull.max.x - hull.min.x) / 2 },
    aside: { value: 0 },
    sunny: { value: 0 },
    hullFrom: { value: hull.min.clone() },
    hullTo: { value: hull.max.clone() },
    walls: { value: hues.walls },
    accents: { value: hues.accents },
    trim: { value: hues.trim },
    leaf: { value: hues.leaf },
    floorHue: { value: floating ? new THREE.Color(WATER) : hues.road },
  };
  const material = new THREE.ShaderMaterial({
    defines: { POSTS: 3, ...(floating && { AFLOAT: '' }) },
    uniforms,
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    side: THREE.BackSide,
    transparent: true,
    depthWrite: false,
  });
  const mesh = new THREE.Mesh(shells(hull, LAYERS.high, floating), material);
  mesh.name = 'mist';
  mesh.frustumCulled = false;
  mesh.renderOrder = MIST_ORDER;
  markRestless(mesh);
  const set = new THREE.Group();
  set.visible = false;
  set.add(mesh);
  mesh.onBeforeRender = (_renderer, _scene, camera) => {
    mesh.worldToLocal(eye.copy(spot.setFromMatrixPosition(camera.matrixWorld)));
    material.uniformsNeedUpdate = true;
  };

  let turned = 0;
  const yawOf = (object: THREE.Object3D) => {
    const { x: ahead, z: aside } = object.getWorldDirection(spot);
    return Math.atan2(ahead, aside);
  };
  /** From the vehicle to the middle of the road it drives on. All of them lead through the middle of the street. */
  const middleOf = ({ position: { x, z } }: THREE.Object3D, yaw: number) =>
    THREE.MathUtils.clamp(z * Math.sin(yaw) - x * Math.cos(yaw), -IN_LANE, IN_LANE);

  return {
    set,
    surround(vehicle) {
      const street = rootOf(vehicle);
      if (set.parent) {
        const turn = yawOf(set.parent) - yawOf(vehicle) + turned;
        turned = Math.atan2(Math.sin(turn), Math.cos(turn));
        uniforms.heading.value.set(Math.cos(turned), Math.sin(turned));
        wanted = huesOf(street);
      } else {
        easeHues(hues, huesOf(street), 1);
        if (isPlain(street)) {
          mesh.geometry.dispose();
          mesh.geometry = shells(hull, LAYERS.low, floating);
          material.defines.POSTS = 2;
        }
      }
      vehicle.add(set);
    },
    thicken(level) {
      uniforms.level.value = level;
      set.visible = level > 0.001;
      const { count } = mesh.geometry.attributes.position;
      mesh.geometry.setDrawRange(level >= SOLID ? count - CORNERS : 0, count);
    },
    roll(metres, pace) {
      uniforms.run.value = metres;
      uniforms.rush.value = Math.abs(pace) * BLUR;
    },
    tick(dt) {
      uniforms.time.value += dt;
      const left = Math.exp(-CLEARS * dt);
      for (let i = 0; i < own.length; i++) own[i] = air[i] + (own[i] - air[i]) * left;
      uniforms.day.value = daylight(own);
      turned *= left;
      uniforms.heading.value.set(Math.cos(turned), Math.sin(turned));
      if (wanted) easeHues(hues, wanted, 1 - left);
      if (!set.parent) return;
      const yaw = yawOf(set.parent);
      uniforms.sunny.value = own[8] * Math.cos(yaw + turned) - own[9] * Math.sin(yaw + turned);
      uniforms.aside.value += (middleOf(set.parent, yaw) - uniforms.aside.value) * (1 - left);
    },
    dispose() {
      set.removeFromParent();
      mesh.geometry.dispose();
      material.dispose();
    },
  };
}
