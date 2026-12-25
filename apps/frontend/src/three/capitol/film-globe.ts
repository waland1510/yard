import * as THREE from 'three';
import { BOWL, BOX, DRUM, SPIRE } from '../aerial-sights';
import { makeRng, pickFloat } from '../rng';
import { GLOBE } from './film-map';
import { GOLD, HOLOGRAM, JET, MARBLE, Mason, marblePaint, STONE, type Triple } from './film-marble';

/** The arena: a weather all of its own under glass, on a stand that somebody has to wind up. */
const GLASS = { radius: 9.2, middle: 9.4 } as const;
const FLOOR = 4.4;
const SNOW = 0xeaf6f4;
const PINE = 0x2f7f69;
const facing = Math.atan2(0 - GLOBE.x, 4 - GLOBE.z);

function pine(m: Mason, [x, y, z]: Triple, size: number) {
  for (const [wide, up, tall] of [
    [0.52, 0.2, 0.72],
    [0.4, 0.62, 0.66],
    [0.26, 1.02, 0.62],
  ])
    m.put(SPIRE, PINE, [x, y + up * size, z], [wide * size, tall * size, wide * size]);
  m.put(SPIRE, SNOW, [x, y + 1.3 * size, z], [0.16 * size, 0.36 * size, 0.16 * size]);
}

function island(m: Mason) {
  const rng = makeRng(0x610);
  m.turned(
    [
      [0.01, FLOOR + 1.5],
      [2.2, FLOOR + 1.25],
      [4.6, FLOOR + 0.5],
      [7.6, FLOOR + 0.1],
    ],
    SNOW
  );
  const ground = (r: number) => FLOOR + 1.42 - 0.032 * r * r;
  for (let i = 0; i < (m.fine ? 46 : 16); i++) {
    const [turn, out] = [rng() * Math.PI * 2, pickFloat(rng, 2.3, 6.2)];
    if (Math.abs(turn - facing) < 0.5) continue;
    pine(m, [Math.sin(turn) * out, ground(out) - 0.1, Math.cos(turn) * out], pickFloat(rng, 0.85, 1.7));
  }
  const top = FLOOR + 1.35;
  for (let i = 0; i < 6; i++) {
    const lean = i * 0.09;
    m.put(DRUM, i % 2 ? 0xf0f3ea : 0x2c8f95, [lean, top + i * 0.72, 0], [0.62 - i * 0.05, 0.74, 0.62 - i * 0.05]);
  }
  m.put(DRUM, JET, [0.56, top + 4.32, 0], [0.55, 0.1, 0.55]);
  m.put(DRUM, 0xfff2c4, [0.56, top + 4.42, 0], [0.3, 0.5, 0.3], [0, 0, 0], m.bright);
  m.put(SPIRE, GOLD, [0.56, top + 4.92, 0], [0.5, 0.55, 0.5]);
}

export function standGlobe(m: Mason) {
  m.stand({ x: GLOBE.x, z: GLOBE.z, turn: 0 });
  m.turned(
    [
      [11.6, 0],
      [11.6, 0.7],
      [10.8, 0.9],
      [10.2, 1.1],
      [9.3, 2.6],
      [8.8, 3.4],
      [9.3, 3.7],
      [9.3, 4.2],
      [7.4, 4.5],
    ],
    MARBLE
  );
  m.turned(
    [
      [9.45, 3.62],
      [9.6, 3.92],
      [9.45, 4.24],
    ],
    GOLD
  );
  m.round(28, 10.05, ([x, z], turn) => {
    m.put(BOX, STONE, [x, 0.9, z], [0.5, 1.9, 0.5], [0, turn, 0]);
    m.lamp([Math.sin(turn + 0.112) * 9.95, 1.15, Math.cos(turn + 0.112) * 9.95], [0.75, 0.9, 0.12], 0xffdf94, turn);
  });
  const ribs = m.fine ? 9 : 6;
  for (let i = 0; i < ribs; i++) {
    const rib = new THREE.TorusGeometry(GLASS.radius, 0.09, 4, m.fine ? 40 : 20, Math.PI * 1.66);
    rib.rotateZ(-Math.PI * 0.33);
    rib.rotateY((i / ribs) * Math.PI * 2);
    m.put(rib, GOLD, [0, GLASS.middle, 0], [1, 1, 1]);
    rib.dispose();
  }
  m.put(BOWL, GOLD, [0, GLASS.middle + GLASS.radius - 0.35, 0], [1.5, 0.8, 1.5]);
  m.put(SPIRE, GOLD, [0, GLASS.middle + GLASS.radius + 0.3, 0], [0.35, 1.7, 0.35]);
  m.lamp([0, GLASS.middle + GLASS.radius + 1.9, 0], [0.3, 0.3, 0.3], HOLOGRAM);
  island(m);
}

/** The key in its side. It never stops, because nobody dares to ask what happens then. */
function windingKey(fine: boolean) {
  const m = new Mason(fine);
  m.stand({ x: 0, z: 0, turn: 0 });
  m.put(DRUM, GOLD, [0, 0, 0], [0.42, 2.6, 0.42], [Math.PI / 2, 0, 0]);
  m.put(DRUM, GOLD, [0, 0, 1.1], [0.75, 0.3, 0.75], [Math.PI / 2, 0, 0]);
  const loop = new THREE.TorusGeometry(0.95, 0.24, fine ? 8 : 5, fine ? 24 : 12);
  for (const side of [-1, 1]) m.put(loop, GOLD, [side * 1.12, 0, 2.7], [1, 1.1, 1]);
  loop.dispose();
  const key = new THREE.Mesh(m.finish(1.1), marblePaint());
  key.name = 'winding-key';
  key.rotation.order = 'YXZ';
  key.position.set(GLOBE.x + Math.sin(facing) * 9.6, 2.5, GLOBE.z + Math.cos(facing) * 9.6);
  key.rotation.y = facing;
  return key;
}

