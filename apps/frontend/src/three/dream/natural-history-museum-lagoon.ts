import * as THREE from 'three';
import { modelled } from '../modelled';
import { makeRng, pickFloat } from '../rng';
import { swept } from '../stagecraft/natural-history-museum-bones';
import { lit, type Point } from '../street-kit';
import { openWater } from '../water-surface';
import type { Stage } from '../world-set';
import { jellyfish } from './natural-history-museum-jellyfish';

const PINK = 0xff7fb8;
const CREAM = 0xfff3e6;
const MINT = 0x9fe6d6;
const LILAC = 0xc9b2ff;
const GOLD = 0xe9b85a;

export const POOL = { x: 0, z: -22.6, wide: 7.2, deep: 4.5 };

const SCALLOPS = 14;

const around = (angle: number, grow = 1): readonly [x: number, z: number] => {
  const scallop = 1 + 0.045 * Math.abs(Math.sin((angle * SCALLOPS) / 2));
  return [POOL.x + Math.sin(angle) * POOL.wide * scallop * grow, POOL.z + Math.cos(angle) * POOL.deep * scallop * grow];
};

function water({ group, onTick }: Stage, sides: number) {
  const edge = Array.from({ length: sides + 1 }, (_, i) => around((i / sides) * Math.PI * 2, 0.95));
  const surface = new THREE.BufferGeometry();
  const spots = [[POOL.x, POOL.z] as const, ...edge].flatMap(([x, z]) => [x, 0.52, z]);
  surface.setAttribute('position', new THREE.Float32BufferAttribute(spots, 3));
  surface.setAttribute(
    'normal',
    new THREE.Float32BufferAttribute(
      spots.map((_, i) => (i % 3 === 1 ? 1 : 0)),
      3
    )
  );
  surface.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((spots.length / 3) * 2), 2));
  surface.setIndex(edge.slice(1).flatMap((_, i) => [0, i + 1, i + 2]));
  const time = { value: 0 };
  group.add(
    openWater('lagoon', surface, {
      body: 0x2fb9bd,
      glow: lit(0x3fc7cc, 0.42),
      bank: 11,
      chop: 0.035,
      flow: [0.05, 0.03],
      time,
    })
  );
  onTick((t) => {
    time.value = t;
  });
}

function basin(stage: Stage) {
  const { kit, fine } = stage;
  const each = fine ? 8 : 3;
  const sides = SCALLOPS * each;
  if (fine) water(stage, sides);
  for (let i = 0; i < sides; i++) {
    const [a, b] = [i, i + 1].map((n) => (n / sides) * Math.PI * 2);
    const [[x0, z0], [x1, z1]] = [around(a), around(b)];
    const [[u0, w0], [u1, w1]] = [around(a, 0.93), around(b, 0.93)];
    kit.sheet('solid', Math.floor(i / each) % 2 ? PINK : 0xff9cc8, [x0, 0.07, z0], [x1 - x0, 0, z1 - z0], [0, 0.62, 0]);
    kit.sheet('trim', CREAM, [x0, 0.69, z0], [x1 - x0, 0, z1 - z0], [u0 - x0, 0.02, w0 - z0]);
    if (fine) kit.sheet('solid', PINK, [u1, 0.4, w1], [u0 - u1, 0, w0 - w1], [0, 0.31, 0]);
    else
      kit.sheet(
        'glow',
        lit(0x4fd0d6, 0.95),
        [u0, 0.5, w0],
        [u1 - u0, 0, w1 - w0],
        [POOL.x - u0, 0, POOL.z - w0],
        lit(0xa6f2ea, 1.05)
      );
    if (i % (fine ? each : each * 2) === 0) kit.ball('trim', 0xfffaf4, [x0, 0.78, z0], [0.17, 0.17, 0.17]);
  }
}

const SCALES = [0x49d0c4, 0x74dfd0, 0x9d8cf0, 0xc78cf0];

