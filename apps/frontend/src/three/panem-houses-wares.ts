import { CONE, DISC, DRUM, HALF_DRUM, RING } from './front-shapes';
import type { Trade } from './panem-art-wares';
import { CREAM, GOLD, GRANITE } from './panem-houses-parts';
import { eagleShape, FLAME_HEART, LAUREL } from './panem-houses-shapes';
import { BULB, DOME, lit, type StreetKit, tinted } from './street-kit';

/** Draws one thing for sale, standing on y = 0 and at most one unit high. */
type Ware = (kit: StreetKit, i: number, luck: () => number) => void;

const LOUD = [0xe0407e, 0x2fb4a8, 0x7a4fc4, 0xf0a832, 0xe9edef, 0xe8502e, 0x5fb04a];
const SKIN = [0xe9c09a, 0xb9825a, 0x7f4f36, 0xf0d2b4];
const loud = (i: number) => LOUD[i % LOUD.length];

function stand(kit: StreetKit, high: number, r = 0.15) {
  kit.shape(DRUM, 'ware', GOLD, [0, 0, 0], [r, 0.03, r]);
  kit.rod('ware', GOLD, [0, 0, 0], [0, high, 0], 0.018);
}

const wig: Ware = (kit, i, luck) => {
  const hair = loud(i * 3);
  stand(kit, 0.24);
  kit.ball('ware', SKIN[i % 4], [0, 0.34, 0], [0.095, 0.13, 0.11]);
  kit.shape(BULB, 'ware', SKIN[i % 4], [0, 0.33, 0.11], [0.02, 0.03, 0.035]);
  kit.ball('ware', 0xb3261f, [0, 0.27, 0.1], [0.028, 0.012, 0.02]);
  if (i % 3 === 0) {
    kit.shape(CONE, 'ware', hair, [0, 0.4, -0.02], [0.17, 0.62, 0.16]);
    for (let k = 0; k < 4; k++)
      kit.shape(
        DRUM,
        'ware',
        tinted(hair, 1.2),
        [0, 0.45 + k * 0.11, -0.02],
        [0.155 - k * 0.03, 0.035, 0.15 - k * 0.03]
      );
    kit.shape(BULB, 'ware', GOLD, [0, 1.02, -0.02], [0.04, 0.06, 0.04]);
    return;
  }
  for (let k = 0; k < 9; k++) {
    const turn = k * 2.4;
    const rise = k / 9;
    const reach = 0.13 * (1 - rise * 0.75);
    const at = [Math.cos(turn) * reach, 0.42 + rise * 0.45, Math.sin(turn) * reach - 0.03] as const;
    kit.bud('ware', tinted(hair, 0.85 + luck() * 0.35), at, 0.125 - rise * 0.055, k);
  }
  for (const side of [-1, 1]) kit.bud('ware', hair, [side * 0.13, 0.3, -0.03], 0.075, side);
  if (i % 2) kit.shape(BULB, 'ware', GOLD, [0.08, 0.62, 0.1], [0.05, 0.05, 0.02]);
};

const lashes: Ware = (kit, i) => {
  const [iris, lash] = [loud(i * 2 + 1), i % 2 ? GRANITE : loud(i)];
  stand(kit, 0.22, 0.12);
  kit.ball('ware', 0xfff6ea, [0, 0.42, 0], [0.25, 0.17, 0.1]);
  kit.shape(DISC, 'ware', iris, [0, 0.42, 0.098], [0.1, 0.1, 1]);
  kit.shape(DISC, 'ware', 0x101114, [0, 0.42, 0.102], [0.05, 0.05, 1]);
  kit.shape(DISC, 'ware', 0xffffff, [0.03, 0.455, 0.105], [0.016, 0.016, 1]);
  for (let k = -4; k <= 4; k++) {
    const [x, y] = [k * 0.056, 0.58 - Math.abs(k) * 0.017];
    kit.rod('ware', lash, [x, y - 0.02, 0.06], [x * 1.35, y + 0.13, 0.17], 0.012);
    kit.rod('ware', lash, [x * 1.35, y + 0.13, 0.17], [x * 1.75, y + 0.27 - Math.abs(k) * 0.02, 0.19], 0.008);
  }
};

