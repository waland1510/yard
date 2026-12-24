import * as THREE from 'three';
import { paintTexture } from '../canvas-textures';
import { DISC } from '../front-shapes';
import { nameBoard } from '../name-board';
import type { Ctx, Painter, StreetAtlas } from '../street-atlas';
import type { StreetKit } from '../street-kit';

const SCRIPT = 'italic 700 {} "Snell Roundhand", "Brush Script MT", cursive';

function heartPath(ctx: Ctx, x: number, y: number, size: number) {
  ctx.beginPath();
  ctx.moveTo(x, y + size * 0.42);
  ctx.bezierCurveTo(x - size * 0.95, y - size * 0.2, x - size * 0.42, y - size * 0.8, x, y - size * 0.24);
  ctx.bezierCurveTo(x + size * 0.42, y - size * 0.8, x + size * 0.95, y - size * 0.2, x, y + size * 0.42);
  ctx.fill();
}

/** It is always five o'clock here. */
const happyHour: Painter = (ctx, light, w) => {
  const middle = w / 2;
  ctx.fillStyle = '#fff6ee';
  ctx.fillRect(0, 0, w, w);
  for (let i = 0; i < 12; i++) {
    const angle = (i / 12) * Math.PI * 2;
    ctx.fillStyle = i % 3 ? '#ffa3cb' : '#ff4f9e';
    heartPath(ctx, middle + Math.sin(angle) * w * 0.4, middle - Math.cos(angle) * w * 0.4, w * (i % 3 ? 0.05 : 0.08));
  }
  ctx.fillStyle = '#e0307f';
  ctx.textAlign = 'center';
  ctx.font = SCRIPT.replace('{}', `${w * 0.125}px`);
  ctx.fillText('Happy', w * 0.33, w * 0.46, w * 0.34);
  ctx.fillText('Hour', w * 0.33, w * 0.6, w * 0.34);
  ctx.strokeStyle = '#c2185b';
  ctx.lineCap = 'round';
  for (const [angle, long, wide] of [
    [0, 0.3, 0.02],
    [(5 / 6) * Math.PI, 0.2, 0.032],
  ]) {
    ctx.lineWidth = w * wide;
    ctx.beginPath();
    ctx.moveTo(middle, middle);
    ctx.lineTo(middle + Math.sin(angle) * w * long, middle - Math.cos(angle) * w * long);
    ctx.stroke();
  }
  ctx.fillStyle = '#f0bf52';
  heartPath(ctx, middle, middle, w * 0.07);
  light.globalAlpha = 0.25;
  light.fillStyle = '#ffe6ee';
  light.fillRect(0, 0, w, w);
};

export function bankSigns(kit: StreetKit, atlas: StreetAtlas) {
  const name = atlas.cell(
    'name',
    500,
    46,
    nameBoard({ text: '♥ The Piggy Bank ♥', field: '#e0307f', ink: '#fffaf4', font: SCRIPT, size: 0.98, glow: 0.5 })
  );
  const dial = atlas.cell('dial', 250, 250, happyHour);
  const [front, y, z] = kit.fine ? [-23.5, 11.05, -24.9] : [-23.15, 11.56, -24.2];
  kit.box('trim', 0xfff4ea, [0, 7.3, front - 0.1], [13.3, 1.36, 0.2]);
  kit.pane(name, 0, 7.4, front + 0.03, 12.9, 1.16);
  kit.shape(DISC, 'pane', 0xffffff, [0, y, z], [1.96, 1.96, 1], [0, 0, 0], dial);
}

const RATES = [
  ['KISSES', '▲ 12'],
  ['HUGS', '▲ 99'],
  ['GLITTER', '▲ 7'],
  ['FROWNS', '▼ 40'],
  ['NAPS', '▲ 21'],
] as const;

const tape = () => {
  const map = paintTexture(2048, 128, (ctx) => {
    ctx.fillStyle = '#d8327f';
    ctx.fillRect(0, 0, 2048, 128);
    ctx.font = '700 70px "Avenir Next", "Trebuchet MS", sans-serif';
    ctx.textBaseline = 'middle';
    RATES.forEach(([word, rate], i) => {
      const x = i * 409.6 + 16;
      ctx.fillStyle = '#fff4ea';
      ctx.fillText(word, x, 68, 230);
      ctx.fillStyle = rate.startsWith('▼') ? '#ffc0dc' : '#fff08a';
      ctx.fillText(rate, x + 246, 68, 136);
    });
  });
  map.wrapS = THREE.RepeatWrapping;
  map.repeat.x = 0.6;
  return map;
};

/** The prices of the day over both wings. One drawing call. */
export function priceTape(group: THREE.Group, keep: <T extends THREE.Texture>(texture: T) => T) {
  const map = keep(tape());
  const boards = new THREE.InstancedMesh(new THREE.PlaneGeometry(8.6, 0.92), new THREE.MeshBasicMaterial({ map }), 2);
  boards.name = 'price-tape';
  for (const [i, x] of [-11.05, 11.05].entries())
    boards.setMatrixAt(i, new THREE.Matrix4().makeTranslation(x, 5.94, -26.08));
  boards.frustumCulled = false;
  group.add(boards);
  return (t: number) => {
    map.offset.x = (t * 0.045) % 1;
  };
}
