import * as THREE from 'three';
import { type Hole, pierced, SPANDREL } from './front-shapes';
import { ALCOVE, BAY, BAYS, EAVES, FIRST, WALL } from './museum-hall';
import { type StreetKit, shade, tinted } from './street-kit';
import { BLUE, BUFF, colonnette, PALE, PLINTH, RUST, stripedRing, stripedSkin } from './terracotta';

type Rng = () => number;

const IRON = 0x26333a;
const TREAD = 0xb9ab93;
const STEPS = 22;
const LANDING = 3.92;
const FOOT = -31.6;
const HEAD = -41.2;
const BEHIND_ALCOVES = WALL + ALCOVE.deep;
export const END = FIRST - BAYS * BAY - 0.55;
export const ROSE = { y: 13.1, radius: 3.5 } as const;

function flight(kit: StreetKit) {
  const [run, rise] = [(FOOT - HEAD) / STEPS, LANDING / STEPS];
  for (let i = 0; i < STEPS; i++) {
    const [y, z] = [i * rise, FOOT - i * run];
    const worn = tinted(TREAD, 0.86 + ((i * 5) % 4) * 0.05);
    kit.sheet('solid', tinted(TREAD, 0.5), [-4.3, y, z], [8.6, 0, 0], [0, rise, 0], tinted(TREAD, 0.62));
    kit.sheet('solid', worn, [-4.3, y + rise, z + 0.03], [8.6, 0, 0], [0, 0, -run - 0.03]);
  }
  for (const side of [-1, 1]) {
    const x = side * 4.55;
    for (let i = 0; i < 11; i++) {
      const [z, y] = [FOOT - (i + 0.5) * run * 2, (i + 1) * rise * 2];
      kit.box('solid', tinted(BUFF, 0.9), [x, 0, z], [0.5, y + 0.12, run * 2]);
      kit.post('solid', i % 2 ? PALE : RUST, [x, y + 0.1, z], 0.075, 0.72);
    }
    const [from, to] = [
      [x, 1.02, FOOT - 0.1],
      [x, LANDING + 1.04, HEAD],
    ] as const;
    kit.slab(
      'solid',
      PALE,
      [x, (from[1] + to[1]) / 2, (from[2] + to[2]) / 2],
      [0.42, 0.16, Math.hypot(to[1] - from[1], to[2] - from[2])],
      [Math.atan2(to[1] - from[1], from[2] - to[2]), 0, 0]
    );
    for (const [y, z] of [
      [0, FOOT + 0.3],
      [LANDING, HEAD - 0.2],
    ]) {
      kit.box('solid', BUFF, [x, y, z], [0.7, 1.25, 0.7]);
      kit.box('solid', PALE, [x, y + 1.25, z], [0.86, 0.16, 0.86]);
      kit.post('iron', IRON, [x, y + 1.41, z], 0.05, 0.9);
      kit.ball('glow', tinted(0xffcf8c, 1.6), [x, y + 2.45, z], [0.2, 0.23, 0.2]);
      kit.light({ colour: 0xffb866, intensity: 0.3, reach: 9, size: 0.7 }, [x, y + 2.45, z]);
    }
  }
}

