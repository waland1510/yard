import * as THREE from 'three';
import { ring } from './arch-work';
import { ledge } from './front-shapes';
import { ironFan } from './iron-fan';
import type { LiverpoolArt } from './liverpool-art';
import { raisedWord } from './raised-word';
import { houseFront } from './set-fronts';
import type { SetKit } from './set-kit';
import { lit, type Point, type StreetKit, tinted } from './street-kit';
import { wallClock } from './wall-clock';

export const BRICK = 0xa05c46;
const TERRACOTTA = 0x8f4a34;
export const CREAM = 0xbfa988;
const SLATE = 0x353f4d;
const PAINT = 0x1c433e;
const GILT = 0xb0873f;

export const GABLE = { radius: 9.94, spring: 9.29, z: -27.8 };
const PAVILION = { x: 12.91, z: -26.8, wide: 6.06, deep: 8.4, high: 17.1 };
const CANOPY = { half: 10.15, front: -23.2, low: 7.17 };

const HIP = new THREE.CylinderGeometry(1.69, 4.02, 3.65, 4).rotateY(Math.PI / 4);

function quoins(kit: StreetKit, x: number, from: number, to: number) {
  const count = Math.round((to - from) / (kit.fine ? 0.42 : 0.84));
  for (let i = 0; i < count; i++) {
    const pale = i % 2;
    const y = from + (i / count) * (to - from);
    const tone = tinted(pale ? CREAM : TERRACOTTA, 0.9 + kit.extra() * 0.2);
    kit.box(
      'trim',
      tone,
      [x, y, pale ? 0.05 : 0.03],
      [pale ? 0.62 : 0.5, (to - from) / count - 0.012, pale ? 0.3 : 0.25]
    );
  }
}

function departures(kit: StreetKit, art: LiverpoolArt) {
  kit.box('iron', 0x14181b, [0, 5.72, 0.14], [5.1, 2.92, 0.3]);
  kit.pane(art.board, 0, 5.86, 0.31, 4.86, 2.62);
  if (!kit.fine) return;
  kit.box('iron', PAINT, [0, 8.62, 0.24], [5.3, 0.14, 0.56]);
  kit.box('iron', GILT, [0, 5.64, 0.26], [5.2, 0.08, 0.36]);
  for (const x of [-1.6, 0, 1.6]) kit.ball('glow', lit(0xffc27c, 2.6), [x, 8.58, 0.44], [0.16, 0.04, 0.05]);
}

