import * as THREE from 'three';
import { paintTexture } from './canvas-textures';
import { underRoof } from './ground-cover';
import { makeRng } from './rng';
import { cachedTexture, type Mat, nightLit, reflective } from './vehicle-kit';

const SHEET = 1024;
const SWATCH = 32;
const BLEED = 2.5;

const SWATCHES = {
  rubber: ['#1a1a1c', 0.9, 0],
  plastic: ['#222327', 0.55, 0],
  gunmetal: ['#33363b', 0.42, 0.6],
  chrome: ['#cfd2d6', 0.16, 0.72],
  steel: ['#8f9399', 0.36, 0.6],
  brass: ['#d6a63a', 0.22, 0.6],
  underside: ['#0b0b0c', 1, 0],
  gloss: ['#0f1013', 0.22, 0],
  cream: ['#e8dfcc', 0.42, 0],
  white: ['#efece2', 0.5, 0],
  lining: ['#c9b58c', 0.75, 0],
  ceiling: ['#f3e8cb', 0.7, 0],
  floor: ['#3b322d', 0.85, 0],
  seat: ['#7a2430', 0.8, 0],
  leather: ['#6b4428', 0.62, 0],
  plate: ['#f0b62c', 0.45, 0],
  pearl: ['#fbf4f7', 0.35, 0],
  pink: ['#ff4fa3', 0.35, 0],
  blush: ['#ffb3d9', 0.45, 0],
  red: ['#a81c1c', 0.4, 0],
  orange: ['#ee6a1c', 0.55, 0],
  navy: ['#16283d', 0.5, 0],
  wood: ['#7d5a34', 0.6, 0],
  amber: ['#c25a08', 0.12, 0],
  clear: ['#cdd3d6', 0.08, 0.3],
} as const satisfies Record<string, readonly [string, number, number]>;

export type Swatch = keyof typeof SWATCHES;

export type Rect = readonly [x: number, y: number, w: number, h: number];

const CELLS = {
  wall: [0, 280, 512, 64],
  tread: [512, 280, 256, 64],
  roofSign: [768, 280, 256, 64],
  cabRim: [0, 344, 128, 128],
  busRim: [128, 344, 128, 128],
  wireRim: [256, 344, 128, 128],
  headlamp: [384, 344, 128, 128],
  mesh: [640, 344, 128, 128],
  louvre: [768, 344, 128, 128],
  tail: [896, 344, 64, 64],
  treadPlate: [960, 344, 64, 64],
  sideAdvert: [0, 472, 1024, 96],
  sideAdvertTwo: [0, 568, 1024, 96],
  rearAdvert: [0, 664, 320, 200],
  notice: [320, 664, 192, 200],
  knightName: [640, 728, 384, 64],
  camperName: [640, 792, 384, 64],
  planks: [0, 864, 256, 128],
  stone: [256, 864, 256, 64],
} as const satisfies Record<string, Rect>;

export type Cell = keyof typeof CELLS;

/** Roughness, then metalness; a cell left out gets 0.5 and 0. */
const FINISH: Partial<Record<Cell, readonly [number, number]>> = {
  wall: [0.88, 0],
  tread: [0.95, 0],
  cabRim: [0.32, 0.3],
  busRim: [0.45, 0.1],
  wireRim: [0.2, 0.55],
  mesh: [0.5, 0.4],
  louvre: [0.5, 0.3],
  tail: [0.12, 0],
  headlamp: [0.06, 0.3],
  treadPlate: [0.5, 0.6],
  planks: [0.75, 0],
  stone: [0.7, 0],
};

