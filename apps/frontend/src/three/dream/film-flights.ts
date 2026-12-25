import * as THREE from 'three';
import { glowTexture } from '../night-sky';
import { makeRng, pickFloat, pickFrom } from '../rng';
import { dollPaint } from './film-dusk';
import { type Point, Toybox } from './film-toybox';

type Rng = () => number;

/** Over the water, so that they never hang between the camera and the route. */
const BALLOONS: readonly (readonly [x: number, y: number, z: number, size: number])[] = [
  [-68, 7, -62, 2.6],
  [-84, 10, 4, 2.3],
  [-46, 7, -64, 2.5],
  [-20, 8.5, -60, 2],
  [6, 6.5, -66, 2.6],
  [34, 8, -63, 2.3],
  [64, 7.5, -68, 2.4],
  [-78, 8, 26, 2],
];
const SILKS = [
  [0xff9cc4, 0xfff4e4],
  [0xffc46a, 0xff8a6a],
  [0x9fe6d8, 0xfff4e4],
  [0xc9b2ff, 0xffd9e6],
] as const;

function silk(fine: boolean, [one, other]: readonly [number, number]) {
  const box = new Toybox(fine);
  const gores = fine ? 16 : 8;
  const skin = new THREE.SphereGeometry(1, gores, fine ? 12 : 7).toNonIndexed();
  const { position } = skin.attributes;
  const [colours, tone] = [new Float32Array(position.count * 3), new THREE.Color()];
  for (let i = 0; i < position.count; i += 3) {
    const [x, z] = [0, 1, 2].reduce(([u, v], k) => [u + position.getX(i + k), v + position.getZ(i + k)], [0, 0]);
    const gore = Math.floor(((Math.atan2(z, x) + Math.PI) / (Math.PI * 2)) * gores * 0.999);
    tone.set(gore % 2 ? one : other);
    for (let k = 0; k < 3; k++) tone.toArray(colours, (i + k) * 3);
  }
  for (let i = 0; i < position.count; i++) {
    const y = position.getY(i);
    const pinch = y < 0 ? 1 + y * 0.42 : 1;
    position.setXYZ(i, position.getX(i) * pinch, y * (y < 0 ? 1.28 : 1), position.getZ(i) * pinch);
  }
  skin.setAttribute('color', new THREE.BufferAttribute(colours, 3));
  box.model(skin, 0xffffff, [0, 0, 0], [1, 1, 1]);
  skin.dispose();
  box.box(0xd99a5a, [0, -1.9, 0], [0.32, 0.26, 0.32]);
  for (const x of [-0.15, 0.15])
    for (const z of [-0.15, 0.15]) box.rod(0xfff8f0, [x, -1.65, z], [x * 2.4, -1.12, z * 2.4], 0.012);
  const { plaster } = box.shapes();
  return plaster ?? new THREE.BufferGeometry();
}

function balloons(group: THREE.Group, fine: boolean) {
  const flights = SILKS.map((colours, kind) => {
    const mine = BALLOONS.filter((_, i) => i % SILKS.length === kind);
    const mesh = new THREE.InstancedMesh(silk(fine, colours), dollPaint({ clear: 1.8 }), mine.length);
    mesh.name = 'balloons';
    mesh.frustumCulled = false;
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    group.add(mesh);
    return { mesh, mine };
  });
  const pose = new THREE.Object3D();
  return (t: number) => {
    for (const { mesh, mine } of flights) {
      mine.forEach(([x, y, z, size], i) => {
        pose.position.set(x + 1.8 * Math.sin(t * 0.05 + x), y + 0.6 * Math.sin(t * 0.2 + z), z);
        pose.rotation.set(0, t * 0.05 + x, 0.04 * Math.sin(t * 0.5 + x));
        pose.scale.setScalar(size);
        pose.updateMatrix();
        mesh.setMatrixAt(i, pose.matrix);
      });
      mesh.instanceMatrix.needsUpdate = true;
    }
  };
}

