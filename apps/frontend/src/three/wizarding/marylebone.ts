import * as THREE from 'three';
import { broomRider, candles, owls } from '../enchantments';
import { pointedHat } from '../goods-to-conjure';
import { CHAIR, PAVING, SEAT } from '../marylebone-diners';
import { nameBoard } from '../name-board';
import { shopBoards } from '../stagecraft/marylebone-boards';
import type { Ctx, Painter } from '../street-atlas';
import type { Point } from '../street-kit';
import { besom, lay } from '../wizard-besoms';
import type { Restyle } from '../world-set';
import { flightOfBooks } from './marylebone-books';
import { teaCascade } from './marylebone-tea';

const [WIDE, TALL] = [900, 86];

const board = (text: string, field: string, ink = '#f3d58c') =>
  nameBoard({ text, field, ink, edge: '#a87b35', font: '700 {} Georgia, serif', size: 0.6, glow: 0.75 });

const chalk: Painter = (ctx, glow, w, h) => {
  const draw = (layer: Ctx) => {
    layer.textAlign = 'center';
    layer.textBaseline = 'middle';
    for (const [text, y, size, colour, slope] of [
      ['Tea', 0.13, 0.17, '#fff3cf', 'italic 700'],
      ['pours itself', 0.265, 0.09, '#fff3cf', 'italic'],
      ['PLEASE DO NOT', 0.43, 0.07, '#ffc66a', '700'],
      ['TIP THE TEAPOT', 0.52, 0.07, '#ffc66a', '700'],
    ] as const) {
      layer.fillStyle = colour;
      layer.font = `${slope} ${h * size}px Georgia, serif`;
      layer.fillText(text, w / 2, h * y, w * 0.84);
    }
    layer.strokeStyle = '#fff3cf';
    layer.lineWidth = 4;
    layer.beginPath();
    layer.ellipse(w * 0.52, h * 0.78, w * 0.2, h * 0.1, 0, 0, Math.PI * 2);
    layer.moveTo(w * 0.33, h * 0.78);
    layer.quadraticCurveTo(w * 0.22, h * 0.78, w * 0.17, h * 0.69);
    layer.moveTo(w * 0.72, h * 0.73);
    layer.quadraticCurveTo(w * 0.88, h * 0.78, w * 0.7, h * 0.84);
    layer.moveTo(w * 0.42, h * 0.69);
    layer.quadraticCurveTo(w * 0.52, h * 0.64, w * 0.62, h * 0.69);
    layer.stroke();
  };
  ctx.fillStyle = '#17202a';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#a87b35';
  ctx.lineWidth = 6;
  ctx.strokeRect(9, 9, w - 18, h - 18);
  draw(ctx);
  glow.globalAlpha = 0.55;
  draw(glow);
};

const CANDLES: readonly Point[] = [
  [-4.1, 3.9, -12.6],
  [-3.2, 4.35, -11.9],
  [-2.3, 4, -12.7],
  [-1.5, 4.55, -11.7],
  [-0.6, 4.1, -12.3],
  [0.3, 4.6, -11.4],
  [1.1, 4.05, -12.1],
  [-5, 4.4, -12.2],
  [10.1, 4.2, -12.2],
  [11, 4.5, -11.8],
  [11.9, 4.1, -12.4],
];

export const marylebone: Restyle = {
  atlas: [1024, 512],
  *add(stage) {
    const { kit, atlas, group, fine, onTick } = stage;
    shopBoards(kit, {
      books: atlas.cell('books', WIDE, TALL, board('FOLIO & WREN · FLIGHTY BOOKS', '#1c2440')),
      cafe: atlas.cell('cafe', WIDE, TALL, board('THE TIPSY LARK', '#12352c')),
      bakery: atlas.cell('bakery', WIDE, TALL, board('ROSE & RYE · REMEDIES', '#4a1524')),
      menu: atlas.cell('menu', 150, 210, chalk),
    });
    yield;
    teaCascade(stage);
    yield;
    flightOfBooks(stage, fine ? 13 : 9);
    candles(kit, CANDLES);
    const cat: Point = [1.24 + CHAIR - 0.115, PAVING + SEAT + 0.17, -10.35];
    const tilted = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(-0.15, 0, 0.12)).setPosition(...cat);
    kit.within(tilted, () => pointedHat(kit, [0, 0, 0], 0.1, 0x4a2f80, 0xc9a253, 0.3, false, 'solid'));
    for (const [i, x] of [3.02, 3.28, 3.52].entries()) {
      const wood = [0x8a5c38, 0x5a3520, 0x9a6c42][i];
      const shape = besom({ wood, straw: [0xb98d4e, 0xa9743c, 0xc99a55][i], tie: 0x7d2a30 }, fine ? 15 : 6);
      lay(kit, shape, [x, 0.02, -14.5], [x + 0.05 * (i - 1), 1.62, -14.74], i * 1.7);
    }
    onTick(owls(group, [{ centre: [2, 13.4, -17], radius: 9, speed: -3, from: 4.6 }], fine));
    onTick(broomRider(group, { centre: [4, 16, -24], radius: 14, speed: 6, from: 4 }, 0x3a1f4a, 0xb88a3c, fine));
  },
};
