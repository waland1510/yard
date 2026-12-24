import * as THREE from 'three';
import { HALF_DRUM } from './front-shapes';
import { block, OCTAGON, OCTAGON_SPIRE, OGEE } from './masonry';
import { DOME, type Point, type StreetKit } from './street-kit';

const STONE = 0xe2dccd;
const PALE = 0xece7da;
const SHADE = 0x8f8d86;
const LEAD = 0x8fa3ab;
const GILT = 0xd8b04a;

const RIBBED = new THREE.SphereGeometry(1, 28, 10, 0, Math.PI, 0, Math.PI / 2);
{
  const { position } = RIBBED.attributes;
  const tones = new Float32Array(position.count * 3);
  for (let i = 0; i < position.count; i++) tones.fill((i % 29) & 1 ? 0.8 : 1.06, i * 3, i * 3 + 3);
  RIBBED.setAttribute('color', new THREE.BufferAttribute(tones, 3));
}

function ring(kit: StreetKit, colour: number, radius: number, y: number, high: number) {
  kit.shape(HALF_DRUM, 'trim', colour, [0, y, 0], [radius, high, radius]);
}

function around(count: number, radius: number, set: (at: Point, yaw: number) => void) {
  for (let i = 0; i < count; i++) {
    const yaw = ((i + 0.5) / count - 0.5) * Math.PI;
    set([Math.sin(yaw) * radius, 0, Math.cos(yaw) * radius], yaw);
  }
}

export function cathedral(kit: StreetKit): void {
  kit.box('trim', STONE, [-7, 0, 0], [42, 22, 12]);
  if (!kit.fine) {
    ring(kit, STONE, 9.6, 20, 15);
    kit.shape(DOME, 'trim', LEAD, [0, 35, 0], [9.2, 10.4, 9.2]);
    kit.box('trim', GILT, [0, 45, 0], [0.6, 9, 0.6]);
    return;
  }
  ring(kit, STONE, 11.6, 21, 3.2);
  ring(kit, PALE, 12, 24.2, 0.5);
  ring(kit, SHADE, 9.4, 24.7, 7.4);
  around(16, 11.2, ([x, , z]) => kit.post('trim', PALE, [x, 24.7, z], 0.44, 6.6));
  ring(kit, PALE, 11.9, 31.3, 0.9);
  ring(kit, STONE, 11.5, 32.2, 0.9);
  ring(kit, STONE, 9.5, 33, 2.9);
  around(12, 9.52, ([x, , z], yaw) =>
    kit.at(x, 33.7, z, yaw, () => kit.sheet('trim', 0x4b5358, [-0.55, 0, 0.02], [1.1, 0, 0], [0, 1.5, 0]))
  );
  ring(kit, PALE, 9.9, 35.9, 0.45);
  kit.shape(RIBBED, 'trim', LEAD, [0, 36.2, 0], [9.2, 10.2, 9.2]);
  ring(kit, PALE, 2.3, 45.9, 0.6);
  ring(kit, 0x6d7477, 1.2, 46.5, 3.6);
  around(5, 1.7, ([x, , z]) => kit.post('trim', PALE, [x, 46.5, z], 0.24, 3.4));
  ring(kit, PALE, 2, 49.9, 0.5);
  kit.shape(DOME, 'trim', LEAD, [0, 50.4, 0], [1.5, 1.9, 1.5]);
  kit.bud('trim', GILT, [0, 52.8, 0], 0.62, 0);
  kit.box('trim', GILT, [0, 53.2, 0], [0.3, 2.6, 0.3]);
  kit.box('trim', GILT, [0, 54.5, 0], [1.4, 0.3, 0.3]);
  for (const [x, z] of [
    [-25.5, 3],
    [-19.4, -9],
  ])
    kit.at(x, 0, z, 0, () => bellTower(kit));
}

