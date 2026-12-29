import * as THREE from 'three';
import { paintTexture } from '../canvas-textures';
import { makeRng, pickFloat } from '../rng';
import { chamfered } from '../vehicle-coach';
import { cachedTexture } from '../vehicle-kit';
import { EMBERS } from './whirl-chimney-night';
import { assembled, type Piece, pushed } from './whirl-shapes';
import { KIT, PLACE, prop, type Skin, type Uniforms } from './whirl-shell';

const SHEET = 1024;
type Cell = readonly [x: number, y: number, w: number, h: number];
const inRow = (many: number, y: number, w: number, h: number): readonly Cell[] =>
  Array.from({ length: many }, (_, i): Cell => [i * w, y, w, h]);
const FRONTS = inRow(4, 0, 256, 176);
const BACKS = inRow(4, 176, 256, 176);
const PARCELS = inRow(2, 352, 256, 256);
const KNIT: Cell = [512, 352, 256, 256];
const PRINT: Cell = [768, 352, 256, 256];
const VIEWS = inRow(2, 608, 256, 176);
const NOTES: Cell = [512, 608, 256, 176];
const STRING: Cell = [768, 608, 64, 64];
const WOOD: Cell = [832, 608, 64, 64];
const CORK: Cell = [896, 608, 64, 64];
const RUBBER: Cell = [960, 608, 64, 64];
const FEATHER: Cell = [768, 672, 64, 112];
const YARN: Cell = [832, 672, 112, 112];
const SEEDS = inRow(3, 784, 160, 240);
const SOWING: Cell = [480, 784, 160, 240];
const COVER: Cell = [640, 784, 192, 240];
const SPOTS: Cell = [832, 784, 192, 192];

type Ctx = CanvasRenderingContext2D;
type Rng = () => number;
const PAPERS = ['#b7d3e2', '#c3dec9', '#d5c9e6', '#eebfb6'] as const;
const EDGES = [
  ['#c8433a', '#2f5d94'],
  ['#e07b39', '#2f7f6b'],
  ['#6b4a8f', '#e0a83a'],
  ['#1f7f8a', '#d2503f'],
] as const;
const WHITE = '#f1f2ee';
const INKS = ['#2c3a63', '#4b2c33', '#23493f'] as const;

function scribble(ctx: Ctx, rng: Rng, x: number, y: number, long: number, tall: number) {
  ctx.beginPath();
  ctx.moveTo(x, y);
  let at = x;
  while (at < x + long) {
    const step = pickFloat(rng, 4, 9);
    const peak = rng() < 0.22 ? tall : tall * 0.45;
    ctx.quadraticCurveTo(at + step * 0.3, y - peak, at + step * 0.6, y + tall * 0.08);
    at += step;
    if (rng() < 0.16) {
      at += 8;
      ctx.moveTo(at, y);
    } else ctx.lineTo(at, y - tall * 0.12);
  }
  ctx.stroke();
}

function grime(ctx: Ctx, rng: Rng, [x, y, w, h]: Cell, ink = '60,30,40') {
  for (let i = 0; i < 90; i++) {
    ctx.fillStyle = `rgba(${ink},${rng() * 0.07})`;
    const r = pickFloat(rng, 2, 26);
    ctx.beginPath();
    ctx.ellipse(x + rng() * w, y + rng() * h, r, r * pickFloat(rng, 0.3, 1), rng() * 3, 0, Math.PI * 2);
    ctx.fill();
  }
}

function stamp(ctx: Ctx, x: number, y: number, which: number) {
  const [w, h] = [44, 52];
  ctx.fillStyle = WHITE;
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = ['#c65a3f', '#3f7f8c', '#5c7a3e', '#8a5a9a'][which];
  ctx.fillRect(x + 5, y + 5, w - 10, h - 10);
  ctx.fillStyle = WHITE;
  ctx.beginPath();
  if (which === 0) ctx.arc(x + w / 2, y + h / 2, 10, 0, Math.PI * 2);
  else if (which === 1) {
    ctx.moveTo(x + 11, y + 33);
    ctx.lineTo(x + w - 11, y + 33);
    ctx.lineTo(x + w - 15, y + 40);
    ctx.lineTo(x + 15, y + 40);
    ctx.moveTo(x + 21, y + 31);
    ctx.lineTo(x + 21, y + 12);
    ctx.lineTo(x + 33, y + 31);
  } else if (which === 2) {
    ctx.moveTo(x + 10, y + 40);
    ctx.lineTo(x + 22, y + 14);
    ctx.lineTo(x + 34, y + 40);
  } else {
    for (let i = 0; i < 5; i++) {
      const turn = (i / 5) * Math.PI * 2;
      ctx.moveTo(x + w / 2, y + h / 2);
      ctx.arc(x + w / 2 + Math.cos(turn) * 8, y + h / 2 + Math.sin(turn) * 8, 6, 0, Math.PI * 2);
    }
  }
  ctx.fill();
  ctx.fillStyle = 'rgba(70,50,50,0.35)';
  for (let i = 0; i <= 8; i++) {
    ctx.fillRect(x - 1 + i * (w / 8), y - 2, 2.4, 3);
    ctx.fillRect(x - 1 + i * (w / 8), y + h - 1, 2.4, 3);
  }
}

