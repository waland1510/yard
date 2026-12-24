import * as THREE from 'three';
import type { CabinLight, Spot } from './cabin-kit';

/** `pivots`: the cabin's x, and metres up the glass from its foot. */
export interface Wipers {
  pivots: readonly (readonly [x: number, y: number])[];
  length: number;
  from: number;
  to: number;
  seconds: number;
}

/** From upright, positive to the right. `sinceWiped` solves it for t. */
export function bladeAngle({ from, to, seconds }: Wipers, t: number) {
  return (from + to) / 2 - ((to - from) / 2) * Math.cos((t / seconds) * Math.PI);
}

const VERTEX = /* glsl */ `
varying vec2 vPane;
void main() {
  vPane = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;

const FRAGMENT = /* glsl */ `
varying vec2 vPane;
uniform float time;
uniform float wet;
uniform float still;
uniform vec3 cabSky;
uniform vec3 cabRoad;
uniform vec3 cabPassHue;
uniform vec3 glare;
uniform vec4 swing;
uniform vec4 pivots;
#define TURN 6.2831853

vec2 dropHash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973));
  q += dot(q, q.yzx + 33.33);
  return fract((q.xx + q.yz) * q.zy);
}

float sinceWiped(vec2 at) {
  float age = 60.0;
  float beat = 3.14159265 / swing.z;
  for (int i = 0; i < 2; i++) {
    vec2 from = at - (i == 0 ? pivots.xy : pivots.zw);
    float reach = length(from);
    float angle = atan(from.x, from.y);
    float share = (angle - 0.5 * (swing.x + swing.y)) / (0.5 * (swing.y - swing.x));
    if (swing.w <= 0.0 || abs(share) > 1.0 || reach > swing.w || reach < 0.1) continue;
    float phase = acos(clamp(-share, -1.0, 1.0));
    float one = mod(time * beat - phase, TURN) / beat;
    float two = mod(time * beat + phase, TURN) / beat;
    age = min(age, min(one, two));
  }
  return age;
}

float clumps(vec2 at) {
  vec2 id = floor(at);
  vec2 f = at - id;
  f *= f * (3.0 - 2.0 * f);
  return mix(
    mix(dropHash(id).x, dropHash(id + vec2(1.0, 0.0)).x, f.x),
    mix(dropHash(id + vec2(0.0, 1.0)).x, dropHash(id + 1.0).x, f.x),
    f.y
  );
}

vec4 beads(vec2 at, float size, float age, float share, float run, out vec2 fate) {
  vec2 cell = at / size;
  cell.y += run;
  vec2 id = floor(cell);
  vec2 luck = dropHash(id + size * 917.0);
  fate = dropHash(id.yx + 31.7);
  if (luck.x > share) return vec4(0.0);
  float landed = 0.15 + fate.x * 5.0;
  float bulk = 0.07 + 0.32 * fate.y * fate.y * fate.y;
  float radius = max(bulk * smoothstep(landed, landed + 0.12, age), 1e-3);
  vec2 off = fract(cell) - 0.5 - (dropHash(id + 71.3) - 0.5) * 2.0 * (0.46 - bulk * 1.2);
  off.y *= 0.86;
  float bearing = atan(off.y, off.x);
  float ragged = 1.0 + 0.13 * sin(bearing * 2.0 + luck.y * 40.0) + 0.08 * sin(bearing * 3.0 + fate.x * 40.0);
  float far = length(off) * ragged / radius;
  float edge = fwidth(cell.x) / radius;
  float cover = (1.0 - smoothstep(1.0 - edge, 1.0 + edge, far)) * step(0.02, radius);
  return vec4(off / radius, far, cover);
}