const FACES = {
  plate: { alphabet: '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ•- ', x: 0, y: 64, w: 40, h: 60, perRow: 25 },
  route: { alphabet: '0123456789', x: 0, y: 184, w: 64, h: 96, perRow: 10 },
  stop: { alphabet: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ’.', x: 512, y: 864, w: 36, h: 72, perRow: 14 },
};
const SLIM = 'I’. ';

function dots(ctx: CanvasRenderingContext2D, rng: () => number, [x, y, w, h]: Rect, count: number, inks: string[]) {
  for (let i = 0; i < count; i++) {
    ctx.fillStyle = inks[i % inks.length];
    ctx.fillRect(x + rng() * w, y + rng() * h, 1 + rng() * 2.5, 1 + rng() * 2.5);
  }
}

function disc(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number, fill: string | CanvasGradient) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
}

function lettering(
  ctx: CanvasRenderingContext2D,
  text: string,
  font: string,
  fill: string,
  x: number,
  y: number,
  limit?: number
) {
  ctx.font = font;
  ctx.fillStyle = fill;
  ctx.fillText(text, x, y, limit);
}

function tyres(ctx: CanvasRenderingContext2D, rng: () => number) {
  const [x, y, w, h] = CELLS.wall;
  ctx.fillStyle = '#1c1c1e';
  ctx.fillRect(x, y, w, h);
  dots(ctx, rng, CELLS.wall, 500, ['rgba(120,108,92,0.16)', 'rgba(0,0,0,0.25)']);
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  for (const line of [8, 40, 52]) ctx.fillRect(x, y + line, w, 2);
  ctx.fillStyle = 'rgba(160,156,148,0.28)';
  ctx.fillRect(x, y + 6, w, 1.5);
  ctx.textAlign = 'left';
  for (let i = 0; i < 4; i++) {
    lettering(ctx, 'KERBSIDE 185', '700 17px Arial, sans-serif', 'rgba(150,146,138,0.34)', x + i * 128 + 6, y + 26);
  }
  ctx.textAlign = 'center';
  const [tx, ty, tw, th] = CELLS.tread;
  ctx.fillStyle = '#1b1b1d';
  ctx.fillRect(tx, ty, tw, th);
  ctx.fillStyle = '#060607';
  for (const groove of [14, 30, 46]) ctx.fillRect(tx, ty + groove, tw, 4);
  for (let i = 0; i < 16; i++) {
    ctx.fillRect(tx + i * 16, ty, 4, 14);
    ctx.fillRect(tx + i * 16 + 8, ty + 50, 4, 14);
    ctx.fillRect(tx + i * 16 + 4, ty + 34, 2.5, 12);
    ctx.fillRect(tx + i * 16 + 11, ty + 18, 2.5, 12);
  }
}

function rims(ctx: CanvasRenderingContext2D) {
  const centre = ([x, y, w, h]: Rect) => [x + w / 2, y + h / 2] as const;
  const around = (count: number, draw: (turn: number) => void) => {
    for (let i = 0; i < count; i++) draw((i / count) * Math.PI * 2);
  };
  const [cx, cy] = centre(CELLS.cabRim);
  disc(ctx, cx, cy, 64, '#9a9ca1');
  disc(ctx, cx, cy, 55, '#74777d');
  around(12, (turn) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(turn);
    ctx.fillStyle = '#0c0c0e';
    ctx.beginPath();
    ctx.roundRect(34, -6.5, 15, 13, 5);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.fillRect(34, 7, 14, 1.5);
    ctx.restore();
  });
  disc(ctx, cx, cy, 27, '#a9acb1');
  around(5, (turn) => disc(ctx, cx + Math.cos(turn) * 19, cy + Math.sin(turn) * 19, 3.6, '#3a3c40'));
  disc(ctx, cx, cy, 11, '#c9ccd1');

  const [bx, by] = centre(CELLS.busRim);
  disc(ctx, bx, by, 64, '#5e2222');
  disc(ctx, bx, by, 56, '#7c2a28');
  disc(ctx, bx, by, 36, '#5c1f1f');
  around(10, (turn) => {
    disc(ctx, bx + Math.cos(turn) * 29, by + Math.sin(turn) * 29, 4.4, '#b9b3a6');
    disc(ctx, bx + Math.cos(turn) * 29, by + Math.sin(turn) * 29, 2, '#6a665e');
    disc(ctx, bx + Math.cos(turn) * 47, by + Math.sin(turn) * 47, 5, '#160b0b');
  });
  disc(ctx, bx, by, 17, '#8f8a80');
  disc(ctx, bx, by, 12, '#c2bcb0');

  const [wx, wy] = centre(CELLS.wireRim);
  disc(ctx, wx, wy, 64, '#d9dbde');
  disc(ctx, wx, wy, 53, '#141416');
  ctx.strokeStyle = '#d5d7da';
  ctx.lineWidth = 2;
  around(24, (turn) => {
    for (const lean of [-0.34, 0.34]) {
      ctx.beginPath();
      ctx.moveTo(wx + Math.cos(turn) * 14, wy + Math.sin(turn) * 14);
      ctx.lineTo(wx + Math.cos(turn + lean) * 54, wy + Math.sin(turn + lean) * 54);
      ctx.stroke();
    }
  });
  disc(ctx, wx, wy, 16, '#eef0f2');
  disc(ctx, wx, wy, 7, '#a9acb1');
}

