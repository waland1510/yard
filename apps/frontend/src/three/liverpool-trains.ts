import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { ARRIVAL_INTERVAL, BRAKE_SECONDS, platformDistance, platformPhase } from '../core/rail-timing';
import { part } from './front-shapes';
import { markLamp } from './lamp-light';
import { type LiverpoolArt, PANE } from './liverpool-art';
import { markRestless } from './mesh-flags';
import type { Raised } from './set-kit';
import { lit, StreetKit } from './street-kit';
import { gather, Throng } from './throng';

const STEEL = 0x565a60;
const BLACK = 0x15161a;
const SHELL = 0xb9b4a6;
const PAINTS = [0x8c1f2c, 0x1d2c4e] as const;
const YELLOW = 0xc98a14;
const ARRIVING = new THREE.Color(6, 5.5, 3.7);
const LEAVING = new THREE.Color(1.9, 0.04, 0.02);

export const TRACK = { x: 2.58, y: 0.92, z: -25.72, turn: 0.446 };
const CARS = [-6.7, -20.4];
const CAR = { wide: 3.55, high: 3.86, long: 13 };

export function deadEnd(kit: StreetKit) {
  for (const x of [-0.94, 0.94]) {
    kit.box('iron', 0x8d9094, [x, 0.02, -16], [0.09, 0.17, 34]);
    kit.box('solid', BLACK, [x, 0.04, 1.25], [0.2, 0.86, 0.24]);
    if (!kit.fine) continue;
    kit.slab('solid', BLACK, [x, 0.42, 0.72], [0.12, 0.12, 1.24], [0.6, 0, 0]);
    kit.shape(BUFFER, 'iron', STEEL, [x, 0.94, 1.12], [0.17, 0.17, 0.32]);
  }
  kit.box('solid', 0x9a2024, [0, 0.76, 1.3], [2.5, 0.24, 0.16]);
  if (kit.fine) for (const x of [-0.8, 0, 0.8]) kit.box('trim', 0xd2ccbc, [x, 0.765, 1.385], [0.34, 0.23, 0.01]);
  kit.ball('glow', lit(0xff2418, 2.4), [0, 1.16, 1.36], [0.075, 0.075, 0.05]);
  const sleepers = kit.fine ? 32 : 16;
  for (let i = 0; i < sleepers; i++) kit.box('solid', 0x2c2723, [0, 0, (-i * 32) / sleepers], [2.6, 0.06, 0.24]);
}

export function liverpoolTracks(kit: StreetKit) {
  for (const side of [-1, 1]) kit.at(side * TRACK.x, TRACK.y, TRACK.z, -side * TRACK.turn, () => deadEnd(kit));
}

const BUFFER = new THREE.CylinderGeometry(1, 1, 1, 12).rotateX(Math.PI / 2);
const AXLE = new THREE.CylinderGeometry(0.39, 0.39, 2.99, 12).rotateZ(Math.PI / 2);

export function carriages(kit: StreetKit, art: Pick<LiverpoolArt, 'carriage'>, paint: number) {
  const { wide, high, long } = CAR;
  const segments = kit.fine ? 3 : 1;
  const shell = new RoundedBoxGeometry(wide, high, long, segments, 0.41);
  const out = wide / 2 + 0.005;
  for (const [n, z] of CARS.entries()) {
    kit.shape(shell, 'solid', SHELL, [0, 2.57, z], [1, 1, 1]);
    kit.box('iron', STEEL, [0, 4.36, z], [2.72, 0.17, 11.8]);
    kit.box('solid', BLACK, [0, 0.28, z], [2.74, 0.7, 12.6]);
    for (const dz of [-5, -4, 4, 5]) kit.shape(AXLE, 'iron', 0x2e2f33, [0, 0.44, z + dz], [1, 1, 1]);
    if (kit.fine) for (const dz of [-4, 0.4, 3.8]) kit.box('iron', 0x474b50, [0, 4.5, z + dz], [1.7, 0.16, 1.9]);
    for (const side of [-1, 1]) {
      const strip = (colour: number, y: number, h: number, from: number, to: number, off = 0) => {
        const [a, b] = side > 0 ? [from, to] : [to, from];
        kit.sheet('solid', colour, [side * (out + off), y, z + a], [0, 0, b - a], [0, h, 0]);
      };
      strip(paint, 0.92, 0.72, 6.2, -6.2);
      strip(paint, 3.72, 0.16, 6.2, -6.2);
      strip(BLACK, 2.1, 1.5, 6.24, -6.24, 0.004);
      const bays = [-5.3, -3.35, -1.4, 0.55, 2.5, 4.45];
      bays.forEach((at, i) => {
        const from = i / bays.length;
        const door = i === 1 || i === 4;
        for (const half of door ? [0, 1] : [0]) {
          const [w, x] = door ? [0.56, at + 0.24 + half * 0.78] : [1.66, at + 0.02];
          const left = (from + (half * 0.45) / bays.length + n) / 2;
          const rect = part(art.carriage, left, 0, left + (w / PANE.wide) * PANE.share, 1);
          const start = side > 0 ? z + x + w : z + x;
          const [y, h] = door ? [2.2, 1.32] : [2.24, 1.2];
          kit.sheet('pane', 0xffffff, [side * (out + 0.03), y, start], [0, 0, -side * w], [0, h, 0], 0xffffff, rect);
        }
        if (!door) return;
        for (const half of [0, 1]) {
          const a = at + 0.12 + half * 0.78;
          strip(paint, 0.86, 1.3, a + 0.76, a, 0.012);
          strip(paint, 3.54, 0.2, a + 0.76, a, 0.012);
          for (const edge of [0, 0.62]) strip(paint, 2.16, 1.38, a + edge + 0.13, a + edge, 0.016);
        }
        if (!kit.fine) return;
        kit.box('iron', 0x23262a, [side * out, 0.86, z + at + 0.9], [0.05, 2.9, 0.025]);
        kit.ball('glow', lit(0xffa030, 1.8), [side * (out + 0.03), 3.86, z + at + 0.9], [0.03, 0.05, 0.05]);
      });
    }
  }
  kit.box('solid', BLACK, [0, 0.8, -13.55], [2.9, 3.3, 0.9]);
  shell.dispose();
}