function endWall(kit: StreetKit, rng: Rng) {
  const wide = WALL * 2 + 1.4;
  const arch = (hole: Hole, stones: number, z: number) => {
    const spring = hole.y + hole.h - hole.w / 2;
    kit.shape(SPANDREL, 'wall', shade(BUFF), [hole.x, spring, z], [hole.w, hole.w, 1], [0, 0, 0], [0, 0, 1, 0.5]);
    stripedRing(kit, { x: hole.x, spring, radius: hole.w / 2 + 0.2, thick: 0.24, z, out: 0.1, stones });
    return spring;
  };
  const crypt = [-1, 1].flatMap((side) =>
    [6, 8.4, 10.6].map((x): Hole => ({ x: side * x, y: 0, w: 1.7, h: 2.9, arched: true }))
  );
  const wall = stripedSkin(kit, HEAD);
  pierced(wide, LANDING, crypt, wall);
  for (const [from, to] of [
    [-BEHIND_ALCOVES, -wide / 2],
    [wide / 2, BEHIND_ALCOVES],
  ])
    wall(from, 0, to, ALCOVE.tall);
  for (const hole of crypt) {
    const spring = arch(hole, 13, HEAD);
    kit.at(0, 0, HEAD, 0, () => {
      const cases = {
        kind: 'shop',
        room: [1.7, 3, 1.4, 0],
        panes: [2, 3],
        light: 0.8,
        warmth: 1,
        drapes: 0,
        stock: 'finds',
      } as const;
      kit.room(cases, [hole.x, 0.5, -0.34], [hole.w, hole.h - 0.5], rng());
      kit.box('solid', PLINTH, [hole.x, 0, -0.2], [hole.w, 0.5, 0.3]);
      for (const side of [-1, 1]) colonnette(kit, [hole.x + side * 0.78, 0, -0.08], spring, 0.07);
    });
  }
  kit.box('solid', tinted(TREAD, 0.8), [0, LANDING - 0.14, (HEAD + END) / 2], [wide, 0.16, HEAD - END]);
  for (const side of [-1, 1]) {
    kit.box('solid', PALE, [side * 8.3, LANDING, HEAD - 0.1], [7, 0.12, 0.34]);
    kit.box('solid', PALE, [side * 8.3, LANDING + 0.92, HEAD - 0.1], [7, 0.14, 0.36]);
    for (let i = 0; i < 16; i++)
      kit.post('solid', i % 2 ? PALE : RUST, [side * (5 + i * 0.42), LANDING + 0.1, HEAD - 0.1], 0.06, 0.84);
  }
  const storey = 5;
  const doors = [-2, -1, 0, 1, 2].map((i): Hole => ({ x: i * 4.6, y: 0.9, w: 3, h: 3.5, arched: true }));
  kit.at(0, LANDING, 0, 0, () => {
    pierced(wide, storey, doors, stripedSkin(kit, END, LANDING));
    for (const hole of doors) {
      const spring = arch(hole, 19, END);
      const outlook = {
        kind: 'shop',
        room: [3, 4, 3, 0.2],
        panes: [3, 4],
        light: 0.9,
        warmth: 1,
        drapes: 0,
        stock: 'finds',
      } as const;
      kit.room(
        { ...outlook, bars: { colour: shade(IRON), width: 0.08 } },
        [hole.x, hole.y, END - 0.4],
        [hole.w, hole.h],
        rng()
      );
      for (const side of [-1, 1]) {
        colonnette(kit, [hole.x + side * 1.42, 0.9, END - 0.1], spring - 0.9, 0.09);
        colonnette(kit, [hole.x + side * 1.78, 0.3, END + 0.16], spring - 0.1, 0.11, side < 0 ? RUST : PALE);
      }
    }
    kit.slab('solid', PALE, [0, storey, END + 0.12], [wide, 0.24, 0.5]);
    kit.slab('solid', BLUE, [0, storey - 0.22, END + 0.06], [wide, 0.2, 0.3]);
  });
  const foot = LANDING + storey;
  const gable = stripedSkin(kit, END);
  const strips = 36;
  for (let i = 0; i < strips; i++) {
    const [x0, x1] = [(i / strips - 0.5) * wide, ((i + 1) / strips - 0.5) * wide];
    const x = Math.abs((x0 + x1) / 2);
    const top = EAVES + (1 - x / 12.33) * 7.33 + 0.24;
    const gap = Math.sqrt(Math.max(0, ROSE.radius ** 2 - x ** 2));
    if (gap === 0) gable(x0, foot, x1, top);
    else {
      gable(x0, foot, x1, ROSE.y - gap);
      gable(x0, ROSE.y + gap, x1, top);
    }
  }
  for (const turn of [0, Math.PI]) {
    kit.within(new THREE.Matrix4().makeRotationZ(turn).setPosition(0, ROSE.y, END), () =>
      stripedRing(kit, { x: 0, spring: 0, radius: ROSE.radius + 0.42, thick: 0.52, z: 0, out: 0.16, stones: 27 })
    );
  }
}

export function museumStairs(kit: StreetKit, rng: Rng): void {
  flight(kit);
  endWall(kit, rng);
}
