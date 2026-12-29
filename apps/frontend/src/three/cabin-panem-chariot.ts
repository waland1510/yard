import * as THREE from 'three';
import type { CabinInside, CabinTrip } from './cabin-inside';
import { CabinKit, cabinLight, type Spot } from './cabin-kit';
import { CAR, HORSES, REACH, shell, shellWall } from './capitol/room-sunwheel-plan';
import { DOCK, horseBody, horseHead, horseTail, NECK } from './panem-chariot-horse';
import { makeRng } from './rng';

const LACQUER = 0x0f6b66;
const LINING = 0xe2d2b0;
const GOLD = 0xe2b04c;
const GLOVE = 0xb5502f;
const REIN = 0x3a2219;

const EYE = { y: 1.98, z: CAR.z - 0.12 };
/** The film's camera rides lower than a standing driver: shrunk about the eye, the hooves still meet the road. */
const SCALE = 1.25 / EYE.y;

const seen = ([x, y, z]: readonly [number, number, number]): Spot => [-x, y - EYE.y, EYE.z - z];

type Made = ReturnType<typeof horseHead>;

function painted(made: Made, light: ReturnType<typeof cabinLight>) {
  const kit = new CabinKit();
  if (made.satin) kit.painted(made.satin, { stuff: 'cloth', gloss: 0.16 });
  if (made.lacquer) kit.painted(made.lacquer, { stuff: 'hide', gloss: 0.4 });
  if (made.metal) kit.painted(made.metal, { stuff: 'metal', gloss: 0.8 });
  return kit.raise(light);
}

function team(light: ReturnType<typeof cabinLight>) {
  return HORSES.map(({ x, z, prancing, phase }) => {
    const horse = new THREE.Group();
    horse.position.set(...seen([x, 0, z]));
    horse.rotation.y = Math.PI;
    const crest = new THREE.Group();
    crest.position.set(...NECK);
    crest.add(...painted(horseHead(true), light));
    const brush = new THREE.Group();
    brush.position.set(...DOCK);
    brush.add(...painted(horseTail(true), light));
    horse.add(...painted(horseBody(true, prancing), light), crest, brush);
    const rest = horse.position.y;
    return {
      horse,
      trot: (seconds: number) => {
        const beat = seconds * 11 + phase * 5;
        horse.position.y = rest + Math.abs(Math.sin(beat)) * 0.05;
        horse.rotation.x = Math.sin(beat * 2) * 0.012;
        crest.rotation.x = Math.sin(beat * 2 + 0.6) * 0.07 + 0.04;
        crest.rotation.y = Math.sin(seconds * 1.3 + phase * 4) * 0.08;
        brush.rotation.x = 0.55 + Math.sin(beat) * 0.12;
        brush.rotation.z = Math.sin(beat * 0.5) * 0.22;
      },
    };
  });
}

function glove(kit: CabinKit, side: number) {
  const look = { stuff: 'hide', gloss: 0.35 } as const;
  const at: Spot = [side * 0.2, -0.36, -0.66];
  kit.shape(new THREE.SphereGeometry(1, 16, 12), GLOVE, at, look, [0.2, side * 0.3, 0], [0.05, 0.044, 0.06]);
  for (let i = 0; i < 4; i++) {
    const finger: Spot = [at[0] - side * 0.012, at[1] + 0.03 - i * 0.021, at[2] - 0.046];
    kit.shape(new THREE.SphereGeometry(1, 10, 8), GLOVE, finger, look, [0, side * 0.3, 0], [0.043, 0.0125, 0.024]);
  }
  kit.shape(
    new THREE.SphereGeometry(1, 10, 8),
    GLOVE,
    [at[0] - side * 0.03, at[1] + 0.046, at[2] - 0.01],
    look,
    [0.3, 0, side * 0.5],
    [0.014, 0.014, 0.036]
  );
  const cuff: Spot = [side * 0.235, -0.41, -0.58];
  kit.pipe([[at[0], at[1] - 0.004, at[2] + 0.03], cuff], 0.042, GLOVE, look, 14);
  kit.shape(new THREE.TorusGeometry(0.052, 0.011, 8, 20), GOLD, cuff, { stuff: 'metal', gloss: 0.8 }, [0.5, 0.2, 0]);
  kit.pipe([cuff, [side * 0.42, -0.62, -0.16]], 0.056, 0xf0e3c8, { stuff: 'cloth', gloss: 0.05 }, 14);
}

