import * as THREE from 'three';
import { balloonArch, heart, SWEETS } from '../confections';
import { LID } from '../dream-lids';
import { DRUM, made, type Quad } from '../front-shapes';
import { cutAway } from '../stagecraft/bank-reshape';
import { type Point, type StreetKit, tinted } from '../street-kit';
import { giftBow } from './westminster-clock';

const [ROSE, CREAM, GOLD, MINT] = [0xff6fae, 0xfff4ea, 0xf0bf52, 0x9fe0d4];
const ROSES = [0xff5c9e, 0xffa8cc, 0xfff0ea, 0xff86b8, 0xffd7a8];
const [FOOT, HEAD, OUT] = [1.02, 7.2, -23.95];

/** A post one metre high and one metre in radius, for one of its two colours. */
function stripes(which: 0 | 1, rows: number, sub: number) {
  const pairs = 4;
  const at = (turn: number, y: number): Point => {
    const angle = (turn / pairs) * Math.PI * 2 + y * Math.PI * 2.2;
    return [Math.sin(angle), y, Math.cos(angle)];
  };
  const quads: Quad[] = [];
  for (let pair = 0; pair < pairs; pair++)
    for (let k = 0; k < sub; k++) {
      const [from, to] = [pair + (which + k / sub) / 2, pair + (which + (k + 1) / sub) / 2];
      for (let row = 0; row < rows; row++) {
        const [low, high] = [row / rows, (row + 1) / rows];
        quads.push([at(from, low), at(to, low), at(to, high), at(from, high)]);
      }
    }
  const post = made(quads, ([x, y]) => [x, y]);
  const { position, normal } = post.attributes;
  for (let i = 0; i < position.count; i++) normal.setXYZ(i, position.getX(i), 0, position.getZ(i));
  return post;
}

function candyColumns(kit: StreetKit) {
  const posts = ([0, 1] as const).map((which) => stripes(which, kit.fine ? 20 : 8, kit.fine ? 3 : 1));
  for (const x of [-5.98, -4.46, -2.94, 2.94, 4.46, 5.98]) {
    for (const [i, post] of posts.entries())
      kit.shape(post, 'trim', i ? CREAM : ROSE, [x, FOOT + 0.3, OUT], [0.42, HEAD - FOOT - 0.6, 0.42]);
    kit.box('trim', CREAM, [x, FOOT, OUT], [1.2, 0.18, 1.2]);
    kit.shape(DRUM, 'trim', GOLD, [x, FOOT + 0.18, OUT], [0.54, 0.16, 0.54]);
    kit.shape(LID, 'trim', GOLD, [x, FOOT + 0.34, OUT], [0.54, 0.54, 1], [-Math.PI / 2, 0, 0]);
    kit.box('trim', CREAM, [x, HEAD - 0.16, OUT], [1.16, 0.2, 1.16]);
    kit.shape(DRUM, 'trim', GOLD, [x, HEAD - 0.6, OUT], [0.47, 0.1, 0.47]);
    const count = kit.fine ? 9 : 5;
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2;
      rose(kit, [x + Math.sin(angle) * 0.44, HEAD - 0.34, OUT + Math.cos(angle) * 0.44], 0.2, i + Math.round(x));
    }
  }
}

function rose(kit: StreetKit, at: Point, size: number, i: number) {
  const colour = ROSES[Math.abs(i) % ROSES.length];
  kit.ball('trim', colour, at, [size, size * 0.86, size]);
  if (kit.fine)
    kit.ball(
      'trim',
      tinted(colour, 0.82),
      [at[0], at[1] + size * 0.1, at[2] + size * 0.45],
      [size * 0.55, size * 0.55, size * 0.62]
    );
}

/** Roses in swags along the balcony. */
function garlands(kit: StreetKit) {
  const step = 0.24;
  for (const side of [-1, 1])
    for (let along = 0; along <= 4.4; along += step) {
      const i = Math.round(along / step);
      const swag = Math.abs(Math.sin((along / 4.4) * Math.PI * 2)) * 0.62;
      const at: Point = [side * (2.6 + along), 10.02 - swag, -22.95];
      if (i % 2) kit.ball('trim', 0x7dbf8a, [at[0], at[1] - 0.05, at[2] - 0.04], [0.17, 0.12, 0.12]);
      else rose(kit, at, 0.17, i);
    }
}