function lenses(ctx: CanvasRenderingContext2D) {
  const [x, y, size] = CELLS.headlamp;
  const c = size / 2;
  disc(ctx, x + c, y + c, 64, '#4a4d52');
  const beam = ctx.createRadialGradient(x + c, y + c, 2, x + c, y + c, 58);
  beam.addColorStop(0, '#fffdf4');
  beam.addColorStop(0.3, '#ffeec4');
  beam.addColorStop(0.7, '#b8a988');
  beam.addColorStop(1, '#57585c');
  disc(ctx, x + c, y + c, 58, beam);
  ctx.strokeStyle = 'rgba(30,34,42,0.28)';
  ctx.lineWidth = 1.5;
  for (let i = -5; i <= 5; i++) {
    ctx.beginPath();
    ctx.moveTo(x + c + i * 10, y + c - Math.sqrt(58 ** 2 - (i * 10) ** 2));
    ctx.lineTo(x + c + i * 10, y + c + Math.sqrt(58 ** 2 - (i * 10) ** 2));
    ctx.stroke();
  }
  const [tx, ty, tw, th] = CELLS.tail;
  const lens = ctx.createRadialGradient(tx + 32, ty + 32, 2, tx + 32, ty + 32, 40);
  lens.addColorStop(0, '#ff2a14');
  lens.addColorStop(0.35, '#e01208');
  lens.addColorStop(1, '#7d0504');
  ctx.fillStyle = lens;
  ctx.fillRect(tx, ty, tw, th);
  ctx.strokeStyle = 'rgba(60,0,0,0.5)';
  ctx.lineWidth = 1.5;
  for (let i = 0; i <= 8; i++) {
    ctx.beginPath();
    ctx.moveTo(tx, ty + i * 8);
    ctx.lineTo(tx + tw, ty + i * 8);
    ctx.moveTo(tx + i * 8, ty);
    ctx.lineTo(tx + i * 8, ty + th);
    ctx.stroke();
  }
}

