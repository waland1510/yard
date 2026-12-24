import * as THREE from 'three';
import { DRUM } from '../front-shapes';
import { makeRng, pickFloat, pickFrom } from '../rng';
import type { Ctx, Painter } from '../street-atlas';
import { BULB, lit, type StreetKit, tinted } from '../street-kit';

const SERIF = 'Georgia, "Times New Roman", serif';
const HAN = '"Songti TC", "Noto Serif CJK TC", "PMingLiU", serif';
const GILT = '#f1ca78';

function grained(ctx: Ctx, ground: string, w: number, h: number) {
  ctx.fillStyle = ground;
  ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 26; i++) {
    ctx.fillStyle = i % 2 ? 'rgba(0, 0, 0, 0.13)' : 'rgba(255, 214, 160, 0.06)';
    ctx.fillRect((i * 97) % w, ((i * 53) % 100) * 0.01 * h, w * 0.3, 2);
  }
}

const board =
  (han: string, latin: string, ground: string): Painter =>
  (ctx, glow, w, h) => {
    grained(ctx, ground, w, h);
    for (const [layer, strength] of [
      [ctx, 1],
      [glow, 0.6],
    ] as const) {
      layer.globalAlpha = strength;
      layer.strokeStyle = layer.fillStyle = GILT;
      layer.lineWidth = 3;
      layer.strokeRect(6, 6, w - 12, h - 12);
      layer.textAlign = 'center';
      layer.textBaseline = 'middle';
      layer.font = `bold ${h * 0.68}px ${HAN}`;
      layer.fillText(han, w * 0.17, h * 0.54);
      layer.font = `bold ${h * 0.48}px ${SERIF}`;
      layer.fillText(latin, w * 0.63, h * 0.55, w * 0.66);
      layer.globalAlpha = 1;
    }
  };

const hanging =
  (han: string, ground: string): Painter =>
  (ctx, glow, w, h) => {
    grained(ctx, ground, w, h);
    const each = (h - 30) / han.length;
    for (const [layer, strength] of [
      [ctx, 1],
      [glow, 0.5],
    ] as const) {
      layer.globalAlpha = strength;
      layer.strokeStyle = layer.fillStyle = GILT;
      layer.lineWidth = 4;
      layer.strokeRect(8, 8, w - 16, h - 16);
      layer.textAlign = 'center';
      layer.textBaseline = 'middle';
      layer.font = `bold ${Math.min(w * 0.7, each * 0.84)}px ${HAN}`;
      Array.from(han).forEach((sign, i) => layer.fillText(sign, w / 2, 15 + each * (i + 0.53)));
      layer.globalAlpha = 1;
    }
  };

const street: Painter = (ctx, glow, w, h) => {
  grained(ctx, '#2a1a30', w, h);
  for (const [layer, strength] of [
    [ctx, 1],
    [glow, 0.45],
  ] as const) {
    layer.globalAlpha = strength;
    layer.strokeStyle = layer.fillStyle = GILT;
    layer.lineWidth = 2;
    layer.strokeRect(4, 4, w - 8, h - 8);
    layer.textAlign = 'center';
    layer.textBaseline = 'middle';
    layer.font = `bold ${h * 0.38}px ${SERIF}`;
    layer.fillText('GERRARD STREET', w / 2, h * 0.34, w * 0.88);
    layer.font = `bold ${h * 0.34}px ${HAN}`;
    layer.fillText('爵祿街', w / 2, h * 0.73);
    layer.globalAlpha = 1;
  }
};

export const SHOP_SIGNS: Readonly<Record<string, Painter>> = {
  'sign 點心': board('點心', 'DIM SUM ON THE WING', '#6d1420'),
  'sign 茶樓': board('茶樓', 'TEA LEAVES READ', '#153f3d'),
  'sign 麵': board('麵', 'ENDLESS NOODLES', '#4d1430'),
  'sign 燒臘': board('藥材', 'APOTHECARY', '#143a2c'),
  'sign 餅店': board('餅店', 'FORTUNE CAKES', '#5a3312'),
  'sign 雜貨': board('雜貨', 'CURIOSITIES', '#232a58'),
  'blade 茶': hanging('茶', '#143a2c'),
  'blade 酒家': hanging('酒家', '#5a1420'),
  'blade 麵飯': hanging('麵飯', '#4a2a14'),
  'blade 海鮮': hanging('草藥', '#143a2c'),
  'blade 燒臘': hanging('燒臘', '#4d1430'),
  plate: street,
};

