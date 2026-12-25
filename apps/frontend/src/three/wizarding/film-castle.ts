import * as THREE from 'three';
import { BOX } from '../aerial-sights';
import { makeRng, pickFloat } from '../rng';
import { CASTLE, RAIL_HEIGHT, TRACK } from './film-site';
import { COPPER, HAT, PALE, RING, SHAFT, STONE, type Stonework } from './film-stonework';

const WARDS = [
  { x: -1.2, z: -0.4, wide: 6.2, deep: 3.3, tall: 3.3 },
  { x: -5.4, z: -0.2, wide: 2.6, deep: 2.2, tall: 4.3 },
  { x: 4.4, z: 0.2, wide: 3.4, deep: 2.5, tall: 2.1 },
];

function crag(rng: () => number) {
  const [across, down, cell] = [34, 24, 0.62];
  const height = (x: number, z: number) => {
    let top = -0.3;
    for (const { x: cx, z: cz, wide, deep, tall } of WARDS) {
      const out = Math.hypot((x - cx) / wide, (z - cz) / deep);
      const slope = THREE.MathUtils.clamp((1.42 - out) / 0.42, 0, 1);
      top = Math.max(top, tall * slope ** 1.4 - 0.25 * (1 - slope));
    }
    return top;
  };
  const points: THREE.Vector3[] = [];
  for (let k = 0; k <= down; k++) {
    for (let i = 0; i <= across; i++) {
      const [x, z] = [(i - across / 2) * cell, (k - down / 2) * cell];
      const y = height(x, z);
      const rough = y > 0 && WARDS.every(({ tall }) => Math.abs(y - tall) > 0.02) ? 0.3 : 0;
      points.push(
        new THREE.Vector3(
          x + pickFloat(rng, -rough, rough),
          y + pickFloat(rng, -rough, rough) * 1.2,
          z + pickFloat(rng, -rough, rough)
        )
      );
    }
  }
  const corners: THREE.Vector3[] = [];
  for (let k = 0; k < down; k++) {
    for (let i = 0; i < across; i++) {
      const a = k * (across + 1) + i;
      const quad = [points[a], points[a + across + 1], points[a + across + 2], points[a + 1]];
      if (quad.every(({ y }) => y < 0)) continue;
      corners.push(quad[0], quad[1], quad[2], quad[0], quad[2], quad[3]);
    }
  }
  const rock = new THREE.BufferGeometry().setFromPoints(corners);
  rock.computeVertexNormals();
  return rock;
}

function greatHall(m: Stonework) {
  const [x, y, z] = [-1.3, 3.1, 1.1];
  m.hall([x, y, z], [4.8, 1.35, 1.5], 1.55);
  for (let i = 0; i <= 8; i++) {
    const at = x - 2.4 + i * 0.6;
    m.put(BOX, PALE, [at, y - 0.3, z + 0.8], [0.14, 1.85, 0.2]);
    m.put(HAT, PALE, [at, y + 1.55, z + 0.8], [0.09, 0.4, 0.09]);
    if (i < 8) m.lamp([at + 0.3, y + 0.24, z + 0.755], [0.26, 0.86, 0.03]);
  }
  m.put(SHAFT, COPPER, [x, y + 2.7, z], [0.2, 0.4, 0.2]);
  m.put(HAT, COPPER, [x, y + 3.05, z], [0.3, 1.1, 0.3]);
}

function battlements(m: Stonework) {
  const [upper, lower]: (readonly [number, number])[][] = [
    [
      [-6.6, 1.5],
      [-3.9, 2.4],
      [1.7, 2.4],
      [2.6, 1.7],
    ],
    [
      [2.6, 2],
      [4.6, 2.3],
      [6.9, 1.4],
      [7, -0.9],
    ],
  ];
  for (let i = 0; i < upper.length - 1; i++) m.wall(upper[i], upper[i + 1], 2.5, 1.05);
  for (let i = 0; i < lower.length - 1; i++) m.wall(lower[i], lower[i + 1], 1.3, 1.25);
}

function keep(m: Stonework) {
  m.tower({ at: [2, 2.9, -0.5], girth: 1.02, tall: 4.1, hat: 2.7, awake: 0.62 });
  m.tower({ at: [0.4, 3, -1.7], girth: 0.66, tall: 6, hat: 2.6, awake: 0.55 });
  m.tower({ at: [2.75, 5.4, 0.25], girth: 0.3, tall: 1.5, hat: 1.15, awake: 0.7 });
  m.tower({ at: [-3, 3, -1.5], girth: 0.6, tall: 4.2, hat: 2.1, awake: 0.5 });
  m.tower({ at: [-1.5, 3, -2.1], girth: 0.44, tall: 3.4, hat: 1.7, awake: 0.5 });
  m.tower({ at: [-4.1, 3, 1.5], girth: 0.62, tall: 2.2, hat: 1.7, awake: 0.6 });
  m.tower({ at: [1.5, 2.9, 1.9], girth: 0.5, tall: 1.9, hat: 1.5, awake: 0.6 });
  m.tower({ at: [4.7, 1.9, 0.4], girth: 0.72, tall: 2.6, hat: 1.9, awake: 0.6 });
  m.tower({ at: [6.1, 1.7, -1], girth: 0.46, tall: 1.9, hat: 1.4, awake: 0.6 });
  m.hall([3.4, 2, -1.1], [2.8, 1.5, 1.1], 1.1);
  m.hall([-2, 3, -1], [3, 1.9, 1], 1.1);
  for (let i = 0; i < 6; i++) m.lamp([2.4 + i * 0.4, 2.7, -0.54], [0.12, 0.3, 0.03]);
}

