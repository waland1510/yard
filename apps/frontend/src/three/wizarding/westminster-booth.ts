import * as THREE from 'three';
import { DISC, DRUM, RING } from '../front-shapes';
import type { UvRect } from '../mesh-batch';
import type { Painter } from '../street-atlas';
import { BULB, lit, type StreetKit, tinted } from '../street-kit';

const RED = 0xb01620;
const DEEP = 0x6f0d14;
const GOLD = 0xd9a84c;
const HALF = 0.56;
const TOP = 2.72;
const SEGMENT = new THREE.CylinderGeometry(1, 1, 1, 14, 1, false, 0, Math.PI).rotateX(Math.PI / 2).rotateZ(Math.PI / 2);
const SAUCER = new THREE.SphereGeometry(1, 16, 4, 0, Math.PI * 2, 0, Math.PI / 2);

export const visitorsSign: Painter = (ctx, glow, w, h) => {
  ctx.fillStyle = '#fff3d6';
  ctx.fillRect(0, 0, w, h);
  glow.globalAlpha = 0.85;
  glow.fillStyle = '#ffdf9e';
  glow.fillRect(0, 0, w, h);
  for (const layer of [ctx, glow]) {
    layer.globalAlpha = 1;
    layer.fillStyle = '#4d0a10';
    layer.font = `700 ${h * 0.68}px Georgia, serif`;
    layer.textAlign = 'center';
    layer.textBaseline = 'middle';
    layer.fillText('VISITORS', w / 2, h * 0.54, w * 0.9);
  }
};

function shapesWithin(kit: StreetKit, turn: number) {
  const across = turn === 2 ? 0 : turn === 1 ? 0.17 : -0.17;
  const dark = 0x3a1408;
  const flat = (x: number, y: number, w: number, h: number, colour = dark) =>
    kit.sheet('trim', colour, [x - w / 2, y, HALF - 0.055], [w, 0, 0], [0, h, 0]);
  flat(across, 1.16, 0.52, 0.045);
  flat(across, 1.205, 0.05, 0.42);
  flat(across, 1.32, 0.24, 0.33, 0x1c0d0c);
  flat(across, 1.68, 0.32, 0.05, 0x1c0d0c);
  for (const end of [-1, 1]) flat(across + end * 0.135, 1.62, 0.06, 0.08, 0x1c0d0c);
  flat(across - 0.12, 0.62, 0.2, 0.36);
}

function side(kit: StreetKit, sign: UvRect, turn: number) {
  const [low, high] = [0.62, 2.22];
  kit.box('trim', RED, [0, 0.12, HALF - 0.05], [HALF * 2 - 0.1, 0.42, 0.06]);
  kit.sheet(
    'glow',
    lit(0xff9a44, 0.62),
    [-HALF + 0.1, low, HALF - 0.06],
    [HALF * 2 - 0.2, 0, 0],
    [0, high - low, 0],
    lit(0xffc873, 0.95)
  );
  if (turn > 0) shapesWithin(kit, turn);
  for (const y of [low, high]) kit.box('trim', RED, [0, y - 0.05, HALF - 0.04], [HALF * 2 - 0.1, 0.1, 0.08]);
  for (const x of [-0.2, 0.2]) kit.box('trim', RED, [x, low, HALF - 0.04], [0.045, high - low, 0.05]);
  const rows = kit.fine ? 7 : 4;
  for (let i = 1; i < rows; i++)
    kit.box('trim', RED, [0, low + ((high - low) * i) / rows - 0.018, HALF - 0.045], [HALF * 2 - 0.16, 0.036, 0.05]);
  kit.pane(sign, 0, 2.34, HALF + 0.012, 0.92, 0.2);
  kit.shape(SEGMENT, 'trim', RED, [0, TOP - 0.02, HALF - 0.02], [HALF, 0.3, 0.05]);
  if (kit.fine) kit.shape(RING, 'trim', GOLD, [0, TOP + 0.13, HALF + 0.012], [0.075, 0.075, 0.2]);
}