function car(kit: CabinKit) {
  const turn: Spot = [0, Math.PI, 0];
  const at = seen([0, 0, 0]);
  kit.shape(shellWall(true, 0), LACQUER, at, { gloss: 0.7 }, turn);
  kit.shape(shellWall(true, 0.05), LINING, at, { stuff: 'hide', gloss: 0.2 }, turn);
  const rim = Array.from({ length: 41 }, (_, i) => seen(shell(-REACH + (i / 40) * REACH * 2, 1.01, 0.02)));
  kit.pipe(rim, 0.026, GOLD, { stuff: 'metal', gloss: 0.85 }, 10);
  for (let i = 2; i <= 7; i++) {
    const knob = seen(shell(-REACH + (i / 9) * REACH * 2, 1.05, 0.02));
    kit.shape(new THREE.SphereGeometry(0.036, 14, 10), GOLD, knob, { stuff: 'metal', gloss: 0.85 });
  }
  for (const side of [-1, 1]) {
    glove(kit, side);
    for (const [k, { x, z }] of HORSES.entries()) {
      const bit = seen([x + (side * (k ? -1 : 1) > 0 ? -0.07 : 0.07), 1.46, z + 0.98]);
      const hand: Spot = [side * 0.2, -0.35 - k * 0.02, -0.7];
      const middle: Spot = [(hand[0] + bit[0]) / 2, (hand[1] + bit[1]) / 2 - 0.05, (hand[2] + bit[2]) / 2];
      kit.pipe([hand, middle, bit], 0.007, REIN, { stuff: 'hide', gloss: 0.4 }, 6);
    }
  }
}

const PAPERS = 90;
const CONFETTI = [0xf0a32e, 0xe2603f, 0x2a9d8f, 0xf6ecd6];

function confetti() {
  const rng = makeRng(0x5eed);
  const position: number[] = [];
  const seed: number[] = [];
  const colour: number[] = [];
  const index: number[] = [];
  const hue = new THREE.Color();
  for (let i = 0; i < PAPERS; i++) {
    const spot = [(rng() - 0.5) * 5, (rng() - 0.35) * 2.6, rng(), rng()];
    hue.set(CONFETTI[i % CONFETTI.length]);
    for (const [x, y] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ]) {
      position.push(x * 0.022, y * 0.014, 0);
      seed.push(...spot);
      colour.push(hue.r, hue.g, hue.b);
    }
    const a = i * 4;
    index.push(a, a + 1, a + 2, a, a + 2, a + 3);
  }
  const paper = new THREE.BufferGeometry();
  paper.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  paper.setAttribute('seed', new THREE.Float32BufferAttribute(seed, 4));
  paper.setAttribute('color', new THREE.Float32BufferAttribute(colour, 3));
  paper.setIndex(index);
  const time = { value: 0 };
  const material = new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    vertexColors: true,
    uniforms: { time },
    vertexShader: /* glsl */ `
      attribute vec4 seed;
      uniform float time;
      varying vec3 paint;
      void main() {
        float along = fract(seed.z + time * (0.42 + seed.w * 0.22));
        float spin = time * (5.0 + seed.w * 6.0) + seed.z * 40.0;
        vec3 leaf = position;
        leaf.yz = mat2(cos(spin), sin(spin), -sin(spin), cos(spin)) * leaf.yz;
        leaf.xz = mat2(cos(spin * 0.7), sin(spin * 0.7), -sin(spin * 0.7), cos(spin * 0.7)) * leaf.xz;
        vec3 at = vec3(seed.xy, -9.0 + along * 9.4);
        at.x += sin(time * 2.0 + seed.w * 20.0) * 0.12 + sign(at.x) * 0.3;
        at.y += sin(time * 2.6 + seed.z * 20.0) * 0.1;
        paint = color * (0.72 + 0.28 * abs(cos(spin)));
        gl_Position = projectionMatrix * modelViewMatrix * vec4(at + leaf, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      varying vec3 paint;
      void main() {
        gl_FragColor = vec4(paint, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new THREE.Mesh(paper, material);
  mesh.name = 'confetti';
  mesh.frustumCulled = false;
  return { mesh, time };
}

export function chariotInside({ steady }: CabinTrip): CabinInside {
  const light = cabinLight([{ at: [0.8, -0.55, -0.5], reach: 0.7, colour: 0xffb458, power: 0.4 }], 1);
  const kit = new CabinKit();
  car(kit);
  const group = new THREE.Group();
  group.scale.setScalar(SCALE);
  const horses = team(light);
  const paper = confetti();
  group.add(...kit.raise(light), ...horses.map(({ horse }) => horse), paper.mesh);
  for (const { trot } of horses) trot(0);
  return {
    group,
    light,
    prints: [],
    sheets: [],
    depth: 4.4,
    roll: [0.01, 0.9],
    tick: (seconds) => {
      if (steady) return;
      paper.time.value = seconds;
      for (const { trot } of horses) trot(seconds);
    },
  };
}
