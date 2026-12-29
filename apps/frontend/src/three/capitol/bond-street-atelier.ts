import type * as THREE from 'three';
import { Sculpt } from '../figure-sculpt';
import { modelled } from '../modelled';
import { nameBoard } from '../name-board';
import type { Painter } from '../street-atlas';
import { dyed, type Gown, gownShapes, plumes } from './gowns';

const FACE = '700 {} Georgia, "Times New Roman", serif';
const SILK = 0x8e1420;

export const SHOWPIECE = { hem: 0.74 } as const;

export const shopName = (text: string, field: string): Painter =>
  nameBoard({ text, field, ink: '#f4dc9a', edge: '#b5853c', font: FACE, glow: 0.7, size: 0.6 });

export const fittingNotice: Painter = (ctx, glow, w, h) => {
  ctx.fillStyle = '#5a1216';
  ctx.fillRect(0, 0, w, h);
  glow.fillStyle = '#1c0607';
  glow.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#e7c15a';
  ctx.lineWidth = h * 0.03;
  ctx.strokeRect(h * 0.06, h * 0.06, w - h * 0.12, h * 0.88);
  for (const [text, y, size, ink] of [
    ['CINDER & SILK', 0.2, 0.12, '#e7c15a'],
    ['GOWNS LIT', 0.43, 0.24, '#f6efe0'],
    ['TO ORDER', 0.66, 0.2, '#f6efe0'],
    ['PLEASE STAND WELL BACK', 0.87, 0.09, '#ffb84a'],
  ] as const) {
    for (const layer of [ctx, glow]) {
      layer.globalAlpha = layer === glow ? 0.55 : 1;
      layer.fillStyle = ink;
      layer.font = FACE.replace('{}', `${h * size}px`);
      layer.textAlign = 'center';
      layer.textBaseline = 'middle';
      layer.fillText(text, w / 2, h * y, w * 0.84);
    }
  }
  glow.globalAlpha = 1;
};

const TRAIN = { waist: 1.04, open: 0.62 } as const;

function train(fine: boolean) {
  const [rows, columns] = fine ? [9, 37] : [4, 15];
  const sculpt = new Sculpt();
  for (const lining of [false, true])
    sculpt.sheet(
      rows,
      columns,
      (r, c) => {
        const up = r / (rows - 1);
        const across = lining ? 1 - c / (columns - 1) : c / (columns - 1);
        const turn = TRAIN.open + across * (Math.PI * 2 - TRAIN.open * 2);
        const behind = (1 - Math.cos(turn)) / 2;
        const wide = 0.15 + (0.26 + 0.42 * behind) * (1 - up) ** 1.7;
        const fold = 1 + 0.1 * (1 - up) * Math.sin(turn * 11);
        const far = wide * fold - (lining ? 0.006 : 0);
        return {
          x: Math.sin(turn) * far,
          y: 0.012 + up * TRAIN.waist,
          z: Math.cos(turn) * far,
          tone: (lining ? 0.6 : 0.95) + 0.2 * (1 - up) * Math.sin(turn * 11),
        };
      },
      false
    );
  return sculpt.finish();
}

export function showpiece(fine: boolean): THREE.BufferGeometry {
  return modelled((plain) => {
    const kit = Object.assign(plain, { fine });
    const skirt = train(fine);
    const look: Gown = { cloth: SILK, wig: 'tower', hair: 0xf3e3bd, glance: 0.2 };
    for (const part of [dyed(skirt, SILK), ...gownShapes(look, fine ? 'near' : 'far')]) {
      kit.shape(part, 'solid', 0xffffff, [0, 0, 0], [1, 1, 1]);
      part.dispose();
    }
    plumes(kit, fine ? 11 : 7, 0.98);
  });
}