/** A telephone box that is really a lift. It stands on y = 0 and faces z. */
export function visitorsBooth(kit: StreetKit, sign: UvRect) {
  for (const [r, y] of [
    [1.12, 0],
    [0.94, 0.14],
  ]) {
    kit.shape(DRUM, 'trim', 0x4a4454, [0, y, 0], [r, 0.14, r]);
    kit.shape(DISC, 'trim', 0x6a6276, [0, y + 0.14, 0], [r, r, 1], [-Math.PI / 2, 0, 0]);
  }
  kit.shape(RING, 'glow', lit(0xff5a3c, 1.1), [0, 0.3, 0], [0.86, 0.86, 0.3], [Math.PI / 2, 0, 0]);
  kit.at(0, 0.28, 0, 0, () => {
    kit.box('trim', DEEP, [0, 0, 0], [HALF * 2 + 0.06, 0.13, HALF * 2 + 0.06]);
    for (const x of [-1, 1])
      for (const z of [-1, 1]) kit.box('trim', RED, [x * (HALF - 0.05), 0.1, z * (HALF - 0.05)], [0.13, 2.5, 0.13]);
    for (let turn = 0; turn < 4; turn++) kit.at(0, 0, 0, (turn * Math.PI) / 2, () => side(kit, sign, turn));
    kit.box('trim', RED, [0, 2.26, 0], [HALF * 2 + 0.02, 0.36, HALF * 2 + 0.02]);
    kit.box('trim', DEEP, [0, 2.58, 0], [HALF * 2 + 0.16, 0.08, HALF * 2 + 0.16]);
    kit.shape(SAUCER, 'trim', RED, [0, TOP - 0.04, 0], [HALF * 0.98, 0.38, HALF * 0.98]);
    kit.rod('trim', GOLD, [0, 3.02, 0], [0, 3.34, 0], 0.03);
    kit.shape(BULB, 'glow', lit(0xffb45a, 3), [0, 3.42, 0], [0.09, 0.14, 0.09]);
    kit.light({ colour: 0xffa06a, intensity: 0.3, reach: 8, size: 0.6 }, [0, 1.6, 0.9]);
  });
}

const FLAME = [
  [0, 0.62, 1.9, 0x1fae62, 1],
  [-0.3, 0.36, 1.3, 0x2fd67c, 1.3],
  [0.32, 0.34, 1.45, 0x2fd67c, 1.3],
  [0.04, 0.36, 1.25, 0x7dffb0, 1.6],
  [-0.14, 0.16, 0.7, 0xe0ffd8, 1.8],
  [0.18, 0.15, 0.62, 0xe0ffd8, 1.8],
] as const;
const TONGUE = new THREE.LatheGeometry(
  [
    [0, 0],
    [0.8, 0.1],
    [1, 0.26],
    [0.72, 0.5],
    [0.34, 0.76],
    [0, 1],
  ].map(([x, y]) => new THREE.Vector2(x, y)),
  7
);

/** A fireplace with a green fire, by which officials come to work. */
export function floo(kit: StreetKit, luck: number) {
  const [black, brass] = [0x1b1822, 0xb98a44];
  for (const x of [-1, 1]) kit.box('trim', black, [x * 1.12, 0, 0], [0.5, 2.7, 0.7]);
  kit.box('trim', black, [0, 2.3, 0], [2.74, 0.62, 0.7]);
  kit.box('trim', tinted(brass, 0.9), [0, 2.92, 0.03], [3.04, 0.14, 0.86]);
  kit.sheet('trim', 0x0b0a10, [-0.9, 0, -0.2], [1.8, 0, 0], [0, 2.3, 0]);
  for (const x of [-0.88, 0.88]) kit.box('trim', brass, [x, 0, 0.36], [0.07, 2.3, 0.04]);
  kit.box('trim', brass, [0, 2.28, 0.36], [1.83, 0.07, 0.04]);
  FLAME.forEach(([x, wide, tall, colour, strength], i) => {
    if (!kit.fine && i > 3) return;
    const high = tall * (0.86 + ((luck * 7 + i * 0.37) % 1) * 0.3);
    kit.shape(TONGUE, 'pulse', lit(colour, strength), [x, 0.04, i * 0.05], [wide, high, 0.16]);
  });
  kit.sheet('pulse', lit(0x2bd680, 0.5), [-1.6, 0.02, 0.4], [3.2, 0, 0], [0, 0, 1.4], lit(0x0c5a34, 0.12));
  kit.light({ colour: 0x46ff9a, intensity: 0.8, reach: 10, size: 1 }, [0, 1.3, 1.6]);
}