function bellTower(kit: StreetKit) {
  kit.box('trim', STONE, [0, 0, 0], [5, 28, 5]);
  block(kit, 'trim', PALE, [0, 28, 0], [5.8, 0.7, 5.8]);
  kit.shape(OCTAGON, 'trim', SHADE, [0, 28.7, 0], [1.7, 5, 1.7]);
  for (const x of [-1.9, -1.1, 1.1, 1.9]) kit.box('trim', PALE, [x, 28.7, 1.7], [0.5, 4.8, 0.5]);
  block(kit, 'trim', PALE, [0, 33.5, 0], [4.8, 0.6, 4.8]);
  kit.shape(OCTAGON, 'trim', STONE, [0, 34.1, 0], [1.7, 2.4, 1.7]);
  kit.shape(OGEE, 'trim', LEAD, [0, 36.5, 0], [1.9, 5.4, 1.9]);
  kit.bud('trim', GILT, [0, 42.1, 0], 0.5, 0);
}

interface Steeple {
  at: Point;
  tower: number;
  spire: number;
  stone: number;
  cap: number;
}

export function steeple(kit: StreetKit, { at, tower, spire, stone, cap }: Steeple): void {
  kit.at(...at, 0, () => {
    kit.box('trim', stone, [0, 0, 0], [4.2, tower, 4.2]);
    if (!kit.fine) {
      kit.shape(OCTAGON_SPIRE, 'trim', cap, [0, tower, 0], [1.8, spire + 7, 1.8]);
      return;
    }
    for (const y of [tower - 6.4, tower - 0.6]) block(kit, 'trim', PALE, [0, y, 0], [4.9, 0.5, 4.9]);
    kit.sheet('trim', 0x4d4f4e, [-0.7, tower - 5, 2.13], [1.4, 0, 0], [0, 3.4, 0]);
    for (const x of [-1.9, 1.9]) kit.shape(OCTAGON_SPIRE, 'trim', PALE, [x, tower, 1.9], [0.32, 1.9, 0.32]);
    kit.shape(OCTAGON, 'trim', SHADE, [0, tower, 0], [1.35, 4.4, 1.35]);
    for (const x of [-1.5, -0.62, 0.62, 1.5]) kit.box('trim', PALE, [x, tower, 1.2], [0.34, 4.3, 0.34]);
    kit.shape(OCTAGON, 'trim', PALE, [0, tower + 4.3, 0], [1.95, 0.5, 1.95]);
    kit.shape(OCTAGON, 'trim', stone, [0, tower + 4.8, 0], [1.15, 2.6, 1.15]);
    kit.shape(OCTAGON, 'trim', PALE, [0, tower + 7.2, 0], [1.4, 0.4, 1.4]);
    kit.shape(OCTAGON_SPIRE, 'trim', cap, [0, tower + 7.6, 0], [1, spire, 1]);
    kit.shape(OCTAGON, 'trim', GILT, [0, tower + 7.4 + spire, 0], [0.24, 0.9, 0.24], [0, 0, 0]);
  });
}

const FACE = new THREE.CircleGeometry(1, 28);
const RIM = new THREE.RingGeometry(0.9, 1.06, 28);

export function riverClock(kit: StreetKit, at: Point, radius: number): void {
  kit.at(...at, 0, () => {
    const size: Point = [radius, radius, 1];
    kit.shape(FACE, 'trim', 0xf4f0e4, [0, 0, 0], size);
    kit.shape(RIM, 'trim', 0x33383a, [0, 0, 0.06], size);
    const hand = (turn: number, long: number, thick: number) =>
      kit.slab(
        'trim',
        0x25292b,
        [Math.sin(turn) * long * 0.42, Math.cos(turn) * long * 0.42, 0.14],
        [thick, long, 0.06],
        [0, 0, -turn]
      );
    for (let i = 0; i < 12; i++) {
      const turn = (i / 12) * Math.PI * 2;
      const [s, c] = [Math.sin(turn) * radius * 0.78, Math.cos(turn) * radius * 0.78];
      kit.slab('trim', 0x33383a, [s, c, 0.08], [radius * 0.07, radius * 0.17, 0.05], [0, 0, -turn]);
    }
    hand(0.34, radius * 0.86, radius * 0.07);
    hand(5.26, radius * 0.6, radius * 0.1);
  });
}
