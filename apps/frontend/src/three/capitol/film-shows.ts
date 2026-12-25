import * as THREE from 'three';
import { BOWL, BOX, DRUM, POLE, SPIRE } from '../aerial-sights';
import { paintTexture } from '../canvas-textures';
import type { CityStage } from '../city-look';
import { hazeUniforms } from '../night-scale';
import { SITES } from './film-map';
import { GOLD, HOLOGRAM, JET, MARBLE, Mason, marblePaint } from './film-marble';
import { HAZE } from './film-paint';
import { LAMPLIGHTER, SCREENS } from './film-town';

const BALL = new THREE.SphereGeometry(1, 12, 8);
const MOON = new THREE.TorusGeometry(0.34, 0.11, 6, 14, Math.PI * 1.25);

/** What rides on the floats: a whale, a moon, a ship, a parasol, a cake and a swan, looking along +x. */
const FLOATS: readonly ((m: Mason) => void)[] = [
  (m) => {
    m.put(BALL, 0x4fb3c4, [0, 0.52, 0], [0.5, 0.27, 0.25]);
    m.put(BALL, 0x4fb3c4, [-0.56, 0.68, 0], [0.12, 0.05, 0.27]);
    m.put(BOWL, 0xe9f7f5, [0.2, 0.78, 0], [0.07, 0.24, 0.07]);
  },
  (m) => {
    m.put(MOON, 0xffe6a2, [0, 0.76, 0], [1, 1, 1], [0, 0, 0.9], m.bright);
    m.put(BALL, MARBLE, [-0.32, 0.4, 0], [0.24, 0.14, 0.2]);
    m.put(BALL, MARBLE, [0.24, 0.38, 0], [0.28, 0.12, 0.2]);
  },
  (m) => {
    m.put(BALL, 0x7a5fb8, [0, 0.34, 0], [0.52, 0.18, 0.2]);
    m.post(GOLD, [0, 0.4, 0], 0.022, 0.86);
    m.put(BOX, 0xf3efe0, [-0.02, 0.62, 0], [0.5, 0.48, 0.03], [0, 0.3, 0]);
  },
  (m) => {
    m.post(GOLD, [0, 0.3, 0], 0.024, 0.7);
    m.put(SPIRE, 0x39a596, [0, 0.8, 0], [0.5, 0.34, 0.5]);
    m.round(8, 0.46, ([x, z]) => m.lamp([x, 0.72, z], [0.05, 0.07, 0.05], 0xfff0bf));
  },
  (m) => {
    m.put(DRUM, 0xe3e6d8, [0, 0.3, 0], [0.34, 0.2, 0.34]);
    m.put(DRUM, 0x8f79c9, [0, 0.5, 0], [0.25, 0.2, 0.25]);
    m.put(DRUM, 0xe3e6d8, [0, 0.7, 0], [0.16, 0.2, 0.16]);
    m.lamp([0, 0.9, 0], [0.05, 0.16, 0.05]);
  },
  (m) => {
    m.put(BALL, 0xe9ece2, [-0.06, 0.46, 0], [0.38, 0.2, 0.24]);
    m.rod(0xe9ece2, [0.24, 0.5, 0], [0.34, 0.9, 0], 0.055);
    m.put(BALL, 0xe9ece2, [0.38, 0.94, 0], [0.12, 0.08, 0.08]);
    m.put(BOX, GOLD, [0.52, 0.91, 0], [0.12, 0.03, 0.05]);
  },
];

/** Round and round the column, at the speed of somebody waving. */
function parade(group: THREE.Group, fine: boolean) {
  const m = new Mason(fine);
  const count = fine ? 12 : 8;
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2;
    m.stand({ x: Math.sin(angle) * 3.4, z: Math.cos(angle) * 3.4, turn: angle });
    m.put(BOX, i % 2 ? 0x2c5f66 : 0x3f3d6b, [0, 0.06, 0], [1.3, 0.2, 0.62]);
    m.put(BOX, GOLD, [0, 0.25, 0], [1.34, 0.04, 0.66]);
    for (const side of [-1, 1])
      for (let k = 0; k < 5; k++)
        m.lamp([(k - 2) * 0.27, 0.14, side * 0.32], [0.06, 0.06, 0.02], k % 2 ? HOLOGRAM : 0xfff0bf);
    FLOATS[i % FLOATS.length](m);
  }
  const ring = new THREE.Mesh(m.finish(1), marblePaint());
  ring.name = 'parade';
  ring.position.set(SITES.parade.x, 0.03, SITES.parade.z);
  group.add(ring);
  return (t: number) => {
    ring.rotation.y = t * 0.11;
  };
}