const cape: Ware = (kit, i) => {
  const cloth = [0xb3261f, 0x24252b, 0x4c2f7f][i % 3];
  stand(kit, 0.2);
  kit.shape(CONE, 'ware', tinted(cloth, 0.6), [0, 0.16, 0], [0.15, 0.7, 0.11]);
  kit.ball('ware', GOLD, [0, 0.92, 0], [0.06, 0.075, 0.065]);
  kit.shape(HALF_DRUM, 'ware', cloth, [0, 0.72, 0.01], [0.17, 0.08, 0.13], [0, Math.PI, 0]);
  for (let k = 0; k < 7; k++) {
    const x = (k - 3) * 0.068;
    kit.sheet(
      'ware',
      tinted(cloth, k % 2 ? 1.15 : 0.8),
      [x * 1.7 - 0.06, 0.04, 0.12],
      [0.12, 0, 0],
      [-x * 0.95, 0.74, -0.06]
    );
    kit.shape(FLAME_HEART, 'glow', lit(0xffffff, 1.5), [x * 1.7, 0.01, 0.13], [0.16, 0.24 + (k % 2) * 0.12, 0.05]);
  }
};

const cake: Ware = (kit, i) => {
  const icing = [0xf7c8d8, 0xe9f2ee, 0xcbb8ee, 0xffe4a8][i % 4];
  kit.shape(DRUM, 'ware', GOLD, [0, 0.1, 0], [0.31, 0.02, 0.31]);
  kit.shape(CONE, 'ware', GOLD, [0, 0, 0], [0.12, 0.12, 0.12]);
  kit.shape(DISC, 'ware', GOLD, [0, 0.12, 0], [0.31, 0.31, 1], [-Math.PI / 2, 0, 0]);
  for (let k = 0; k < 4; k++) {
    const r = 0.27 - k * 0.062;
    const y = 0.12 + k * 0.17;
    kit.shape(DRUM, 'ware', k % 2 ? 0xffffff : icing, [0, y, 0], [r, 0.17, r]);
    kit.shape(DISC, 'ware', icing, [0, y + 0.17, 0], [r, r, 1], [-Math.PI / 2, 0, 0]);
    const beads = 9 - k * 2;
    for (let b = 0; b < beads; b++) {
      const turn = (b / beads) * Math.PI - Math.PI / 2;
      kit.shape(
        BULB,
        'ware',
        k % 2 ? GOLD : 0xfffaf0,
        [Math.sin(turn) * r, y + 0.03, Math.cos(turn) * r],
        [0.03, 0.03, 0.03]
      );
    }
  }
  kit.bud('ware', 0xfffaf0, [0, 0.86, 0], 0.075, 1);
};

const gift: Ware = (kit, i) => {
  kit.shape(DOME, 'ware', 0xeaf0f3, [0, 0.64, 0], [0.3, 0.24, 0.3]);
  for (let k = 0; k < 6; k++) {
    const turn = (k / 6) * Math.PI * 2;
    kit.rod('ware', 0xc4ccd2, [Math.cos(turn) * 0.29, 0.64, Math.sin(turn) * 0.29], [0, 0.24, 0], 0.006);
  }
  kit.box('ware', loud(i * 2), [0, 0, 0], [0.24, 0.2, 0.24]);
  kit.box('ware', GOLD, [0, 0, 0], [0.05, 0.205, 0.245]);
  kit.box('ware', GOLD, [0, 0, 0], [0.245, 0.205, 0.05]);
  for (const side of [-1, 1]) kit.ball('ware', GOLD, [side * 0.05, 0.23, 0], [0.055, 0.03, 0.03]);
};

