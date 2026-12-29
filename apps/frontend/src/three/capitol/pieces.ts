import * as THREE from 'three';
import { CONE, DISC, RING } from '../front-shapes';
import type { Profile } from '../lathe';
import type { UvRect } from '../mesh-batch';
import { peacekeeper } from '../panem-regalia';
import { SENTRY_BOX, sentryHouse } from '../panem-sentry-box';
import type { Ctx, Painter, StreetAtlas } from '../street-atlas';
import { turned } from '../street-furniture';
import { DOME, lit, type Point, type StreetKit } from '../street-kit';
import { bannerPicture, emblem, sealPicture } from './emblem';

export const CRIMSON = 0xa3231f;
export const GILT = 0xe7c15a;
export const MARBLE = 0xf1ede4;
export const STEEL = 0x8c9aa6;
export const SOOT = 0x1d1b1c;
export const PEACEKEEPER = 0xf4f5f6;

const AMBER = '#ffb84a';
const SIDEWAYS: Point = [Math.PI / 2, 0, 0];
export const BOW = new THREE.TorusGeometry(1, 0.03, 5, 18, Math.PI).rotateZ(-Math.PI / 2);

export interface CapitolArt {
  banner: UvRect;
  seal: UvRect;
}

export const capitolArt = (atlas: StreetAtlas): CapitolArt => ({
  banner: atlas.cell('capitol-banner', 96, 208, bannerPicture()),
  seal: atlas.cell('capitol-seal', 128, 128, sealPicture),
});

export function banner(kit: StreetKit, cloth: UvRect, [x, y, z]: Point, [w, h]: readonly [number, number], arms = 0) {
  kit.rod('solid', GILT, [x - w / 2 - 0.12, y, z], [x + w / 2 + 0.12, y, z], 0.035);
  kit.sheet('cloth', 0xffffff, [x - w / 2, y - h, z], [w, 0, 0], [0, h, 0], 0xffffff, cloth);
  if (!arms) return;
  for (const side of [-1, 1]) {
    const hold = x + side * (w / 2 - 0.08);
    kit.rod('solid', GILT, [hold, y, z - arms], [hold, y, z], 0.026);
  }
}

/** A banner on a pole of its own. */
export function standard(kit: StreetKit, cloth: UvRect, [x, y, z]: Point, height = 6, yaw = 0) {
  kit.at(x, y, z, yaw, () => {
    kit.post('solid', MARBLE, [0, 0, 0], 0.2, 0.3);
    kit.post('solid', SOOT, [0, 0.3, 0], 0.055, height - 0.3);
    kit.ball('solid', GILT, [0, height + 0.1, 0], [0.13, 0.13, 0.13]);
    kit.rod('solid', SOOT, [0, height - 0.25, 0], [1.15, height - 0.25, 0], 0.03);
    banner(kit, cloth, [0.62, height - 0.25, 0], [0.9, 2.5]);
  });
}

/** Returns where its fire burns, for `flames`. */
export function brazier(kit: StreetKit, [x, y, z]: Point, size = 1): THREE.Vector3 {
  kit.box('solid', MARBLE, [x, y, z], [0.7 * size, 0.16 * size, 0.7 * size]);
  kit.post('solid', MARBLE, [x, y + 0.16 * size, z], 0.2 * size, 0.78 * size);
  kit.shape(DOME, 'solid', 0x7a5a2e, [x, y + 1.3 * size, z], [0.52 * size, 0.38 * size, 0.52 * size], [Math.PI, 0, 0]);
  kit.shape(RING, 'solid', GILT, [x, y + 1.3 * size, z], [0.52 * size, 0.52 * size, 0.52 * size], SIDEWAYS);
  kit.ball('glow', lit(0xff7a22, 1.8), [x, y + 1.27 * size, z], [0.42 * size, 0.1 * size, 0.42 * size]);
  return kit.world(x, y + 1.3 * size, z);
}

