import * as THREE from 'three';
import { HEART, heart } from '../confections';
import { palm, parasol, surfboards } from '../dream-props';
import { CONE, DISC, DRUM } from '../front-shapes';
import { modelled } from '../modelled';
import { swept } from '../stagecraft/natural-history-museum-bones';
import type { Point, StreetKit } from '../street-kit';
import type { Stage } from '../world-set';
import { puck, tub } from './tableware';

const HOT = 0xff3f94;
const PINK = 0xff8cc4;
const CREAM = 0xfff3e6;
const GOLD = 0xe9b85a;
const MINT = 0x9fe6d6;

function deckchair(kit: StreetKit) {
  for (const side of [-1, 1]) {
    kit.rod('solid', 0xfff3e6, [side * 0.42, 0.02, 0.75], [side * 0.42, 1.22, -0.55], 0.03);
    kit.rod('solid', 0xfff3e6, [side * 0.42, 0.02, -0.6], [side * 0.42, 0.62, 0.8], 0.03);
  }
  const line: readonly Point[] = [
    [0, 1.2, -0.52],
    [0, 0.72, -0.3],
    [0, 0.4, 0.02],
    [0, 0.42, 0.42],
    [0, 0.58, 0.76],
  ];
  for (let i = 1; i < line.length; i++) {
    const [a, b] = [line[i - 1], line[i]];
    for (let k = 0; k < 6; k++)
      kit.sheet(
        'trim',
        k % 2 ? CREAM : 0x4fc4b6,
        [-0.4 + k * 0.133, b[1], b[2]],
        [0.133, 0, 0],
        [0, a[1] - b[1], a[2] - b[2]]
      );
  }
}

const flamingoBody = (fine: boolean) =>
  modelled((kit) => {
    kit.ball('solid', PINK, [0, 0.66, 0.02], [0.27, 0.27, 0.4]);
    kit.shape(CONE, 'solid', HOT, [0, 0.7, -0.24], [0.17, 0.42, 0.12], [-1.1, 0, 0]);
    for (const side of [-1, 1]) {
      kit.ball('solid', HOT, [side * 0.24, 0.68, 0.02], [0.09, 0.2, 0.32]);
      const knee: Point = [side * 0.13, 0.8, 0.66];
      const foot: Point = [side * 0.17, 0.62, 1.12];
      kit.rod('solid', 0xff6a5a, [side * 0.12, 0.6, 0.25], knee, 0.026);
      kit.rod('solid', 0xff6a5a, knee, foot, 0.022);
      kit.shape(CONE, 'solid', 0xff6a5a, foot, [0.09, 0.2, 0.03], [0.5, 0, 0]);
    }
    const own = { layer: 'solid', fine } as const;
    puck(kit, CREAM, [-0.78, 0, 0.1], 0.17, 0.03, own);
    kit.rod('solid', CREAM, [-0.78, 0.02, 0.1], [-0.78, 0.62, 0.1], 0.03);
    puck(kit, 0xffffff, [-0.78, 0.62, 0.1], 0.27, 0.04, own);
    puck(kit, CREAM, [-0.78, 0.66, 0.1], 0.07, 0.012, own);
    kit.rod('solid', CREAM, [-0.78, 0.66, 0.1], [-0.78, 0.8, 0.1], 0.014);
    kit.shape(CONE, 'solid', 0xffa03c, [-0.78, 1.06, 0.1], [0.11, -0.28, 0.11]);
    kit.shape(DISC, 'solid', 0xffc06a, [-0.78, 1.035, 0.1], [0.1, 0.1, 1], [-Math.PI / 2, 0, 0]);
    kit.rod('solid', HOT, [-0.8, 0.95, 0.1], [-0.88, 1.28, 0.16], 0.012);
    kit.shape(CONE, 'solid', MINT, [-0.7, 1.1, 0.1], [0.13, 0.07, 0.13], [0, 0, -0.4]);
  });