/** The man who makes the sundial work after dark. */
function lamplighter(group: THREE.Group, fine: boolean) {
  const m = new Mason(fine);
  m.stand({ x: 0, z: 0, turn: 0 });
  const r = LAMPLIGHTER.radius;
  m.put(POLE, 0x3f3d6b, [0, 0.1, r], [0.07, 0.34, 0.07]);
  m.put(BALL, 0xe9c9a4, [0, 0.52, r], [0.07, 0.08, 0.07]);
  m.put(SPIRE, JET, [0, 0.56, r], [0.1, 0.24, 0.1]);
  m.rod(JET, [0.1, 0.14, r], [0.16, 1.15, r - 0.1], 0.018);
  m.lamp([0.16, 1.15, r - 0.12], [0.17, 0.2, 0.17], 0xffefb8);
  const man = new THREE.Mesh(m.finish(1), marblePaint());
  man.name = 'lamplighter';
  man.position.set(LAMPLIGHTER.x, 0, LAMPLIGHTER.z);
  group.add(man);
  return (t: number) => {
    man.rotation.y = -t * 0.16;
  };
}

const PICTURES = 4;

/** What is on: applause, a test card, the weather in the globe, and an apology. */
function programme() {
  return paintTexture(1024, 256, (ctx) => {
    const wide = 1024 / PICTURES;
    ['#0d3b44', '#0b2024', '#113f3c', '#241c4a'].forEach((back, i) => {
      ctx.fillStyle = back;
      ctx.fillRect(i * wide, 0, wide, 256);
    });
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffe9a8';
    ctx.font = '900 46px "Avenir Next Condensed", "Arial Narrow", sans-serif';
    ctx.fillText('PLEASE', wide * 0.5, 96, wide - 20);
    ctx.fillText('APPLAUD', wide * 0.5, 152, wide - 20);
    ['#e9efe6', '#f0d66e', '#58d6d2', '#62c58c', '#a689e0', '#4a78c8'].forEach((bar, i) => {
      ctx.fillStyle = bar;
      ctx.fillRect(wide + 20 + (i * (wide - 40)) / 6, 34, (wide - 40) / 6, 188);
    });
    ctx.strokeStyle = '#c9fff6';
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.arc(wide * 2.5, 120, 66, 0, Math.PI * 2);
    ctx.moveTo(wide * 2.5 - 62, 206);
    ctx.lineTo(wide * 2.5 + 62, 206);
    ctx.stroke();
    ctx.fillStyle = '#c9fff6';
    for (const [x, y] of [
      [-28, 92],
      [10, 74],
      [32, 116],
      [-10, 128],
      [-36, 146],
      [16, 156],
    ])
      ctx.fillRect(wide * 2.5 + x, y, 10, 10);
    ctx.fillStyle = '#e8dcff';
    ctx.font = '800 38px "Avenir Next Condensed", "Arial Narrow", sans-serif';
    ctx.fillText('NOTHING HAS', wide * 3.5, 96, wide - 20);
    ctx.fillText('GONE WRONG', wide * 3.5, 146, wide - 20);
  });
}

