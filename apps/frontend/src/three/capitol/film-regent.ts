import * as THREE from 'three';
import { BOWL, BOX, DRUM, POLE, SPIRE } from '../aerial-sights';
import { SITES } from './film-map';
import { GOLD, HEDGE, JET, MARBLE, Mason, marblePaint, STONE, type Triple, WATER } from './film-marble';

const BALL = new THREE.SphereGeometry(1, 14, 10);
const PLINTH: Triple = [1.05, 0, 1.35];
const SCAFFOLD = 0xc9a46a;
/** Where the crane holds it: beside the neck it belongs on, and facing the wrong way. */
const HOOK: Triple = [2.05, 3.05, 1.95];

/** The Regent in gold, arms wide for the applause. His head has come back from the polishers. */
function statue(m: Mason) {
  const [x, , z] = PLINTH;
  m.box(MARBLE, [x, 0, z], [0.86, 0.34, 0.86]);
  m.box(MARBLE, [x, 0.34, z], [0.66, 0.36, 0.66]);
  for (const side of [-1, 1]) {
    m.rod(GOLD, [x + side * 0.11, 0.7, z], [x + side * 0.08, 1.4, z], 0.075);
    m.rod(GOLD, [x + side * 0.2, 2.05, z], [x + side * 0.52, 2.2, z + 0.06], 0.062);
    m.rod(GOLD, [x + side * 0.52, 2.2, z + 0.06], [x + side * 0.72, 2.56, z + 0.12], 0.052);
    m.put(BALL, GOLD, [x + side * 0.73, 2.6, z + 0.12], [0.075, 0.09, 0.06]);
    m.put(BOX, GOLD, [x + side * 0.09, 1.0, z - 0.13], [0.13, 0.56, 0.03], [0.24, 0, side * 0.1]);
  }
  m.put(DRUM, GOLD, [x, 1.36, z], [0.17, 0.42, 0.13]);
  m.put(BALL, GOLD, [x, 1.9, z], [0.26, 0.26, 0.16]);
  m.post(GOLD, [x, 2.1, z], 0.075, 0.15);
  m.post(JET, [x, 2.25, z], 0.05, 0.01);
}

function scaffold(m: Mason) {
  const [x, , z] = PLINTH;
  for (const [u, v] of [
    [-0.44, -0.44],
    [0.44, -0.44],
    [-0.44, 0.44],
    [0.44, 0.44],
  ])
    m.post(SCAFFOLD, [x + u, 0, z + v], 0.014, 1.95);
  for (const y of [0.95, 1.6]) {
    for (const side of [-1, 1]) {
      m.box(SCAFFOLD, [x, y, z + side * 0.44], [0.92, 0.02, 0.12]);
      m.box(SCAFFOLD, [x + side * 0.44, y, z], [0.12, 0.02, 0.92]);
    }
  }
}

function crane(m: Mason) {
  const [x, y, z] = HOOK;
  const mast: Triple = [x, 0, z - 1.6];
  const top = 3.92;
  for (const u of [-0.07, 0.07])
    for (const v of [-0.07, 0.07]) m.post(SCAFFOLD, [mast[0] + u, 0, mast[2] + v], 0.016, top);
  for (let i = 0; i < 9; i++) m.box(SCAFFOLD, [mast[0], 0.3 + i * 0.4, mast[2]], [0.16, 0.02, 0.16]);
  m.box(SCAFFOLD, [x, top, z - 0.95], [0.12, 0.09, 2.5]);
  m.box(JET, [x, top - 0.22, mast[2] - 0.45], [0.26, 0.26, 0.3]);
  m.rod(JET, [x, y + 0.5, z], [x, top, z], 0.01);
  m.lamp([x, top + 0.09, z + 0.28], [0.05, 0.05, 0.05], 0x7df5ec);
}

