import * as THREE from 'three';
import { DRUM } from './front-shapes';
import type { UvRect } from './mesh-batch';
import { type Point, type Shade, type StreetKit, shade, tinted } from './street-kit';

const [WHITE, CABLE] = [0xf0f3f3, 0xd3dcdf];
const HOOP = new THREE.TorusGeometry(1, 0.012, 4, 48);
const RIM = new THREE.TorusGeometry(1, 0.0062, 5, 72);
const PODS = 28;

const POD = new THREE.SphereGeometry(1, 8, 7, 0, Math.PI);
{
  const { position } = POD.attributes;
  const [floor, glass, frame] = [shade(0xf4f6f5), shade(0x9fc3d1), shade(0x56717d)];
  const tones = new Float32Array(position.count * 3);
  for (let i = 0; i < position.count; i++)
    (position.getY(i) < -0.4 ? floor : (i % 9) & 1 ? frame : glass).toArray(tones, i * 3);
  POD.setAttribute('color', new THREE.BufferAttribute(tones, 3));
}
const LEG = new THREE.CylinderGeometry(0.42, 1, 1, 8, 1, true);

type Node = readonly [x: number, y: number];

function bar(kit: StreetKit, colour: Shade, [x0, y0]: Node, [x1, y1]: Node, z: number, thick: number) {
  const [dx, dy] = [x1 - x0, y1 - y0];
  const share = thick / Math.hypot(dx, dy);
  const [nx, ny] = [-dy * share, dx * share];
  kit.sheet('trim', colour, [x0 - nx / 2, y0 - ny / 2, z], [dx, dy, 0], [nx, ny, 0]);
}

function plainWheel(kit: StreetKit, radius: number, hub: number) {
  for (const dz of [-1, 1]) kit.shape(HOOP, 'trim', WHITE, [0, 0, dz], [radius, radius, radius]);
  for (let i = 0; i < PODS; i++) {
    const angle = (i / PODS) * Math.PI * 2;
    const [c, s] = [Math.cos(angle), Math.sin(angle)];
    if (i % 2 === 0) kit.rod('trim', 0xe4ecee, [0, 0, 0], [c * radius, s * radius, 0], 0.07);
    kit.bud('trim', 0xd9f1f7, [c * (radius + 1.5), s * (radius + 1.5), 0], 1.05, 0);
  }
  for (const side of [-1, 1]) kit.rod('trim', 0xe4ecee, [0, 0, 1], [side * 11, -hub, 9], 0.6);
}

export function bigWheel(kit: StreetKit, x: number, z: number, radius: number): void {
  const hub = radius + 5;
  kit.at(x, hub, z, Math.PI, () => {
    if (!kit.fine) {
      plainWheel(kit, radius, hub);
      return;
    }
    const inner = radius - 2.3;
    for (const dz of [-1.1, 1.1]) kit.shape(RIM, 'trim', WHITE, [0, 0, dz], [radius, radius, radius]);
    kit.shape(RIM, 'trim', WHITE, [0, 0, 0], [inner, inner, inner]);
    const on = (turn: number, reach: number): Node => [Math.cos(turn) * reach, Math.sin(turn) * reach];
    const bays = PODS * 3;
    for (let i = 0; i < bays; i++) {
      const [from, half, to] = [0, 0.5, 1].map((k) => ((i + k) / bays) * Math.PI * 2);
      bar(kit, WHITE, on(from, radius), on(half, inner), 0.8, 0.2);
      bar(kit, WHITE, on(half, inner), on(to, radius), 0.8, 0.2);
      bar(kit, tinted(WHITE, 0.8), on(from, inner), on(half, radius), -0.8, 0.17);
      if (i % 2 === 0) bar(kit, CABLE, on(from, 1.4), on(from + (i % 4 ? 0.05 : -0.05), inner), 0.3, 0.1);
    }
    for (let i = 0; i < PODS; i++) {
      const turn = (i / PODS) * Math.PI * 2;
      const [px, py] = on(turn, radius + 1.75);
      bar(kit, WHITE, on(turn - 0.02, radius), [px, py], 0.6, 0.24);
      bar(kit, WHITE, on(turn + 0.02, radius), [px, py], 0.6, 0.24);
      kit.shape(POD, 'iron', 0xffffff, [px, py, 0], [1.5, 1.22, 1.7]);
    }
    kit.shape(DRUM, 'trim', WHITE, [0, 0, -3.4], [1.5, 7.4, 1.5], [Math.PI / 2, 0, 0]);
    kit.shape(DRUM, 'trim', tinted(WHITE, 0.86), [0, 0, 2.6], [2.1, 0.8, 2.1], [Math.PI / 2, 0, 0]);
    for (const side of [-1, 1]) {
      const foot = new THREE.Vector3(side * 12, -hub, 10);
      const head = new THREE.Vector3(side * 0.7, 0.4, 3.4);
      const run = head.clone().sub(foot);
      const lean = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), run.clone().normalize());
      const middle = foot.clone().add(head).multiplyScalar(0.5);
      kit.within(new THREE.Matrix4().compose(middle, lean, new THREE.Vector3(1.05, run.length(), 1.05)), () =>
        kit.shape(LEG, 'trim', WHITE, [0, 0, 0], [1, 1, 1])
      );
      kit.rod('trim', CABLE, [side * 0.7, 0.4, 3], [side * 26, -hub, -14], 0.13);
    }
  });
}

