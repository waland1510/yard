import { DISC } from './front-shapes';
import { POSTERS, SIGNS } from './oxford-bills';
import { STONE } from './oxford-shops';
import { chandelier } from './shop-window';
import { lit, type StreetKit, tinted } from './street-kit';

export interface Stagecraft {
  kit: StreetKit;
  goods: StreetKit;
  bills: StreetKit;
}

const HALF = 3.1;
const DEEP = 5.2;
const TOP = 3.3;
const HEAD = 2.62;
const FOOT = 0.075;
const BRASS = 0x6f5024;
const GILT = 0xb98a3e;
const DAMASK = 0x7c2f2a;
const WOOD = 0x4a2a1c;
const BULBS = lit(0xffb55c, 3.6);

function entrance({ kit, goods, bills }: Stagecraft) {
  kit.box('trim', 0x33242c, [0, 3.115, 0.6], [HALF * 2 + 0.4, 0.15, 1.3]);
  for (const z of [0.3, 0.72])
    for (let i = 0; i < 13; i++) kit.ball('glow', BULBS, [(i - 6) * 0.45, 3.09, z], [0.05, 0.04, 0.05]);
  kit.box('ware', 0x5a2a30, [0, HEAD, -0.1], [HALF * 2, 0.5, 0.3]);
  for (const y of [HEAD - 0.01, 3.05]) kit.box('ware', GILT, [0, y, 0.06], [HALF * 2, 0.045, 0.07]);
  bills.pane(SIGNS.tonight, 0, HEAD + 0.075, 0.06, 2.12, 0.34);
  for (const side of [-1, 1]) {
    kit.box('wall', STONE, [side * (HALF + 0.26), 0, 0.5], [0.52, TOP, 1.6]);
    kit.box('ware', GILT, [side * (HALF - 0.02), 0.72, 0.52], [0.06, 1.66, 1.14]);
    bills.at(side * (HALF - 0.056), 0.79, 0.52, (-side * Math.PI) / 2, () =>
      bills.pane(POSTERS[side < 0 ? 0 : 3], 0, 0, 0, 1.02, 1.52)
    );
  }
  const leaf = (HALF * 2) / 6;
  for (let i = 0; i < 6; i++) {
    const x = (i - 2.5) * leaf;
    for (const edge of [-1, 1])
      kit.box('ware', BRASS, [x + edge * (leaf / 2 - 0.0275), FOOT, 0], [0.055, HEAD - FOOT, 0.09]);
    for (const [y, h] of [
      [FOOT, 0.2],
      [2.16, 0.05],
      [HEAD - 0.08, 0.08],
    ])
      kit.box('ware', BRASS, [x, y, 0], [leaf - 0.11, h, 0.085]);
    kit.rod('ware', 0xe8c987, [x - leaf * 0.4, 1.06, 0.1], [x + leaf * 0.4, 1.06, 0.1], 0.022);
    for (const edge of [-0.4, 0.4]) kit.box('ware', 0xe8c987, [x + edge * leaf, 1.035, 0.06], [0.03, 0.05, 0.1]);
  }
  kit.box('ware', 0x6b625a, [0, 0.02, 0.56], [HALF * 2, 0.046, 1.12]);
  kit.box('ware', 0x74161f, [0, 0.02, 1.16], [2.3, 0.06, 2.2]);
  for (const side of [-1, 1]) kit.box('ware', GILT, [side * 1.08, 0.02, 1.16], [0.05, 0.063, 2.2]);
  goods.sheet('pane', 0xffffff, [-HALF, FOOT, 0.01], [HALF * 2, 0, 0], [0, HEAD - FOOT, 0]);
}