const flamingoHead = () =>
  modelled((kit) => {
    const neck = swept(
      [
        [0, 0, 0],
        [0, 0.2, 0.2],
        [0, 0.48, 0.16],
        [0, 0.74, 0],
        [0, 0.94, 0.1],
      ],
      (t) => 0.085 - t * 0.02,
      9,
      20
    );
    kit.shape(neck, 'solid', PINK, [0, 0, 0], [1, 1, 1]);
    neck.dispose();
    kit.ball('solid', PINK, [0, 0.96, 0.14], [0.115, 0.115, 0.15]);
    kit.shape(CONE, 'solid', CREAM, [0, 0.95, 0.25], [0.065, 0.16, 0.06], [1.9, 0, 0]);
    kit.shape(CONE, 'solid', 0x2a2030, [0, 0.9, 0.38], [0.05, 0.14, 0.045], [2.7, 0, 0]);
    for (const side of [-1, 1]) {
      kit.shape(HEART, 'solid', 0xffffff, [side * 0.1, 0.9, 0.235], [0.2, 0.2, 0.14], [0, side * 0.35, 0]);
      kit.shape(HEART, 'solid', 0x4a1a3a, [side * 0.102, 0.915, 0.252], [0.155, 0.155, 0.12], [0, side * 0.35, 0]);
    }
    kit.shape(DRUM, 'solid', 0xffe0a0, [0, 1.05, 0.1], [0.34, 0.025, 0.34]);
    kit.ball('solid', 0xffe0a0, [0, 1.07, 0.1], [0.16, 0.14, 0.16]);
    kit.shape(DRUM, 'solid', HOT, [0, 1.07, 0.1], [0.168, 0.05, 0.168]);
  });

const beachBall = () => {
  const ball = new THREE.SphereGeometry(0.42, 24, 14);
  const spots = ball.getAttribute('position');
  const inks = new Float32Array(spots.count * 3);
  const dyes = [HOT, 0xffffff, 0xffd36e, 0xffffff, 0x6fd6cc, 0xffffff].map((c) => new THREE.Color(c));
  for (let i = 0; i < spots.count; i++) dyes[Math.floor((i % 25) / 4) % 6].toArray(inks, i * 3);
  ball.setAttribute('color', new THREE.BufferAttribute(inks, 3));
  return ball;
};

export function sunbather({ kit, group, fine, onTick }: Stage) {
  const place = new THREE.Group();
  place.name = 'sunbather';
  place.position.set(0.75, 0.06, -9.9);
  place.rotation.y = -0.5;
  group.add(place);
  kit.at(0.75, 0.06, -9.9, -0.5, () => {
    kit.floor('trim', MINT, -0.85, -0.95, 0.85, 1.15, 0.015);
    for (let i = 0; i < 5; i++) kit.floor('trim', CREAM, -0.85, -0.85 + i * 0.44, 0.85, -0.7 + i * 0.44, 0.02);
    deckchair(kit);
  });
  kit.at(0.75, 0, -9.9, 0, () => parasol(kit, 0.6, -0.85, 1.3, [HOT, CREAM]));
  const satin = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55 });
  const body = new THREE.Mesh(flamingoBody(fine), satin);
  body.name = 'flamingo';
  body.castShadow = fine;
  const head = new THREE.Mesh(flamingoHead(), satin);
  head.name = 'flamingo-head';
  head.position.set(0, 0.8, 0.12);
  if (fine) body.add(head);
  else kit.at(0.75, 0.06, -9.9, -0.5, () => kit.shape(head.geometry, 'solid', 0xffffff, [0, 0.8, 0.12], [1, 1, 1]));
  place.add(body);
  const ball = new THREE.Mesh(beachBall(), satin);
  ball.name = 'beach-ball';
  if (fine) group.add(ball);
  onTick((t) => {
    const nod = THREE.MathUtils.smoothstep(Math.sin(t * 0.42), 0.4, 0.8);
    head.rotation.set(
      -0.12 + Math.sin(t * 1.3) * 0.05 + nod * 0.22,
      0.35 * Math.sin(t * 0.5) + nod * 0.25,
      0.05 * Math.sin(t * 0.8)
    );
    const beat = (t * 0.62) % 1;
    const bounce = 4 * beat * (1 - beat);
    ball.position.set(-1.2 + Math.sin(t * 0.3) * 0.5, 0.48 + bounce * 1.15, -9.7);
    ball.rotation.set(t * 1.4, 0, t * 0.8);
  });
}

const PALMS = { x: 6.7, z: -20.9 };

export function shoreline({ kit, rng, fine }: Stage) {
  for (const side of [-1, 1]) {
    palm(kit, rng, side * PALMS.x, PALMS.z, 3.6);
    tub(kit, HOT, 0xffe2b8, [side * PALMS.x, 0.055, PALMS.z], 0.72, 0.8);
  }
  const grown = new THREE.Matrix4().makeScale(1.25, 1.25, 1.25);
  for (const side of [-1, 1])
    kit.at(side * 3.95, 0.04, -20.4, side * -0.2, () => kit.within(grown, () => surfboards(kit, 0, 0)));
  if (!fine) return;
  kit.at(-2.2, 0.07, -20.3, 0.3, () => {
    kit.box('solid', 0xffc6e2, [0, 0, 0], [1.4, 0.8, 0.8]);
    for (let i = 0; i < 3; i++) heart(kit, [-0.42 + i * 0.42, 0.18, 0.41], 0.36, i % 2 ? GOLD : HOT);
  });
}
