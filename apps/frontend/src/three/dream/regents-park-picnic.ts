import { bow, heart, SWEETS } from '../confections';
import { CONE, DISC, DRUM } from '../front-shapes';
import type { UvRect } from '../mesh-batch';
import { modelled } from '../modelled';
import { type Coat, STANDING, steedBody, steedTail } from '../stagecraft/regents-park-steed';
import type { Painter } from '../street-atlas';
import { type Point, type StreetKit, tinted } from '../street-kit';

const PONY: Coat = { hair: 0xfff1f0, shade: 0xe9b9cf, mane: 0xff7fb8, hoof: 0xe8b04a, eye: 0x3a2036 };

export const gingham: Painter = (ctx, _, w, h) => {
  ctx.fillStyle = '#fff7f8';
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = 'rgba(255, 92, 160, 0.5)';
  const check = w / 14;
  for (let i = 0; i < 14; i += 2) {
    ctx.fillRect(i * check, 0, check, h);
    ctx.fillRect(0, i * check, w, check);
  }
  ctx.strokeStyle = '#ff5fa8';
  ctx.lineWidth = 5;
  ctx.strokeRect(3, 3, w - 6, h - 6);
};

function pony(kit: StreetKit, [x, y, z]: Point, yaw: number, size: number) {
  const cell = kit.fine ? 0.062 : 0.1;
  const body = modelled((form) => steedBody(form, STANDING, PONY, cell));
  const tail = modelled((form) => steedTail(form, PONY, cell));
  kit.at(x, y, z, yaw, () => {
    kit.shape(body, 'solid', 0xffffff, [0, 0, 0], [size, size, size]);
    kit.shape(tail, 'solid', 0xffffff, [0, 1.5 * size, -0.95 * size], [size, size, size]);
    kit.shape(CONE, 'trim', 0x7fd6cc, [0, 2.24 * size, 1.1 * size], [0.13 * size, 0.42 * size, 0.13 * size]);
    kit.ball('trim', 0xffd36e, [0, 2.68 * size, 1.1 * size], [0.055 * size, 0.055 * size, 0.055 * size]);
    bow(kit, [0, 1.36 * size, 1.02 * size], 0.4 * size, 0xff3f94);
  });
}

function cake(kit: StreetKit, [x, y, z]: Point) {
  kit.shape(DRUM, 'trim', 0xfffaf2, [x, y, z], [0.09, 0.16, 0.09]);
  kit.shape(DRUM, 'trim', 0xfffaf2, [x, y + 0.16, z], [0.42, 0.03, 0.42]);
  let foot = y + 0.19;
  for (const [i, r] of [0.36, 0.26, 0.16].entries()) {
    kit.shape(DRUM, 'trim', SWEETS[i], [x, foot, z], [r, 0.2, r]);
    kit.shape(DISC, 'trim', 0xfff4ee, [x, foot + 0.2, z], [r + 0.012, r + 0.012, 1], [-Math.PI / 2, 0, 0]);
    const drops = kit.fine ? 10 : 5;
    for (let k = 0; k < drops; k++) {
      const angle = (k / drops) * Math.PI * 2;
      kit.bud('trim', 0xfff4ee, [x + Math.cos(angle) * r, foot + 0.19, z + Math.sin(angle) * r], 0.045, k);
    }
    foot += 0.2;
  }
  heart(kit, [x, foot, z], 0.2, 0xff3f94);
}

function hamper(kit: StreetKit, [x, y, z]: Point, turn: number) {
  kit.at(x, y, z, turn, () => {
    const [cane, dark] = [0xd9a768, 0xb98348];
    kit.box('solid', cane, [0, 0, 0], [0.62, 0.34, 0.42]);
    for (const at of [0.07, 0.17, 0.27]) kit.box('trim', dark, [0, at, 0], [0.64, 0.022, 0.44]);
    kit.slab('solid', cane, [0, 0.46, -0.27], [0.64, 0.4, 0.05], [-0.5, 0, 0]);
    kit.slab('trim', 0xff8fc0, [0, 0.35, 0.02], [0.54, 0.03, 0.34]);
    for (const [i, dx] of [-0.18, 0, 0.18].entries())
      kit.ball('trim', SWEETS[i * 2], [dx, 0.4, 0.04], [0.09, 0.08, 0.09]);
  });
}

export function picnic(kit: StreetKit, cloth: UvRect, [x, y, z]: Point) {
  kit.at(x, y, z, 0, () => {
    kit.sheet('cutout', 0xffffff, [-1.5, 0.03, 1], [3, 0, 0], [0, 0, -2], 0xffffff, cloth);
    cake(kit, [-0.35, 0.03, 0.1]);
    hamper(kit, [-1.05, 0.03, -0.45], 0.4);
    for (const [i, [dx, dz]] of [
      [-1.05, 0.5],
      [0.45, 0.62],
      [0.95, 0.1],
    ].entries()) {
      kit.shape(DRUM, 'trim', 0xffffff, [dx, 0.03, dz], [0.15, 0.02, 0.15]);
      kit.shape(CONE, 'trim', SWEETS[i + 2], [dx, 0.2, dz], [0.085, -0.15, 0.085]);
      kit.shape(DISC, 'trim', tinted(0xc97b52, 1), [dx, 0.185, dz], [0.07, 0.07, 1], [-Math.PI / 2, 0, 0]);
    }
    for (const [dx, dz, colour] of [
      [1.2, -0.62, 0xffb0cf],
      [-0.1, -0.72, 0xa8e6dc],
    ])
      kit.ball('trim', colour, [dx, 0.13, dz], [0.3, 0.12, 0.24]);
  });
  pony(kit, [x + 1.35, y, z - 1.15], -0.75, 0.82);
}