const tailShape = () =>
  modelled((kit) => {
    const stem = swept(
      [
        [0, -0.6, 0],
        [0, 0.6, 0.1],
        [0.06, 1.6, 0],
        [0, 2.4, -0.3],
      ],
      (t) => 0.46 * (1 - t) ** 0.8 + 0.09,
      10,
      16
    );
    kit.shape(stem, 'solid', SCALES[0], [0, 0, 0], [1, 1, 1]);
    stem.dispose();
    for (let row = 0; row < 7; row++) {
      const t = row / 7;
      const r = 0.42 * (1 - t) ** 0.8 + 0.13;
      for (let k = 0; k < 9; k++) {
        const a = ((k + (row % 2) / 2) / 9) * Math.PI * 2;
        kit.ball(
          'solid',
          SCALES[(row + k) % 4],
          [Math.sin(a) * r * 0.86, 0.35 + t * 1.9, Math.cos(a) * r * 0.86 - t * t * 0.18],
          [0.1, 0.13, 0.1]
        );
      }
    }
    for (const side of [-1, 1]) {
      const fluke = swept(
        [
          [0, 2.35, -0.28],
          [side * 0.5, 2.75, -0.42],
          [side * 1.15, 2.95, -0.35],
          [side * 1.5, 2.6, -0.2],
        ],
        (t) => 0.1 + 0.3 * Math.sin(Math.min(1, t * 1.1) * Math.PI) * (1 - t * 0.4),
        8,
        14
      );
      kit.shape(fluke, 'solid', LILAC, [0, 0, 0.17], [1, 1, 0.45]);
      fluke.dispose();
    }
  });

const ringShape = () =>
  modelled((kit) => {
    for (let i = 0; i < 20; i++) {
      const [a, b] = [i, i + 1].map((n) => (n / 20) * Math.PI * 2);
      kit.sheet(
        'solid',
        0xffffff,
        [Math.sin(a), 0, Math.cos(a)],
        [Math.sin(b) - Math.sin(a), 0, Math.cos(b) - Math.cos(a)],
        [-Math.sin(a) * 0.14, 0, -Math.cos(a) * 0.14]
      );
    }
  });

function mermaids({ group, fine, onTick }: Stage) {
  const satin = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.25,
    metalness: 0.1,
    side: THREE.DoubleSide,
  });
  const foam = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, depthWrite: false });
  const [shape, ripple] = [tailShape(), ringShape()];
  const pair = (
    [
      [-4.4, -20.2, 0.35, 0],
      [4.6, -20.6, -0.4, 3.1],
    ] as const
  )
    .slice(fine ? 0 : 1)
    .map(([x, z, yaw, late]) => {
      const tail = new THREE.Mesh(shape, satin);
      tail.name = 'mermaid-tail';
      tail.castShadow = fine;
      tail.position.set(x, 0.5, z);
      tail.rotation.order = 'YXZ';
      const ring = new THREE.Mesh(ripple, foam);
      ring.name = 'splash-ring';
      ring.position.set(x, 0.53, z);
      group.add(tail);
      if (fine) group.add(ring);
      return { tail, ring, yaw, late };
    });
  onTick((t) => {
    for (const { tail, ring, yaw, late } of pair) {
      const at = (t + late + 1.2) % 6.4;
      const up = THREE.MathUtils.smoothstep(at, 0, 0.9) * (1 - THREE.MathUtils.smoothstep(at, 4.4, 5.2));
      tail.position.y = -2.9 + up * 3.3;
      tail.visible = up > 0.01;
      tail.rotation.set(
        Math.sin(t * 2.4 + late) * 0.2,
        yaw + Math.sin(t * 0.8 + late) * 0.3,
        Math.sin(t * 1.7 + late) * 0.16
      );
      const wave = (t * 0.45 + late) % 1;
      ring.scale.setScalar(0.4 + wave * 0.95);
      ring.visible = up > 0.2;
    }
    foam.opacity = 0.55;
  });
}