function airmail(ctx: Ctx, [x, y, w, h]: Cell, which: number) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.rect(x + 13, y + 13, w - 26, h - 26);
  ctx.clip('evenodd');
  for (let i = 0; i * 13 < w + h; i++) {
    ctx.fillStyle = i % 2 ? WHITE : EDGES[which][(i / 2) % 2];
    ctx.beginPath();
    ctx.moveTo(x + i * 13, y);
    ctx.lineTo(x + i * 13 + 13, y);
    ctx.lineTo(x + i * 13 + 13 - h, y + h);
    ctx.lineTo(x + i * 13 - h, y + h);
    ctx.fill();
  }
  ctx.restore();
}

function envelopeFront(ctx: Ctx, rng: Rng, cell: Cell, which: number) {
  const [x, y, w, h] = cell;
  ctx.fillStyle = PAPERS[which];
  ctx.fillRect(x, y, w, h);
  airmail(ctx, cell, which);
  stamp(ctx, x + w - 68, y + 22, which);
  ctx.strokeStyle = INKS[which % 3];
  ctx.lineWidth = 2.6;
  ctx.lineCap = 'round';
  for (let i = 0; i < 3; i++) scribble(ctx, rng, x + 58 + i * 6, y + 92 + i * 22, [124, 138, 84][i], 17);
  ctx.strokeStyle = 'rgba(40,30,50,0.5)';
  ctx.lineWidth = 2.2;
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.moveTo(x + w - 150, y + 32 + i * 10);
    ctx.quadraticCurveTo(x + w - 110, y + 22 + i * 10, x + w - 90, y + 32 + i * 10);
    ctx.quadraticCurveTo(x + w - 70, y + 42 + i * 10, x + w - 44, y + 34 + i * 10);
    ctx.stroke();
  }
  grime(ctx, rng, cell);
}

function envelopeBack(ctx: Ctx, rng: Rng, cell: Cell, which: number) {
  const [x, y, w, h] = cell;
  const flap = h * 0.46;
  ctx.fillStyle = PAPERS[which];
  ctx.fillRect(x, y, w, h);
  airmail(ctx, cell, which);
  ctx.fillStyle = 'rgba(24,34,60,0.2)';
  ctx.fillRect(x + 13, y + flap, w - 26, 6);
  ctx.fillStyle = 'rgba(255,255,255,0.26)';
  ctx.fillRect(x + 13, y + 13, w - 26, flap - 13);
  ctx.strokeStyle = 'rgba(30,40,70,0.45)';
  ctx.lineWidth = 2;
  for (const [x0, y0, x1, y1] of [
    [13, flap, w - 13, flap],
    [w * 0.17, flap + 6, w * 0.17, h - 13],
    [w * 0.83, flap + 6, w * 0.83, h - 13],
  ]) {
    ctx.beginPath();
    ctx.moveTo(x + x0, y + y0);
    ctx.lineTo(x + x1, y + y1);
    ctx.stroke();
  }
  ctx.strokeStyle = INKS[(which + 1) % 3];
  for (let i = 0; i < 2; i++) scribble(ctx, rng, x + 74, y + 40 + i * 20, 104 - i * 26, 12);
  grime(ctx, rng, cell);
}

function parcel(ctx: Ctx, rng: Rng, cell: Cell, which: number) {
  const [x, y, w, h] = cell;
  ctx.fillStyle = which ? '#a9794c' : '#c09662';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = 'rgba(80,48,24,0.35)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 9; i++) {
    ctx.beginPath();
    ctx.moveTo(x + rng() * w, y + rng() * h);
    ctx.lineTo(x + rng() * w, y + rng() * h);
    ctx.stroke();
  }
  if (which) {
    ctx.fillStyle = WHITE;
    ctx.fillRect(x + 24, y + 30, 92, 62);
    ctx.strokeStyle = INKS[0];
    ctx.lineWidth = 2.4;
    for (let i = 0; i < 3; i++) scribble(ctx, rng, x + 32, y + 50 + i * 16, 66 - i * 10, 11);
    stamp(ctx, x + w - 72, y + 26, 1);
  }
  for (const [dx, dy, dw, dh] of [
    [w / 2 - 5, 0, 10, h],
    [0, h / 2 - 5, w, 10],
  ]) {
    ctx.fillStyle = 'rgba(60,34,20,0.4)';
    ctx.fillRect(x + dx + (dw === 10 ? 4 : 0), y + dy + (dh === 10 ? 4 : 0), dw, dh);
    ctx.fillStyle = '#ead9b4';
    ctx.fillRect(x + dx, y + dy, dw, dh);
    ctx.fillStyle = 'rgba(110,70,40,0.55)';
    for (let i = 0; i < h; i += 7)
      ctx.fillRect(
        x + dx + (dh === 10 ? i : 0),
        y + dy + (dw === 10 ? i : 0),
        dh === 10 ? 2.5 : 10,
        dw === 10 ? 2.5 : 10
      );
  }
  grime(ctx, rng, cell);
}

