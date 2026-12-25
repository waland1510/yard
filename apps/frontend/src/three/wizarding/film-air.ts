import * as THREE from 'three';
import { BOX, SPIRE } from '../aerial-sights';
import { paintTexture } from '../canvas-textures';
import type { CityStage } from '../city-look';
import { MeshBatch } from '../mesh-batch';
import { makeRng, pickFloat } from '../rng';
import { sizedPoints } from './film-points';
import type { Triple } from './film-stonework';

/** An oval round the town. `lag` is how far behind the leader something flies, in the same units as the town. */
interface Flight {
  x: number;
  z: number;
  wide: number;
  deep: number;
  height: number;
  pace: number;
  phase: number;
}

class Flock {
  private readonly parts: { geometry: THREE.BufferGeometry; flight: Flight; lag: number; flap: number }[] = [];
  private batch = new MeshBatch();
  private readonly place = new THREE.Object3D();

  put(shape: THREE.BufferGeometry, colour: number, at: Triple, size: Triple, tilt: Triple = [0, 0, 0]) {
    this.place.position.set(...at);
    this.place.rotation.set(...tilt);
    this.place.scale.set(...size);
    this.place.updateMatrix();
    this.batch.add(shape, this.place.matrix, new THREE.Color(colour));
  }

  /** Everything put down since the last release flies off together. `flap` lifts what is far from the middle. */
  release(flight: Flight, lag = 0, flap = 0) {
    this.parts.push({ geometry: this.batch.geometry(), flight, lag, flap });
    this.batch = new MeshBatch();
  }

  finish() {
    const [positions, colours, ovals, paces, trims, index]: number[][] = [[], [], [], [], [], []];
    for (const { geometry, flight, lag, flap } of this.parts) {
      const base = positions.length / 3;
      const { position, normal, color } = geometry.attributes;
      for (let i = 0; i < position.count; i++) {
        positions.push(position.getX(i), position.getY(i), position.getZ(i));
        const light = 0.34 + 0.5 * Math.max(0, normal.getY(i)) + 0.12 * normal.getX(i);
        colours.push(color.getX(i) * light, color.getY(i) * light, color.getZ(i) * light * 1.25);
        ovals.push(flight.x, flight.z, flight.wide, flight.deep);
        paces.push(flight.height, flight.pace / ((flight.wide + flight.deep) / 2), flight.phase);
        trims.push(lag / ((flight.wide + flight.deep) / 2), flap);
      }
      for (let i = 0; i < (geometry.index?.count ?? 0); i++) index.push(base + (geometry.index?.getX(i) ?? 0));
      geometry.dispose();
    }
    const made = new THREE.BufferGeometry();
    made.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    made.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
    made.setAttribute('oval', new THREE.Float32BufferAttribute(ovals, 4));
    made.setAttribute('pace', new THREE.Float32BufferAttribute(paces, 3));
    made.setAttribute('trim', new THREE.Float32BufferAttribute(trims, 2));
    made.setIndex(index);
    return made;
  }
}

const flightMaterial = () =>
  new THREE.ShaderMaterial({
    vertexColors: true,
    side: THREE.DoubleSide,
    uniforms: { time: { value: 0 } },
    vertexShader: `
      uniform float time;
      attribute vec4 oval;
      attribute vec3 pace;
      attribute vec2 trim;
      varying vec3 vColour;
      void main() {
        vColour = color;
        float turn = pace.z + time * pace.y - trim.x;
        vec2 ahead = normalize(vec2(-sin(turn) * oval.z, cos(turn) * oval.w));
        vec3 at = position;
        at.y += abs(at.x) * sin(time * 11.0 + pace.z * 9.0) * trim.y;
        float flutter = trim.x * oval.z;
        at.x += sin(time * 5.0 - flutter * 2.6) * 0.05 * min(flutter, 3.0);
        at.y += sin(time * 4.0 - flutter * 1.9) * 0.05 * min(flutter, 3.0) - 0.03 * flutter;
        float lift = pace.x + sin(turn * 5.0) * 0.5 + sin(time * 0.9 + pace.z) * 0.16;
        vec3 world = vec3(oval.x + cos(turn) * oval.z, lift + at.y, oval.y + sin(turn) * oval.w);
        world.xz += ahead * at.z + vec2(-ahead.y, ahead.x) * at.x;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(world, 1.0);
      }`,
    fragmentShader: `
      varying vec3 vColour;
      void main() { gl_FragColor = vec4(vColour, 1.0); }`,
  });

const SHEET = new THREE.PlaneGeometry(1, 1).translate(0, -0.5, 0).rotateY(Math.PI / 2);