const LAP = { x: -6, z: -8, wide: 72, deep: 58, high: 8.6, speed: 0.026, start: 3.55 } as const;

function airship(group: THREE.Group, fine: boolean) {
  const box = new Toybox(fine);
  const [HULL, ROSE, GOLD] = [0xffe2ec, 0xe8649f, 0xf6c45c];
  box.ball(HULL, [0, 0, 0], [1, 1, 2.7]);
  for (const z of [-1.7, -0.85, 0.85, 1.7]) {
    const r = Math.sqrt(1 - (z / 2.7) ** 2) * 1.01;
    box.put('ring', ROSE, [0, 0, z], [r, 0.7, r], [Math.PI / 2, 0, 0]);
  }
  for (const side of [-1, 1]) {
    box.put('heart', ROSE, [side * 0.97, 0.05, 0], [1.1, 1.05, 0.08], [0, Math.PI / 2, 0]);
    box.put('box', ROSE, [side * 0.75, 0, -2.3], [1, 0.06, 0.8]);
  }
  box.put('box', ROSE, [0, 0.2, -2.3], [0.06, 1.1, 0.8]);
  box.box(GOLD, [0, -1.3, 0.2], [0.42, 0.34, 1.1]);
  const ship = box.unpack('airship');
  for (const part of ship.children) part.frustumCulled = false;
  ship.scale.setScalar(1.7);
  group.add(ship);
  return (t: number) => {
    const angle = LAP.start + t * LAP.speed;
    ship.position.set(LAP.x + Math.cos(angle) * LAP.wide, LAP.high, LAP.z + Math.sin(angle) * LAP.deep);
    ship.rotation.y = Math.atan2(-Math.sin(angle) * LAP.wide, Math.cos(angle) * LAP.deep);
  };
}

interface Spark {
  at: Point;
  way: Point;
  colour: number;
  /** When it goes off, how long it takes and, for the stardust, how far behind the airship it hangs. */
  phase: number;
  lag: number;
  girth: number;
}

const SHELLS = [0xffb838, 0x38d8ff, 0xb070ff, 0xff6a5a, 0x7dffb0, 0xffe9a0];

/** One rocket bursts at each place in turn, off the beach and over the harbour. */
const BURSTS: readonly Point[] = [
  [-72, 8, -54],
  [-56, 9.5, -64],
  [-86, 8.5, -10],
  [-30, 7.5, -62],
  [-84, 7.5, 32],
  [4, 9, -60],
  [38, 7.5, -62],
  [-72, 9, 54],
];

function rockets(rng: Rng, fine: boolean): Spark[] {
  return BURSTS.flatMap((at, i) => {
    const colours = [pickFrom(rng, SHELLS), pickFrom(rng, SHELLS)];
    return Array.from({ length: fine ? 130 : 60 }, (_, k) => {
      const [turn, rise] = [rng() * Math.PI * 2, rng() * 2 - 1];
      const flat = Math.sqrt(1 - rise * rise);
      const reach = (k % 3 ? 4 : 2.3) * pickFloat(rng, 0.92, 1.06);
      return {
        at,
        way: [Math.cos(turn) * flat * reach, rise * reach, Math.sin(turn) * flat * reach] as const,
        colour: colours[k % 3 ? 0 : 1],
        phase: (i * 0.31) % 1,
        lag: -1,
        girth: pickFloat(rng, 0.5, 0.85),
      };
    });
  });
}

const stardust = (rng: Rng, fine: boolean): Spark[] =>
  Array.from({ length: fine ? 240 : 110 }, () => {
    const lag = rng() ** 1.5;
    const loose = 0.3 + lag * 1.3;
    return {
      at: [pickFloat(rng, -loose, loose), pickFloat(rng, -loose, loose) - lag * 1.6, pickFloat(rng, -loose, loose)],
      way: [0, 0, 0],
      colour: pickFrom(rng, [0xffe9b0, 0xffffff, 0xffb2dc, 0xaef4ff]),
      phase: rng(),
      lag,
      girth: pickFloat(rng, 0.35, 0.8),
    };
  });