/** Returns where its fire burns, for `flames`. */
export function torch(kit: StreetKit, [x, y, z]: Point, height = 3.2): THREE.Vector3 {
  kit.post('solid', SOOT, [x, y, z], 0.14, 0.22);
  kit.post('solid', GILT, [x, y + 0.22, z], 0.045, height - 0.5);
  kit.shape(CONE, 'solid', GILT, [x, y + height, z], [0.2, 0.34, 0.2], [Math.PI, 0, 0]);
  return kit.world(x, y + height, z);
}

/** The plate a tribute waits on. Lower than a kerb, so it may lie anywhere. */
export function tributePlate(kit: StreetKit, [x, y, z]: Point) {
  kit.post('solid', STEEL, [x, y, z], 0.55, 0.09);
  kit.post('glow', lit(0x9fd8ff, 1.4), [x, y + 0.09, z], 0.2, 0.012);
}

function stiffened(kit: StreetKit, w: number, h: number) {
  const [steel, dark] = [0x5a5e68, 0x3a3d44];
  const back = -0.19;
  for (const side of [-1, 1]) {
    kit.slab('solid', steel, [side * (w / 2 + 0.09), h / 2, back - 0.02], [0.1, h + 0.28, 0.05]);
    kit.slab('solid', steel, [0, h / 2 + side * (h / 2 + 0.09), back - 0.02], [w + 0.28, 0.1, 0.05]);
  }
  const ribs = Math.max(2, Math.round(w / 1.1));
  for (let i = 1; i <= ribs; i++)
    kit.slab('solid', dark, [((i / (ribs + 1)) * 2 - 1) * (w / 2), h / 2, back - 0.015], [0.07, h, 0.04]);
  kit.slab('solid', steel, [0, h * 0.42, back - 0.05], [Math.min(0.7, w * 0.24), Math.min(0.46, h * 0.4), 0.1]);
}

/** A screen, standing on the middle of its lower edge. */
export function screen(kit: StreetKit, picture: UvRect, [x, y, z]: Point, [w, h]: readonly [number, number], yaw = 0) {
  kit.at(x, y, z, yaw, () => {
    kit.slab('solid', SOOT, [0, h / 2, -0.1], [w + 0.3, h + 0.3, 0.18]);
    kit.pane(picture, 0, 0, 0, w, h);
    if (!kit.fine) return;
    for (const side of [-1, 1]) {
      kit.slab('solid', GILT, [side * (w / 2 + 0.035), h / 2, -0.005], [0.03, h + 0.1, 0.03]);
      kit.slab('solid', GILT, [0, h / 2 + side * (h / 2 + 0.035), -0.005], [w + 0.1, 0.03, 0.03]);
    }
    stiffened(kit, w, h);
  });
}

/** A screen lifted on two masts, with room to walk under it when `lift` is above head height. */
export function mastScreen(
  kit: StreetKit,
  picture: UvRect,
  [x, y, z]: Point,
  [w, h]: readonly [number, number],
  lift: number,
  yaw = 0
) {
  kit.at(x, y, z, yaw, () => {
    for (const side of [-1, 1]) {
      kit.post('solid', SOOT, [side * (w / 2 - 0.2), 0, -0.1], 0.09, lift);
      kit.post('solid', MARBLE, [side * (w / 2 - 0.2), 0, -0.1], 0.2, 0.3);
    }
    screen(kit, picture, [0, lift, 0], [w, h]);
  });
}

/** A carpeted stage with steps down its front, which faces +z. */
export function stage(kit: StreetKit, [x, y, z]: Point, [w, d]: readonly [number, number], height = 0.9, yaw = 0) {
  kit.at(x, y, z, yaw, () => {
    kit.box('solid', 0x2a2426, [0, 0, 0], [w, height, d], CRIMSON);
    kit.box('solid', GILT, [0, height - 0.07, d / 2 + 0.01], [w, 0.07, 0.03]);
    const steps = Math.max(1, Math.round(height / 0.22));
    for (let i = 0; i < steps; i++) {
      const tall = height * (1 - (i + 1) / (steps + 1));
      kit.box('solid', MARBLE, [0, 0, d / 2 + 0.15 + i * 0.3], [Math.min(w, 2.4), tall, 0.3]);
    }
  });
}

