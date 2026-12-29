import * as THREE from 'three';
import { paintTexture } from '../canvas-textures';
import { hangBanners } from '../stagecraft/natural-history-museum-banners';
import type { Ctx, Painter } from '../street-atlas';
import type { Restyle, Stage } from '../world-set';
import { headAhead } from './natural-history-museum-head';
import { lagoon, POOL } from './natural-history-museum-lagoon';
import { stalls } from './natural-history-museum-stalls';
import { trixie } from './natural-history-museum-trixie';

const HOT = '#f0358c';
const GOLD = '#d99a2c';

function scallop(ctx: Ctx, x: number, y: number, r: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.lineJoin = 'round';
  const ribs = 7;
  for (let i = 0; i < ribs; i++) {
    const [a, b] = [i, i + 1].map((n) => -Math.PI / 2 + (n / ribs - 0.5) * 2.5);
    const middle = (a + b) / 2;
    ctx.beginPath();
    ctx.moveTo(0, r * 0.52);
    ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    ctx.quadraticCurveTo(Math.cos(middle) * r * 1.22, Math.sin(middle) * r * 1.22, Math.cos(b) * r, Math.sin(b) * r);
    ctx.closePath();
    ctx.fillStyle = i % 2 ? '#ff8fc2' : '#ff6aae';
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = r * 0.045;
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(-r * 0.32, r * 0.62);
  ctx.quadraticCurveTo(0, r * 0.36, r * 0.32, r * 0.62);
  ctx.quadraticCurveTo(0, r * 0.76, -r * 0.32, r * 0.62);
  ctx.fillStyle = HOT;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, r * 0.3, r * 0.17, 0, Math.PI * 2);
  ctx.fillStyle = '#fffaf2';
  ctx.fill();
  ctx.restore();
}

function banner(ctx: Ctx) {
  const [w, h] = [512, 1152];
  const silk = ctx.createLinearGradient(0, 0, 0, h);
  silk.addColorStop(0, '#fff6ee');
  silk.addColorStop(0.5, '#ffd9ea');
  silk.addColorStop(1, '#a9ece2');
  ctx.fillStyle = silk;
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 7;
  ctx.strokeRect(18, 16, w - 36, h - 32);
  ctx.textAlign = 'center';
  ctx.fillStyle = HOT;
  ctx.font = 'bold 92px Georgia, serif';
  for (const [i, line] of ['Natural', 'History', 'Museum'].entries()) ctx.fillText(line, w / 2, 150 + 102 * i, 420);
  scallop(ctx, w / 2, 640, 178);
  for (let row = 0; row < 5; row++) {
    ctx.beginPath();
    for (let x = 22; x <= w - 22; x += 6)
      ctx[x === 22 ? 'moveTo' : 'lineTo'](x, 850 + row * 26 + Math.sin(x / 26 + row) * 9);
    ctx.strokeStyle = row % 2 ? '#ffffff' : '#5fcdc4';
    ctx.lineWidth = 7;
    ctx.stroke();
  }
  ctx.fillStyle = HOT;
  ctx.font = 'italic 700 46px Georgia, serif';
  ctx.fillText('The Lagoon Room', w / 2, 1062, 420);
}

const plaque =
  (title: string, line: string, size: number): Painter =>
  (ctx, glow, w, h) => {
    for (const layer of [ctx, glow]) {
      const day = layer === ctx;
      layer.fillStyle = day ? '#fff6ee' : '#6a605c';
      layer.fillRect(0, 0, w, h);
      layer.strokeStyle = day ? GOLD : '#6a4c18';
      layer.lineWidth = h * 0.04;
      layer.strokeRect(h * 0.05, h * 0.05, w - h * 0.1, h * 0.9);
      layer.fillStyle = day ? HOT : '#a01c58';
      layer.textAlign = 'center';
      layer.textBaseline = 'middle';
      layer.font = `700 ${h * size}px Georgia, serif`;
      layer.fillText(title, w / 2, line ? h * 0.38 : h * 0.54, w * 0.9);
      layer.font = `italic 700 ${h * 0.2}px Georgia, serif`;
      layer.fillText(line, w / 2, h * 0.74, w * 0.88);
    }
  };

function fishScales(ctx: Ctx) {
  const w = 768;
  const size = w / 6;
  const glaze = ['#ffc3dc', '#fff2ea', '#ffd9e8', '#c9f0e8', '#fff2ea', '#e3d3ff'];
  ctx.fillStyle = '#fff2ea';
  ctx.fillRect(0, 0, w, w);
  for (let row = 13; row >= -1; row--) {
    for (let col = -1; col <= 6; col++) {
      const [x, y] = [(col + (row % 2 ? 0.5 : 0)) * size, (row * size) / 2];
      ctx.beginPath();
      ctx.arc(x + size / 2, y, size / 2, 0, Math.PI * 2);
      ctx.fillStyle = glaze[(((col % 6) + 6) * 2 + (((row % 12) + 12) % 12) * 5) % 6];
      ctx.fill();
      ctx.strokeStyle = '#e6b765';
      ctx.lineWidth = 4;
      ctx.stroke();
    }
  }
}

function mermaidFloor({ group, keep }: Stage) {
  const map = keep(paintTexture(768, 768, fishScales));
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(9, 9);
  const tiles = new THREE.MeshStandardMaterial({ map, roughness: 0.3 });
  tiles.userData.surface = 'none';
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), tiles);
  floor.name = 'mermaid-floor';
  floor.position.set(0, 0.072, -25.33);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  group.add(floor);
}

export const naturalHistoryMuseum: Restyle = {
  atlas: [1024, 512],
  without: ['blue-whale', 'gallery-banner', 'whale-label', 'whale-light', 'museum-floor'],
  *add(stage) {
    yield* headAhead(stage.fine);
    const { kit, atlas, london } = stage;
    london.traverse((part) => {
      if (part.name !== 'gallery-brick' || !(part instanceof THREE.Mesh)) return;
      const plaster = part.material;
      if (!(plaster instanceof THREE.MeshStandardMaterial)) return;
      plaster.map = plaster.emissiveMap = null;
      plaster.color.set(0xffd3e4);
      plaster.emissive.set(0x5a2f42);
    });
    yield;
    trixie(stage, [POOL.x - 1.3, 0.1, POOL.z + 0.2], 0.62);
    yield;
    mermaidFloor(stage);
    lagoon(stage);
    hangBanners(stage, banner, 0.2);
    const plinth = atlas.cell('plinth', 750, 238, plaque('TRIXIE REX', 'Fabulous for 66 million years', 0.34));
    kit.pane(plinth, 0, 0.42, -9.36, 2.35, 0.746);
    stalls(stage, {
      shop: atlas.cell('shop', 560, 132, plaque('GIFT SHOP', '', 0.62)),
      clam: atlas.cell('clam', 400, 174, plaque('SHY PEARL', 'Compliments welcome', 0.3)),
    });
  },
};