function shell(goods: StreetKit) {
  const high = TOP - FOOT;
  const [low, bright] = [tinted(DAMASK, 0.7), tinted(DAMASK, 1)];
  goods.sheet('solid', low, [-HALF, FOOT, -DEEP], [HALF * 2, 0, 0], [0, high, 0], bright);
  goods.sheet('solid', tinted(DAMASK, 0.55), [-HALF, FOOT, -0.1], [0, 0, 0.1 - DEEP], [0, high, 0], bright);
  goods.sheet('solid', tinted(DAMASK, 0.55), [HALF, FOOT, -DEEP], [0, 0, DEEP - 0.1], [0, high, 0], bright);
  goods.floor('solid', 0x8d6a55, HALF, -DEEP, -HALF, 0.05, TOP);
  const size = (HALF * 2) / 10;
  for (let i = 0; i < 10; i++)
    for (let k = 0; k < 8; k++) {
      const [x, z] = [(i - 5) * size, -DEEP + k * 0.65];
      goods.floor('solid', (i + k) % 2 ? 0x8f8069 : 0x4d3a33, x, z, x + size, z + 0.65, FOOT);
    }
  goods.floor('solid', GILT, -1.16, -2.6, 1.16, -0.1, FOOT + 0.006);
  goods.floor('solid', 0x74161f, -1.08, -2.54, 1.08, -0.1, FOOT + 0.012);
  for (let i = 0; i < 15; i++) {
    const x = (i - 7) * 0.41;
    goods.sheet('solid', 0x8a3a33, [x - 0.07, 1, -DEEP + 0.008], [0.14, 0, 0], [0, 2.1, 0], 0x9c463c);
  }
  for (const side of [-1, 1])
    for (let i = 0; i < 12; i++) {
      const z = -0.35 - i * 0.41;
      goods.sheet(
        'solid',
        0x8a3a33,
        [side * (HALF - 0.008), 1, z + side * 0.07],
        [0, 0, -side * 0.14],
        [0, 2.1, 0],
        0x9c463c
      );
    }
  goods.box('solid', WOOD, [0, FOOT, -DEEP + 0.03], [HALF * 2, 0.86, 0.06], 0x6b4028);
  goods.box('solid', GILT, [0, FOOT + 0.86, -DEEP + 0.05], [HALF * 2, 0.05, 0.1]);
  goods.box('solid', GILT, [0, TOP - 0.22, -DEEP + 0.06], [HALF * 2, 0.2, 0.12]);
  goods.box('glow', lit(0xffc98a, 1.5), [0, TOP - 0.26, -DEEP + 0.12], [HALF * 2 - 0.2, 0.02, 0.03]);
  for (const side of [-1, 1]) {
    goods.box('solid', WOOD, [side * (HALF - 0.03), FOOT, -DEEP / 2 - 0.05], [0.06, 0.86, DEEP - 0.1], 0x6b4028);
    goods.box('solid', GILT, [side * (HALF - 0.05), FOOT + 0.86, -DEEP / 2 - 0.05], [0.1, 0.05, DEEP - 0.1]);
    goods.box('solid', GILT, [side * (HALF - 0.06), TOP - 0.22, -DEEP / 2 - 0.05], [0.12, 0.2, DEEP - 0.1]);
  }
}

function boxOffice(goods: StreetKit, bills: StreetKit) {
  const z = -3.3;
  goods.box('solid', WOOD, [0, FOOT, z], [1.9, 1.02, 0.7], 0x8a5f3a);
  for (const x of [-0.62, 0, 0.62]) {
    goods.box('solid', 0x8a5f3a, [x, FOOT + 0.16, z + 0.35], [0.54, 0.7, 0.03]);
    goods.box('solid', 0x6b4028, [x, FOOT + 0.22, z + 0.36], [0.44, 0.58, 0.03]);
  }
  goods.box('solid', GILT, [0, FOOT + 1.02, z], [2, 0.06, 0.8]);
  goods.sheet('solid', 0x2a1216, [-0.95, FOOT + 1.08, z - 0.3], [1.9, 0, 0], [0, 1.2, 0], 0x4a1c22);
  for (const x of [-0.98, 0.98]) goods.box('solid', GILT, [x, FOOT + 1.08, z], [0.07, 1.2, 0.5]);
  for (let i = -8; i <= 8; i++)
    if (Math.abs(i) > 2) goods.box('solid', 0xc79a4a, [i * 0.112, FOOT + 1.08, z + 0.3], [0.018, 1.2, 0.018]);
  goods.box('solid', 0xc79a4a, [0, FOOT + 1.72, z + 0.3], [1.9, 0.03, 0.02]);
  goods.box('solid', 0x2b3038, [0.42, FOOT + 1.08, z - 0.02], [0.3, 0.26, 0.24], 0x4a525c);
  goods.ball('glow', lit(0xffe0a8, 2.4), [-0.45, FOOT + 1.42, z], [0.1, 0.07, 0.1]);
  goods.rod('solid', GILT, [-0.45, FOOT + 1.08, z], [-0.45, FOOT + 1.38, z], 0.018);
  goods.box('solid', 0x6a2430, [0, FOOT + 2.28, z], [2.14, 0.36, 0.84]);
  goods.box('solid', GILT, [0, FOOT + 2.64, z], [2.24, 0.05, 0.94]);
  bills.pane(SIGNS.office, 0, FOOT + 2.31, z + 0.428, 1.58, 0.3);
}