/** A stepped palace, a long pool and hedges cut like a chessboard. */
function palace(m: Mason) {
  m.box(STONE, [-0.35, 0, -1.55], [3.5, 0.16, 1.7]);
  m.box(MARBLE, [-0.35, 0.16, -1.6], [3, 0.62, 1.15]);
  m.box(MARBLE, [-0.35, 0.78, -1.65], [2.1, 0.44, 0.9]);
  m.box(MARBLE, [-0.35, 1.22, -1.65], [1.2, 0.36, 0.72]);
  m.put(DRUM, MARBLE, [-0.35, 1.58, -1.65], [0.36, 0.3, 0.36]);
  m.put(BOWL, 0x57a7a0, [-0.35, 1.88, -1.65], [0.4, 0.46, 0.4]);
  m.put(SPIRE, GOLD, [-0.35, 2.3, -1.65], [0.06, 0.5, 0.06]);
  m.portico([-0.35, 0.16, -0.96], 1.1, 0.62, 6);
  for (const side of [-1, 1]) {
    m.put(DRUM, MARBLE, [-0.35 + side * 1.5, 0.16, -1.1], [0.26, 0.78, 0.26]);
    m.put(BOWL, 0x57a7a0, [-0.35 + side * 1.5, 0.94, -1.1], [0.29, 0.3, 0.29]);
    for (let i = 0; i < 5; i++) {
      const x = -0.35 + side * (0.66 + i * 0.13);
      m.post(MARBLE, [x, 0.16, -1.01], 0.022, 0.56);
      m.lamp([x, 0.28, -1.022], [0.055, 0.28, 0.01], i % 3 ? 0xffe2a0 : 0x6f7a6c);
      m.lamp([x - side * 0.05, 0.9, -1.196], [0.05, 0.18, 0.01], i % 2 ? 0xffe2a0 : 0x6f7a6c);
    }
  }
  m.box(MARBLE, [-1.15, 0, 0.75], [0.72, 0.07, 2.5]);
  m.lamp([-1.15, 0.055, 0.75], [0.54, 0.02, 2.3], 0x2b7f88);
  for (let i = 0; i < 5; i++)
    for (const side of [-1, 1]) {
      const at: Triple = [-1.15 + side * 0.62, 0, -0.25 + i * 0.5];
      m.put(BALL, HEDGE, [at[0], 0.18, at[2]], [0.14, 0.17, 0.14]);
      if (side < 0) m.box(HEDGE, [at[0] - 0.42, 0, at[2]], [0.34, 0.16, 0.34]);
    }
  m.box(WATER, [0.2, 0, 2.45], [1.4, 0.03, 0.4]);
}

export function standResidence(m: Mason) {
  m.on('residence');
  m.plaza(3.35, 26);
  palace(m);
  statue(m);
  scaffold(m);
  crane(m);
}

/** His own head, on a hook, looking for the rest of him. */
export function hangHead(group: THREE.Group, fine: boolean) {
  const m = new Mason(fine);
  m.stand({ x: 0, z: 0, turn: 0 });
  m.put(BALL, GOLD, [0, 0.02, 0], [0.24, 0.31, 0.25]);
  m.put(BALL, GOLD, [0, -0.03, 0.25], [0.045, 0.07, 0.07]);
  m.put(BALL, GOLD, [0, 0.3, 0.05], [0.27, 0.17, 0.3]);
  m.put(BALL, GOLD, [0, 0.42, 0.22], [0.2, 0.14, 0.15], [-0.5, 0, 0]);
  m.put(BOX, 0xfff4d6, [0, -0.17, 0.2], [0.2, 0.05, 0.05], undefined, m.bright);
  for (const side of [-1, 1]) {
    m.put(BALL, GOLD, [side * 0.25, 0, 0], [0.04, 0.08, 0.06]);
    m.put(BALL, JET, [side * 0.09, 0.05, 0.225], [0.04, 0.03, 0.03]);
  }
  m.put(POLE, GOLD, [0, -0.36, 0], [0.075, 0.14, 0.075]);
  const head = new THREE.Mesh(m.finish(1.3), marblePaint());
  head.name = 'regent-head';
  const { x, z } = SITES.residence;
  head.position.set(x + HOOK[0], HOOK[1], z + HOOK[2]);
  group.add(head);
  return (t: number) => {
    head.rotation.set(0.07 * Math.sin(t * 0.9), t * 0.35, 0.09 * Math.sin(t * 1.1));
  };
}