function screens(group: THREE.Group, keep: CityStage['keep']) {
  const { arc, radius, turn: middle, count } = SCREENS;
  const material = new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms: { time: { value: 0 }, map: { value: keep(programme()) }, ...hazeUniforms(HAZE, [52, 210]) },
    vertexShader: `
      attribute float seat;
      varying vec2 vUv;
      varying float vSeat;
      varying float vDepth;
      void main() {
        vUv = uv;
        vSeat = seat;
        vec4 view = viewMatrix * modelMatrix * instanceMatrix * vec4(position, 1.0);
        vDepth = -view.z;
        gl_Position = projectionMatrix * view;
      }`,
    fragmentShader: `
      uniform sampler2D map;
      uniform float time;
      uniform vec3 haze;
      uniform vec2 hazeRange;
      varying vec2 vUv;
      varying float vSeat;
      varying float vDepth;
      void main() {
        float seat = floor(vSeat + 0.5);
        float shown = floor(mod(time / 3.4 + seat * 1.37, ${PICTURES.toFixed(1)}));
        float roll = seat == 4.0 ? fract(time * 0.31) : 0.0;
        vec2 at = vec2((clamp(vUv.x, 0.01, 0.99) + shown) / ${PICTURES.toFixed(1)}, fract(vUv.y + roll));
        vec3 colour = texture2D(map, at).rgb * 1.25 + vec3(0.02, 0.07, 0.07);
        colour *= gl_FrontFacing ? 1.0 : 0.12;
        gl_FragColor = vec4(mix(colour, haze, smoothstep(hazeRange.x, hazeRange.y, vDepth)), 1.0);
      }`,
  });
  const geometry = new THREE.PlaneGeometry(1, 1);
  const wall = new THREE.InstancedMesh(geometry, material, count * 2);
  wall.name = 'screens';
  const pose = new THREE.Object3D();
  const seats = new Float32Array(count * 2);
  for (let i = 0; i < count * 2; i++) {
    const [column, row] = [i % count, Math.floor(i / count)];
    const turn = middle + ((column + 0.5) / count - 0.5) * arc;
    const { x, z } = SITES.screens;
    pose.position.set(x + Math.sin(turn) * radius, 0.95 + row * 1.42, z + Math.cos(turn) * radius);
    pose.rotation.set(0, turn + Math.PI, 0);
    pose.scale.set(((arc * radius) / count) * 0.94, 1.34, 1);
    pose.updateMatrix();
    wall.setMatrixAt(i, pose.matrix);
    seats[i] = i;
  }
  geometry.setAttribute('seat', new THREE.InstancedBufferAttribute(seats, 1));
  group.add(wall);
  return (t: number) => {
    material.uniforms.time.value = t;
  };
}

/** Outside the ring line, so that no beam ever crosses the route. */
const SEARCHLIGHTS: readonly (readonly [x: number, z: number])[] = [
  [-70, 6],
  [-69, 26],
  [-30, -59],
  [6, -60],
  [44, -54],
  [72, -24],
  [72, 20],
  [30, 56],
  [-30, 56],
];

function searchlights(group: THREE.Group, fine: boolean) {
  const geometry = new THREE.CylinderGeometry(1.5, 0.12, 30, fine ? 14 : 8, 1, true).translate(0, 15, 0);
  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: { time: { value: 0 } },
    vertexShader: `
      uniform float time;
      varying float vUp;
      varying float vEdge;
      void main() {
        vec4 foot = instanceMatrix[3];
        float seed = foot.x * 0.37 + foot.z * 0.61;
        float lean = 0.34 + 0.16 * sin(time * 0.23 + seed), swing = time * 0.17 + seed;
        vec3 up = normalize(vec3(sin(lean) * cos(swing), cos(lean), sin(lean) * sin(swing)));
        vec3 side = normalize(cross(up, vec3(0.0, 0.0, 1.0)));
        vec3 other = cross(side, up);
        vec3 outward = normalize(side * position.x + other * position.z);
        vec3 world = foot.xyz + side * position.x + up * position.y + other * position.z;
        vUp = uv.y;
        vEdge = abs(dot(outward, normalize(cameraPosition - world)));
        gl_Position = projectionMatrix * viewMatrix * vec4(world, 1.0);
      }`,
    fragmentShader: `
      varying float vUp;
      varying float vEdge;
      void main() {
        float fade = 1.0 - clamp(vUp, 0.0, 1.0);
        gl_FragColor = vec4(vec3(0.62, 0.9, 0.9) * fade * fade * vEdge * vEdge * 0.2, 1.0);
      }`,
  });
  const beams = new THREE.InstancedMesh(geometry, material, SEARCHLIGHTS.length);
  beams.name = 'searchlights';
  beams.frustumCulled = false;
  const pose = new THREE.Matrix4();
  SEARCHLIGHTS.forEach(([x, z], i) => {
    beams.setMatrixAt(i, pose.makeTranslation(x, 0.2, z));
  });
  group.add(beams);
  return (t: number) => {
    material.uniforms.time.value = t;
  };
}

export function buildShows({ group, plan, keep }: CityStage) {
  const fine = plan !== null;
  const shows = [parade(group, fine), lamplighter(group, fine), screens(group, keep), searchlights(group, fine)];
  return (t: number) => {
    for (const show of shows) show(t);
  };
}
