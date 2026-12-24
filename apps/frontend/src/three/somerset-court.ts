import * as THREE from 'three';
import { paintTexture } from './canvas-textures';
import type { Dusk, FloodSpec } from './flood-light';
import { made } from './front-shapes';
import { ICE_LEVEL } from './ice-skaters';
import { between, block } from './masonry';
import { type MonumentLook, raiseMonument } from './monument';
import type { QualityTier } from './post-processing';
import { makeRng } from './rng';
import { RINK } from './somerset-ice';
import { arcade, BAY, clockDome, frontispiece, LEDGE, type Range, SNOW, upperFloors } from './somerset-range';
import { stationClock } from './station-textures';
import { lit, type Point, StreetKit } from './street-kit';

const FRONT = 36;
const SIDE = 21.75;
const WING: Range = { bays: 9, width: 9 * BAY };
const RETURN: Range = { bays: 1, width: 4.28 };
const WING_MIDDLE = -21.22;
const DOME_FOOT = 16.15;
const DUSK: Dusk = { sky: 0x8d8fd0, ground: 0x7a6a92, strength: 1.7 };
const LEDGE_LAMPS: FloodSpec = {
  from: [0.3, -1.1, 1],
  colour: 0xffc398,
  strength: 7,
  lampLevel: LEDGE,
  halvesAfter: 4.4,
  spacing: BAY,
};

const NAVY = 0x1f2946;
const BOARD = 0xc9ccd2;
const WOOD = 0x5a3f2e;
const STRIP = lit(0xffd2a0, 1.5);

function skatingSign() {
  return paintTexture(1024, 144, (ctx) => {
    ctx.fillStyle = '#1c2442';
    ctx.fillRect(0, 0, 1024, 144);
    ctx.fillStyle = '#b98f52';
    for (const y of [6, 134]) ctx.fillRect(0, y, 1024, 4);
    ctx.font = 'bold 86px Georgia,serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffeccb';
    ctx.fillText('SOMERSET HOUSE', 512, 102, 906);
  });
}

function bank(length: number, seed: number): THREE.BufferGeometry {
  const rng = makeRng(seed);
  const count = Math.ceil(length / 0.36);
  const cuts = Array.from({ length: count + 1 }, (_, i) => {
    const wave = 0.5 + 0.5 * Math.sin(i * 0.43 + seed) * Math.sin(i * 0.17 + 1);
    return {
      x: (i / count - 0.5) * length,
      high: 0.11 + 0.16 * wave * (0.6 + rng() * 0.6),
      wide: 0.3 + 0.62 * wave * (0.6 + rng() * 0.5),
    };
  });
  const line = (share: number, lift: number) => cuts.map(({ x, high, wide }): Point => [x, high * lift, wide * share]);
  const rows = [line(0, 0.9), line(0.3, 1), line(0.66, 0.52), line(1, 0)];
  return made(
    rows.slice(1).flatMap((low, r) => between(low, rows[r])),
    ([x, , z]) => [x, z]
  );
}

function boards(kit: StreetKit, length: number, seed: number) {
  kit.box('trim', NAVY, [0, 0.22, -0.08], [length, 0.84, 0.06]);
  kit.box('trim', BOARD, [0, 0, -0.05], [length, 0.24, 0.12]);
  block(kit, 'solid', WOOD, [0, 1.06, -0.04], [length, 0.08, 0.22]);
  kit.box('trim', SNOW, [0, 1.14, -0.05], [length, 0.035, 0.17]);
  kit.sheet('glow', STRIP, [-length / 2, 1.015, 0.03], [length, 0, 0], [0, 0.035, 0]);
  const posts = Math.round(length / 2.2);
  for (let i = 0; i <= posts; i++) kit.box('trim', BOARD, [(i / posts - 0.5) * length, 0, -0.03], [0.08, 1.06, 0.12]);
  if (kit.fine) kit.shape(bank(length, seed), 'trim', SNOW, [0, -0.01, 0], [1, 1, 1]);
}

function lanternPost(kit: StreetKit, x: number, z: number) {
  kit.at(x, ICE_LEVEL - 0.1, z, 0, () => {
    kit.box('trim', NAVY, [0, 0, 0], [0.34, 1.32, 0.34]);
    block(kit, 'solid', WOOD, [0, 1.32, 0], [0.44, 0.07, 0.44]);
    kit.box('glow', lit(0xffc886, 1.5), [0, 1.42, 0], [0.2, 0.32, 0.2]);
    for (const [dx, dz] of [
      [1, 1],
      [1, -1],
      [-1, 1],
      [-1, -1],
    ])
      kit.box('solid', 0x1a1d22, [dx * 0.13, 1.39, dz * 0.13], [0.035, 0.38, 0.035]);
    block(kit, 'solid', 0x1a1d22, [0, 1.77, 0], [0.36, 0.05, 0.36]);
    kit.box('trim', SNOW, [0, 1.82, 0], [0.3, 0.06, 0.3]);
    kit.light({ colour: 0xffc07a, intensity: 0.22, reach: 6, size: 0.4 }, [0, 1.6, 0.4]);
  });
}