function hardware(ctx: CanvasRenderingContext2D, rng: () => number) {
  const [mx, my, mw, mh] = CELLS.mesh;
  ctx.fillStyle = '#08080a';
  ctx.fillRect(mx, my, mw, mh);
  ctx.fillStyle = '#4b4e54';
  for (let i = 0; i < 16; i++) {
    ctx.fillRect(mx + i * 8, my, 2, mh);
    ctx.fillRect(mx, my + i * 8, mw, 2);
  }
  const [lx, ly, lw, lh] = CELLS.louvre;
  ctx.fillStyle = '#1b1c1f';
  ctx.fillRect(lx, ly, lw, lh);
  for (let i = 0; i < 8; i++) {
    ctx.fillStyle = '#050506';
    ctx.fillRect(lx + 6, ly + i * 16 + 3, lw - 12, 7);
    ctx.fillStyle = '#5b5e64';
    ctx.fillRect(lx + 6, ly + i * 16 + 10, lw - 12, 2);
  }
  const [px, py, pw, ph] = CELLS.treadPlate;
  ctx.fillStyle = '#5a564f';
  ctx.fillRect(px, py, pw, ph);
  for (let i = 0; i < 8; i++) {
    ctx.fillStyle = i % 2 ? '#2c2a27' : '#837d72';
    ctx.fillRect(px, py + i * 8, pw, 3);
  }
  const [wx, wy, ww, wh] = CELLS.planks;
  ctx.fillStyle = '#8a6a42';
  ctx.fillRect(wx, wy, ww, wh);
  for (let i = 0; i < 16; i++) {
    ctx.fillStyle = `rgba(${rng() < 0.5 ? '40,24,10' : '220,190,140'},${0.06 + rng() * 0.12})`;
    ctx.fillRect(wx + i * 16, wy, 16, wh);
    ctx.fillStyle = 'rgba(20,12,6,0.75)';
    ctx.fillRect(wx + i * 16, wy, 1.5, wh);
  }
  dots(ctx, rng, CELLS.planks, 300, ['rgba(40,26,12,0.25)', 'rgba(230,206,160,0.15)']);
  const [sx, sy, sw, sh] = CELLS.stone;
  const worn = ctx.createLinearGradient(sx, 0, sx + sw, 0);
  worn.addColorStop(0, '#77726a');
  worn.addColorStop(0.5, '#a29b8e');
  worn.addColorStop(1, '#77726a');
  ctx.fillStyle = worn;
  ctx.fillRect(sx, sy, sw, sh);
  dots(ctx, rng, CELLS.stone, 500, ['rgba(50,46,40,0.22)', 'rgba(210,204,190,0.16)']);
}

