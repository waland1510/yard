import type * as THREE from 'three';
import { emblem } from './capitol/emblem';
import type { Grain } from './figure-sculpt';
import { DISC, DRUM } from './front-shapes';
import { lathed } from './lathe';
import type { UvRect } from './mesh-batch';
import { BRONZE, GOLD } from './panem-fire';
import { type StillPose, stillFigure } from './still-figure';
import type { Ctx, Painter } from './street-atlas';
import { DOME, type Point, type Shade, type StreetKit, tinted } from './street-kit';

export const EMBER = 0xf04e45;
export const MARBLE = 0xece6da;
export const BLACK_GLASS = 0x16181d;
export const ROSE = 0xf7f3ea;

/** The Capitol's seal: the torch in a laurel ring, `r` from its middle to the ring's edge. */
export function seal(ctx: Ctx, x: number, y: number, r: number, ink: string) {
  emblem(ctx, x, y, r, ink);
}

/** The rebels' own badge: an arrow through a ring. */
export function rebelBadge(ctx: Ctx, x: number, y: number, r: number, ink: string) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(r, r);
  ctx.rotate(-0.5);
  ctx.fillStyle = ink;
  ctx.strokeStyle = ink;
  ctx.lineCap = 'round';
  ctx.lineWidth = 0.1;
  ctx.beginPath();
  ctx.arc(0, 0, 0.62, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineWidth = 0.08;
  ctx.beginPath();
  ctx.moveTo(-0.92, 0);
  ctx.lineTo(0.7, 0);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(0.98, 0);
  ctx.lineTo(0.66, -0.17);
  ctx.lineTo(0.66, 0.17);
  ctx.fill();
  for (const back of [-0.92, -0.76]) {
    ctx.beginPath();
    ctx.moveTo(back - 0.14, -0.16);
    ctx.lineTo(back, 0);
    ctx.lineTo(back - 0.14, 0.16);
    ctx.stroke();
  }
  ctx.restore();
}

/** Silk with the seal on it and a swallow's tail. For the `cloth` layer. */
export const capitolBanner =
  (field = '#b3261f', ink = '#f0c667', badge = seal): Painter =>
  (ctx, _glow, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(w, 0);
    ctx.lineTo(w, h);
    ctx.lineTo(w / 2, h - w * 0.32);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fillStyle = field;
    ctx.fill();
    ctx.save();
    ctx.clip();
    const sheen = ctx.createLinearGradient(0, 0, w, 0);
    for (const [stop, shade] of [
      [0, 'rgba(0,0,0,.34)'],
      [0.18, 'rgba(255,255,255,.1)'],
      [0.42, 'rgba(0,0,0,.14)'],
      [0.66, 'rgba(255,255,255,.12)'],
      [1, 'rgba(0,0,0,.32)'],
    ] as const)
      sheen.addColorStop(stop, shade);
    ctx.fillStyle = sheen;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = ink;
    ctx.lineWidth = w * 0.035;
    ctx.beginPath();
    ctx.moveTo(w * 0.09, 0);
    ctx.lineTo(w * 0.09, h - w * 0.2);
    ctx.lineTo(w / 2, h - w * 0.45);
    ctx.lineTo(w * 0.91, h - w * 0.2);
    ctx.lineTo(w * 0.91, 0);
    ctx.stroke();
    ctx.restore();
    badge(ctx, w / 2, h * 0.36, w * 0.32, ink);
  };

/** Hangs a cloth cell from a gold rod. `at` is the middle of the rod; the cloth faces +z. */
export function hangBanner(kit: StreetKit, cloth: UvRect, [x, y, z]: Point, w: number, h: number) {
  kit.rod('trim', GOLD, [x - w * 0.6, y, z], [x + w * 0.6, y, z], 0.035);
  for (const side of [-1, 1]) kit.bud('trim', GOLD, [x + side * w * 0.62, y, z], 0.08, 0);
  kit.sheet('cloth', 0xffffff, [x - w / 2, y - h, z + 0.03], [w, 0, 0], [0, h, 0], 0xffffff, cloth);
}