const BOWL: Profile = [
  [0.001, 0],
  [0.1, 0.004],
  [0.24, 0.05],
  [0.36, 0.16],
  [0.42, 0.3],
  [0.43, 0.4],
  [0.41, 0.4],
  [0.4, 0.3],
  [0.34, 0.18],
  [0.22, 0.09],
  [0.001, 0.05],
];

/** The glass bowl the names are drawn from. */
export function reapingBowl(kit: StreetKit, [x, y, z]: Point) {
  kit.post('solid', MARBLE, [x, y, z], 0.26, 0.1);
  kit.post('solid', MARBLE, [x, y + 0.1, z], 0.09, 0.95);
  kit.shape(turned('reaping bowl', BOWL, kit.fine ? 24 : 9), 'solid', 0xd4e8ee, [x, y + 1.05, z], [1, 1, 1]);
  for (let i = 0; i < 9; i++) {
    const turn = i * 2.4;
    kit.slab(
      'solid',
      0xfbf8ee,
      [x + Math.cos(turn) * 0.2, y + 1.3 + (i % 4) * 0.045, z + Math.sin(turn) * 0.2],
      [0.16, 0.012, 0.07],
      [0.3, turn, 0.2]
    );
  }
}

/** A straw butt on a stand. Its face looks towards +z. */
export function target(kit: StreetKit, [x, y, z]: Point, yaw = 0) {
  kit.at(x, y, z, yaw, () => {
    for (const [fx, fz] of [
      [-0.5, 0.25],
      [0.5, 0.25],
      [0, -0.6],
    ])
      kit.rod('solid', 0x6b4a2c, [fx, 0, fz], [fx * 0.2, 1.5, fz * 0.1 - 0.12], 0.03);
    kit.slab('solid', 0xcaa45a, [0, 1.3, 0], [1.2, 1.2, 0.2]);
    [0xfbfaf6, SOOT, CRIMSON, GILT].forEach((ring, i) => {
      const r = 0.54 - i * 0.14;
      kit.shape(DISC, 'solid', ring, [0, 1.3, 0.105 + i * 0.004], [r, r, 1]);
    });
    kit.rod('solid', 0x3a3a3f, [0.06, 1.34, 0.11], [0.12, 1.4, 0.75], 0.012);
    for (const roll of [0, 1.05, 2.1])
      kit.slab('solid', CRIMSON, [0.115, 1.394, 0.69], [0.075, 0.004, 0.13], [-0.09, 0.09, roll]);
  });
}

/** Spears, a bow and blades on a stand, facing +z. */
export function weaponRack(kit: StreetKit, [x, y, z]: Point, yaw = 0) {
  kit.at(x, y, z, yaw, () => {
    for (const side of [-0.9, 0.9]) kit.box('solid', SOOT, [side, 0, 0], [0.1, 1.5, 0.4]);
    for (const rail of [0.45, 1.4]) kit.box('solid', SOOT, [0, rail, 0], [1.9, 0.07, 0.12]);
    for (let i = 0; i < 4; i++) {
      const sx = -0.66 + i * 0.3;
      kit.rod('solid', 0x8a8f96, [sx, 0.06, 0.08], [sx, 2.1, 0.02], 0.018);
      kit.shape(CONE, 'solid', 0xc9d2da, [sx, 2.1, 0.02], [0.045, 0.3, 0.045]);
    }
    kit.shape(BOW, 'solid', 0x6b4a2c, [0.6, 0.98, 0.1], [0.24, 0.58, 0.6]);
    kit.rod('solid', 0xe8e2d2, [0.6, 0.4, 0.1], [0.6, 1.56, 0.1], 0.006);
    kit.rod('solid', SOOT, [0.838, 0.9, 0.1], [0.838, 1.06, 0.1], 0.026);
  });
}

