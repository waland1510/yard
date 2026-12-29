import type * as THREE from 'three';
import { paintTexture } from '../canvas-textures';
import { CONE, RING } from '../front-shapes';
import { gildedSign } from '../piazza-art';
import { fascia } from '../signboards';
import { sendHome } from '../stagecraft/camden-market-tools';
import { beforeTheBoughs, hangBoards } from '../stagecraft/notting-hill-boards';
import type { Ctx } from '../street-atlas';
import { lit, type Point, type StreetKit } from '../street-kit';
import type { Restyle, Stage } from '../world-set';
import { emblem } from './emblem';
import { type Gown, gown } from './gowns';
import { linedNotice, noticeStand } from './notting-hill-notice';
import { banner, CRIMSON, capitolArt, GILT, MARBLE, noticePicture, SOOT } from './pieces';
import { flames, hovercraft } from './sky';

const NAMES = { books: 'GILT EDGE BOOKS', records: 'THE GOLDEN GROOVE', bakery: 'CRUMB & CEREMONY' } as const;
const INK = '#f4dc9a';
const BOARD = { y: 4.75, z: -8.9, wide: 5.6, high: 0.8 };
const PODIUM: Point = [0, 0.079, -10.4];
const STEP = 0.24;
const GOWNS: readonly (readonly [x: number, lift: number, z: number, yaw: number, look: Gown])[] = [
  [0, 0.42, -10.9, 0, { cloth: 0x2b2632, wig: 'tower', hair: 0xe0552a, glance: 0.2 }],
  [-1.2, 0, -9.7, 0.3, { cloth: CRIMSON, wig: 'cloud', hair: 0xf4efe6, glance: 0.3 }],
  [1.2, 0, -9.7, -0.3, { cloth: 0xf4efe6, wig: 'horn', hair: 0xb48be4, glance: -0.3 }],
];
const HOOKS = [-17.46, -7.66, 0, 7.66, 17.46];
const WALL = -19.25;
const STALLS: readonly Point[] = [
  [-11.9, 2.12, -12.35],
  [-5.205, 2.12, -11.9],
  [5.205, 2.12, -11.9],
  [11.9, 2.12, -12.35],
];

function plate(ctx: Ctx, w: number, h: number) {
  ctx.fillStyle = '#f1ede4';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#7d1a1a';
  ctx.lineWidth = h * 0.03;
  ctx.strokeRect(h * 0.05, h * 0.05, w - h * 0.1, h * 0.9);
  ctx.fillStyle = '#7d1a1a';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `700 ${h * 0.4}px Georgia, serif`;
  ctx.fillText('STYLISTS’ ROW', w / 2, h * 0.4, w * 0.74);
  ctx.font = `700 ${h * 0.15}px Georgia, serif`;
  ctx.fillText('FITTINGS FOR TRIBUTES BY APPOINTMENT', w / 2, h * 0.76, w * 0.74);
  for (const x of [w * 0.07, w * 0.93]) emblem(ctx, x, h * 0.5, h * 0.2, '#7d1a1a');
}

const hangCapitolBoards = (stage: Stage) =>
  hangBoards(stage, {
    books: fascia({ text: NAMES.books, ground: '#1d1b1c', ink: INK }),
    records: fascia({ text: NAMES.records, ground: '#7d1a1a', ink: INK }),
    bakery: fascia({ text: NAMES.bakery, ground: '#ece6d8', ink: '#7d1a1a' }),
    street: { tall: 256, paint: plate },
    title: (name) => gildedSign(NAMES[name]),
    plate: () => paintTexture(1280, 256, (ctx) => plate(ctx, 1280, 256)),
  });

function hangingSign({ kit, atlas }: Stage) {
  const { y, z, wide, high } = beforeTheBoughs(BOARD);
  kit.box('solid', SOOT, [0, y - 0.05, z - 0.05], [wide + 0.12, high + 0.1, 0.08]);
  kit.pane(atlas.cell('stylists-row', 800, 114, noticePicture('STYLISTS’ ROW', { size: 0.62 })), 0, y, z, wide, high);
  for (const side of [-1, 1]) {
    kit.rod('solid', GILT, [side * wide * 0.44, y + high + 0.03, z - 0.04], [side * 6.1, 7.1, -9.6], 0.022);
    kit.rod('solid', GILT, [side * wide * 0.5, y + 0.1, z - 0.04], [side * 5.9, 5.4, -9.6], 0.016);
  }
}

function eveningLight(kit: StreetKit) {
  for (const [x, y, z] of STALLS) {
    kit.rod('solid', SOOT, [x, y + 0.14, z], [x, y + 0.5, z], 0.008);
    kit.shape(CONE, 'solid', GILT, [x, y + 0.1, z], [0.1, 0.08, 0.1]);
    kit.ball('glow', lit(0xffc477, 1.5), [x, y, z], [0.09, 0.12, 0.09]);
    kit.post('solid', GILT, [x, y - 0.14, z], 0.05, 0.03);
    kit.light({ colour: 0xffb868, intensity: 0.42, reach: 8, size: 0.4 }, [x, y + 0.2, z + 1.5]);
  }
  for (const x of [-15.5, 0, 15.5])
    kit.light({ colour: 0xffc27a, intensity: 0.7, reach: 8, size: 1.2 }, [x, 2.3, WALL + 1.6]);
  kit.light({ colour: 0xff9448, intensity: 1, reach: 11, size: 1, key: true }, [PODIUM[0], 1.5, PODIUM[2] + 1.6]);
}

function* showpiece({ kit }: Stage, hems: THREE.Vector3[]) {
  const [x, y, z] = PODIUM;
  kit.post('solid', MARBLE, [x, y, z], 1.95, STEP);
  kit.shape(RING, 'solid', GILT, [x, y + STEP, z], [1.95, 1.95, 1.2], [Math.PI / 2, 0, 0]);
  for (const [gx, lift, gz, yaw, look] of GOWNS) {
    const foot = y + STEP + lift;
    if (lift > 0) kit.post('solid', MARBLE, [gx, y + STEP, gz], 0.5, lift);
    hems.push(...gown(kit, [gx, foot, gz], look, yaw));
    yield;
  }
}

export const nottingHill: Restyle = {
  atlas: [1024, 512],
  *add(stage) {
    const { kit, atlas, group, london, onTick } = stage;
    sendHome(london, (part) => part.name === 'market-cycle');
    const notice = atlas.cell(
      'parade-notice',
      380,
      210,
      linedNotice('TRIBUTE PARADE', ['TONIGHT AT DUSK', 'GOWNS MAY CATCH FIRE'])
    );
    const { banner: cloth } = capitolArt(atlas);
    hangCapitolBoards(stage);
    hangingSign(stage);
    for (const x of HOOKS) banner(kit, cloth, [x, 6.62, WALL], [1.5, 3.3], 0.42);

    const hems: THREE.Vector3[] = [];
    yield* showpiece(stage, hems);
    eveningLight(kit);
    noticeStand(kit, notice, [-3.05, 0.079, -8.9], [1.5, 0.83], 0.3);

    onTick(flames(group, hems, 0.4));
    onTick(hovercraft(group, [{ centre: [0, 22, -18], radius: 30, speed: 7, from: 11.2 }]));
  },
};