function knit(ctx: Ctx, [x, y, w, h]: Cell, [plain, light, dark]: readonly string[], stitch: number) {
  const tall = stitch * 0.8;
  ctx.lineWidth = stitch * 0.38;
  ctx.lineCap = 'round';
  for (let row = 0; row < h / tall; row++) {
    for (let i = 0; i < w / stitch; i++) {
      const [cx, cy] = [x + i * stitch + stitch / 2, y + row * tall];
      ctx.strokeStyle = row % 6 < 3 ? plain : row % 6 === 4 ? dark : light;
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(cx + side * stitch * 0.34, cy + 1);
        ctx.lineTo(cx + side * stitch * 0.09, cy + tall - 2);
        ctx.stroke();
      }
    }
  }
}

function newsprint(ctx: Ctx, rng: Rng, cell: Cell) {
  const [x, y, w, h] = cell;
  ctx.fillStyle = '#dfe0d8';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = 'rgba(40,34,40,0.75)';
  for (let column = 0; column < 4; column++) {
    for (let line = 0; line < 30; line++) {
      if (column === 1 && line > 8 && line < 18) continue;
      ctx.fillRect(
        x + 8 + column * 62,
        y + 10 + line * 8,
        line % 7 === 6 ? 26 : pickFloat(rng, 44, 54),
        line % 11 === 0 ? 5 : 2.4
      );
    }
  }
  ctx.fillStyle = 'rgba(40,34,40,0.5)';
  ctx.fillRect(x + 72, y + 84, 50, 64);
  grime(ctx, rng, cell);
}

function postcard(ctx: Ctx, [x, y, w, h]: Cell, which: number) {
  ctx.fillStyle = WHITE;
  ctx.fillRect(x, y, w, h);
  const [sky, sun, near, far] = which
    ? ['#e8b98a', '#d9553d', '#3a5a63', '#7f8f8a']
    : ['#a9cfd2', '#f3d36b', '#4f7d4a', '#87a878'];
  ctx.save();
  ctx.beginPath();
  ctx.rect(x + 12, y + 12, w - 24, h - 24);
  ctx.clip();
  ctx.fillStyle = sky;
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = sun;
  ctx.beginPath();
  ctx.arc(x + w * 0.68, y + h * 0.42, 24, 0, Math.PI * 2);
  ctx.fill();
  for (const [ink, base, tall, phase] of [
    [far, 0.66, 16, 0.4],
    [near, 0.82, 22, 2.1],
  ] as const) {
    ctx.fillStyle = ink;
    ctx.beginPath();
    ctx.moveTo(x, y + h);
    for (let i = 0; i <= 20; i++) ctx.lineTo(x + (i / 20) * w, y + base * h - tall * Math.sin((i / 20) * 5 + phase));
    ctx.lineTo(x + w, y + h);
    ctx.fill();
  }
  ctx.restore();
}

function note(ctx: Ctx, rng: Rng, cell: Cell) {
  const [x, y, w, h] = cell;
  ctx.fillStyle = WHITE;
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = 'rgba(80,60,60,0.5)';
  ctx.fillRect(x + w / 2, y + 14, 2, h - 28);
  ctx.strokeStyle = INKS[1];
  ctx.lineWidth = 2.4;
  for (let i = 0; i < 6; i++) scribble(ctx, rng, x + 14, y + 34 + i * 23, 98, 14);
  for (let i = 0; i < 3; i++) scribble(ctx, rng, x + w / 2 + 14, y + 96 + i * 26, 88 - i * 14, 14);
  stamp(ctx, x + w - 58, y + 14, 2);
  grime(ctx, rng, cell);
}

const SOWINGS = [
  { name: 'SWEET PEAS', paper: '#d9594f', bloom: '#e9a6c4', heart: '#7b4a9a' },
  { name: 'MARIGOLDS', paper: '#2b7a82', bloom: '#f0a02f', heart: '#a8452a' },
  { name: 'CORNFLOWERS', paper: '#e8b53c', bloom: '#4a6fc0', heart: '#2c3a63' },
] as const;