const [BRICK, STONE, SOOT] = [0x9c6450, 0xc9b49c, 0x5d4238];

function plainStack(kit: StreetKit) {
  kit.box('trim', 0xa8715c, [0, 0, 0], [44, 19, 12]);
  kit.box('trim', 0xb27a63, [0, 0, 6], [9, 58, 9]);
  kit.box('glow', 0xf3f8f6, [0, 19, 0], [43, 4, 10]);
  for (let i = -8; i <= 8; i++) if (i !== 0) kit.box('trim', 0x8f5d4c, [i * 2.4, 2, 6.1], [0.5, 15, 0.3]);
  for (let i = -1; i <= 1; i++) kit.box('trim', 0x7f5040, [i * 2.2, 8, 10.6], [0.6, 44, 0.3]);
}

export function chimneyStack(kit: StreetKit, x: number, z: number, glazing: UvRect): void {
  kit.at(x, 0, z, Math.PI, () => {
    if (!kit.fine) {
      plainStack(kit);
      return;
    }
    hall(kit, glazing);
    shaft(kit);
  });
}

function hall(kit: StreetKit, glazing: UvRect) {
  const [wide, high, front] = [66, 19, 6];
  kit.box('trim', tinted(BRICK, 0.86), [0, 0, 0], [wide, high, front * 2], BRICK);
  kit.box('trim', STONE, [0, high, 0], [wide + 0.6, 0.5, front * 2 + 0.6]);
  kit.sheet('pane', 0xffffff, [-wide / 2 + 2, high + 0.5, 4], [wide - 4, 0, 0], [0, 5, 0], 0xffffff, glazing);
  kit.box('trim', 0xdde3e2, [0, high + 5.5, -1], [wide - 3, 0.4, 11]);
  for (const side of [-1, 1]) {
    for (let i = 0; i < 6; i++) {
      const at = side * (8.2 + i * 4.3);
      kit.sheet('trim', 0x46535a, [at - 0.95, 3, front + 0.05], [1.9, 0, 0], [0, 13, 0], 0x6d818b);
      for (const dx of [-0.32, 0.32])
        kit.sheet('trim', 0xb6b0a2, [at + dx - 0.06, 3, front + 0.1], [0.12, 0, 0], [0, 13, 0]);
      kit.box('trim', tinted(BRICK, 0.94), [at + side * 2.15, 0, front + 0.3], [1.1, high - 1, 0.6]);
    }
  }
}

function shaft(kit: StreetKit) {
  const [half, top, front] = [4.6, 62, 11.4];
  const lifts = 10;
  const each = top / lifts;
  for (let i = 0; i < lifts; i++) {
    const tone = (at: number) =>
      shade(BRICK)
        .clone()
        .lerp(shade(SOOT), Math.max(0, at - 0.55) * 0.9);
    const worn = 0.94 + ((i * 7) % 5) * 0.03;
    const [low, head] = [tone(i / lifts).multiplyScalar(worn), tone((i + 1) / lifts).multiplyScalar(worn)];
    kit.box('trim', low, [0, i * each, front - half], [half * 2, each, half * 2], head);
    for (const side of [-1, 1])
      kit.box('trim', low, [side * (half - 0.75), i * each, front + 0.2], [1.9, each, 0.5], head);
  }
  for (const at of [-1.55, 0, 1.55]) {
    kit.sheet('trim', 0x4a322a, [at - 0.42, 9, front + 0.04], [0.84, 0, 0], [0, top - 15, 0], 0x33241f);
    kit.box('trim', tinted(BRICK, 1.08), [at + 0.78, 7, front + 0.1], [0.5, top - 11, 0.3], SOOT);
  }
  const cap = (y: number, wide: number, high: number, colour: number): void =>
    kit.box('trim', colour, [0, y, front - half], [wide, high, wide]);
  cap(top - 5.2, half * 2 + 0.5, 0.6, STONE);
  cap(top, half * 2 + 0.7, 0.8, STONE);
  cap(top + 0.8, half * 2 - 1.2, 1.3, SOOT);
  for (const dx of [-3.4, 3.4]) {
    const at: Point = [dx, top + 0.8, front - 0.9];
    kit.box('trim', tinted(BRICK, 0.8), at, [1.5, 1.7, 1.5]);
  }
}