/** A screen of black glass in a gold frame. `at` is the middle of its foot; it faces +z. */
export function publicScreen(kit: StreetKit, picture: UvRect, [x, y, z]: Point, w: number, h: number) {
  kit.box('trim', BLACK_GLASS, [x, y - 0.12, z - 0.12], [w + 0.34, h + 0.24, 0.22]);
  kit.pane(picture, x, y, z + 0.02, w, h);
  for (const side of [-1, 1]) kit.box('trim', GOLD, [x + side * (w / 2 + 0.12), y - 0.16, z], [0.07, h + 0.32, 0.1]);
  for (const level of [y - 0.16, y + h + 0.09]) kit.box('trim', GOLD, [x, level, z], [w + 0.3, 0.07, 0.1]);
}

const URN = lathed(
  [
    [0.3, 0],
    [0.3, 0.06],
    [0.14, 0.12],
    [0.1, 0.24],
    [0.2, 0.32],
    [0.42, 0.52],
    [0.5, 0.78],
    [0.46, 0.8],
    [0.54, 0.88],
    [0.44, 0.88],
    [0.4, 0.76],
    [0, 0.72],
  ],
  14
);

/** A cloud of white roses, `size` metres across. */
export function roses(kit: StreetKit, [x, y, z]: Point, size: number, bloom: Shade = ROSE) {
  kit.clump('trim', 0x43603a, [x, y, z], [size * 0.46, size * 0.36, size * 0.46], x + z);
  const count = kit.fine ? 26 : 9;
  for (let i = 0; i < count; i++) {
    const [lean, spin] = [Math.acos(1 - (1.55 * (i + 0.5)) / count), i * 2.4 + x];
    const reach = size * 0.46;
    const at: Point = [
      x + Math.sin(lean) * Math.cos(spin) * reach,
      y + Math.cos(lean) * reach * 0.8,
      z + Math.sin(lean) * Math.sin(spin) * reach,
    ];
    kit.bud('trim', bloom, at, size * (kit.fine ? 0.1 : 0.17), spin);
    if (kit.fine) kit.bud('trim', 0xe9dfc8, [at[0], at[1] + size * 0.05, at[2]], size * 0.055, spin + 1);
  }
}

export function roseUrn(kit: StreetKit, [x, y, z]: Point, size = 1) {
  kit.shape(URN, 'trim', MARBLE, [x, y, z], [size, size, size]);
  kit.shape(DRUM, 'trim', GOLD, [x, y + size * 0.79, z], [size * 0.5, size * 0.05, size * 0.5]);
  roses(kit, [x, y + size * 1, z], size * 1.15);
}

const ARMOUR = 0xf1f2ef;
const AT_EASE: StillPose = {
  hips: 0.93,
  feet: [
    [0.15, 0.08, 0],
    [-0.15, 0.08, 0],
  ],
  hands: [
    [0.09, 0.95, -0.2],
    [-0.09, 0.95, -0.2],
  ],
};

/** A Peacekeeper at ease, hands behind the back, looking along z before being turned. */
export function peacekeeper(
  kit: StreetKit,
  [x, y, z]: Point,
  yaw: number,
  pose: Partial<StillPose> = {},
  grain: Grain = kit.fine ? 'near' : 'far'
) {
  const look = { skin: 0xe2b592, hair: 0x2a2420, hairstyle: 'none', cut: 'jacket', shoes: ARMOUR } as const;
  const { body, head } = stillFigure(
    { ...look, coat: ARMOUR, legs: ARMOUR, shirt: 0xb9bfc2, trim: 0xb9bfc2 },
    { ...AT_EASE, ...pose },
    grain
  );
  const parts: THREE.BufferGeometry[] = [body, ...head];
  kit.at(x, y, z, yaw, () => {
    for (const part of parts) kit.shape(part, 'solid', 0xffffff, [0, 0, 0], [1, 1, 1]);
    kit.ball('solid', ARMOUR, [0, 1.68, 0], [0.135, 0.165, 0.15]);
    kit.ball('solid', BLACK_GLASS, [0, 1.675, 0.045], [0.112, 0.075, 0.118]);
    for (const side of [-1, 1]) {
      kit.shape(DOME, 'solid', ARMOUR, [side * 0.21, 1.38, 0], [0.11, 0.09, 0.12]);
      kit.ball('solid', ARMOUR, [side * 0.15, 0.52, 0.06], [0.075, 0.085, 0.06]);
    }
    kit.shape(DISC, 'solid', GOLD, [0.09, 1.28, 0.165], [0.035, 0.035, 1]);
    kit.box('solid', tinted(BRONZE, 0.5), [0, 0.93, 0], [0.37, 0.06, 0.27]);
  });
  for (const part of parts) part.dispose();
}
