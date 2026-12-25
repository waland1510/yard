import * as THREE from 'three';
import { bystanders } from '../bystanders';
import { CONE, DRUM, RING } from '../front-shapes';
import { shopBoards } from '../stagecraft/marylebone-boards';
import type { Ctx, Painter } from '../street-atlas';
import { DOME, lit, type Point, type StreetKit } from '../street-kit';
import type { Restyle } from '../world-set';
import { heapOfSnow, raccoon, STEEL } from './pieces';
import { shopBoard } from './signs';

const PAVEMENT = 0.066;
const [WIDE, TALL] = [900, 86];
const BLUE = '#1d57a8';
const AEGEAN = new THREE.Color(0x1f62bd);
const [MEAT, CHAR, PEPPER, ONION, TOMATO] = [0xd08a4c, 0x6a3a1e, 0x5fae3a, 0xf6eaf2, 0xe8402e];
const THICK: Record<number, number> = { [MEAT]: 1, [PEPPER]: 0.26, [ONION]: 0.26, [TOMATO]: 0.8 };
const SKEWER = [PEPPER, MEAT, ONION, MEAT, TOMATO, MEAT, PEPPER, MEAT, ONION, MEAT, TOMATO, MEAT, PEPPER];
const SKIN = 0xd9a07c;
const hsl = { h: 0, s: 0, l: 0 };

const menu: Painter = (ctx, glow, w, h) => {
  ctx.fillStyle = BLUE;
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 7;
  ctx.strokeRect(9, 9, w - 18, h - 18);
  const draw = (layer: Ctx) => {
    layer.fillStyle = '#ffffff';
    layer.textAlign = 'center';
    layer.textBaseline = 'middle';
    for (const [text, y, size] of [
      ['PATIO', 0.2, 0.21],
      ['OPEN', 0.42, 0.21],
      ['4°', 0.74, 0.36],
    ] as const) {
      layer.font = `800 ${h * size}px "Gill Sans", "Trebuchet MS", sans-serif`;
      layer.fillText(text, w / 2, h * y, w * 0.82);
    }
  };
  draw(ctx);
  glow.globalAlpha = 0.35;
  draw(glow);
};

function giantSouvlaki(kit: StreetKit, [x, y, z]: Point, length: number, tilt: number) {
  const along = (t: number): Point => [x + Math.cos(tilt) * t, y + Math.sin(tilt) * t, z];
  kit.rod('solid', 0xdfe6ea, along(-length / 2 - 1.3), along(length / 2 + 0.9), 0.09);
  kit.shape(RING, 'solid', 0xdfe6ea, along(-length / 2 - 1.6), [0.34, 0.34, 0.6]);
  let at = -length / 2;
  const total = SKEWER.reduce((sum, food) => sum + THICK[food], 0);
  SKEWER.forEach((food, i) => {
    const thick = (THICK[food] / total) * length;
    const spot = along(at + thick / 2);
    at += thick;
    const lean = tilt + ((i % 3) - 1) * 0.07;
    if (food === TOMATO) kit.ball('solid', food, spot, [thick * 0.56, 0.72, 0.72]);
    else kit.slab('solid', food, spot, [thick * 0.94, THICK[food] > 0.5 ? 1.5 : 1.7, 1.4], [i * 0.5, 0, lean]);
    if (food !== MEAT) return;
    for (const stripe of [-0.28, 0.02, 0.32])
      kit.slab('solid', CHAR, along(at - thick / 2 + stripe * thick), [0.09, 1.56, 1.46], [i * 0.5, 0, lean]);
  });
  for (const side of [-0.34, 0.34]) {
    const [tx, ty] = along(side * length);
    for (const foot of [-0.6, 0.6]) kit.rod('solid', STEEL, [tx + foot, 10.6, z], [tx, ty, z], 0.07);
  }
}

function patioHeater(kit: StreetKit, [x, y, z]: Point) {
  kit.shape(DRUM, 'solid', 0x9aa6ae, [x, y, z], [0.24, 0.62, 0.24]);
  kit.shape(CONE, 'solid', 0x9aa6ae, [x, y + 0.62, z], [0.24, 0.12, 0.24]);
  kit.post('solid', 0xc3ccd2, [x, y + 0.6, z], 0.045, 1.2);
  kit.shape(DRUM, 'glow', lit(0xff7a26, 2.2), [x, y + 1.8, z], [0.13, 0.32, 0.13]);
  kit.shape(DOME, 'solid', 0xd8dfe3, [x, y + 2.12, z], [0.52, 0.2, 0.52]);
}

export const marylebone: Restyle = {
  atlas: [1024, 512],
  paint: (colour, { name, pictured, glows, ground }) => {
    if (pictured || glows || ground || !/^$|solid|trim|cloth/.test(name)) return;
    colour.getHSL(hsl, THREE.SRGBColorSpace);
    const { h, s, l } = hsl;
    if (s < 0.36 || l > 0.38 || !((h > 0.4 && h < 0.52) || h > 0.93 || h < 0.004)) return;
    colour.copy(AEGEAN).multiplyScalar(0.55 + l * 1.6);
  },
  add: ({ kit, atlas, group, quality, fine, onTick }) => {
    const board = (text: string, field: string, ink?: string) => shopBoard(text, field, ink, 0.5);
    shopBoards(kit, {
      books: atlas.cell('books', WIDE, TALL, board('GYRO WORSHIP', '#f3f1e9', BLUE)),
      cafe: atlas.cell('cafe', WIDE, TALL, board('FETA LATE THAN NEVER', BLUE)),
      bakery: atlas.cell('bakery', WIDE, TALL, board('SOUVLAKI TO BE HERE', '#f3f1e9', BLUE)),
      menu: atlas.cell('menu', 150, 210, menu),
    });
    giantSouvlaki(kit, [-0.7, 13.5, -16.4], 9, 0.14);
    for (const [x, z] of [
      [-3.9, -11.1],
      [2.55, -11.2],
      [8.7, -10.7],
    ])
      patioHeater(kit, [x, PAVEMENT, z]);
    raccoon(kit, [1.24, 0.82, -10.5], { size: 0.86, yaw: 0.15 });
    heapOfSnow(kit, [-3.9, PAVEMENT, -8.9], 0.9);
    heapOfSnow(kit, [2.3, PAVEMENT, -8.7], 0.7);
    if (!fine) return;
    onTick(
      bystanders(group, {
        seed: 4,
        quality,
        wardrobe: 'toronto',
        ground: PAVEMENT,
        people: [
          {
            at: [3.25, -10.7],
            yaw: -0.9,
            act: 'chat',
            wears: { cut: 'jacket', coat: 0xd9402f, skin: SKIN, legs: SKIN, hat: { kind: 'beanie', colour: 0xf2f2ee } },
          },
          {
            at: [-4.75, -10.5],
            yaw: 0.9,
            act: 'chat',
            woman: true,
            wears: { cut: 'jacket', coat: 0xf0b93a, skin: SKIN, legs: SKIN, scarf: 0x2f62ad },
          },
        ],
      })
    );
  },
};