function pavilion(set: SetKit, art: LiverpoolArt, side: -1 | 1) {
  const { kit, rng } = set;
  const { x, z, wide, deep, high } = PAVILION;
  const arched = { arched: true, head: 'keystone' } as const;
  kit.at(side * x, 0, z, 0, () => {
    houseFront(
      kit,
      {
        width: wide,
        storeys: [
          {
            height: 5.43,
            columns: 3,
            opening: { ...arched, width: 1.24, height: 3.5, sill: 1.24, panes: [2, 4], kind: 'shop' },
          },
          { height: 3.51, columns: 1, course: true },
          {
            height: 4.41,
            columns: 3,
            opening: { ...arched, width: 1.2, height: 3.3, sill: 0.42, panes: [2, 4], kind: 'home' },
            course: true,
          },
          {
            height: 3.75,
            columns: 3,
            opening: { ...arched, width: 1.12, height: 2.3, sill: 0.5, panes: [2, 3], kind: 'home' },
            course: true,
          },
        ],
        wall: BRICK,
        wallTop: tinted(BRICK, 0.86),
        trim: CREAM,
        frame: 0x2a3634,
        reveal: 0.24,
        home: 0.72,
        drapes: 0.35,
        cornice: 'dentils',
      },
      { depth: deep },
      rng
    );
    ledge(kit, CREAM, [0, 0, 0], [wide + 0.1, 1.02, 0.14]);
    departures(kit, art);
    for (const dx of [-2.8, 2.8]) {
      quoins(kit, dx, 1.02, high - 0.6);
      kit.box('wall', BRICK, [dx, high, -0.3], [0.78, 1.5, 0.78]);
      kit.slab('trim', CREAM, [dx, high + 1.6, -0.3], [0.98, 0.2, 0.98]);
      kit.ball('iron', GILT, [dx, high + 1.95, -0.3], [0.2, 0.26, 0.2]);
    }
    kit.shape(HIP, 'solid', SLATE, [0, high + 1.94, -deep / 2], [1, 1, 1]);
    kit.box('iron', PAINT, [0, high + 3.72, -deep / 2], [2.5, 0.12, 2.5]);
    kit.rod('iron', GILT, [0, high + 3.8, -deep / 2], [0, high + 5.5, -deep / 2], 0.05);
    kit.ball('iron', GILT, [0, high + 5.5, -deep / 2], [0.17, 0.2, 0.17]);
    if (!kit.fine) return;
    for (let i = 0; i <= 8; i++) {
      kit.rod(
        'iron',
        PAINT,
        [(i / 8 - 0.5) * 2.4, high + 3.8, 1.2 - deep / 2],
        [(i / 8 - 0.5) * 2.4, high + 4.2, 1.2 - deep / 2],
        0.022
      );
    }
    kit.box('solid', SLATE, [0, high + 0.5, -1.1], [1.5, 1.5, 1.6]);
    kit.box('trim', CREAM, [0, high + 0.5, -0.28], [1.3, 1.5, 0.1]);
    kit.slab('trim', CREAM, [0, high + 2.07, -0.4], [1.7, 0.14, 0.4]);
    kit.room(
      { kind: 'home', room: [1.4, 2, 3, 0.4], panes: [2, 3], light: 1, drapes: 0.4 },
      [0, high + 0.72, -0.22],
      [0.86, 1.1]
    );
    kit.rod('iron', 0x23262a, [side * 2.4, 0.4, 0.12], [side * 2.4, high - 0.7, 0.12], 0.06);
  });
  kit.light({ colour: 0xffb26a, intensity: 0.7, reach: 9, key: true }, [side * x, 4.1, -24]);
  kit.light({ colour: 0xffc592, intensity: 2, reach: 15, size: 1.5, hooded: true }, [side * x, 9.6, -21.6]);
}

function gable(set: SetKit, art: LiverpoolArt) {
  const { kit } = set;
  const { radius, spring, z } = GABLE;
  const steps = kit.fine ? 52 : 24;
  kit.at(0, spring, z, 0, () => {
    ring(kit, 'trim', CREAM, [0, 0, 0.3], [radius + 0.42, radius + 0.78], { steps, rim: 0.9, soffit: 0.3 });
    const [rings, hoops] = [
      [4.36, 7.6],
      [5.98, 8.8],
    ];
    ironFan(set, { radius, arch: 0.62, hub: 2.3, ribs: 22, bars: 1, rings, hoops, paint: PAINT, gilt: GILT });
    for (let i = 0; i <= 22; i++) {
      const a = (i * Math.PI) / 22;
      kit.bud('glow', lit(0xffc070, 3.4), [9.62 * Math.cos(a), 9.62 * Math.sin(a), 0.3], 0.085, 0);
    }
    kit.box('iron', PAINT, [0, -0.2, 0.2], [20.6, 0.41, 0.74]);
    kit.box('iron', GILT, [0, 0.21, 0.3], [20.7, 0.08, 0.7]);
    wallClock(kit, [0, 3.66, 0.6], 1.87, { dial: art.dial, time: [18, 42], rim: PAINT });
    kit.rod('iron', GILT, [0, radius + 0.7, 0], [0, radius + 1.8, 0], 0.06);
    kit.ball('iron', GILT, [0, radius + 1.95, 0], [0.24, 0.28, 0.24]);
  });
}