function owl(flock: Flock, flight: Flight, lag: number, aside: number, plumage: number, parcel: number) {
  const body = new THREE.SphereGeometry(1, 7, 5);
  flock.put(body, plumage, [aside, 0, 0], [0.1, 0.09, 0.19]);
  flock.put(body, plumage, [aside, 0.05, 0.19], [0.085, 0.08, 0.075]);
  body.dispose();
  flock.put(BOX, 0x6a5a5a, [aside, -0.01, -0.22], [0.12, 0.015, 0.13]);
  flock.put(
    BOX,
    parcel > 1 ? 0xb07a4a : 0xf4ead2,
    [aside, -0.1 - parcel * 0.16, 0],
    [0.13 * parcel, 0.1 * parcel, 0.17 * parcel]
  );
  if (parcel > 1) {
    flock.put(BOX, 0xd84a5a, [aside, -0.1 - parcel * 0.161, 0], [0.135 * parcel, 0.104 * parcel, 0.022 * parcel]);
    flock.put(BOX, 0xd84a5a, [aside, -0.1 - parcel * 0.161, 0], [0.018 * parcel, 0.104 * parcel, 0.174 * parcel]);
  }
  flock.release(flight, lag);
  for (const side of [-1, 1])
    flock.put(BOX, plumage, [side * 0.27, 0.02, 0.02], [0.4, 0.015, 0.17], [0, side * 0.2, 0]);
  flock.release(flight, lag + (aside ? 0.001 : 0), parcel > 1 ? 1.3 : 0.8);
}

function washday(flock: Flock, flight: Flight) {
  const ball = new THREE.SphereGeometry(1, 8, 6);
  flock.put(BOX, 0x8a5a34, [0, 0, 0.1], [0.035, 0.035, 1.1]);
  flock.put(SPIRE, 0xc8944a, [0, 0.018, -0.36], [0.13, 0.42, 0.13], [-Math.PI / 2, 0, 0]);
  flock.put(SPIRE, 0x5a3a86, [0, 0.03, 0.02], [0.17, 0.46, 0.15], [0.32, 0, 0]);
  flock.put(ball, 0xe8b490, [0, 0.45, 0.16], [0.085, 0.09, 0.085]);
  flock.put(SPIRE, 0x3a2a5c, [0, 0.5, 0.14], [0.13, 0.32, 0.13], [-0.5, 0, 0.1]);
  flock.put(BOX, 0x5a3a86, [0, 0.24, 0.24], [0.05, 0.05, 0.3], [0.45, 0, 0]);
  flock.put(BOX, 0x2a2230, [0, -0.12, 0.12], [0.12, 0.17, 0.07]);
  flock.put(ball, 0x2a2430, [0, 0.1, -0.3], [0.07, 0.1, 0.09]);
  flock.put(ball, 0x2a2430, [0, 0.21, -0.26], [0.06, 0.055, 0.055]);
  for (const side of [-1, 1]) flock.put(SPIRE, 0x2a2430, [side * 0.035, 0.24, -0.26], [0.02, 0.06, 0.02]);
  ball.dispose();
  flock.release(flight);
  const line = 5.6;
  for (let i = 0; i < 28; i++) {
    flock.put(BOX, 0xe8dcc8, [0, 0, 0], [0.018, 0.018, line / 28]);
    flock.release(flight, 0.7 + (i / 28) * line);
  }
  const peg = (lag: number, draw: () => void) => {
    draw();
    flock.release(flight, lag);
  };
  const trousers = (colour: number, spots: number) => () => {
    flock.put(SHEET, colour, [0, 0, 0], [1, 0.2, 0.5]);
    for (const leg of [-1, 1]) {
      flock.put(SHEET, colour, [0, -0.17, leg * 0.14], [1, 0.32, 0.21]);
      flock.put(SHEET, spots, [0.004, -0.42, leg * 0.14], [1, 0.07, 0.24]);
    }
  };
  peg(1.25, trousers(0xf6ece4, 0xe05a7a));
  peg(2, () => {
    flock.put(SHEET, 0x8fb8e8, [0, 0, 0], [1, 0.62, 0.42]);
    for (const arm of [-1, 1]) flock.put(SHEET, 0x8fb8e8, [0, -0.02, arm * 0.27], [1, 0.16, 0.2]);
  });
  for (const [lag, colour] of [
    [2.55, 0xe05a4a],
    [2.8, 0x5ab87a],
  ] as const)
    peg(lag, () => {
      flock.put(SHEET, colour, [0, 0, 0], [1, 0.34, 0.12]);
      flock.put(SHEET, 0xf6ece4, [0.004, -0.1, 0], [1, 0.07, 0.125]);
      flock.put(SHEET, colour, [0, -0.3, 0.05], [1, 0.1, 0.2]);
    });
  peg(3.35, trousers(0xe8a0b8, 0xffffff));
  peg(4.2, () => flock.put(SHEET, 0xf6f0e6, [0, 0, 0], [1, 0.66, 0.78]));
  peg(5.1, () => {
    flock.put(SHEET, 0xe8c24a, [0, 0, 0], [1, 0.36, 0.13]);
    flock.put(SHEET, 0xe8c24a, [0, -0.32, 0.05], [1, 0.1, 0.21]);
  });
}