const HERBS = ['人參', '甘草', '當歸', '枸杞', '陳皮', '茯苓', '黃芪', '菊花', '川貝', '紅棗'];

/** The whole wall of a Chinese apothecary: a hundred small drawers, jars above them and herbs drying. */
export const apothecary: Painter = (ctx, glow, w, h) => {
  const rng = makeRng(88);
  ctx.fillStyle = '#2c160c';
  ctx.fillRect(0, 0, w, h);
  glow.fillStyle = '#3a200e';
  glow.fillRect(0, 0, w, h);
  const [columns, rows, top] = [14, 5, h * 0.36];
  const [dw, dh] = [w / columns, (h * 0.86 - top) / rows];
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < columns; col++) {
      const [x, y] = [col * dw, top + row * dh];
      const tone = 0.8 + rng() * 0.4;
      const wood = `rgb(${Math.round(140 * tone)}, ${Math.round(74 * tone)}, ${Math.round(34 * tone)})`;
      ctx.fillStyle = wood;
      ctx.fillRect(x + 1.5, y + 1.5, dw - 3, dh - 3);
      ctx.fillStyle = 'rgba(255, 210, 140, 0.25)';
      ctx.fillRect(x + 1.5, y + 1.5, dw - 3, 2);
      ctx.fillStyle = '#efdcb0';
      ctx.fillRect(x + dw * 0.18, y + dh * 0.14, dw * 0.64, dh * 0.42);
      ctx.fillStyle = '#3a1a10';
      ctx.font = `bold ${dh * 0.38}px ${HAN}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(HERBS[(row * 3 + col * 7) % HERBS.length], x + dw / 2, y + dh * 0.36, dw * 0.6);
      ctx.strokeStyle = '#f0c25a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x + dw / 2, y + dh * 0.68, dh * 0.13, 0, Math.PI);
      ctx.stroke();
      const near = 1 - Math.abs(col / columns - 0.5) * 1.1;
      glow.fillStyle = `rgba(170, 92, 38, ${0.16 + near * 0.4})`;
      glow.fillRect(x + 1.5, y + 1.5, dw - 3, dh - 3);
    }
  }
  const shelf = h * 0.33;
  const jars = ['#2f8f7a', '#b9412f', '#e0a83a', '#7a4fb0', '#dfe8d8', '#3f74b8'];
  for (let i = 0; i < 24; i++) {
    const [x, tall] = [(i + 0.5) * (w / 24), h * (0.1 + rng() * 0.09)];
    const jar = pickFrom(rng, jars);
    for (const layer of [ctx, glow]) {
      layer.globalAlpha = layer === glow ? 0.75 : 1;
      layer.fillStyle = jar;
      layer.beginPath();
      layer.ellipse(x, shelf - tall * 0.42, w * 0.014, tall * 0.44, 0, 0, Math.PI * 2);
      layer.fill();
      layer.globalAlpha = 1;
    }
    ctx.fillStyle = '#c99a4a';
    ctx.fillRect(x - w * 0.007, shelf - tall, w * 0.014, h * 0.02);
  }
  ctx.fillStyle = '#7a4522';
  ctx.fillRect(0, shelf, w, h * 0.03);
  for (let i = 0; i < 11; i++) {
    const x = (i + 0.3 + rng() * 0.4) * (w / 11);
    ctx.strokeStyle = pickFrom(rng, ['#7d8a3a', '#a86a34', '#5c7a44']);
    ctx.lineWidth = 2;
    for (let k = -3; k <= 3; k++) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.quadraticCurveTo(x + k * 3, h * 0.06, x + k * 4.5, h * (0.13 + rng() * 0.04));
      ctx.stroke();
    }
  }
  ctx.fillStyle = '#5a2f18';
  ctx.fillRect(0, h * 0.86, w, h * 0.14);
  ctx.fillStyle = '#a86a38';
  ctx.fillRect(0, h * 0.86, w, h * 0.03);
};

const [COLUMNS, ROWS] = [5, 6];
const [WIDE, TALL, CELL] = [1.85, 2.4, 0.33];
const WOOD = [0x8f4d26, 0x7a3f1f, 0xa35c30];

const drawerAt = (i: number) =>
  [((i % COLUMNS) - (COLUMNS - 1) / 2) * 0.36, 0.42 + Math.floor(i / COLUMNS) * 0.36] as const;

/** A herbalist's chest on the pavement. Its drawers come and go as they like. Stands on y = 0 facing z. */
export function chest(kit: StreetKit) {
  const dark = 0x3a1c10;
  kit.box('solid', dark, [0, 0, 0], [WIDE, TALL, 0.62]);
  kit.box('solid', 0x7a3f1f, [0, TALL, 0], [WIDE + 0.2, 0.1, 0.78]);
  kit.box('solid', 0x7a3f1f, [0, 0, 0.02], [WIDE + 0.12, 0.2, 0.7]);
  for (const side of [-1, 1])
    kit.slab('solid', 0xc8953a, [side * (WIDE / 2 + 0.06), TALL + 0.16, 0.1], [0.1, 0.2, 0.5], [0, 0, side * -0.5]);
  const potions = [0x3fd0a8, 0xff7a4a, 0xb07aff, 0xffc64a, 0x5ab0ff];
  potions.forEach((colour, i) => {
    const x = (i - 2) * 0.36;
    const tall = 0.24 + ((i * 7) % 4) * 0.05;
    kit.shape(BULB, 'glow', lit(colour, 1.4), [x, TALL + 0.1 + tall * 0.5, 0.08], [0.12, tall * 0.62, 0.12]);
    kit.shape(DRUM, 'solid', tinted(0xc99a4a, 0.9), [x, TALL + 0.06 + tall, 0.08], [0.045, 0.12, 0.045]);
  });
  if (kit.fine) return;
  for (let i = 0; i < COLUMNS * ROWS; i++) {
    const [x, y] = drawerAt(i);
    kit.sheet('solid', WOOD[i % 3], [x - 0.155, y - 0.155, 0.32], [0.31, 0, 0], [0, 0.31, 0]);
    kit.sheet('solid', 0xe8c98c, [x - 0.08, y, 0.325], [0.16, 0, 0], [0, 0.1, 0]);
  }
}

export function restlessDrawers(
  group: THREE.Group,
  drawer: THREE.BufferGeometry,
  chests: readonly (readonly [x: number, y: number, z: number, turn: number])[]
) {
  const each = COLUMNS * ROWS;
  const drawers = new THREE.InstancedMesh(
    drawer,
    new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7 }),
    chests.length * each
  );
  drawers.name = 'restless-drawers';
  drawers.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  drawers.frustumCulled = false;
  const rng = makeRng(505);
  const moods = Array.from({ length: drawers.count }, (_, i) => {
    drawers.setColorAt(i, new THREE.Color(pickFrom(rng, WOOD)).multiplyScalar(1.25));
    return { from: rng() * 6.28, pace: pickFloat(rng, 0.5, 1.3) };
  });
  group.add(drawers);
  const holder = new THREE.Object3D();
  const one = new THREE.Object3D();
  holder.add(one);
  return (t: number) => {
    chests.forEach(([x, y, z, turn], k) => {
      holder.position.set(x, y, z);
      holder.rotation.y = turn;
      for (let i = 0; i < each; i++) {
        const { from, pace } = moods[k * each + i];
        const out = Math.max(0, Math.sin(t * pace + from) - 0.45) ** 2 * 1.1;
        one.position.set(...drawerAt(i), 0.31 + out);
        one.scale.set(CELL, CELL, 1);
        holder.updateMatrixWorld(true);
        drawers.setMatrixAt(k * each + i, one.matrixWorld);
      }
    });
    drawers.instanceMatrix.needsUpdate = true;
  };
}