/** A Peacekeeper's post, open towards +z. */
export function sentryBox(kit: StreetKit, [x, y, z]: Point, yaw = 0, guarded = true) {
  kit.at(x, y, z, yaw, () => {
    sentryHouse(kit, 'solid', kit.fine ? 'iron' : 'solid');
    kit.ball('glow', lit(0xff4a3a, 1.6), [0, SENTRY_BOX.high + 1.34, 0], [0.06, 0.06, 0.06]);
    if (guarded) peacekeeper(kit, [0, SENTRY_BOX.floor, 0.05], 0);
  });
}

/** A crowd barrier running along x from its middle. */
export function barrier(kit: StreetKit, [x, y, z]: Point, length: number, yaw = 0) {
  kit.at(x, y, z, yaw, () => {
    const posts = Math.max(2, Math.round(length / 1.3) + 1);
    for (let i = 0; i < posts; i++) {
      const px = -length / 2 + (i / (posts - 1)) * length;
      kit.post('solid', PEACEKEEPER, [px, 0, 0], 0.035, 1.02);
      if (kit.fine) kit.box('solid', 0x9aa0a6, [px, 0, 0], [0.07, 0.025, 0.56]);
    }
    for (const rail of [0.42, 1]) kit.rod('solid', PEACEKEEPER, [-length / 2, rail, 0], [length / 2, rail, 0], 0.028);
    kit.slab('solid', CRIMSON, [0, 0.72, 0], [length * 0.6, 0.16, 0.02]);
  });
}

/** A searchlight on its carriage. Give the same spot to `searchlights` for its beam. */
export function lampCarriage(kit: StreetKit, [x, y, z]: Point) {
  kit.box('solid', SOOT, [x, y, z], [0.8, 0.3, 0.8]);
  for (const side of [-0.32, 0.32]) kit.box('solid', 0x3a3d44, [x + side, y + 0.3, z], [0.07, 0.6, 0.2]);
  kit.post('solid', 0x4a4e57, [x, y + 0.5, z], 0.3, 0.42);
  kit.post('glow', lit(0xfff2d0, 1.8), [x, y + 0.92, z], 0.26, 0.02);
}

function field(ctx: Ctx, glow: Ctx, w: number, h: number, fill: string) {
  ctx.fillStyle = fill;
  ctx.fillRect(0, 0, w, h);
  glow.fillStyle = fill;
  glow.globalAlpha = 0.5;
  glow.fillRect(0, 0, w, h);
  glow.globalAlpha = 1;
}

function lettered(
  layers: readonly Ctx[],
  text: string,
  [x, y]: readonly [number, number],
  size: number,
  ink: string,
  width: number,
  face = '700 {} "Helvetica Neue", Arial, sans-serif'
) {
  for (const layer of layers) {
    layer.fillStyle = ink;
    layer.font = face.replace('{}', `${size}px`);
    layer.textAlign = 'center';
    layer.textBaseline = 'middle';
    layer.fillText(text, x, y, width);
  }
}

/** The clock every screen in the Capitol counts down on. */
export const countdownPicture =
  (seconds: string, caption = 'UNTIL THE GAMES BEGIN'): Painter =>
  (ctx, glow, w, h) => {
    field(ctx, glow, w, h, '#0c0e13');
    lettered([ctx, glow], seconds, [w / 2, h * 0.44], h * 0.62, AMBER, w * 0.9);
    lettered([ctx, glow], caption, [w / 2, h * 0.86], h * 0.11, '#e9edf2', w * 0.9);
  };