function flyers() {
  const flock = new Flock();
  washday(flock, { x: -4, z: -4, wide: 27, deep: 19, height: 10.4, pace: 1.7, phase: 3.3 });
  const post: Flight = { x: 2, z: 0, wide: 38, deep: 27, height: 11.2, pace: -2.1, phase: 4.2 };
  const wing: readonly (readonly [number, number])[] = [
    [0, 0],
    [0.8, 0.7],
    [0.8, -0.7],
    [1.7, 1.4],
    [1.6, -1.5],
  ];
  wing.forEach(([lag, aside], i) => {
    const own = { ...post, wide: post.wide + aside, deep: post.deep + aside, pace: post.pace, phase: post.phase };
    owl(flock, own, lag, 0, [0xd8cfc4, 0x9a7a5a, 0xb8a894][i % 3], 1);
  });
  owl(flock, { x: -10, z: 4, wide: 17, deep: 13, height: 10.6, pace: 1.1, phase: 5.2 }, 0, 0, 0x9a7a5a, 4.2);
  const mesh = new THREE.Mesh(flock.finish(), flightMaterial());
  mesh.name = 'flyers';
  mesh.frustumCulled = false;
  return mesh;
}

function paperLantern() {
  return paintTexture(64, 64, (ctx) => {
    const glow = ctx.createRadialGradient(32, 34, 4, 32, 34, 31);
    glow.addColorStop(0, 'rgba(255,255,255,0.5)');
    glow.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, 64, 64);
    const paper = ctx.createLinearGradient(0, 14, 0, 50);
    paper.addColorStop(0, 'rgba(255,255,255,0.55)');
    paper.addColorStop(1, 'rgba(255,255,255,1)');
    ctx.fillStyle = paper;
    ctx.beginPath();
    ctx.moveTo(25, 50);
    ctx.quadraticCurveTo(17, 24, 25, 17);
    ctx.quadraticCurveTo(32, 12, 39, 17);
    ctx.quadraticCurveTo(47, 24, 39, 50);
    ctx.fill();
  });
}

/** Paper lanterns let go from the squares. They fade before they reach the camera. */
function lanterns(map: THREE.Texture, count: number) {
  const rng = makeRng(0x1a7);
  const squares = Array.from({ length: 13 }, () => [pickFloat(rng, -52, 50), pickFloat(rng, -36, 30)]);
  const [positions, lives]: [number[], number[]] = [[], []];
  for (let i = 0; i < count; i++) {
    const [x, z] = squares[i % squares.length];
    const [turn, out] = [rng() * Math.PI * 2, Math.sqrt(rng()) * 3.4];
    positions.push(x + Math.cos(turn) * out, 0, z + Math.sin(turn) * out);
    lives.push(rng(), pickFloat(rng, 0.75, 1.25));
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('life', new THREE.Float32BufferAttribute(lives, 2));
  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: { time: { value: 0 }, scale: { value: 1 }, map: { value: map } },
    vertexShader: `
      uniform float time;
      uniform float scale;
      attribute vec2 life;
      varying float vGlow;
      void main() {
        float age = fract(life.x + time * 0.021 * life.y);
        vec3 at = position;
        at.y = 0.8 + age * 15.0;
        at.x += age * 5.0 + sin(time * 0.5 + life.x * 40.0) * 0.4;
        at.z += sin(time * 0.37 + life.x * 70.0) * 0.4 - age * 2.0;
        vec4 view = modelViewMatrix * vec4(at, 1.0);
        gl_Position = projectionMatrix * view;
        gl_PointSize = 0.42 * life.y * scale * projectionMatrix[1][1] / max(-view.z, 0.1);
        float flicker = 0.86 + 0.14 * sin(time * 6.0 + life.x * 90.0);
        vGlow = flicker * smoothstep(0.0, 0.06, age) * (1.0 - smoothstep(0.7, 1.0, age)) * smoothstep(4.0, 9.0, -view.z) * (1.0 - smoothstep(50.0, 110.0, -view.z));
      }`,
    fragmentShader: `
      uniform sampler2D map;
      varying float vGlow;
      void main() {
        float paper = texture2D(map, gl_PointCoord).a;
        gl_FragColor = vec4(mix(vec3(0.7, 0.16, 0.08), vec3(1.0, 0.42, 0.14), gl_PointCoord.y) * paper * vGlow * 0.95, 1.0);
      }`,
  });
  return sizedPoints('lanterns', geometry, material);
}

export function raiseAir({ group, keep }: CityStage, fine: boolean) {
  const [birds, lights] = [flyers(), lanterns(keep(paperLantern()), fine ? 130 : 80)];
  group.add(birds, lights);
  return (t: number) => {
    birds.material.uniforms.time.value = t;
    lights.material.uniforms.time.value = t;
  };
}