/** Stardust behind the airship and rockets by the sea, in one go. The higher the camera, the bigger the show. */
function sparks(group: THREE.Group, fine: boolean, glow: THREE.Texture) {
  const rng = makeRng(0xf12e);
  const all = [...rockets(rng, fine), ...stardust(rng, fine)];
  const geometry = new THREE.BufferGeometry();
  const tone = new THREE.Color();
  const attribute = (name: string, size: number, of: (spark: Spark) => readonly number[]) =>
    geometry.setAttribute(name, new THREE.Float32BufferAttribute(all.flatMap(of), size));
  attribute('position', 3, ({ at }) => at);
  attribute('way', 3, ({ way }) => way);
  attribute('tone', 3, ({ colour }) => tone.set(colour).toArray());
  attribute('nature', 3, ({ phase, lag, girth }) => [phase, lag, girth]);
  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: { time: { value: 0 }, glow: { value: glow }, tall: { value: 1 } },
    vertexShader: `
      uniform float time;
      uniform float tall;
      attribute vec3 way;
      attribute vec3 tone;
      attribute vec3 nature;
      varying vec3 vTone;
      void main() {
        vec3 at = position;
        float light;
        if (nature.y < 0.0) {
          float age = fract(time / 6.5 + nature.x) * 6.5;
          float open = 1.0 - exp(-max(age, 0.0) * 2.6);
          at += way * open - vec3(0.0, 0.32 * age * age, 0.0);
          light = step(age, 3.2) * (1.0 - smoothstep(1.1, 3.0, age)) * (0.75 + 0.25 * sin(time * 24.0 + way.x * 9.0));
          light *= mix(0.7, 1.9, smoothstep(17.5, 26.0, cameraPosition.y));
        } else {
          float angle = ${LAP.start.toFixed(2)} + time * ${LAP.speed} - 0.045 - nature.y * 0.34;
          at += vec3(${LAP.x.toFixed(1)}, ${LAP.high}, ${LAP.z.toFixed(1)});
          at.xz += vec2(cos(angle) * ${LAP.wide.toFixed(1)}, sin(angle) * ${LAP.deep.toFixed(1)});
          float twinkle = 0.5 + 0.5 * sin(time * 5.0 + nature.x * 50.0);
          light = (1.0 - nature.y) * (0.35 + 1.5 * twinkle * twinkle);
        }
        vTone = tone * light;
        vec4 view = viewMatrix * vec4(at, 1.0);
        gl_Position = projectionMatrix * view;
        gl_PointSize = light > 0.004 ? nature.z * tall * projectionMatrix[1][1] / max(-view.z, 1.0) : 0.0;
      }`,
    fragmentShader: `
      uniform sampler2D glow;
      varying vec3 vTone;
      void main() {
        gl_FragColor = vec4(vTone * texture2D(glow, gl_PointCoord).a, 1.0);
      }`,
  });
  const points = new THREE.Points(geometry, material);
  points.name = 'sparks';
  points.frustumCulled = false;
  const size = new THREE.Vector2();
  points.onBeforeRender = (renderer) => {
    material.uniforms.tall.value = renderer.getDrawingBufferSize(size).y * 0.5;
  };
  group.add(points);
  return (t: number) => {
    material.uniforms.time.value = t;
  };
}

export function buildFlights(group: THREE.Group, fine: boolean, keep: <T extends THREE.Texture>(texture: T) => T) {
  const flights = [balloons(group, fine), airship(group, fine), sparks(group, fine, keep(glowTexture()))];
  return (t: number) => {
    for (const fly of flights) fly(t);
  };
}