function coinStack(kit: StreetKit, [x, y, z]: Point, count: number, radius: number) {
  for (let i = 0; i < count; i++) {
    const [dx, dz] = [Math.sin(i * 2.7) * 0.05, Math.cos(i * 1.9) * 0.05];
    const [colour, tall] = [i % 4 === 3 ? ROSE : tinted(GOLD, 0.92 + (i % 3) * 0.08), radius * 0.3];
    kit.shape(DRUM, 'trim', colour, [x + dx, y + i * tall, z + dz], [radius, tall * 0.92, radius]);
    if (i < count - 1 && !kit.fine) continue;
    kit.shape(
      LID,
      'trim',
      tinted(GOLD, 1.12),
      [x + dx, y + (i + 0.92) * tall, z + dz],
      [radius, radius, 1],
      [-Math.PI / 2, 0, 0]
    );
  }
}

/** A coin on its edge, its heart towards the visitor. */
function bigCoin(kit: StreetKit, [x, y, z]: Point, radius: number, yaw: number) {
  kit.at(x, y + radius, z, yaw, () => {
    kit.shape(DRUM, 'trim', GOLD, [0, 0, -radius * 0.12], [radius, radius * 0.24, radius], [Math.PI / 2, 0, 0]);
    kit.shape(LID, 'trim', tinted(GOLD, 1.1), [0, 0, radius * 0.12], [radius, radius, 1]);
    heart(kit, [0, -radius * 0.62, radius * 0.12], radius * 1.2, ROSE);
  });
}

function gift(kit: StreetKit, [x, y, z]: Point, size: number, colour: number, yaw: number) {
  kit.at(x, y, z, yaw, () => {
    kit.box('trim', colour, [0, 0, 0], [size, size * 0.8, size]);
    kit.box('trim', CREAM, [0, 0, 0], [size * 0.2, size * 0.82, size * 1.02]);
    kit.box('trim', CREAM, [0, 0, 0], [size * 1.02, size * 0.82, size * 0.2]);
    giftBow(kit, [0, size * 0.92, 0], size * 0.5, 0xff3f94);
  });
}

function treasure(kit: StreetKit, side: number) {
  const at = (x: number, y: number, z: number): Point => [side * x, y, z];
  coinStack(kit, at(7.7, 0.02, -22.9), 9, 0.5);
  coinStack(kit, at(8.8, 0.02, -23.1), 14, 0.5);
  coinStack(kit, at(9.9, 0.02, -22.8), 6, 0.5);
  bigCoin(kit, at(8.3, 0.02, -21.9), 0.75, side * -0.25);
  bigCoin(kit, at(10.4, 0.02, -21.9), 0.5, side * -0.5);
  gift(kit, at(11.4, 0.02, -23.2), 1.3, side < 0 ? 0xc6b2f2 : MINT, side * 0.3);
  if (kit.fine) gift(kit, at(11.35, 1.12, -23.2), 0.75, 0xffd36e, side * -0.2);
}

export function dressedFront(london: THREE.Group, kit: StreetKit, rng: () => number) {
  const box = (from: Point, to: Point) => new THREE.Box3(new THREE.Vector3(...from), new THREE.Vector3(...to));
  cutAway(london, box([-1.5, 15.5, -27], [1.5, 20, -23]));
  for (const side of [-1, 1]) cutAway(london, box([side * 4.5 - 2.1, FOOT, -24.7], [side * 4.5 + 2.1, 7.24, -23.2]));
  candyColumns(kit);
  if (kit.fine) garlands(kit);
  balloonArch(kit, rng, [0, 1.05, -24.7], [2.25, 5.2], SWEETS);
  giftBow(kit, [0, 6.35, -24.15], 1.25, 0xff3f94);
  for (const side of [-1, 1]) treasure(kit, side);
}

/** What the pig stands on. */
export function cakeStand(kit: StreetKit, [x, y, z]: Point) {
  const tier = (low: number, high: number, radius: number, colour: number) => {
    const drum = new THREE.CylinderGeometry(radius, radius, high - low, kit.fine ? 40 : 18);
    kit.shape(drum, 'trim', colour, [x, (low + high) / 2, z], [1, 1, 1]);
    drum.dispose();
  };
  tier(y - 1.9, y - 0.34, 2.05, 0xffc4dd);
  tier(y - 0.34, y, 2.95, CREAM);
  const count = kit.fine ? 26 : 14;
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2;
    kit.ball(
      'trim',
      i % 2 ? GOLD : ROSE,
      [x + Math.sin(angle) * 2.95, y - 0.3, z + Math.cos(angle) * 2.95],
      [0.16, 0.16, 0.16]
    );
  }
}