/** Training scores, one row a tribute. */
export const scoresPicture =
  (rows: readonly (readonly [who: string, score: number])[], title = 'TRAINING SCORES'): Painter =>
  (ctx, glow, w, h) => {
    field(ctx, glow, w, h, '#101a2c');
    lettered([ctx, glow], title, [w / 2, h * 0.12], h * 0.13, AMBER, w * 0.9);
    const line = (h * 0.7) / rows.length;
    rows.forEach(([who, score], i) => {
      const y = h * 0.24 + line * (i + 0.5);
      lettered([ctx, glow], who, [w * 0.36, y], line * 0.6, '#e9edf2', w * 0.56);
      lettered([ctx, glow], String(score), [w * 0.82, y], line * 0.74, score > 9 ? AMBER : '#e9edf2', w * 0.2);
    });
  };

/** The seal over a line of words: what the Capitol shows when it wants the streets watching. */
export const broadcastPicture =
  (line: string, sub = 'MANDATORY VIEWING'): Painter =>
  (ctx, glow, w, h) => {
    field(ctx, glow, w, h, '#2a0d10');
    for (const layer of [ctx, glow]) emblem(layer, w / 2, h * 0.36, h * 0.27);
    lettered([ctx, glow], line, [w / 2, h * 0.74], h * 0.13, '#f6efe0', w * 0.92);
    lettered([ctx, glow], sub, [w / 2, h * 0.9], h * 0.08, AMBER, w * 0.9);
  };

/** A plain board of the Capitol's: gold capitals on crimson, or whatever colours are asked for. */
export const noticePicture =
  (text: string, { field: fill = '#7d1a1a', ink = '#f4dc9a', size = 0.5 } = {}): Painter =>
  (ctx, glow, w, h) => {
    ctx.fillStyle = fill;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = ink;
    ctx.lineWidth = h * 0.05;
    ctx.strokeRect(h * 0.08, h * 0.08, w - h * 0.16, h * 0.84);
    lettered([ctx], text, [w / 2, h * 0.53], h * size, ink, w * 0.88, '700 {} Georgia, serif');
    glow.globalAlpha = 0.45;
    lettered([glow], text, [w / 2, h * 0.53], h * size, ink, w * 0.88, '700 {} Georgia, serif');
    glow.globalAlpha = 1;
  };

/** A songbird stencilled on a wall by somebody who did not stay to sign it. */
export const stencilPicture: Painter = (ctx, glow, w, h) => {
  glow.fillStyle = '#000';
  glow.fillRect(0, 0, w, h);
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = '#16130f';
  const [cx, cy, s] = [w / 2, h / 2, Math.min(w, h) / 2];
  ctx.beginPath();
  ctx.ellipse(cx, cy + s * 0.05, s * 0.3, s * 0.17, -0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(cx + s * 0.3, cy - s * 0.14, s * 0.11, 0, Math.PI * 2);
  ctx.fill();
  for (const [dx, dy, tipX, tipY] of [
    [-0.02, -0.02, -0.5, -0.78],
    [0.05, 0.02, 0.28, -0.82],
  ]) {
    ctx.beginPath();
    ctx.moveTo(cx + s * (dx - 0.18), cy + s * dy);
    ctx.quadraticCurveTo(cx + s * (tipX - 0.2), cy + s * tipY * 0.6, cx + s * tipX, cy + s * tipY);
    ctx.quadraticCurveTo(cx + s * (tipX + 0.25), cy + s * tipY * 0.4, cx + s * (dx + 0.2), cy + s * dy);
    ctx.fill();
  }
  ctx.beginPath();
  ctx.moveTo(cx - s * 0.24, cy + s * 0.08);
  ctx.lineTo(cx - s * 0.74, cy + s * 0.2);
  ctx.lineTo(cx - s * 0.66, cy + s * 0.36);
  ctx.lineTo(cx - s * 0.16, cy + s * 0.2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(cx + s * 0.39, cy - s * 0.17);
  ctx.lineTo(cx + s * 0.56, cy - s * 0.12);
  ctx.lineTo(cx + s * 0.39, cy - s * 0.08);
  ctx.fill();
};