export function cabFront(kit: StreetKit, paint: number) {
  const segments = kit.fine ? 3 : 1;
  const face = new RoundedBoxGeometry(3.51, 3.63, 0.72, segments, 0.33);
  const screen = new RoundedBoxGeometry(2.96, 1.5, 0.21, kit.fine ? 2 : 1, 0.102);
  kit.shape(face, 'solid', paint, [0, 2.6, -0.24], [1, 1, 1]);
  kit.shape(face, 'solid', YELLOW, [0, 2.06, -0.1], [0.9, 0.72, 0.96]);
  kit.shape(screen, 'iron', 0x0c1117, [0, 3, 0.2], [1, 1, 1]);
  kit.box('solid', BLACK, [0, 3.86, 0.12], [1.72, 0.27, 0.09]);
  for (let i = -8; i <= 8; i++) {
    if (i % 5 === 0) continue;
    kit.box('glow', lit(0xffa030, 2.2), [i * 0.088, 3.93 + (i % 2) * 0.02, 0.17], [0.056, 0.11, 0.006]);
  }
  kit.box('solid', BLACK, [0, 1.2, 0.18], [3, 0.64, 0.12]);
  kit.box('solid', 0x24262a, [0, 0.5, 0.1], [2.9, 0.56, 0.4]);
  kit.box('iron', STEEL, [0, 0.7, 0.42], [0.42, 0.3, 0.42]);
  for (const side of [-1, 1]) {
    kit.ball('iron', 0x9a9da0, [side * 1.14, 1.52, 0.24], [0.225, 0.225, 0.06]);
    kit.ball('glow', lit(0xfff0d0, 2), [side * 0.74, 1.52, 0.25], [0.08, 0.08, 0.05]);
    if (!kit.fine) continue;
    kit.rod('iron', STEEL, [side * 0.2, 2.34, 0.34], [side * 1.1, 2.6, 0.34], 0.018);
    kit.rod('iron', 0x35383c, [side * 1.72, 1.6, 0.16], [side * 1.72, 3.2, 0.16], 0.02);
    kit.box('solid', BLACK, [side * 1.86, 3.02, -0.05], [0.2, 0.34, 0.1]);
  }
  if (kit.fine) {
    kit.box('iron', 0x1b1d20, [0, 2.24, 0.3], [0.07, 1.5, 0.04]);
    for (const x of [-0.3, 0.32]) kit.rod('solid', BLACK, [x, 0.84, 0.36], [x * 1.3, 0.3, 0.42], 0.035);
  }
  face.dispose();
  screen.dispose();
}

const LENS = new THREE.SphereGeometry(1, 12, 8);
const SPINE = Array.from({ length: 19 }, (_, i) => -1.4 - i * 1.4);

export function liverpoolTrains(group: THREE.Group, art: LiverpoolArt, { join }: Raised, fine: boolean) {
  const puff = new THREE.Vector2();
  const trains = ([-1, 1] as const).map((side) => {
    const platform = side < 0 ? 0 : 1;
    const line = new THREE.Group();
    line.position.set(side * TRACK.x, TRACK.y, TRACK.z);
    line.rotation.y = -side * TRACK.turn;
    group.add(line);
    const cab = new THREE.Group();
    cab.name = side < 0 ? 'stansted-express' : 'city-train';
    line.add(cab);
    const kit = new StreetKit(fine);
    carriages(kit, art, PAINTS[platform]);
    cabFront(kit, PAINTS[platform]);
    join(kit, cab);
    const headlight = new THREE.MeshBasicMaterial({ color: ARRIVING });
    const lamps = new THREE.InstancedMesh(LENS.clone(), headlight, 3);
    const place = new THREE.Matrix4();
    [
      [-1.14, 1.52, 0.29, 0.17],
      [1.14, 1.52, 0.29, 0.17],
      [0, 4.24, 0.12, 0.11],
    ].forEach(([x, y, z, r], i) => {
      lamps.setMatrixAt(i, place.makeScale(r, r, 0.07).setPosition(x, y, z));
    });
    cab.add(lamps);
    cab.traverse(markRestless);
    const beam = markLamp(cab, { colour: 0xffddab, intensity: 0.2, reach: 7 }, { x: 0, y: 1.42, z: 1.56 });
    const throng = new Throng();
    throng.bodies = [cab];
    gather(line, throng);
    const block = () => {
      for (const z of SPINE) throng.stands(0, 0, cab.position.z + z, 1.55, 4.4);
      throng.settle();
    };
    block();
    return (seconds: number) => {
      const phase = platformPhase(seconds, platform);
      cab.position.z = -platformDistance(phase);
      block();
      const departing = phase > ARRIVAL_INTERVAL + BRAKE_SECONDS - 0.7;
      headlight.color.copy(departing ? LEAVING : ARRIVING);
      beam.intensity = departing ? 0 : 0.2;
      const age = phase - BRAKE_SECONDS;
      puff.setComponent(platform, age < 0 ? 0 : Math.min(1, age * 7) * Math.exp(-age * 1.21));
    };
  });
  return {
    puff,
    tick(seconds: number) {
      for (const move of trains) move(seconds);
    },
  };
}
