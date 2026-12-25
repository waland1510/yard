import * as THREE from 'three';
import { BOWL, BOX, DRUM, GABLE, POLE, PYRAMID, SPIRE } from '../aerial-sights';
import { RAIL_HEIGHT, RING_LINE, SITES, TUNNEL } from './film-map';
import { FLAME, GOLD, HEDGE, HOLOGRAM, JET, MARBLE, type Mason, STONE, VERDIGRIS } from './film-marble';
import { DAM_TALL, damAt } from './film-peaks';

/** The part of a sundial that throws the shadow. */
const FIN = new THREE.ExtrudeGeometry(
  new THREE.Shape([new THREE.Vector2(-1.5, 0), new THREE.Vector2(1.7, 0), new THREE.Vector2(-1.5, 2.2)]),
  { depth: 0.09, bevelEnabled: false }
)
  .translate(0, 0, -0.045)
  .rotateY(-Math.PI / 2);

function parade(m: Mason) {
  m.on('parade');
  m.disc(0x7d908f, 5.4, 0.03);
  const tiers = [
    [5.4, 0.62],
    [5, 0.44],
    [4.65, 0.26],
  ] as const;
  for (const [radius, tall] of tiers) {
    m.round(m.fine ? 40 : 20, radius, ([x, z], turn, i) => {
      if (Math.abs(Math.sin(turn * 2)) < 0.12) return;
      const wide = (Math.PI * 2 * radius) / (m.fine ? 40 : 20);
      m.put(BOX, i % 2 ? MARBLE : STONE, [x, 0, z], [wide * 1.03, tall, 0.34], [0, turn, 0]);
      if (radius === 5.4) m.lamp([x * 1.005, tall, z * 1.005], [0.05, 0.12, 0.05], FLAME, turn);
    });
  }
  m.round(4, 5.2, ([x, z], turn) => {
    for (const side of [-1, 1])
      m.put(
        BOX,
        MARBLE,
        [x + Math.cos(turn) * side * 0.5, 0, z - Math.sin(turn) * side * 0.5],
        [0.3, 1.25, 0.5],
        [0, turn, 0]
      );
    m.put(BOX, MARBLE, [x, 1.05, z], [1.35, 0.32, 0.52], [0, turn, 0]);
    m.put(PYRAMID, GOLD, [x, 1.37, z], [0.4, 0.36, 0.4], [0, turn, 0]);
  });
  m.disc(MARBLE, 1.5, 0.14);
  m.put(DRUM, MARBLE, [0, 0.14, 0], [0.8, 0.2, 0.8]);
  m.put(DRUM, MARBLE, [0, 0.34, 0], [0.24, 2.5, 0.24]);
  m.put(DRUM, GOLD, [0, 2.84, 0], [0.38, 0.12, 0.38]);
  m.put(BOWL, FLAME, [0, 2.96, 0], [0.22, 0.42, 0.22], undefined, m.bright);
}

function maze(m: Mason) {
  m.on('maze', 0.3);
  m.disc(0x9aa8a2, 4.8, 0.025);
  [4.55, 3.75, 2.95, 2.15].forEach((radius, ring) => {
    const count = Math.round(radius * (m.fine ? 7 : 4));
    m.round(count, radius, ([x, z], turn, i) => {
      if ((i + ring * 3) % Math.round(count / 2.4) === 0) return;
      m.put(BOX, HEDGE, [x, 0, z], [((Math.PI * 2 * radius) / count) * 1.06, 0.34, 0.24], [0, turn, 0]);
    });
  });
  m.round(8, 4.15, ([x, z]) => m.lamp([x, 0, z], [0.07, 0.36, 0.07]));
  m.disc(MARBLE, 1.3, 0.12);
  m.round(8, 0.85, ([x, z]) => m.post(MARBLE, [x, 0.12, z], 0.06, 0.95));
  m.disc(MARBLE, 1.02, 0.12, 1.07);
  m.put(BOWL, VERDIGRIS, [0, 1.19, 0], [0.92, 0.62, 0.92]);
  m.put(SPIRE, GOLD, [0, 1.78, 0], [0.08, 0.4, 0.08]);
}