function rinkside(kit: StreetKit) {
  const back = RINK.middle - RINK.depth / 2;
  const front = RINK.middle + RINK.depth / 2;
  kit.at(0, ICE_LEVEL, back + 0.08, 0, () => boards(kit, RINK.width, 3));
  for (const side of [-1, 1]) {
    kit.at(side * (RINK.width / 2), ICE_LEVEL, RINK.middle, (-side * Math.PI) / 2, () =>
      boards(kit, RINK.depth, 5 + side)
    );
    lanternPost(kit, side * (RINK.width / 2 + 0.05), front - 0.1);
    lanternPost(kit, side * (RINK.width / 2 + 0.05), back);
    kit.floor('trim', 0xb4bfd2, side * 17.66, -39, side * 32, front - 0.3, 0.11);
  }
  kit.floor('trim', 0xa9b4c8, -17.7, -39, 17.7, back, 0.11);
  kit.box('trim', BOARD, [0, 0, front + 0.05], [RINK.width, 0.28, 0.14]);
  if (kit.fine)
    kit.at(0, ICE_LEVEL, front, Math.PI, () => kit.shape(bank(RINK.width, 8), 'trim', SNOW, [0, 0, 0], [1, 1, 1]));
}

function groundFloor(kit: StreetKit) {
  const rng = makeRng(104);
  for (const side of [-1, 1]) {
    kit.at(side * SIDE, 0, WING_MIDDLE, (-side * Math.PI) / 2, () => arcade(kit, WING, rng));
    kit.at(side * (SIDE + 2.14), 0, WING_MIDDLE + WING.width / 2, 0, () => arcade(kit, RETURN, rng));
    kit.at(side * BAY * 4.5, 0, -FRONT, 0, () => arcade(kit, { bays: 4, width: BAY * 4 }, rng));
    kit.sheet('trim', 0x9d9384, side < 0 ? [-9.35, 0, -FRONT] : [9.35, 0, -33.9], [0, 0, -side * 2.1], [0, LEDGE, 0]);
    for (const x of [3.42, 10.26])
      kit.light({ colour: 0xffb870, intensity: 0.6, reach: 11, size: 3 }, [side * x, 2.4, -32.6]);
    kit.light({ colour: 0xffb870, intensity: 0.5, reach: 11, size: 3 }, [side * 20.6, 2.6, -15]);
  }
  kit.at(0, 0, -33.9, 0, () => arcade(kit, { bays: 5, width: 18.7 }, rng));
  kit.floor('trim', SNOW, -9.4, -FRONT, 9.4, -33.6, LEDGE + 0.01);
}

export function somersetCourt(group: THREE.Group, textures: THREE.Texture[], quality: QualityTier): (() => void)[] {
  const fine = quality === 'high';
  const look: MonumentLook = { quality, dusk: DUSK, shine: 3.2, wall: { kind: 'stone', seed: 1776 }, roof: 'metal' };
  const court = new StreetKit(fine, makeRng(1776));
  groundFloor(court);
  rinkside(court);
  const free = [raiseMonument(court, group, { ...look, dusk: { sky: 0x9c9ac6, ground: 0xa3857c, strength: 2.9 } })];

  for (const side of [-1, 0, 1]) {
    const range = new THREE.Group();
    const rng = makeRng(1780 + side);
    const kit = new StreetKit(fine, makeRng(1790 + side));
    if (side) {
      range.position.set(side * SIDE, 0, WING_MIDDLE);
      range.rotation.y = (-side * Math.PI) / 2;
      upperFloors(kit, WING, true, rng);
      kit.at((side * WING.width) / 2, 0, -2.14, (side * Math.PI) / 2, () => upperFloors(kit, RETURN, true, rng));
    } else {
      range.position.z = -FRONT;
      upperFloors(kit, { bays: 13, width: 13 * BAY }, false, rng);
      frontispiece(kit);
      kit.at(0, 0, -2.2, 0, () => clockDome(kit, DOME_FOOT));
    }
    free.push(raiseMonument(kit, range, { ...look, flood: LEDGE_LAMPS }));
    group.add(range);
  }

  const [dial, sign] = [stationClock(), skatingSign()];
  textures.push(dial, sign);
  const face = new THREE.Mesh(
    new THREE.CircleGeometry(1.24, 40),
    new THREE.MeshBasicMaterial({ map: dial, color: 0xd9cbb0 })
  );
  face.position.set(0, DOME_FOOT + 2.78, -FRONT - 2.2 + 3.57);
  const lettering = new THREE.MeshBasicMaterial({ map: sign });
  const plate = new THREE.PlaneGeometry(5.8, 0.815);
  for (const side of [-1, 1]) {
    const board = new THREE.Mesh(plate, lettering);
    board.name = 'rink-sign';
    board.position.set(side * 8.412, ICE_LEVEL + 0.63, RINK.middle - RINK.depth / 2 + 0.09);
    group.add(board);
  }
  group.add(face);
  return free;
}