const souvenir: Ware = (kit, i) => {
  if (i % 3 === 1) {
    kit.shape(eagleShape(), 'ware', GOLD, [0, 0.06, 0], [0.42, 0.46, 0.42]);
    kit.box('ware', GRANITE, [0, 0, 0], [0.3, 0.06, 0.2]);
    return;
  }
  if (i % 3 === 2) {
    kit.shape(DRUM, 'ware', CREAM, [0, 0, 0], [0.13, 0.27, 0.13]);
    kit.shape(DISC, 'ware', 0x3a1d10, [0, 0.265, 0], [0.12, 0.12, 1], [-Math.PI / 2, 0, 0]);
    kit.shape(DISC, 'ware', 0xb3261f, [0, 0.14, 0.131], [0.07, 0.07, 1]);
    kit.shape(RING, 'ware', CREAM, [0.16, 0.14, 0], [0.07, 0.08, 0.15]);
    return;
  }
  stand(kit, 0.3, 0.17);
  for (let k = 0; k < 14; k++) {
    const turn = (k / 14) * Math.PI * 1.7 - Math.PI * 0.35;
    kit.shape(
      LAUREL,
      'ware',
      GOLD,
      [Math.cos(turn) * 0.24, 0.56 + Math.sin(turn) * 0.24, 0],
      [0.3, 0.24, 0.3],
      [0, 0, turn + 0.35]
    );
  }
};

const gem: Ware = (kit, i) => {
  kit.box('ware', GRANITE, [0, 0, 0], [0.34, 0.14, 0.3]);
  kit.box('ware', GOLD, [0, 0.14, 0], [0.28, 0.02, 0.24]);
  const ink = loud(i * 3 + 1);
  kit.shape(BULB, 'ware', ink, [0, 0.4, 0], [0.17, 0.23, 0.17], [0.25, i, 0.2]);
  kit.shape(BULB, 'ware', tinted(ink, 1.7), [0, 0.42, 0.03], [0.09, 0.2, 0.16], [0.25, i + 0.5, 0.2]);
  for (const side of [-1, 1]) kit.shape(BULB, 'ware', loud(i + 2), [side * 0.12, 0.2, 0.09], [0.035, 0.05, 0.035]);
};

const mutt: Ware = (kit, i) => {
  const fur = loud(i * 2 + 2);
  const puff = (x: number, y: number, z: number, r: number) => kit.bud('ware', fur, [x, y, z], r, x * 9 + y);
  puff(-0.13, 0.36, 0, 0.14);
  puff(0.04, 0.38, 0, 0.15);
  puff(0.2, 0.64, 0, 0.14);
  puff(0.18, 0.78, 0, 0.09);
  puff(-0.33, 0.58, 0, 0.08);
  kit.rod('ware', SKIN[3], [-0.2, 0.42, 0], [-0.32, 0.55, 0], 0.018);
  kit.ball('ware', SKIN[3], [0.33, 0.6, 0], [0.09, 0.05, 0.05]);
  kit.ball('ware', 0x101114, [0.42, 0.61, 0], [0.022, 0.02, 0.02]);
  for (const side of [-1, 1]) {
    kit.ball('ware', 0x101114, [0.28, 0.68, side * 0.09], [0.018, 0.02, 0.012]);
    for (const x of [-0.14, 0.1]) {
      kit.rod('ware', SKIN[3], [x, 0, side * 0.07], [x, 0.3, side * 0.07], 0.022);
      puff(x, 0.09, side * 0.07, 0.055);
    }
  }
  kit.shape(RING, 'ware', GOLD, [0.13, 0.52, 0], [0.09, 0.09, 0.2], [Math.PI / 2, 0.5, 0]);
};

