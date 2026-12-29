import type * as THREE from 'three';
import { hangBanners } from '../stagecraft/natural-history-museum-banners';
import type { Ctx } from '../street-atlas';
import type { Restyle } from '../world-set';
import { emblem } from './emblem';
import { linedNotice } from './notting-hill-notice';
import { brazier } from './pieces';
import { type Course, redCarpet } from './red-carpet';
import { flames } from './sky';
import { type Arms, victorStatue } from './victors';

const FLOOR = 0.074;
const CHAMPION = { z: -21.6, size: 2.6 };
const COURSE: Course = [
  [-10.7, FLOOR],
  [CHAMPION.z + 2.2, FLOOR],
];
const AISLE = 8.4;
const ROWS = [-12, -19.1, -25.2];
const ARMS: readonly Arms[] = ['spear', 'trident', 'bow'];

function banner(ctx: Ctx) {
  const [w, h] = [512, 1152];
  const silk = ctx.createLinearGradient(0, 0, 0, h);
  silk.addColorStop(0, '#b02a24');
  silk.addColorStop(1, '#6e1414');
  ctx.fillStyle = silk;
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#e7c15a';
  ctx.lineWidth = 8;
  ctx.strokeRect(18, 16, w - 36, h - 32);
  ctx.lineWidth = 3;
  ctx.strokeRect(34, 32, w - 68, h - 64);
  emblem(ctx, w / 2, 330, 170);
  ctx.fillStyle = '#f4dc9a';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '700 92px Georgia, serif';
  ctx.fillText('HALL OF', w / 2, 650, 400);
  ctx.fillText('VICTORS', w / 2, 760, 400);
  ctx.fillRect(96, 840, w - 192, 5);
  ctx.font = '700 40px Georgia, serif';
  ctx.fillText('ONE CROWN', w / 2, 920, 400);
  ctx.fillText('EVERY YEAR', w / 2, 980, 400);
}

export const naturalHistoryMuseum: Restyle = {
  atlas: [1024, 256],
  without: ['blue-whale', 'projected-shoal', 'gallery-banner', 'whale-label', 'whale-light'],
  add: (stage) => {
    const { kit, atlas, group, onTick } = stage;
    hangBanners(stage, banner, 0.22);

    redCarpet(stage, COURSE, 1.5);
    victorStatue(kit, [0, FLOOR, CHAMPION.z], CHAMPION.size, 0, { arms: 'bow' });
    for (const [i, z] of ROWS.entries())
      for (const side of [-1, 1])
        victorStatue(kit, [side * AISLE, FLOOR, z], 1.3, -side * 0.55, {
          arms: ARMS[(i + (side > 0 ? 1 : 0)) % ARMS.length],
          leftHanded: side < 0,
        });

    const fires: THREE.Vector3[] = [];
    for (const side of [-1, 1]) {
      fires.push(brazier(kit, [side * 3.5, FLOOR, CHAMPION.z + 1.3], 1.35));
      fires.push(brazier(kit, [side * 6.3, FLOOR, -26.3], 1.2));
      fires.push(brazier(kit, [side * 5.4, FLOOR, -11.3]));
    }
    onTick(flames(group, fires, 1.15));

    const plinth = atlas.cell(
      'plinth',
      750,
      238,
      linedNotice('HALL OF VICTORS', ['THE CAPITOL REMEMBERS ITS CHAMPIONS'])
    );
    kit.pane(plinth, 0, 0.42, -9.36, 2.35, 0.746);
    kit.light({ colour: 0xffb060, intensity: 1.4, reach: 14, size: 1.2, key: true }, [0, 6.5, CHAMPION.z + 3.5]);
    for (const side of [-1, 1])
      kit.light({ colour: 0xff9a4a, intensity: 0.9, reach: 9, size: 1 }, [side * 3.5, 2.4, CHAMPION.z + 1.6]);
  },
};
