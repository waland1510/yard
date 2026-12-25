import type * as THREE from 'three';
import { CONE, FINE_RING, RING } from '../front-shapes';
import { modelled } from '../modelled';
import { nameBoard } from '../name-board';
import type { Painter } from '../street-atlas';
import { DOME, lit, type Point } from '../street-kit';
import { GILT, SOOT } from './pieces';

const FACE = '700 {} Georgia, "Times New Roman", serif';
const FLAT: Point = [Math.PI / 2, 0, 0];
const SILK = 0x8e1420;

export const SHOWPIECE = { hem: 1 } as const;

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

export function showpiece(fine: boolean): THREE.BufferGeometry {
  return modelled((kit) => {
    const ring = fine ? FINE_RING : RING;
    kit.post('solid', SOOT, [0, 0, 0], 0.04, 1.2);
    kit.shape(CONE, 'solid', SILK, [0, 0.06, 0], [1, 1.78, 1]);
    kit.shape(CONE, 'solid', lit(0xff7a22, 1.25), [0, 0.06, 0], [1.03, 0.3, 1.03]);
    kit.shape(DOME, 'solid', 0x6d1016, [0, 0.04, -0.62], [0.62, 0.3, 0.6]);
    kit.shape(DOME, 'solid', lit(0xff7a22, 1.1), [0, 0.04, -0.72], [0.5, 0.16, 0.58]);
    kit.shape(ring, 'solid', GILT, [0, 1.66, 0], [0.24, 0.2, 0.5], FLAT);
    kit.ball('solid', SILK, [0, 2.04, 0], [0.3, 0.46, 0.22]);
    kit.ball('solid', GILT, [0, 2.54, 0], [0.09, 0.08, 0.09]);
    const plumes = fine ? 9 : 7;
    for (let i = 0; i < plumes; i++) {
      const lean = (i / (plumes - 1) - 0.5) * 2.3;
      kit.shape(
        CONE,
        'solid',
        i % 2 ? lit(0xff8a2a, 1.2) : GILT,
        [Math.sin(lean) * 0.2, 2.2, -0.14],
        [0.075, 1.05 - Math.abs(lean) * 0.3, 0.03],
        [-0.3, 0, -lean]
      );
    }
  });
}
