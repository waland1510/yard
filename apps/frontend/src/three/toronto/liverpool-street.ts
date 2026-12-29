import * as THREE from 'three';
import { CONE, DRUM } from '../front-shapes';
import type { Paint } from '../repaint';
import { DOME, lit, type Point, type StreetKit, tinted } from '../street-kit';
import type { Restyle } from '../world-set';
import { nowOpen, ORANGE, promises, SIGNS } from './liverpool-street-signs';
import { balloons, DARK, screen } from './pieces';
import { rocco } from './rocco';
import { ledBoard } from './signs';
import { raze } from './tower-hill-raze';

const DECK = 0.92;
const [WHITE, STEEL] = [0xe8edf0, 0xaab6be];
const PARTY = [ORANGE, 0xffffff, 0xffc93c, ORANGE, 0xffffff, 0xd3262b, ORANGE];
const BOX = { x: 12.83, wide: 5.76, high: 12.6, z: -26.4 };
const SIDES = [-1, 1] as const;
const hsl = { h: 0, s: 0, l: 0 };

const modern: Paint = (colour, { name, glows, pictured }) => {
  if (glows || pictured || !/iron|trim/.test(name)) return;
  colour.getHSL(hsl, THREE.SRGBColorSpace);
  if (hsl.s > 0.18 && hsl.h > 0.33 && hsl.h < 0.6) colour.set(name === 'set-iron' ? STEEL : WHITE);
  else if (hsl.s > 0.3 && hsl.h < 0.14 && hsl.l < 0.6) colour.set(ORANGE);
  else if (name === 'set-trim' && hsl.l > 0.5) colour.set(WHITE);
};

const brickTowers = ({ x, y, z }: THREE.Vector3, name: string) => {
  if (name === 'set-wall') return true;
  if (z > -22.6 || z < -60 || y < 0.1) return false;
  const [out, up] = [Math.abs(x), y - 9.29];
  if (up > 0.2) return out > 2 && Math.hypot(out, up) > 10.85;
  return out > 9.96 || (out > 9.4 && y > 2.2 && y < 7 && z < -26);
};

function glassBox(kit: StreetKit, side: number, glaze: (at: Point, size: readonly [number, number]) => void) {
  const { x, wide, high, z } = BOX;
  kit.at(side * x, 0, z, 0, () => {
    kit.sheet('glow', lit(0xffd9a0, 0.72), [-wide / 2, 0.1, -1.3], [wide, 0, 0], [0, high / 2, 0], lit(0xcfe0e4, 0.5));
    kit.sheet(
      'glow',
      lit(0xcfe0e4, 0.5),
      [-wide / 2, high / 2 + 0.1, -1.3],
      [wide, 0, 0],
      [0, high / 2, 0],
      lit(0x8fb4c8, 0.42)
    );
    for (const flight of [0, 1]) {
      const [from, to] = [flight ? 6.1 : 0.6, flight ? 11 : 5.6];
      const lean = side * (flight ? -1 : 1);
      kit.rod('solid', 0x56626b, [-lean * 2.7, from, -0.8], [lean * 2.7, to, -0.8], 0.22);
      kit.rod('solid', ORANGE, [-lean * 2.7, from + 0.95, -0.7], [lean * 2.7, to + 0.95, -0.7], 0.06);
    }
    for (let i = 0; i <= 4; i++)
      kit.box('solid', WHITE, [(i / 4 - 0.5) * wide, 0.05, 0], [i % 4 ? 0.12 : 0.24, high, 0.3]);
    for (const y of [0.05, 2.9, 5.9, 8.9, high - 0.3]) kit.box('solid', WHITE, [0, y, 0], [wide, 0.2, 0.26]);
    kit.box('solid', WHITE, [0, high, -3.6], [wide + 1, 0.55, 8.6], tinted(0x8b98a4, 1));
    kit.box('solid', ORANGE, [0, high + 0.12, 0.72], [wide + 1.02, 0.3, 0.04]);
    kit.sheet('solid', tinted(WHITE, 0.8), [(side * wide) / 2, 0, side > 0 ? 0 : -8], [0, 0, -side * 8], [0, high, 0]);
    glaze([0, 0.1, 0.1], [wide, high]);
  });
}