function amphitheatre(m: Mason) {
  m.on('amphitheatre');
  const count = m.fine ? 30 : 18;
  for (const [y, radius, tall] of [
    [0, 3.8, 0.62],
    [0.66, 3.7, 0.56],
    [1.26, 3.6, 0.42],
  ]) {
    const wide = (Math.PI * 2 * radius) / count;
    m.round(count, radius, ([x, z], turn, i) => {
      if (y > 1 && turn > 0.4 && turn < 2.3) return;
      m.put(
        BOX,
        MARBLE,
        [x + Math.cos(turn) * wide * 0.4, y, z - Math.sin(turn) * wide * 0.4],
        [wide * 0.26, tall, 0.4],
        [0, turn, 0]
      );
      m.put(BOX, STONE, [x, y + tall - 0.1, z], [wide * 1.05, 0.16, 0.46], [0, turn, 0]);
      m.lamp([x * 0.985, y + 0.06, z * 0.985], [wide * 0.6, tall - 0.2, 0.06], i % 4 ? 0xe9c787 : 0x55696a, turn);
    });
  }
  m.turned(
    [
      [3.5, 1.1],
      [2.9, 0.75],
      [2.3, 0.42],
      [1.7, 0.14],
      [1.68, 0.05],
      [0.01, 0.05],
    ],
    0xa9b5b0
  );
  m.disc(0xd9d2ae, 1.6, 0.04, 0.03);
}

/** Useless after sunset, so there is a man with a lamp who walks round it. */
function sundial(m: Mason) {
  m.on('sundial', -0.4);
  m.disc(STONE, 3.1, 0.1);
  m.disc(MARBLE, 2.7, 0.1, 0.1);
  m.round(12, 2.3, ([x, z], turn, i) =>
    m.put(BOX, i % 3 ? VERDIGRIS : GOLD, [x, 0.2, z], [i % 3 ? 0.12 : 0.22, 0.05, i % 3 ? 0.4 : 0.6], [0, turn, 0])
  );
  m.put(FIN, GOLD, [0, 0.2, 0], [1, 1, 1]);
  m.put(DRUM, GOLD, [0, 0.2, 0], [0.4, 0.05, 0.4]);
}

function needle(m: Mason) {
  m.on('needle', 0.5);
  m.plaza(3, 22);
  m.box(MARBLE, [0, 0.08, 0], [2.4, 0.4, 2.4]);
  m.box(MARBLE, [0, 0.48, 0], [1.7, 0.3, 1.7]);
  for (const [x, z] of [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ]) {
    m.box(JET, [x * 1.05, 0.48, z * 1.05], [0.22, 0.8, 0.22]);
    m.put(PYRAMID, GOLD, [x * 1.05, 1.28, z * 1.05], [0.24, 0.2, 0.24]);
  }
  m.put(BOX, JET, [0, 0.78, 0], [0.82, 2.55, 0.82]);
  m.put(PYRAMID, GOLD, [0, 3.33, 0], [0.86, 0.78, 0.86]);
  for (const side of [-1, 1])
    for (let i = 0; i < 9; i++) {
      m.lamp([side * 0.415, 1 + i * 0.25, 0], [0.012, 0.13, 0.5 - (i % 3) * 0.12], i % 4 ? 0xf6dc9a : HOLOGRAM);
      m.lamp([0, 1 + i * 0.25, side * 0.415], [0.5 - ((i + 1) % 3) * 0.12, 0.13, 0.012], i % 4 ? 0xf6dc9a : HOLOGRAM);
    }
}

function cascade(m: Mason) {
  m.on('cascade');
  for (const [radius, y] of [
    [2.9, 0],
    [2, 0.42],
    [1.2, 0.86],
    [0.55, 1.34],
  ]) {
    m.turned(
      [
        [radius * 0.86, y],
        [radius, y + 0.2],
        [radius, y + 0.3],
        [radius * 0.93, y + 0.3],
      ],
      MARBLE
    );
    m.put(DRUM, 0x4fc0c2, [0, y + 0.2, 0], [radius * 0.93, 0.05, radius * 0.93], undefined, m.bright);
    if (radius > 1)
      m.round(Math.round(radius * 5), radius * 0.99, ([x, z], turn) =>
        m.lamp([x, y + 0.02, z], [0.08, 0.27, 0.03], 0xa6e6e2, turn)
      );
  }
  m.put(SPIRE, GOLD, [0, 1.6, 0], [0.14, 1.1, 0.14]);
}