function bubbles({ group, fine, rng, onTick }: Stage) {
  const own = makeRng(Math.floor(rng() * 1e6));
  const spots = Array.from({ length: fine ? 80 : 30 }, () => ({
    angle: own() * Math.PI * 2,
    out: 0.55 + own() * 0.42,
    size: pickFloat(own, 0.07, 0.3),
    pace: pickFloat(own, 0.4, 0.95),
    start: own() * 15,
    sway: own() * 6,
  }));
  const film = new THREE.MeshPhysicalMaterial({
    color: 0xffe3f4,
    transparent: true,
    opacity: 0.5,
    roughness: 0.05,
    depthWrite: false,
    emissive: 0x6a5a86,
  });
  const mesh = new THREE.InstancedMesh(new THREE.SphereGeometry(1, fine ? 14 : 8, fine ? 10 : 6), film, spots.length);
  mesh.name = 'lagoon-bubbles';
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.frustumCulled = false;
  const tints = [0xffd0ea, 0xcff6f0, 0xe2d4ff];
  for (let i = 0; i < spots.length; i++) mesh.setColorAt(i, new THREE.Color(tints[i % 3]));
  group.add(mesh);
  const place = new THREE.Matrix4();
  onTick((t) => {
    spots.forEach(({ angle, out, size, pace, start, sway }, i) => {
      const y = (start + t * pace) % 15;
      const [x, z] = around(angle, out);
      const grown = size * THREE.MathUtils.smoothstep(y, 0, 0.8) * (1 - THREE.MathUtils.smoothstep(y, 14.6, 15));
      place.makeScale(grown, grown, grown);
      mesh.setMatrixAt(
        i,
        place.setPosition(x + Math.sin(t * 0.7 + sway) * 0.35, 0.6 + y, z + Math.cos(t * 0.5 + sway) * 0.25)
      );
    });
    mesh.instanceMatrix.needsUpdate = true;
  });
}

function coral({ kit, fine }: Stage) {
  const branch = (at: Point, lean: number, size: number, colour: number) => {
    const [x, y, z] = at;
    for (let i = -2; i <= 2; i++) {
      const a = lean + i * 0.42;
      const long = size * (1 - Math.abs(i) * 0.14);
      const tip: Point = [x + Math.sin(a) * long, y + Math.cos(a) * long, z + (i % 2) * 0.12];
      kit.rod('trim', colour, at, tip, size * 0.075);
      kit.ball('trim', colour, tip, [size * 0.12, size * 0.12, size * 0.12]);
      if (!fine) continue;
      const fork: Point = [x + Math.sin(a) * long * 0.55, y + Math.cos(a) * long * 0.55, z + (i % 2) * 0.07];
      const twig: Point = [fork[0] + Math.sin(a + 0.8) * long * 0.4, fork[1] + Math.cos(a + 0.8) * long * 0.4, fork[2]];
      kit.rod('trim', colour, fork, twig, size * 0.055);
      kit.ball('trim', colour, twig, [size * 0.09, size * 0.09, size * 0.09]);
    }
  };
  const reef: readonly (readonly [angle: number, size: number, colour: number])[] = [
    [-1.25, 1.5, PINK],
    [-1.55, 1.1, GOLD],
    [1.2, 1.4, LILAC],
    [1.5, 1.7, 0xff8fa0],
    [1.8, 1.1, MINT],
    [-1.85, 1.6, LILAC],
  ];
  for (const [angle, size, colour] of reef) {
    const [x, z] = around(angle, 1.06);
    branch([x, 0.07, z], angle > 0 ? 0.15 : -0.15, size, colour);
  }
}

export function lagoon(stage: Stage) {
  basin(stage);
  coral(stage);
  mermaids(stage);
  bubbles(stage);
  jellyfish(stage);
}