function bloom(ctx: Ctx, x: number, y: number, size: number, petals: string, heart: string) {
  ctx.fillStyle = petals;
  for (let i = 0; i < 9; i++) {
    const turn = (i / 9) * Math.PI * 2;
    ctx.beginPath();
    ctx.ellipse(
      x + Math.cos(turn) * size * 0.62,
      y + Math.sin(turn) * size * 0.62,
      size * 0.46,
      size * 0.24,
      turn,
      0,
      Math.PI * 2
    );
    ctx.fill();
  }
  ctx.fillStyle = heart;
  ctx.beginPath();
  ctx.arc(x, y, size * 0.34, 0, Math.PI * 2);
  ctx.fill();
}

function seedPacket(ctx: Ctx, rng: Rng, cell: Cell, which: number) {
  const [x, y, w, h] = cell;
  const { name, paper, bloom: petals, heart } = SOWINGS[which];
  ctx.fillStyle = paper;
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = 'rgba(255,255,255,0.4)';
  for (let i = 0; i < w; i += 8) ctx.fillRect(x + i, y + 4, 4, 13);
  ctx.fillStyle = WHITE;
  ctx.fillRect(x + 11, y + 26, w - 22, h - 38);
  ctx.fillStyle = INKS[0];
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '700 21px Georgia, "Times New Roman", serif';
  ctx.fillText(name, x + w / 2, y + 45, w - 34);
  ctx.lineCap = 'round';
  for (const [lean, tall] of [
    [-34, 74],
    [32, 62],
    [2, 116],
  ]) {
    const [bx, by] = [x + w / 2 + lean, y + h - 30 - tall];
    ctx.strokeStyle = '#4c8a4a';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x + w / 2, y + h - 18);
    ctx.quadraticCurveTo(x + w / 2 + lean * 0.2, by + tall * 0.5, bx, by);
    ctx.stroke();
    ctx.fillStyle = '#5f9d55';
    ctx.beginPath();
    ctx.ellipse(x + w / 2 + lean * 0.5 + 9, by + tall * 0.55, 12, 5, -0.6, 0, Math.PI * 2);
    ctx.fill();
    bloom(ctx, bx, by, 23, petals, heart);
  }
  grime(ctx, rng, cell);
}

function sowing(ctx: Ctx, rng: Rng, cell: Cell) {
  const [x, y, w, h] = cell;
  ctx.fillStyle = WHITE;
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = INKS[2];
  ctx.fillRect(x + 12, y + 18, w - 24, 20);
  for (let line = 0; line < 9; line++) ctx.fillRect(x + 14, y + 52 + line * 9, pickFloat(rng, 88, 130), 2.6);
  for (let month = 0; month < 12; month++) {
    ctx.fillStyle = month > 1 && month < 6 ? '#5f9d55' : '#c9d2c6';
    ctx.fillRect(x + 14 + (month % 6) * 22, y + 150 + Math.floor(month / 6) * 26, 19, 21);
  }
  grime(ctx, rng, cell);
}

function yarn(ctx: Ctx, [x, y, w, h]: Cell) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  ctx.fillStyle = '#2a8a90';
  ctx.fillRect(x, y, w, h);
  ctx.translate(x + w / 2, y + h / 2);
  for (const [turn, off] of [
    [0.4, 20],
    [2.5, 14],
    [1.4, 22],
    [3.7, 26],
  ]) {
    ctx.save();
    ctx.rotate(turn);
    for (let i = 0; i < 9; i++) {
      for (const [ink, width] of [
        ['#17595f', 7],
        [i % 2 ? '#57b6b4' : '#8bd3c9', 4.4],
      ] as const) {
        ctx.strokeStyle = ink;
        ctx.lineWidth = width;
        ctx.beginPath();
        ctx.moveTo(-64, off - i * 6);
        ctx.quadraticCurveTo(0, off - i * 6 + 34, 64, off - i * 6);
        ctx.stroke();
      }
    }
    ctx.restore();
  }
  ctx.restore();
}

function feather(ctx: Ctx, [x, y, w, h]: Cell) {
  ctx.fillStyle = WHITE;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = 'rgba(80,96,130,0.4)';
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 20; i++) {
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(x + w / 2, y + i * 7);
      ctx.lineTo(x + w / 2 + side * w * 0.5, y + i * 7 - 16);
      ctx.stroke();
    }
  }
  ctx.fillStyle = '#b9a988';
  ctx.fillRect(x + w / 2 - 2, y, 4, h);
}