function weather(fine: boolean) {
  const rng = makeRng(0x5e0);
  const count = fine ? 520 : 200;
  const [at, nature] = [new Float32Array(count * 3), new Float32Array(count * 2)];
  for (let i = 0; i < count; i++) {
    const [turn, out] = [rng() * Math.PI * 2, Math.sqrt(rng()) * 7.6];
    at.set([Math.cos(turn) * out, rng() * 13, Math.sin(turn) * out], i * 3);
    nature.set([rng(), pickFloat(rng, 0.12, 0.26)], i * 2);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(at, 3));
  geometry.setAttribute('nature', new THREE.BufferAttribute(nature, 2));
  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: { time: { value: 0 }, tall: { value: 1 } },
    vertexShader: `
      uniform float time;
      uniform float tall;
      attribute vec2 nature;
      varying float vLight;
      void main() {
        vec3 at = position;
        at.y = mod(position.y - time * (0.5 + nature.x * 0.5), 13.0);
        float angle = time * 0.16 + nature.x * 0.7;
        at.xz = mat2(cos(angle), sin(angle), -sin(angle), cos(angle)) * at.xz;
        at.y += ${(GLASS.middle - 4.4).toFixed(1)};
        float out1 = length(at - vec3(0.0, ${GLASS.middle.toFixed(1)}, 0.0));
        vLight = 1.0 - smoothstep(${(GLASS.radius - 1.6).toFixed(1)}, ${(GLASS.radius - 0.3).toFixed(1)}, out1);
        vec4 view = modelViewMatrix * vec4(at, 1.0);
        gl_Position = projectionMatrix * view;
        gl_PointSize = vLight > 0.01 ? max(1.0, nature.y * tall * projectionMatrix[1][1] / max(-view.z, 1.0)) : 0.0;
      }`,
    fragmentShader: `
      varying float vLight;
      void main() {
        float away = length(gl_PointCoord - 0.5);
        gl_FragColor = vec4(vec3(0.6, 0.8, 0.82) * vLight * (1.0 - smoothstep(0.2, 0.5, away)), 1.0);
      }`,
  });
  const snow = new THREE.Points(geometry, material);
  snow.name = 'globe-snow';
  const size = new THREE.Vector2();
  snow.onBeforeRender = (renderer) => {
    material.uniforms.tall.value = renderer.getDrawingBufferSize(size).y * 0.5;
  };
  return { snow, material };
}

/** Bright at the rim, a reflection of the last light, a lamp going round and one bad pane. */
function glassShell(fine: boolean) {
  const geometry = new THREE.SphereGeometry(GLASS.radius, fine ? 48 : 24, fine ? 32 : 16);
  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: { time: { value: 0 } },
    vertexShader: `
      varying vec3 vOut;
      varying vec3 vView;
      void main() {
        vOut = normal;
        vec4 world = modelMatrix * vec4(position, 1.0);
        vView = cameraPosition - world.xyz;
        gl_Position = projectionMatrix * viewMatrix * world;
      }`,
    fragmentShader: `
      uniform float time;
      varying vec3 vOut;
      varying vec3 vView;
      void main() {
        vec3 face = normalize(vOut), eye = normalize(vView);
        float rim = 1.0 - clamp(dot(face, eye), 0.0, 1.0);
        rim *= rim * rim;
        vec3 shine = reflect(-eye, face);
        float dusk = smoothstep(0.6, 1.0, dot(shine, normalize(vec3(-0.5, 0.5, 0.72))));
        float around = atan(face.x, face.z), beat = fract(time * 0.21);
        float pane = step(abs(around - ${(facing - 0.62).toFixed(3)}), 0.17) * step(abs(face.y - 0.32), 0.13);
        float bad = pane * (beat < 0.3 ? step(0.45, fract(sin(floor(time * 13.0)) * 43758.5)) : 0.25);
        float beam = smoothstep(0.965, 1.0, cos(around - time * 0.55)) * smoothstep(0.0, 0.25, face.y) * (1.0 - smoothstep(0.35, 0.6, face.y));
        vec3 colour = vec3(0.3, 0.86, 0.86) * (0.035 + rim * 0.85) + vec3(1.0, 0.92, 0.72) * (dusk * dusk * 0.4 + beam * 0.32);
        gl_FragColor = vec4(colour + vec3(0.5, 0.95, 0.92) * bad * 0.6, 1.0);
      }`,
  });
  const shell = new THREE.Mesh(geometry, material);
  shell.name = 'globe-glass';
  shell.renderOrder = 2;
  return { shell, material };
}

export function buildGlobe(group: THREE.Group, fine: boolean) {
  const key = windingKey(fine);
  const [flakes, glass] = [weather(fine), glassShell(fine)];
  flakes.snow.position.set(GLOBE.x, 0, GLOBE.z);
  glass.shell.position.set(GLOBE.x, GLASS.middle, GLOBE.z);
  group.add(key, flakes.snow, glass.shell);
  return (t: number) => {
    key.rotation.z = t * 0.5;
    flakes.material.uniforms.time.value = t;
    glass.material.uniforms.time.value = t;
  };
}
