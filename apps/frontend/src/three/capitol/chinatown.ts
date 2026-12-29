import { sendHome } from '../stagecraft/camden-market-tools';
import type { Restyle } from '../world-set';
import { landedGift } from './arena-gear';
import { SPONSOR_SIGNS } from './chinatown-signs';
import { linedNotice, noticeStand } from './notting-hill-notice';
import { capitolArt, mastScreen, scoresPicture, standard } from './pieces';
import { type Drop, hovercraft, sponsorGifts } from './sky';

const PAVEMENT = 0.075;
const ODDS: readonly (readonly [string, number])[] = [
  ['DISTRICT 2', 3],
  ['DISTRICT 1', 4],
  ['DISTRICT 4', 7],
  ['DISTRICT 11', 12],
  ['DISTRICT 12', 24],
];
const DROPS: readonly Drop[] = [
  { x: -11, z: -7.4, top: 17 },
  { x: -4.6, z: -7.2, top: 21 },
  { x: 3.8, z: -7.5, top: 15 },
  { x: 10.6, z: -7.3, top: 19 },
  { x: 15.5, z: -7.6, top: 23 },
  { x: -3.4, z: -23, top: 20 },
  { x: 2.6, z: -27, top: 25 },
  { x: -1.2, z: -32, top: 18 },
  { x: 3.9, z: -37, top: 27 },
  { x: -4.2, z: -42, top: 22 },
];
const LANDED: readonly (readonly [x: number, z: number, turn: number])[] = [
  [-12.4, -7.9, 0.4],
  [-5.9, -6.5, 2.2],
  [6.2, -6.4, 4],
  [12.8, -8.1, 1.2],
  [15.6, -6.7, 5],
  [-16.2, -7.2, 3.1],
];
const FESTIVAL = ['lion-shoes', 'festival-paper'];

export const chinatown: Restyle = {
  signs: SPONSOR_SIGNS,
  atlas: [1024, 512],
  *add({ kit, atlas, group, london, fine, onTick }) {
    if (!fine) {
      sendHome(london, (part) => part.getObjectByName('festival-lion') !== undefined);
      for (const name of FESTIVAL) london.getObjectByName(name)?.removeFromParent();
    }
    const appeal = atlas.cell(
      'sponsor-appeal',
      520,
      326,
      linedNotice('SPONSOR A TRIBUTE', [
        'BREAD · BROTH · BURN SALVE',
        'DELIVERED BY SILVER PARACHUTE',
        'ALL PANEM WILL SEE YOUR GIFT',
      ])
    );
    const odds = atlas.cell('sponsor-odds', 360, 234, scoresPicture(ODDS, 'TONIGHT’S ODDS  ·  TO ONE'));
    const { banner } = capitolArt(atlas);

    noticeStand(kit, appeal, [-8.5, PAVEMENT, -7.4], [2.4, 1.5], 0.62, 0.95);
    mastScreen(kit, odds, [8.7, PAVEMENT, -7.4], [2.3, 1.5], 1.05, -0.62);
    for (const side of [-1, 1]) standard(kit, banner, [side * 14.4, PAVEMENT, -6.9], 5.2, side > 0 ? Math.PI : 0);
    for (const [x, z, turn] of LANDED) landedGift(kit, [x, PAVEMENT, z], turn);

    onTick(sponsorGifts(group, DROPS));
    onTick(hovercraft(group, [{ centre: [0, 26, -20], radius: 26, speed: 6, from: 4.2 }]));
  },
};