function mint(m: Mason) {
  m.on('mint', 0.35);
  m.box(STONE, [0, 0, 0], [6.2, 0.14, 4.6]);
  m.box(MARBLE, [0, 0.14, -0.2], [5, 0.95, 3]);
  m.box(MARBLE, [0, 1.09, -0.2], [2.8, 0.4, 2.4]);
  m.put(DRUM, MARBLE, [0, 1.49, -0.2], [1.06, 0.5, 1.06]);
  m.put(BOWL, GOLD, [0, 1.99, -0.2], [1.12, 1.2, 1.12]);
  m.put(SPIRE, GOLD, [0, 3.1, -0.2], [0.1, 0.7, 0.1]);
  m.portico([0, 0.14, 1.5], 2.4, 0.95, 6);
  for (const side of [-1, 1])
    for (let i = 0; i < 6; i++) {
      m.post(MARBLE, [side * (1.45 + i * 0.2), 0.14, 1.36], 0.045, 0.92);
      m.lamp([side * (1.55 + i * 0.2), 0.32, 1.305], [0.08, 0.5, 0.02], i % 3 ? 0xffe0a0 : 0x5b6f70);
    }
}

function bells(m: Mason) {
  m.on('bells');
  m.plaza(3.1, 24);
  m.round(5, 1.9, ([x, z], turn, i) => {
    const tall = 1.7 + (i % 3) * 0.55;
    for (const side of [-1, 1])
      m.put(
        BOX,
        MARBLE,
        [x + Math.cos(turn) * side * 0.36, 0, z - Math.sin(turn) * side * 0.36],
        [0.16, tall, 0.3],
        [0, turn, 0]
      );
    m.put(BOX, MARBLE, [x, tall, z], [1, 0.15, 0.36], [0, turn, 0]);
    m.put(BOWL, GOLD, [x, tall - 0.62, z], [0.23, 0.5, 0.23]);
    m.put(DRUM, GOLD, [x, tall - 0.67, z], [0.29, 0.06, 0.29]);
  });
}

function pavilion(m: Mason) {
  m.on('pavilion', 0.2);
  m.disc(0x347f86, 2.95, 0.04);
  m.disc(MARBLE, 1.75, 0.12, 0.04);
  m.round(16, 1.5, ([x, z], turn, i) => {
    m.post(MARBLE, [x, 0.16, z], 0.055, 0.95);
    if (i % 2) m.lamp([x * 0.8, 0.2, z * 0.8], [0.12, 0.3, 0.12], FLAME, turn);
  });
  m.disc(MARBLE, 1.68, 0.14, 1.11);
  m.disc(MARBLE, 1.1, 0.4, 1.25);
  m.put(BOWL, VERDIGRIS, [0, 1.65, 0], [1.16, 0.8, 1.16]);
  m.put(SPIRE, GOLD, [0, 2.42, 0], [0.09, 0.5, 0.09]);
}

function airfield(m: Mason) {
  m.on('mast');
  m.plaza(5.8, 40);
  for (const [x, z] of [
    [-3, 1.2],
    [2.9, 1.8],
    [0.4, -3.3],
  ]) {
    m.put(DRUM, 0x8fa3a2, [x, 0.03, z], [1.7, 0.05, 1.7]);
    m.round(10, 1.55, ([u, v]) => m.lamp([x + u, 0.08, z + v], [0.09, 0.05, 0.09], HOLOGRAM));
  }
  m.box(MARBLE, [0, 0, 0], [1.1, 0.5, 1.1]);
  m.rod(STONE, [0, 0.5, 0], [0, 3.5, 0], 0.09);
  for (let i = 0; i < 3; i++) m.put(DRUM, STONE, [0, 1.2 + i * 0.8, 0], [0.3 - i * 0.05, 0.05, 0.3 - i * 0.05]);
  m.lamp([0, 3.5, 0], [0.14, 0.14, 0.14], HOLOGRAM);
}