function signs(ctx: CanvasRenderingContext2D, rng: () => number) {
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const glyphs = (face: keyof typeof FACES, ground: string, ink: string, font: string, drop: number) => {
    const { alphabet, x, y, w, h, perRow } = FACES[face];
    [...alphabet].forEach((letter, i) => {
      const [gx, gy] = [x + (i % perRow) * w, y + Math.floor(i / perRow) * h];
      ctx.fillStyle = ground;
      ctx.fillRect(gx, gy, w, h);
      lettering(ctx, letter, font, ink, gx + w / 2, gy + h / 2 + drop, w - 7);
    });
  };
  glyphs('plate', SWATCHES.plate[0], '#17150f', '700 52px "Arial Narrow", Arial, sans-serif', 3);
  glyphs('route', '#0d0e11', '#fff0c2', '700 88px Arial, sans-serif', 5);
  glyphs('stop', '#0d0e11', '#fff0c2', '700 62px "Arial Narrow", Arial, sans-serif', 4);
  const plate = (cell: Cell, ground: string, ink: string, font: string, text: string) => {
    const [x, y, w, h] = CELLS[cell];
    ctx.fillStyle = ground;
    ctx.fillRect(x, y, w, h);
    lettering(ctx, text, font, ink, x + w / 2, y + h / 2 + 3, w * 0.92);
  };
  plate('roofSign', '#ffc648', '#14120c', '800 54px Arial, sans-serif', 'TAXI');
  plate('knightName', '#2f1958', '#f3c34c', '700 44px Georgia, serif', 'THE KNIGHT BUS');
  plate('camperName', '#fdf6f9', '#ff3fa4', '800 44px Arial, sans-serif', 'DREAM CAMPER');

  const [ax, ay, aw, ah] = CELLS.sideAdvert;
  ctx.fillStyle = '#efe3c2';
  ctx.fillRect(ax, ay, aw, ah);
  ctx.fillStyle = '#1f4a3d';
  ctx.fillRect(ax, ay, 250, ah);
  lettering(ctx, 'Pemberton’s', 'italic 700 46px Georgia, serif', '#f0d38a', ax + 124, ay + 38, 226);
  lettering(ctx, 'LOOSE LEAF TEA', '700 20px Arial, sans-serif', '#efe3c2', ax + 124, ay + 74);
  lettering(ctx, 'Strong enough for a stake-out', '700 50px Georgia, serif', '#7a2419', ax + 620, ay + 50, 700);
  const [bx, by, bw, bh] = CELLS.sideAdvertTwo;
  ctx.fillStyle = '#17243f';
  ctx.fillRect(bx, by, bw, bh);
  ctx.fillStyle = '#e2a233';
  ctx.fillRect(bx, by + bh - 9, bw, 9);
  lettering(
    ctx,
    'THE VANISHING LODGER',
    '800 54px "Arial Black", Arial, sans-serif',
    '#f4ead0',
    bx + 390,
    by + 46,
    700
  );
  lettering(ctx, 'Orpheum · Nightly at 8', 'italic 700 32px Georgia, serif', '#e2a233', bx + 890, by + 46, 240);
  const [rx, ry, rw, rh] = CELLS.rearAdvert;
  ctx.fillStyle = '#e7b43a';
  ctx.fillRect(rx, ry, rw, rh);
  ctx.fillStyle = '#7c1d1d';
  ctx.fillRect(rx, ry + 138, rw, 62);
  lettering(ctx, 'LOST', '900 74px "Arial Black", Arial, sans-serif', '#231712', rx + rw / 2, ry + 48, 290);
  lettering(ctx, 'YOUR UMBRELLA?', '800 34px Arial, sans-serif', '#231712', rx + rw / 2, ry + 108, 290);
  lettering(ctx, 'Brolly & Daughters', 'italic 700 32px Georgia, serif', '#f6e6bd', rx + rw / 2, ry + 170, 290);
  const [nx, ny, nw, nh] = CELLS.notice;
  ctx.fillStyle = '#f1ead8';
  ctx.fillRect(nx, ny, nw, nh);
  ctx.fillStyle = '#23262d';
  ctx.fillRect(nx + 12, ny + 12, nw - 24, 40);
  lettering(ctx, 'NOTICE', '800 28px Arial, sans-serif', '#f1ead8', nx + nw / 2, ny + 33);
  ctx.fillStyle = 'rgba(35,38,45,0.7)';
  for (let i = 0; i < 7; i++) ctx.fillRect(nx + 20, ny + 70 + i * 17, 90 + rng() * 60, 6);
}

function paintSheet(ctx: CanvasRenderingContext2D, scale: number) {
  ctx.scale(scale, scale);
  ctx.fillStyle = '#222327';
  ctx.fillRect(0, 0, SHEET, SHEET);
  Object.values(SWATCHES).forEach(([colour], i) => {
    ctx.fillStyle = colour;
    ctx.fillRect(i * SWATCH, 0, SWATCH, SWATCH);
  });
  const rng = makeRng(4242);
  signs(ctx, rng);
  tyres(ctx, rng);
  rims(ctx);
  lenses(ctx);
  hardware(ctx, rng);
}

function finishSheet(ctx: CanvasRenderingContext2D, scale: number) {
  ctx.scale(scale, scale);
  const fill = (roughness: number, metalness: number, rect: Rect) => {
    ctx.fillStyle = `rgb(255,${Math.round(roughness * 255)},${Math.round(metalness * 255)})`;
    ctx.fillRect(...rect);
  };
  fill(0.5, 0, [0, 0, SHEET, SHEET]);
  Object.values(SWATCHES).forEach(([, roughness, metalness], i) => {
    fill(roughness, metalness, [i * SWATCH, 0, SWATCH, SWATCH]);
  });
  for (const [cell, [roughness, metalness]] of Object.entries(FINISH) as [Cell, [number, number]][]) {
    fill(roughness, metalness, CELLS[cell]);
  }
}

