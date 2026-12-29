import { emblem } from './capitol/emblem';
import type { Grain } from './figure-sculpt';
import type { UvRect } from './mesh-batch';
import { peacekeeperHelmet, peacekeeperPlates } from './panem-armour';
import { GOLD } from './panem-fire';
import { type StillPose, stillFigure } from './still-figure';
import type { Ctx, Painter } from './street-atlas';
import type { Point, StreetKit } from './street-kit';

export const EMBER = 0xf04e45;
export const MARBLE = 0xece6da;
export const BLACK_GLASS = 0x16181d;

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
export function hangBanner(kit: StreetKit, cloth: UvRect, [x, y, z]: Point, w: number, h: number, arms = 0) {
  kit.rod('trim', GOLD, [x - w * 0.6, y, z], [x + w * 0.6, y, z], 0.035);
  for (const side of [-1, 1]) {
    kit.bud('trim', GOLD, [x + side * w * 0.62, y, z], 0.08, 0);
    if (arms) kit.rod('trim', GOLD, [x + side * w * 0.5, y, z - arms], [x + side * w * 0.5, y, z], 0.03);
  }
  kit.sheet('cloth', 0xffffff, [x - w / 2, y - h, z + 0.03], [w, 0, 0], [0, h, 0], 0xffffff, cloth);
}

/** A screen of black glass in a gold frame. `at` is the middle of its foot; it faces +z. */
export function publicScreen(kit: StreetKit, picture: UvRect, [x, y, z]: Point, w: number, h: number) {
  kit.box('trim', BLACK_GLASS, [x, y - 0.12, z - 0.12], [w + 0.34, h + 0.24, 0.22]);
  kit.pane(picture, x, y, z + 0.02, w, h);
  for (const side of [-1, 1]) kit.box('trim', GOLD, [x + side * (w / 2 + 0.12), y - 0.16, z], [0.07, h + 0.32, 0.1]);
  for (const level of [y - 0.16, y + h + 0.09]) kit.box('trim', GOLD, [x, level, z], [w + 0.3, 0.07, 0.1]);
}

const [ARMOUR, LEATHER] = [0xf1f2ef, 0x24262b];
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
  pose: Partial<Pick<StillPose, 'nod' | 'glance' | 'turn'>> = {},
  grain: Grain = kit.fine ? 'near' : 'far'
) {
  const { body, head } = stillFigure(
    {
      skin: LEATHER,
      hair: 0xffffff,
      hairstyle: 'none',
      wig: peacekeeperHelmet,
      cut: 'jacket',
      coat: ARMOUR,
      legs: ARMOUR,
      shoes: LEATHER,
      shirt: LEATHER,
    },
    { ...AT_EASE, ...pose },
    grain
  );
  const helmet = head.at(-1);
  const parts = [body, peacekeeperPlates(grain), ...(helmet ? [helmet] : [])];
  kit.at(x, y, z, yaw, () => {
    for (const part of parts) kit.shape(part, 'solid', 0xffffff, [0, 0, 0], [1, 1, 1]);
  });
  for (const part of [...parts, ...head]) part.dispose();
}