function cake(kit: StreetKit, [x, y, z]: Point) {
  kit.box('solid', 0xffffff, [x, y, z], [3.4, 0.8, 2]);
  let foot = y + 0.8;
  for (const [i, r] of [1.12, 0.8, 0.5].entries()) {
    const tall = 0.56;
    kit.shape(DRUM, 'solid', i % 2 ? ORANGE : 0xfff4e4, [x, foot, z], [r, tall, r]);
    kit.shape(DOME, 'solid', 0xffffff, [x, foot + tall, z], [r * 1.03, 0.07, r * 1.03]);
    const drips = 14;
    for (let n = 0; n < drips; n++) {
      const turn = (n / drips) * Math.PI * 2;
      const at: Point = [x + Math.sin(turn) * r, foot + tall - 0.06, z + Math.cos(turn) * r];
      kit.ball('solid', 0xffffff, at, [0.1, 0.1 + (n % 3) * 0.05, 0.07]);
    }
    foot += tall;
  }
  for (let n = 0; n < 15; n++) {
    const [turn, out] = [(n / 5) * Math.PI * 2 + Math.floor(n / 5) * 0.4, 0.42 - Math.floor(n / 5) * 0.14];
    const [cx, cz] = [x + Math.sin(turn) * out, z + Math.cos(turn) * out];
    kit.rod('solid', n % 2 ? 0xd3262b : ORANGE, [cx, foot, cz], [cx, foot + 0.42, cz], 0.028);
    kit.ball('pulse', lit(0xffc45a, 2.4), [cx, foot + 0.5, cz], [0.04, 0.08, 0.04]);
  }
}

function ribbon(kit: StreetKit, half: number, z: number) {
  const steps = 14;
  const at = (i: number): Point => [((i / steps) * 2 - 1) * half, 1.2 - Math.sin((i / steps) * Math.PI) * 0.22, z];
  for (let i = 0; i < steps; i++) {
    const [[x0, y0], [x1, y1]] = [at(i), at(i + 1)];
    kit.sheet('solid', 0xd3262b, [x0, y0, z], [x1 - x0, y1 - y0, 0], [0, 0.17, 0], 0xf04a44);
  }
  for (const side of SIDES) {
    kit.post('solid', 0xd9a23a, [side * half, 0.05, z], 0.05, 1.45);
    kit.ball('solid', 0xd9a23a, [side * half, 1.56, z], [0.1, 0.1, 0.1]);
    kit.shape(CONE, 'solid', 0xf04a44, [side * 0.05, 1.08, z + 0.03], [0.17, 0.34, 0.05], [0, 0, side * 1.7]);
  }
}

export const liverpoolStreet: Restyle = {
  signs: SIGNS,
  paint: modern,
  atlas: [1024, 512],
  add: ({ kit, atlas, london, glaze }) => {
    raze(london, brickTowers);
    const open = atlas.cell('now-open', 760, 150, nowOpen);
    const dates = atlas.cell('dates', 300, 300, promises);
    const next = atlas.cell('next-train', 380, 200, ledBoard(['NEXT TRAIN', 'IS ACTUALLY', 'HERE']));

    for (const side of SIDES) glassBox(kit, side, glaze);
    screen(kit, dates, [-13.1, 2.9, BOX.z + 0.4], [4.9, 5.2]);
    screen(kit, next, [13.1, 4.7, BOX.z + 0.4], [5, 2.7]);
    kit.at(0, 10.1, -26.4, 0, () => {
      kit.within(new THREE.Matrix4().makeRotationZ(0.05), () => {
        kit.slab('solid', DARK, [0, 1.6, -0.06], [16.2, 3.3, 0.06]);
        kit.pane(open, 0, 0.05, 0, 15.9, 3.14);
      });
      for (const side of SIDES)
        kit.rod('solid', DARK, [side * 8, side > 0 ? 3.6 : 2.8, -0.1], [side * 6.4, 5.6, -1.2], 0.04);
    });

    cake(kit, [0, DECK, -24.7]);
    kit.at(-9.1, 8.87, -23.4, 0.25, () => {
      rocco(kit, [0, 0, 0], { size: 1.7 });
      kit.shape(CONE, 'solid', ORANGE, [0, 1.28, 0.06], [0.2, 0.56, 0.2], [-0.1, 0, 0.12]);
      kit.slab('solid', 0xfff4e4, [0, 0.5, 0.5], [0.36, 0.26, 0.26]);
      kit.slab('solid', ORANGE, [0, 0.52, 0.5], [0.37, 0.07, 0.27]);
    });
    for (const [x, z] of [
      [-5.6, -23.9],
      [5.8, -23.9],
      [-9.2, -23.7],
      [9.2, -23.7],
    ])
      balloons(kit, [x, DECK, z], PARTY, 2.7);
    ribbon(kit, 4.6, -20.7);
  },
};