function atlas(fine: boolean) {
  const size = fine ? 1024 : 512;
  const picture = cachedTexture(`vehicle-parts-${size}`, () =>
    paintTexture(size, size, (ctx) => paintSheet(ctx, size / SHEET))
  );
  const finish = cachedTexture(`vehicle-finish-${size}`, () => {
    const texture = paintTexture(size / 4, size / 4, (ctx) => finishSheet(ctx, size / 4 / SHEET));
    texture.colorSpace = THREE.NoColorSpace;
    return texture;
  });
  return { picture, finish };
}

export function partsMat(fine: boolean): Mat {
  const { picture, finish } = atlas(fine);
  const parts = new THREE.MeshStandardMaterial({
    map: picture,
    roughnessMap: finish,
    metalnessMap: finish,
    roughness: 1,
    metalness: 1,
  });
  return reflective(parts, 1.1);
}

export function lampsMat(fine: boolean, night: number, day: number): Mat {
  const { picture } = atlas(fine);
  const lamps = new THREE.MeshStandardMaterial({
    map: picture,
    emissiveMap: picture,
    emissive: 0xffffff,
    roughness: 0.2,
  });
  return nightLit(lamps, { night, day });
}

export function saloonMat(fine: boolean): Mat {
  const { picture } = atlas(fine);
  const saloon = new THREE.MeshStandardMaterial({
    map: picture,
    emissiveMap: picture,
    emissive: 0xffc68a,
    roughness: 0.7,
  });
  return nightLit(underRoof(saloon), { night: 0.62, day: 0.16 });
}

/** Needs uv from 0 to 1. The rectangle is in pixels from the top left of the sheet. */
export function placeUv(
  geometry: THREE.BufferGeometry,
  [x, y, w, h]: Rect,
  width = SHEET,
  height = SHEET
): THREE.BufferGeometry {
  const uv = geometry.getAttribute('uv');
  for (let i = 0; i < uv.count; i++) {
    const [u, v] = [uv.getX(i) * (w - BLEED * 2), (1 - uv.getY(i)) * (h - BLEED * 2)];
    uv.setXY(i, (x + BLEED + u) / width, 1 - (y + BLEED + v) / height);
  }
  return geometry;
}

export function swatch(geometry: THREE.BufferGeometry, name: Swatch): THREE.BufferGeometry {
  const { count } = geometry.getAttribute('position');
  const x = (Object.keys(SWATCHES).indexOf(name) + 0.5) * SWATCH;
  const uv = new Float32Array(count * 2);
  for (let i = 0; i < count; i++) uv.set([x / SHEET, 1 - SWATCH / 2 / SHEET], i * 2);
  geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return geometry;
}

export function cell(geometry: THREE.BufferGeometry, name: Cell): THREE.BufferGeometry {
  return placeUv(geometry, CELLS[name]);
}

export function letters(
  text: string,
  height: number,
  face: keyof typeof FACES,
  room = Number.POSITIVE_INFINITY
): THREE.BufferGeometry[] {
  const { alphabet, x, y, w, h, perRow } = FACES[face];
  const shares = [...text].map((letter) => (face === 'stop' && SLIM.includes(letter) ? 0.5 : 1));
  const total = shares.reduce((sum, share) => sum + share, 0);
  const width = Math.min((height * w) / h, room / total);
  let from = (-total * width) / 2;
  return [...text].flatMap((letter, i) => {
    const share = shares[i];
    const centre = from + (share * width) / 2;
    from += share * width;
    const place = alphabet.indexOf(letter);
    if (place < 0) return [];
    const glyph = new THREE.PlaneGeometry(share * width, height).translate(centre, 0, 0);
    const column = (place % perRow) + (1 - share) / 2;
    return [placeUv(glyph, [x + column * w, y + Math.floor(place / perRow) * h, share * w, h])];
  });
}