const stew: Ware = (kit, i) => {
  if (i % 2) {
    kit.ball('ware', 0xb08a58, [0, 0.16, 0], [0.19, 0.2, 0.16]);
    kit.shape(CONE, 'ware', 0xb08a58, [0, 0.3, 0], [0.09, -0.14, 0.09]);
    for (const [x, z] of [
      [-0.2, 0.16],
      [0.14, 0.2],
      [0.26, 0.08],
    ])
      kit.bud('ware', 0x1c1b1e, [x, 0.05, z], 0.07, x * 20);
    return;
  }
  kit.shape(DOME, 'ware', 0x2f2c30, [0, 0.3, 0], [0.27, 0.26, 0.27], [Math.PI, 0, 0]);
  kit.shape(DRUM, 'ware', 0x3d393e, [0, 0.29, 0], [0.29, 0.05, 0.29]);
  kit.shape(DISC, 'ware', 0xc06a2c, [0, 0.31, 0], [0.27, 0.27, 1], [-Math.PI / 2, 0, 0]);
  for (let k = 0; k < 5; k++)
    kit.bud('ware', k % 2 ? 0xe0913c : 0x7f8f3e, [Math.cos(k * 1.9) * 0.15, 0.32, Math.sin(k * 1.9) * 0.15], 0.05, k);
  kit.rod('ware', 0x8a5c38, [0.05, 0.3, 0.02], [0.22, 0.72, -0.05], 0.016);
};

const rose: Ware = (kit, i) => {
  kit.shape(CONE, 'ware', i % 2 ? GRANITE : GOLD, [0, 0.36, 0], [0.13, -0.36, 0.13]);
  kit.bud('ware', 0x43603a, [0, 0.46, 0], 0.18, i);
  for (let k = 0; k < 12; k++) {
    const [turn, up] = [k * 2.4, k / 12];
    const r = 0.19 * Math.sqrt(1 - up * up * 0.8);
    kit.bud('ware', k % 4 ? 0xfffdf4 : 0xe9dfc8, [Math.cos(turn) * r, 0.42 + up * 0.26, Math.sin(turn) * r], 0.066, k);
  }
};

const coins: Ware = (kit, i) => {
  for (const [x, z, high] of [
    [-0.13, 0, 4 + (i % 3) * 2],
    [0.1, 0.06, 8 - (i % 3) * 2],
    [0.02, -0.14, 11],
  ])
    for (let k = 0; k < high; k++)
      kit.shape(DRUM, 'ware', k % 3 ? GOLD : tinted(GOLD, 0.7), [x, k * 0.045, z], [0.11, 0.042, 0.11]);
};

const heel: Ware = (kit, i) => {
  const hide = loud(i * 2 + 3);
  const lift = 0.16 + (i % 3) * 0.1;
  for (const side of [-1, 1])
    kit.at(side * 0.13, 0, 0, side * 0.2 + 0.7, () => {
      kit.box('ware', GRANITE, [0, 0, 0.12], [0.11, lift, 0.17]);
      kit.shape(BULB, 'ware', hide, [0, lift + 0.03, 0.13], [0.065, 0.06, 0.14]);
      kit.slab('ware', hide, [0, lift + 0.16, -0.03], [0.09, 0.035, 0.32], [0.75, 0, 0]);
      kit.shape(CONE, 'ware', GOLD, [0, lift + 0.27, -0.13], [0.045, -lift - 0.27, 0.045]);
      kit.shape(DRUM, 'ware', hide, [0, lift + 0.26, -0.12], [0.06, 0.22, 0.06]);
      kit.shape(BULB, 'ware', GOLD, [0, lift + 0.42, -0.05], [0.04, 0.04, 0.03]);
    });
};

export const GOODS: Record<Trade, Ware> = {
  wigs: wig,
  lashes,
  capes: cape,
  cakes: cake,
  gifts: gift,
  souvenirs: souvenir,
  gems: gem,
  mutts: mutt,
  stew,
  roses: rose,
  odds: coins,
  heels: heel,
};