void main() {
  vec2 at = vPane;
  vec3 colour = vec3(0.0);
  float cover = 0.0;
  if (wet > 0.0) {
    float age = sinceWiped(at);
    float film = smoothstep(0.0, 0.05, age) * (1.0 - smoothstep(0.05, 0.22, age));
    float crowd = 0.35 + 1.1 * clumps(at * 7.0);
    for (int i = 0; i < 3; i++) {
      float size = i == 0 ? 0.04 : i == 1 ? 0.021 : 0.011;
      float share = (i == 0 ? 0.16 : i == 1 ? 0.4 : 0.6) * crowd;
      float run = i == 0 && still < 0.5 ? time * 0.4 * dropHash(vec2(floor(at.x / size), 4.0)).x : 0.0;
      vec2 fate;
      vec4 bead = beads(at + float(i) * 0.37, size, age, share, run, fate);
      if (bead.w <= 0.0) continue;
      vec2 n = bead.xy;
      float up = -n.y * 0.5 + 0.5;
      vec3 inside = mix(cabRoad * 0.5 + cabSky * 0.04, cabSky * 0.62, smoothstep(0.3, 1.0, up));
      inside *= mix(1.0, 0.5, smoothstep(0.7, 1.0, bead.z));
      float spark = 1.0 - smoothstep(0.05, 0.3, length(n - vec2(0.7 * fate.x - 0.35, 0.42)));
      inside += (cabSky * 0.5 + cabPassHue * 0.6) * spark * smoothstep(0.35, 0.8, fate.y);
      colour = mix(colour, inside, bead.w);
      cover = max(cover, bead.w * mix(0.42, 0.78, fate.y));
    }
    float mist = film * 0.12 + 0.07 * smoothstep(1.5, 8.0, age);
    colour = mix(cabSky * 0.5, colour, cover / max(cover + mist * (1.0 - cover), 1e-3));
    cover = cover + mist * (1.0 - cover);
  } else {
    float smear = 0.5 + 0.5 * sin((at.x + at.y * 0.7) * 5.2 + sin(at.y * 9.0) * 0.4);
    cover = 0.014 + 0.028 * smear * smear;
    colour = cabSky;
    float tube = (1.0 - smoothstep(0.006, 0.03, abs(at.y - 0.52))) * smoothstep(0.04, 0.09, abs(fract(at.x * 0.8 + 0.12) - 0.5));
    colour += glare * (tube * 2.4 + 0.16 * smoothstep(0.0, 0.7, at.y));
    cover = max(cover, dot(glare, vec3(0.33)) * (0.24 * tube + 0.05));
  }
  gl_FragColor = vec4(colour, cover);
}`;

interface PaneWeather {
  raining?: boolean;
  steady?: boolean;
  wipers?: Wipers;
  glare?: number;
}

/** `corners` run anticlockwise from the lower left, as seen from inside. */
export class Pane {
  readonly mesh: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
  private readonly time = { value: 0 };

  constructor(
    corners: readonly [Spot, Spot, Spot, Spot],
    light: CabinLight,
    { raining = false, steady = false, wipers, glare = 0 }: PaneWeather
  ) {
    const spots = corners.map((corner) => new THREE.Vector3(...corner));
    const middle = spots[0].clone().lerp(spots[1], 0.5);
    const tall = spots[3].clone().lerp(spots[2], 0.5).distanceTo(middle);
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute(
      'position',
      new THREE.Float32BufferAttribute(
        spots.flatMap((spot) => spot.toArray()),
        3
      )
    );
    geometry.setAttribute(
      'uv',
      new THREE.Float32BufferAttribute(
        [corners[0][0], 0, corners[1][0], 0, corners[2][0], tall, corners[3][0], tall],
        2
      )
    );
    geometry.setIndex([0, 1, 2, 0, 2, 3]);
    const [one, two] = wipers?.pivots ?? [];
    const material = new THREE.ShaderMaterial({
      uniforms: {
        time: this.time,
        wet: { value: raining ? 1 : 0 },
        still: { value: steady ? 1 : 0 },
        cabSky: light.sky,
        cabRoad: light.road,
        cabPassHue: light.passHue,
        glare: { value: new THREE.Color(glare) },
        swing: {
          value: wipers
            ? new THREE.Vector4(wipers.from, wipers.to, wipers.seconds, wipers.length)
            : new THREE.Vector4(-1, 1, 1, 0),
        },
        pivots: { value: new THREE.Vector4(...(one ?? [0, 0]), ...(two ?? one ?? [0, 0])) },
      },
      vertexShader: VERTEX,
      fragmentShader: FRAGMENT,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    this.mesh = new THREE.Mesh(geometry, material);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 20;
  }

  tick(seconds: number) {
    this.time.value = seconds;
  }
}