function dam(m: Mason) {
  m.stand({ x: 0, z: 0, turn: 0 });
  const blocks = m.fine ? 26 : 16;
  for (let i = 0; i < blocks; i++) {
    const { x, z, turn } = damAt(i / (blocks - 1));
    const wide = (11 * 1.5) / (blocks - 1);
    m.put(BOX, i % 2 ? STONE : 0xaab5b2, [x, 0, z], [wide * 1.05, DAM_TALL * 0.55, 1.6], [0, turn, 0]);
    m.put(BOX, STONE, [x, DAM_TALL * 0.55, z], [wide * 1.05, DAM_TALL * 0.45, 0.9], [0, turn, 0]);
    m.put(BOX, MARBLE, [x, DAM_TALL, z], [wide * 1.05, 0.28, 1.2], [0, turn, 0]);
    m.lamp([x, DAM_TALL + 0.28, z], [0.1, 0.16, 0.1], i % 2 ? HOLOGRAM : FLAME, turn);
  }
  for (const share of [0.02, 0.98]) {
    const { x, z } = damAt(share);
    m.put(DRUM, MARBLE, [x, 0, z], [1.3, DAM_TALL + 1.5, 1.3]);
    m.put(BOWL, VERDIGRIS, [x, DAM_TALL + 1.5, z], [1.4, 1.2, 1.4]);
  }
}

/** Slim piers under the ring line, and a gate where it enters the mountain. */
function railway(m: Mason) {
  const steps = m.fine ? 220 : 110;
  const [here, next] = [new THREE.Vector3(), new THREE.Vector3()];
  for (let i = 0; i < steps; i++) {
    RING_LINE.getPointAt(i / steps, here);
    RING_LINE.getPointAt((i + 1) / steps, next);
    const [dx, dz] = [next.x - here.x, next.z - here.z];
    const long = Math.hypot(dx, dz);
    m.stand({ x: (here.x + next.x) / 2, z: (here.z + next.z) / 2, turn: Math.atan2(dx, dz) });
    m.box(MARBLE, [0, RAIL_HEIGHT - 0.16, 0], [0.3, 0.16, long * 1.04]);
    if (i % 2 === 0) m.put(POLE, STONE, [0, 0, 0], [0.09, RAIL_HEIGHT - 0.16, 0.09]);
  }
  for (const share of TUNNEL) {
    const [at, way] = [RING_LINE.getPointAt(share), RING_LINE.getTangentAt(share)];
    m.stand({ x: at.x, z: at.z, turn: Math.atan2(way.x, way.z) });
    for (const side of [-1, 1]) m.box(MARBLE, [side * 0.95, 0, 0], [0.6, 4, 1]);
    m.box(MARBLE, [0, 3.4, 0], [2.6, 0.8, 1.1]);
    m.put(GABLE, MARBLE, [0, 4.2, 0], [1.1, 0.8, 2.6], [0, Math.PI / 2, 0]);
  }
}

export const SCREENS = { arc: 1.9, radius: 3.6, turn: -2.1, count: 7 } as const;

function broadcast(m: Mason) {
  m.on('screens');
  m.plaza(4.4, 30);
  m.disc(0x35505a, 1.7, 0.1, 0.03);
  m.disc(MARBLE, 1.45, 0.16, 0.03);
  m.put(BOX, GOLD, [-0.35, 0.19, 0.1], [0.5, 0.2, 0.22], [0, 0.5, 0]);
  m.put(BOX, 0x5b3f96, [0.45, 0.19, 0.15], [0.62, 0.14, 0.26], [0, -0.5, 0]);
  const { arc, radius, turn: middle, count } = SCREENS;
  for (let i = 0; i <= count; i++) {
    const turn = middle + (i / count - 0.5) * arc;
    m.put(BOX, JET, [Math.sin(turn) * radius, 0, Math.cos(turn) * radius], [0.12, 3.1, 0.3], [0, turn, 0]);
    m.lamp([Math.sin(turn) * radius, 3.1, Math.cos(turn) * radius], [0.08, 0.08, 0.08], HOLOGRAM);
  }
  m.round(14, 2.6, ([x, z], turn) => {
    if (Math.cos(turn - middle) < 0.2) m.put(BOX, STONE, [x, 0.03, z], [0.95, 0.2, 0.3], [0, turn, 0]);
  });
}

export function buildTown(m: Mason) {
  const sights = [
    parade,
    maze,
    amphitheatre,
    sundial,
    needle,
    cascade,
    mint,
    bells,
    pavilion,
    airfield,
    broadcast,
    dam,
    railway,
  ];
  for (const raise of sights) raise(m);
}

export const LAMPLIGHTER = { ...SITES.sundial, radius: 2.95 } as const;