function canopy(set: SetKit, art: LiverpoolArt) {
  const { kit } = set;
  const { half, front, low } = CANOPY;
  const back = -28.4;
  kit.box('iron', PAINT, [0, low, front - 0.1], [half * 2, 1.7, 0.4]);
  kit.box('iron', PAINT, [0, 8.55, (front + back) / 2], [half * 2, 0.3, front - back]);
  for (const y of [low, 8.82]) kit.box('iron', GILT, [0, y, front + 0.12], [half * 2 + 0.1, 0.08, 0.1]);
  raisedWord(kit, art.name, [0, low + 0.2, front + 0.11], [13.4, 1.36], 0.15, 0x6b5020);
  for (const [x, w] of [
    [0, 14.1],
    [-8.5, 2.5],
    [8.5, 2.5],
  ]) {
    for (const y of [low + 0.19, low + 1.47]) kit.box('iron', GILT, [x, y, front + 0.11], [w, 0.035, 0.03]);
    for (const edge of [-1, 1])
      kit.box('iron', GILT, [x + (edge * w) / 2, low + 0.19, front + 0.11], [0.035, 1.31, 0.03]);
    if (!x) continue;
    kit.ball('iron', GILT, [x, low + 0.85, front + 0.12], [0.3, 0.3, 0.07]);
    if (kit.fine) ring(kit, 'iron', GILT, [x, low + 0.85, front + 0.13], [0.4, 0.45], { to: Math.PI * 2, steps: 24 });
  }
  for (let i = -22; i <= 22; i++) kit.bud('glow', lit(0xffc070, 3), [i * 0.45, low - 0.14, front + 0.06], 0.062, 0);
  const underside = kit.fine ? 9 : 3;
  for (let i = 0; i < underside; i++) {
    const z = front - 0.6 - (i / underside) * (front - back - 0.6);
    kit.box('iron', PAINT, [0, 8.3, z], [half * 2, 0.24, 0.1]);
  }
  kit.sheet('solid', 0x6f6a5e, [-half, 8.52, back], [half * 2, 0, 0], [0, 0, front - back]);
  for (const side of [-1, 1]) {
    const column = side * 9.15;
    kit.post('iron', PAINT, [column, 0.86, front - 0.5], 0.13, 7.4);
    kit.post('iron', PAINT, [column, 0.86, front - 0.5], 0.24, 0.9);
    const sign = side * 6.41;
    kit.rod('iron', PAINT, [sign, 6.6, -24.95], [sign, 8.4, -24.95], 0.035);
    kit.box('iron', 0x101412, [sign, 5.4, -25], [1.3, 1.3, 0.16]);
    const number = art.platforms[side < 0 ? 0 : 1];
    kit.pane(number, sign, 5.46, -24.91, 1.18, 1.18);
    kit.at(sign, 5.46, -25.09, Math.PI, () => kit.pane(number, 0, 0, 0, 1.18, 1.18));
    if (!kit.fine) continue;
    for (const y of [1.76, 6.2, 7.9]) kit.post('iron', GILT, [column, y, front - 0.5], 0.19, 0.08);
    for (const [dx, dz] of [
      [-side, 0],
      [side * 0.45, 0],
      [0, -1],
    ]) {
      for (let i = 0; i < 8; i++) {
        const on = (k: number): Point => {
          const t = (k / 8) * (Math.PI / 2);
          const out = 1.9 * (1 - Math.cos(t));
          return [column + dx * out, 6.3 + 1.95 * Math.sin(t), front - 0.5 + dz * out];
        };
        kit.rod('iron', PAINT, on(i), on(i + 1), 0.05);
      }
    }
    ring(kit, 'iron', PAINT, [column - side * 0.62, 7.66, front - 0.5], [0.26, 0.33], { to: Math.PI * 2, steps: 18 });
  }
  if (kit.fine) {
    const teeth = 67;
    for (let i = 0; i < teeth; i++) {
      const x = ((i + 0.5) / teeth - 0.5) * half * 2;
      kit.slab('iron', PAINT, [x, low - 0.03, front + 0.08], [0.2, 0.2, 0.03], [0, 0, Math.PI / 4]);
    }
  }
  for (const x of [-6, 0, 6]) kit.light({ colour: 0xffb866, intensity: 0.45, reach: 11, size: 2 }, [x, 6.6, -22.4]);
}

export function liverpoolFront(set: SetKit, art: LiverpoolArt) {
  gable(set, art);
  for (const side of [-1, 1] as const) pavilion(set, art, side);
  canopy(set, art);
}