function dotted(ctx: Ctx, [x, y, w, h]: Cell) {
  ctx.fillStyle = '#c4473d';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = WHITE;
  for (let row = 0; row < 8; row++) {
    for (let i = 0; i < 8; i++) {
      ctx.beginPath();
      ctx.arc(x + 12 + i * 24 + (row % 2) * 12, y + 12 + row * 24, 6, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.fillRect(x, y, w, 7);
  ctx.fillRect(x, y + h - 7, w, 7);
  ctx.fillRect(x, y, 7, h);
  ctx.fillRect(x + w - 7, y, 7, h);
}

function grained(ctx: Ctx, rng: Rng, [x, y, w, h]: Cell, ground: string, long: number) {
  ctx.fillStyle = ground;
  ctx.fillRect(x, y, w, h);
  for (let i = 0; i < 70; i++) {
    ctx.fillStyle = `rgba(70,40,20,${rng() * 0.35})`;
    ctx.fillRect(x + rng() * (w - 3), y + rng() * (h - long), 2.5, long);
  }
}

const lostTexture = (): THREE.Texture =>
  cachedTexture('chimney-lost-things', () =>
    paintTexture(SHEET, SHEET, (ctx) => {
      const rng = makeRng(0x3a11);
      ctx.fillStyle = WHITE;
      ctx.fillRect(0, 0, SHEET, SHEET);
      FRONTS.forEach((cell, i) => envelopeFront(ctx, rng, cell, i));
      BACKS.forEach((cell, i) => envelopeBack(ctx, rng, cell, i));
      PARCELS.forEach((cell, i) => parcel(ctx, rng, cell, i));
      knit(ctx, KNIT, ['#2f7f86', '#e9c9a0', '#d2703f'], 16);
      knit(ctx, COVER, ['#d9a032', '#5a3a6a', '#c5562f'], 12);
      newsprint(ctx, rng, PRINT);
      VIEWS.forEach((cell, i) => postcard(ctx, cell, i));
      note(ctx, rng, NOTES);
      SEEDS.forEach((cell, i) => seedPacket(ctx, rng, cell, i));
      sowing(ctx, rng, SOWING);
      yarn(ctx, YARN);
      feather(ctx, FEATHER);
      dotted(ctx, SPOTS);
      grained(ctx, rng, WOOD, '#b98a55', 26);
      grained(ctx, rng, CORK, '#c9975f', 3);
      ctx.fillStyle = '#ead9b4';
      ctx.fillRect(...STRING);
      ctx.fillStyle = '#c5562f';
      ctx.fillRect(...RUBBER);
    })
  );

function printed(shape: THREE.BufferGeometry, [x, y, w, h]: Cell): THREE.BufferGeometry {
  const { uv } = shape.attributes;
  for (let i = 0; i < uv.count; i++) {
    const u = THREE.MathUtils.clamp(uv.getX(i), 0.01, 0.99);
    const v = THREE.MathUtils.clamp(uv.getY(i), 0.01, 0.99);
    uv.setXY(i, (x + u * w) / SHEET, 1 - (y + (1 - v) * h) / SHEET);
  }
  return shape;
}

function pillow(w: number, h: number, thick: number, front: Cell, back: Cell, fine: boolean): THREE.BufferGeometry[] {
  return [1, -1].map((side) => {
    const face = new THREE.PlaneGeometry(w, h, fine ? 6 : 2, fine ? 4 : 2);
    if (side < 0) face.rotateY(Math.PI);
    pushed(face, (corner) => {
      const [x, y] = [(corner.x / w) * 2, (corner.y / h) * 2];
      corner.z = side * (0.003 + thick * (1 - x * x) * (1 - y * y));
    });
    return printed(face, side > 0 ? front : back);
  });
}
const envelope = (which: number, fine: boolean) => pillow(0.8, 0.55, 0.034, FRONTS[which], BACKS[which], fine);
const seeds = (which: number, fine: boolean) => pillow(0.44, 0.66, 0.05, SEEDS[which], SOWING, fine);

function tiedParcel(size: readonly [number, number, number], which: number, fine: boolean): THREE.BufferGeometry[] {
  const box = printed(fine ? chamfered(...size, 0.035) : new THREE.BoxGeometry(...size), PARCELS[which]);
  const top = size[1] / 2;
  const loops = (fine ? [-1, 1] : []).map((side) => {
    const loop = new THREE.PlaneGeometry(1, 0.055, 9, 1);
    const { position } = loop.attributes;
    for (let i = 0; i < position.count; i++) {
      const turn = (position.getX(i) + 0.5) * Math.PI * 2;
      position.setXYZ(
        i,
        side * 0.13 * (1 - Math.cos(turn)),
        top + 0.012 + 0.055 * Math.sin(turn / 2) + 0.03 * Math.sin(turn),
        position.getY(i) + 0.05 * Math.sin(turn)
      );
    }
    loop.computeVertexNormals();
    return printed(loop, STRING);
  });
  return [box, ...loops];
}

function glove(fine: boolean): THREE.BufferGeometry[] {
  const [around, along] = fine ? [9, 4] : [5, 2];
  const finger = (x: number, y: number, long: number, wide: number, lean: number) =>
    new THREE.CapsuleGeometry(wide, long, fine ? 3 : 1, around)
      .translate(0, long / 2, 0)
      .rotateZ(lean)
      .translate(x, y, 0);
  const palm = new THREE.SphereGeometry(0.2, around + 3, along + 3).scale(1.05, 1.15, 0.52).translate(0, 0.02, 0);
  const cuff = new THREE.CylinderGeometry(0.155, 0.19, 0.24, around + 3, 1, true)
    .scale(1, 1, 0.62)
    .translate(0, -0.27, 0);
  return [
    palm,
    cuff,
    finger(-0.135, 0.12, 0.2, 0.052, 0.14),
    finger(-0.045, 0.16, 0.25, 0.055, 0.04),
    finger(0.045, 0.16, 0.24, 0.055, -0.05),
    finger(0.13, 0.12, 0.17, 0.05, -0.16),
    finger(0.17, -0.05, 0.17, 0.056, -0.85),
  ].map((shape) => printed(shape, KNIT));
}

function paperBoat(): THREE.BufferGeometry {
  const points: Record<string, readonly [number, number, number]> = {
    bow: [-0.56, 0.17, 0],
    stern: [0.56, 0.17, 0],
    fore: [-0.24, -0.15, 0],
    aft: [0.24, -0.15, 0],
    left: [0, 0.03, 0.2],
    right: [0, 0.03, -0.2],
    footLeft: [0, 0, 0.075],
    footRight: [0, 0, -0.075],
    front: [-0.21, 0.02, 0],
    rear: [0.21, 0.02, 0],
    top: [0, 0.42, 0],
  };
  const faces = [
    ['bow', 'fore', 'left'],
    ['fore', 'aft', 'left'],
    ['aft', 'stern', 'left'],
    ['bow', 'right', 'fore'],
    ['fore', 'right', 'aft'],
    ['aft', 'right', 'stern'],
    ['front', 'footLeft', 'top'],
    ['footLeft', 'rear', 'top'],
    ['front', 'top', 'footRight'],
    ['footRight', 'top', 'rear'],
  ];
  const corners = faces.flat().map((name) => points[name]);
  const boat = new THREE.BufferGeometry();
  boat.setAttribute('position', new THREE.Float32BufferAttribute(corners.flat(), 3));
  boat.setAttribute(
    'uv',
    new THREE.Float32BufferAttribute(
      corners.flatMap(([x, y]) => [x / 1.2 + 0.5, y / 0.8 + 0.35]),
      2
    )
  );
  boat.computeVertexNormals();
  return printed(boat, PRINT);
}

const card = (which: number): THREE.BufferGeometry[] => [
  printed(new THREE.PlaneGeometry(0.62, 0.43).translate(0, 0, 0.002), VIEWS[which]),
  printed(new THREE.PlaneGeometry(0.62, 0.43).rotateY(Math.PI).translate(0, 0, -0.002), NOTES),
];

const along = (points: readonly (readonly [number, number, number])[]) =>
  new THREE.CatmullRomCurve3(points.map((point) => new THREE.Vector3(...point)));

function bobbleHat(fine: boolean): THREE.BufferGeometry[] {
  const sides = fine ? 20 : 9;
  const crown = new THREE.SphereGeometry(0.23, sides, fine ? 8 : 4, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 1.25, 1);
  const brim = new THREE.TorusGeometry(0.22, 0.05, fine ? 7 : 4, sides).rotateX(Math.PI / 2).scale(1, 1.4, 1);
  const bobble = pushed(new THREE.SphereGeometry(0.095, fine ? 14 : 7, fine ? 10 : 5), (corner) => {
    const { x, y, z } = corner;
    corner.multiplyScalar(1 + 0.13 * Math.sin(x * 97) * Math.sin(y * 83 + 1) * Math.sin(z * 91 + 2));
  }).translate(0, 0.35, 0);
  return [printed(crown, KNIT), printed(brim, KNIT), printed(bobble, STRING)].map((shape) =>
    shape.translate(0, -0.12, 0)
  );
}

function hotWaterBottle(fine: boolean): THREE.BufferGeometry[] {
  const round = fine ? 18 : 10;
  const squared = (share: number, half: number) => Math.sign(share) * Math.abs(share) ** 0.55 * half;
  const body = pushed(new THREE.SphereGeometry(1, round, fine ? 12 : 6), (corner) => {
    corner.set(squared(corner.x, 0.23), squared(corner.y, 0.29), corner.z * 0.085);
  });
  const collar = new THREE.CylinderGeometry(0.1, 0.075, 0.13, round, 1, true).scale(1, 1, 0.75).translate(0, 0.33, 0);
  const neck = new THREE.CylinderGeometry(0.082, 0.05, 0.1, round, 1).scale(1, 1, 0.8).translate(0, 0.42, 0);
  const stopper = new THREE.CylinderGeometry(0.042, 0.042, 0.07, fine ? 10 : 6).translate(0, 0.49, 0);
  const ring = new THREE.TorusGeometry(0.034, 0.012, fine ? 6 : 4, fine ? 12 : 7).translate(0, 0.545, 0);
  return [
    printed(body, COVER),
    printed(collar, KNIT),
    ...[neck, stopper, ring].map((shape) => printed(shape, RUBBER)),
  ].map((shape) => shape.translate(0, -0.1, 0));
}

function woolBall(fine: boolean): THREE.BufferGeometry[] {
  const end = along([
    [0.08, -0.17, 0.05],
    [0.28, -0.26, 0.02],
    [0.42, -0.1, 0.12],
    [0.62, -0.18, 0],
    [0.78, 0.02, 0.06],
    [0.98, -0.1, -0.05],
  ]);
  const ball = new THREE.SphereGeometry(0.2, fine ? 18 : 9, fine ? 12 : 6);
  const { position, uv } = ball.attributes;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.5 + position.getX(i) * 2.45, 0.5 + position.getY(i) * 2.45);
  return [printed(ball, YARN), printed(new THREE.TubeGeometry(end, fine ? 28 : 10, 0.014, fine ? 5 : 3), YARN)];
}

function shuttlecock(fine: boolean): THREE.BufferGeometry[] {
  const many = fine ? 14 : 9;
  const vanes = Array.from({ length: many }, (_, i) =>
    pushed(new THREE.PlaneGeometry(0.12, 0.38, 1, 4).translate(0, 0.19, 0), (corner) => {
      corner.x *= 0.3 + 0.75 * Math.sin((corner.y / 0.38) * 2.75);
    })
      .rotateX(0.4)
      .translate(0, -0.17, 0.045)
      .rotateY((i / many) * Math.PI * 2)
  );
  const cork = new THREE.SphereGeometry(0.08, fine ? 12 : 7, fine ? 8 : 5).translate(0, -0.2, 0);
  return [printed(cork, CORK), ...vanes.map((vane) => printed(vane, FEATHER))];
}

function pinwheel(): THREE.BufferGeometry[] {
  const [hub, tip, belly, fold] = [
    [0, 0, 0],
    [0.32, 0, 0],
    [0.3, 0.19, 0.08],
    [0.03, 0.03, 0.11],
  ] as const;
  const sails = [0, 1, 2, 3].map((i) => {
    const sail = new THREE.BufferGeometry();
    const corners = [hub, tip, belly, hub, belly, fold];
    sail.setAttribute('position', new THREE.Float32BufferAttribute(corners.flat(), 3));
    sail.setAttribute(
      'uv',
      new THREE.Float32BufferAttribute(
        corners.flatMap(([x, y]) => [x * 3, y * 3 + 0.2]),
        2
      )
    );
    sail.rotateZ((i / 4) * Math.PI * 2).computeVertexNormals();
    return printed(sail, i % 2 ? SPOTS : SEEDS[2]);
  });
  const stick = new THREE.CylinderGeometry(0.014, 0.014, 0.72, 5).translate(0, -0.33, -0.02);
  return [...sails, printed(stick, WOOD), printed(new THREE.SphereGeometry(0.026, 7, 5).translate(0, 0, 0.11), CORK)];
}

function handkerchief(fine: boolean): THREE.BufferGeometry[] {
  const parts = fine ? 10 : 4;
  const cloth = pushed(new THREE.PlaneGeometry(0.66, 0.66, parts, parts), (corner) => {
    const { x, y } = corner;
    corner.z = 0.07 * Math.sin(x * 9 + 1) + 0.06 * Math.sin(y * 8 + x * 5);
    corner.y += 0.05 * Math.sin(x * 7);
  });
  return [printed(cloth, SPOTS)];
}

const CORNERS = { position: 3, normal: 3, uv: 2, way: 4, spin: 4 };

const VERTEX = /* glsl */ `${PLACE}
  uniform float time;
  uniform vec2 shaft;
  uniform vec2 heading;
  uniform float open;
  uniform float drift;
  attribute vec4 way;
  attribute vec4 spin;
  varying vec2 vPrint;
  varying vec3 vFacing;
  varying vec3 vOff;

  mat3 about(vec3 axis, float angle) {
    float s = sin(angle);
    float c = cos(angle);
    vec3 k = axis * (1.0 - c);
    return mat3(
      k.x * axis.x + c, k.x * axis.y + axis.z * s, k.x * axis.z - axis.y * s,
      k.y * axis.x - axis.z * s, k.y * axis.y + c, k.y * axis.z + axis.x * s,
      k.z * axis.x + axis.y * s, k.z * axis.y - axis.x * s, k.z * axis.z + c
    );
  }

  void main() {
    float share = fract(way.w + drift * way.z);
    float turn = way.x - 0.55 * cos(way.x) + 0.2 * sin(time * 0.9);
    float up = 2.0 * share - 1.0;
    vec3 round = vec3(cos(turn) * way.y, up * (2.1 + 2.7 * up * up), sin(turn) * way.y);
    float side = cos(way.x) < 0.0 ? -1.0 : 1.0;
    vec3 flock = vec3(
      side * (1.7 + 5.5 * abs(cos(way.x)) * way.y),
      -1.7 + 3.4 * sin(way.x) + 0.5 * sin(time * 1.7 + way.w * 50.0),
      10.0 - share * 44.0
    );
    float ends = min(share, 1.0 - share) * mix(9.0, 44.0, open);
    float size = smoothstep(0.0, mix(1.2, 5.0, open), ends) * mix(0.72, 1.25, open);
    mat3 tumble = about(spin.xyz, spin.w * time * mix(1.0, 0.45, open) + way.w * 60.0);
    vPrint = uv;
    vFacing = tumble * normal;
    vOff = mix(headed(round, shaft), headed(flock, heading), open) + tumble * position * size;
    gl_Position = projectionMatrix * vec4(mat3(modelViewMatrix) * vOff, 1.0);
  }`;

const FRAGMENT = /* glsl */ `${KIT}${EMBERS}
  uniform sampler2D map;
  uniform float open;
  uniform float power;
  varying vec2 vPrint;
  varying vec3 vFacing;
  varying vec3 vOff;
  void main() {
    vec3 n = normalize(vFacing) * (gl_FrontFacing ? 1.0 : -1.0);
    vec3 base = texture2D(map, vPrint).rgb;
    vec3 fire = embery(0.3 + 0.3 * sin(time * 2.3 + vOff.x * 2.0)) * power;
    vec3 below = vec3(0.0, -3.6, 0.0) - vOff;
    vec3 shaft = fire * (2.1 * max(dot(n, normalize(below)), 0.0) + 0.3) * 7.0 / (3.0 + dot(below, below)) + vec3(0.06, 0.05, 0.09);
    vec3 night = vec3(0.1, 0.095, 0.2) + vec3(0.62, 0.68, 1.0) * max(dot(n, vec3(-0.55, 0.66, 0.51)), 0.0) + fire * 0.35;
    float far = length(vOff);
    gl_FragColor = vec4(base * mix(shaft, night, open) * mix(exp(-far * 0.05), exp(-far * 0.012), open), 1.0);
  }`;

export const lostSkin = (uniforms: Uniforms): Skin => ({
  material: new THREE.ShaderMaterial({
    uniforms: { ...uniforms, map: { value: lostTexture() } },
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    side: THREE.DoubleSide,
    transparent: true,
    blending: THREE.NoBlending,
  }),
  corners: CORNERS,
});

const LANES = [
  { lane: 5, pace: 0.17 },
  { lane: 6, pace: -0.1 },
  { lane: 4, pace: -0.12 },
  { lane: 7, pace: 0.14 },
  { lane: 3, pace: 0.2 },
  { lane: 0, pace: -0.09 },
  { lane: 2, pace: 0.12 },
  { lane: 1, pace: 0.19 },
] as const;

export function createLostThings(skin: Skin, fine: boolean): THREE.Mesh {
  const rng = makeRng(0x9057);
  const things: THREE.BufferGeometry[][] = [
    glove(fine),
    [paperBoat()],
    seeds(0, fine),
    bobbleHat(fine),
    tiedParcel([0.62, 0.36, 0.46], 1, fine),
    envelope(0, fine),
    handkerchief(fine),
    shuttlecock(fine),
    hotWaterBottle(fine),
    card(0),
    pinwheel(),
    tiedParcel([0.42, 0.5, 0.34], 0, fine),
    woolBall(fine),
    seeds(1, fine),
    envelope(1, fine),
    card(1),
    ...(fine
      ? [
          tiedParcel([0.7, 0.24, 0.44], 1, fine),
          envelope(2, fine),
          glove(fine),
          seeds(2, fine),
          [paperBoat()],
          hotWaterBottle(fine),
          envelope(3, fine),
          tiedParcel([0.34, 0.26, 0.3], 0, fine),
        ]
      : []),
  ];
  const each = Math.ceil(things.length / LANES.length);
  const pieces: Piece[] = things.flatMap((shapes, i) => {
    const axis = new THREE.Vector3(pickFloat(rng, -1, 1), pickFloat(rng, -1, 1), pickFloat(rng, -1, 1)).normalize();
    const { lane, pace } = LANES[i % LANES.length];
    const place = Math.floor(i / LANES.length) / each + lane * 0.382;
    const way = [((lane + 0.5) / LANES.length) * Math.PI * 2, lane % 2 ? 0.95 : 1.4, pace, place % 1];
    const spin = [axis.x, axis.y, axis.z, pickFloat(rng, 0.9, 2.6)];
    return shapes.map((shape) => ({ shape, marks: { way, spin } }));
  });
  return prop(assembled(pieces, CORNERS), skin, 2);
}