function stargazers(m: Stonework) {
  m.tower({ at: [-5.8, 4, -0.2], girth: 0.7, tall: 3.4, hat: 0.01, awake: 0.45 });
  m.put(RING, PALE, [-5.8, 7.4, -0.2], [0.95, 0.22, 0.95]);
  for (let i = 0; i < 8; i++) {
    const turn = (i / 8) * Math.PI * 2;
    m.put(
      BOX,
      PALE,
      [-5.8 + Math.sin(turn) * 0.86, 7.6, -0.2 + Math.cos(turn) * 0.86],
      [0.24, 0.2, 0.16],
      [0, turn, 0]
    );
  }
  m.put(SHAFT, COPPER, [-5.8, 7.55, -0.2], [0.46, 0.24, 0.46]);
  const dome = new THREE.SphereGeometry(1, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2);
  m.put(dome, COPPER, [-5.8, 7.78, -0.2], [0.48, 0.46, 0.48]);
  dome.dispose();
  m.put(SHAFT, 0xe0b060, [-5.8, 7.9, -0.1], [0.1, 1, 0.1], [0.75, 0, 0.3]);
  m.lamp([-5.8, 7.62, 0.26], [0.3, 0.13, 0.03]);
  m.tower({ at: [-4.95, 4, 0.35], girth: 0.26, tall: 2, hat: 0.95, awake: 0.6 });
  const [from, to] = [new THREE.Vector3(-5.2, 5.6, -0.5), new THREE.Vector3(-3.4, 5.6, -1.3)];
  const middle = from.clone().lerp(to, 0.5);
  const turn = Math.atan2(-(to.z - from.z), to.x - from.x);
  m.put(BOX, STONE, [middle.x, 5.45, middle.z], [from.distanceTo(to), 0.34, 0.3], [0, turn, 0]);
  m.hall([middle.x, 5.79, middle.z], [from.distanceTo(to), 0.02, 0.32], 0.3, { turn });
  m.lamp([middle.x + 0.06, 5.56, middle.z + 0.15], [1.2, 0.09, 0.03], turn, 0xc87a38);
}

function lanternPath(m: Stonework) {
  for (let i = 0; i < 15; i++) {
    const t = i / 14;
    const x = -1 + Math.sin(t * 9.4) * 2.1 * (1 - t * 0.4);
    m.lamp([x, 0.35 + t * 2.7, 5.1 - t * 2.5], [0.09, 0.12, 0.09], 0, 0xffb060);
  }
}

function viaduct(m: Stonework) {
  m.stand({ x: 0, z: 0, turn: 0 });
  const arches = Math.round(TRACK.getLength() / 1.72);
  const span = TRACK.getLength() / arches;
  const [half, top, spring, reach] = [span / 2 + 0.03, RAIL_HEIGHT - 0.12, 1.1, span / 2 - 0.17];
  const outline = new THREE.Shape().moveTo(-half, -0.1).lineTo(-half, top).lineTo(half, top).lineTo(half, -0.1);
  outline.lineTo(reach, -0.1).lineTo(reach, spring).absarc(0, spring, reach, 0, Math.PI, false).lineTo(-reach, -0.1);
  const arch = new THREE.ExtrudeGeometry(outline, { depth: 0.42, bevelEnabled: false, curveSegments: 7 });
  arch.translate(0, 0, -0.21);
  for (let i = 0; i < arches; i++) {
    const { x, z } = TRACK.getPointAt((i + 0.5) / arches);
    const along = TRACK.getTangentAt((i + 0.5) / arches);
    const turn = Math.atan2(-along.z, along.x);
    m.put(arch, STONE, [x, 0, z], [1, 1, 1], [0, turn, 0]);
    m.put(BOX, PALE, [x, top, z], [span + 0.04, 0.05, 0.5], [0, turn, 0]);
    for (const side of [-1, 1]) {
      const [ox, oz] = [-along.z * side * 0.23, along.x * side * 0.23];
      m.put(BOX, PALE, [x + ox, top, z + oz], [span + 0.04, 0.17, 0.05], [0, turn, 0]);
    }
    if (i % 5 === 2 && i < arches * 0.72) m.lamp([x, top + 0.17, z + 0.23], [0.06, 0.09, 0.06], turn, 0xff9a48);
  }
  arch.dispose();
}

export function raiseCastle(m: Stonework) {
  const rng = makeRng(0xca5);
  m.stand(CASTLE);
  const rock = crag(rng);
  m.put(rock, 0x625a5e, [0, 0, 0], [1, 1, 1]);
  rock.dispose();
  greatHall(m);
  battlements(m);
  keep(m);
  stargazers(m);
  lanternPath(m);
  for (let i = 0; i < 26; i++) {
    const turn = rng() * Math.PI * 2;
    const [x, z] = [Math.cos(turn) * pickFloat(rng, 7.4, 9), Math.sin(turn) * pickFloat(rng, 4, 5)];
    m.put(HAT, 0x1c3a30, [x, 0, z], [0.36, pickFloat(rng, 0.9, 1.7), 0.36]);
  }
  viaduct(m);
}