function furnishings(goods: StreetKit, bills: StreetKit) {
  const back = -DEEP + 0.07;
  for (const side of [-1, 1]) {
    const x = side * 2.38;
    goods.box('solid', GILT, [x, FOOT, back], [1.24, 2.3, 0.08]);
    for (const leaf of [-1, 1]) {
      goods.box('solid', 0x4a1319, [x + leaf * 0.275, FOOT, back + 0.03], [0.54, 2.2, 0.08], 0x6d1f26);
      goods.shape(DISC, 'solid', GILT, [x + leaf * 0.275, 1.62, back + 0.072], [0.15, 0.15, 1]);
      goods.shape(DISC, 'glow', lit(0xffc27a, 1.3), [x + leaf * 0.275, 1.62, back + 0.076], [0.12, 0.12, 1]);
      goods.box('solid', 0xc79a4a, [x + leaf * 0.06, 0.95, back + 0.08], [0.04, 0.42, 0.04]);
    }
    const poster = (at: readonly [number, number, number], yaw: number, which: number) => {
      goods.at(...at, yaw, () => goods.box('solid', GILT, [0, 0, 0.02], [0.82, 1.2, 0.04]));
      bills.at(...at, yaw, () => bills.pane(POSTERS[which], 0, 0.05, 0.045, 0.74, 1.1));
    };
    poster([side * 1.34, 1.12, -DEEP + 0.01], 0, side < 0 ? 1 : 2);
    for (const [i, z] of [-1.5, -3.4].entries())
      poster([side * (HALF - 0.01), 1.12, z], (-side * Math.PI) / 2, (i * 2 + (side < 0 ? 2 : 1)) % 4);
    for (const z of [-0.7, -1.6, -2.5]) {
      goods.rod('solid', 0xc79a4a, [side * 1.3, FOOT, z], [side * 1.3, FOOT + 0.92, z], 0.025);
      goods.ball('solid', 0xc79a4a, [side * 1.3, FOOT + 0.95, z], [0.05, 0.05, 0.05]);
      goods.box('solid', 0xc79a4a, [side * 1.3, FOOT, z], [0.26, 0.04, 0.26]);
      if (z < -2) continue;
      const [near, sag, far] = [z, z - 0.45, z - 0.9];
      goods.rod('solid', 0x9a1c28, [side * 1.3, FOOT + 0.86, near], [side * 1.3, FOOT + 0.64, sag], 0.026);
      goods.rod('solid', 0x9a1c28, [side * 1.3, FOOT + 0.64, sag], [side * 1.3, FOOT + 0.86, far], 0.026);
    }
  }
  for (const x of [-1.7, 0, 1.7]) chandelier(goods, [x, 2.56, -1.9], { top: TOP, reach: 0.27, arms: 8 });
}

export function lobby({ kit, goods, bills }: Stagecraft) {
  entrance({ kit, goods, bills });
  shell(goods);
  boxOffice(goods, bills);
  furnishings(goods, bills);
}
