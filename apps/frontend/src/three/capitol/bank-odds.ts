import * as THREE from 'three';
import { paintTexture } from '../canvas-textures';
import type { Ctx, Painter } from '../street-atlas';

const FACE = '700 {} "Helvetica Neue", Arial, sans-serif';
const AMBER = '#ffb84a';
const FALLING = '#ff5a4a';
const PALE = '#e9edf2';

export type Quote = readonly [what: string, figure: string, trend?: 1 | -1];

function arrow(ctx: Ctx, x: number, y: number, size: number, trend: 1 | -1) {
  ctx.beginPath();
  ctx.moveTo(x - size, y + size * 0.7 * trend);
  ctx.lineTo(x + size, y + size * 0.7 * trend);
  ctx.lineTo(x, y - size * 0.9 * trend);
  ctx.closePath();
  ctx.fill();
}

export const ledgerPicture =
  (title: string, rows: readonly Quote[]): Painter =>
  (ctx, glow, w, h) => {
    const line = (h * 0.74) / rows.length;
    for (const layer of [ctx, glow]) {
      layer.fillStyle = layer === ctx ? '#0c0e13' : '#06070a';
      layer.fillRect(0, 0, w, h);
      layer.textBaseline = 'middle';
      layer.fillStyle = AMBER;
      layer.textAlign = 'center';
      layer.font = FACE.replace('{}', `${h * 0.12}px`);
      layer.fillText(title, w / 2, h * 0.11, w * 0.9);
      layer.fillRect(w * 0.05, h * 0.2, w * 0.9, h * 0.008);
      layer.font = FACE.replace('{}', `${line * 0.62}px`);
      rows.forEach(([what, figure, trend], i) => {
        const y = h * 0.24 + line * (i + 0.5);
        layer.textAlign = 'left';
        layer.fillStyle = PALE;
        layer.fillText(what, w * 0.07, y, w * 0.5);
        layer.textAlign = 'right';
        layer.fillStyle = trend === -1 ? FALLING : AMBER;
        layer.fillText(figure, w * 0.84, y, w * 0.24);
        if (trend) arrow(layer, w * 0.9, y, line * 0.2, trend);
      });
    }
  };

const RUNNING: readonly Quote[] = [
  ['D1 BOY', '3-1', 1],
  ['D2 GIRL', '5-2', -1],
  ['D4 BOY', '4-1', 1],
  ['D7 GIRL', '9-1', -1],
  ['D12 GIRL', '40-1', 1],
];

const tape = () => {
  const map = paintTexture(2048, 128, (ctx) => {
    ctx.fillStyle = '#0c0e13';
    ctx.fillRect(0, 0, 2048, 128);
    ctx.font = FACE.replace('{}', '68px');
    ctx.textBaseline = 'middle';
    RUNNING.forEach(([what, figure, trend = 1], i) => {
      const x = i * 409.6 + 16;
      ctx.fillStyle = PALE;
      ctx.fillText(what, x, 68, 200);
      ctx.fillStyle = trend < 0 ? FALLING : AMBER;
      ctx.fillText(figure, x + 214, 68, 120);
      arrow(ctx, x + 358, 66, 18, trend);
    });
  });
  map.wrapS = THREE.RepeatWrapping;
  map.repeat.x = 0.6;
  return map;
};

/** One drawing call. */
export function oddsTape(group: THREE.Group, z: number, keep: <T extends THREE.Texture>(texture: T) => T) {
  const map = keep(tape());
  const boards = new THREE.InstancedMesh(new THREE.PlaneGeometry(8.6, 0.92), new THREE.MeshBasicMaterial({ map }), 2);
  boards.name = 'odds-tape';
  for (const [i, x] of [-11.05, 11.05].entries())
    boards.setMatrixAt(i, new THREE.Matrix4().makeTranslation(x, 5.94, z));
  boards.frustumCulled = false;
  group.add(boards);
  return (t: number) => {
    map.offset.x = (t * 0.05) % 1;
  };
}
