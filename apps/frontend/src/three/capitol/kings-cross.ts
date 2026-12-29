import { DISC } from '../front-shapes';
import { nameBoard } from '../name-board';
import { parachutes, songbirds } from '../panem-air';
import { flames, GOLD, torch } from '../panem-fire';
import { capitolBanner, hangBanner, MARBLE, peacekeeper, publicScreen, rebelBadge, seal } from '../panem-regalia';
import { roseUrn } from '../panem-roses';
import { HALL, TRACK, WALL } from '../stagecraft/kings-cross-engine';
import type { Painter } from '../street-atlas';
import type { StreetKit } from '../street-kit';
import { clockDial } from '../wall-clock';
import type { Restyle } from '../world-set';
import { fans } from './kings-cross-fans';
import { lobby } from './kings-cross-lobby';
import { tributeTrain } from './kings-cross-train';
import { type Course, redCarpet, velvetRope } from './red-carpet';

const dial: Painter = (ctx, glow, w, h) => {
  clockDial(ctx, glow, w, h);
  for (const layer of [ctx, glow]) {
    layer.fillStyle = '#8c1f1a';
    layer.textAlign = 'center';
    layer.textBaseline = 'middle';
    layer.font = `700 ${w * 0.1}px "Gill Sans", "Trebuchet MS", sans-serif`;
    layer.fillText('SMILE', w / 2, h * 0.3, w * 0.5);
  }
};

const ROWS = [
  ['12:00', 'District 12', 'ON TIME'],
  ['12:04', 'District 1', 'POSING'],
  ['12:10', 'President', 'DEPARTED'],
  ['NOW', 'Your wig', 'SLIPPING'],
] as const;

const departures: Painter = (ctx, glow, w, h) => {
  ctx.fillStyle = '#0d1113';
  ctx.fillRect(0, 0, w, h);
  for (const layer of [ctx, glow]) {
    layer.font = '700 25px "Gill Sans", "Trebuchet MS", sans-serif';
    layer.textBaseline = 'middle';
    ROWS.forEach((row, i) => {
      layer.fillStyle = i === 3 ? '#ff8a5a' : '#8df3e8';
      for (const [k, x] of [14, 120, w - 160].entries()) layer.fillText(row[k], x, 22 + i * 34);
    });
  }
};

const welcome: Painter = (ctx, glow, w, h) => {
  const dusk = ctx.createLinearGradient(0, 0, 0, h);
  dusk.addColorStop(0, '#123a40');
  dusk.addColorStop(1, '#d7682e');
  for (const [layer, strength] of [
    [ctx, 1],
    [glow, 0.62],
  ] as const) {
    layer.globalAlpha = strength;
    layer.fillStyle = dusk;
    layer.fillRect(0, 0, w, h);
    seal(layer, w * 0.5, h * 0.3, h * 0.22, '#ffd98a');
    layer.fillStyle = '#fff4dc';
    layer.textAlign = 'center';
    layer.textBaseline = 'middle';
    layer.font = `800 ${h * 0.15}px "Gill Sans", "Trebuchet MS", sans-serif`;
    layer.fillText('WELCOME, TRIBUTES', w / 2, h * 0.66, w * 0.9);
    layer.font = `600 ${h * 0.085}px "Gill Sans", "Trebuchet MS", sans-serif`;
    layer.fillText('Applause is mandatory', w / 2, h * 0.84, w * 0.9);
    layer.globalAlpha = 1;
  }
};

const END_PIER = 15.85;
const [NEAR, FAR] = [-12.6, -26.9];
const COURSE: Course = [
  [NEAR, 0.056],
  [FAR, 0.056],
];
/** The gaps must match `LANES` in ../kings-cross.ts, or people walk through the ropes. */
const ROPES: readonly (readonly number[])[] = [
  [-13.2, -15, -16.8],
  [-19.6, -20.9],
  [-22.5, -24.4],
];
const ROPED = 1.75;

function pylon(kit: StreetKit) {
  const ground = 0.055;
  const under = TRACK - 0.47 - ground;
  kit.at(HALL.x, ground, WALL + 5.4, 0, () => {
    kit.box('trim', 0x4a4d55, [0, 0, 0], [0.74, 0.14, 0.74]);
    kit.box('trim', MARBLE, [0, 0.14, 0], [0.52, 0.42, 0.52]);
    kit.box('trim', GOLD, [0, 0.56, 0], [0.58, 0.06, 0.58]);
    kit.box('trim', MARBLE, [0, 0.62, 0], [0.3, under - 1.06, 0.3]);
    for (const side of [-1, 1]) {
      kit.box('trim', GOLD, [side * 0.16, 0.62, 0], [0.04, under - 1.06, 0.12]);
      kit.slab('trim', GOLD, [side * 0.45, under - 0.72, 0], [1.02, 0.09, 0.14], [0, 0, side * 0.76]);
      kit.slab('trim', 0x8d939c, [side * 0.8, under + 0.05, -1.4], [0.2, 0.1, 8]);
    }
    kit.box('trim', GOLD, [0, under - 0.44, 0], [0.4, 0.08, 0.4]);
    kit.box('trim', MARBLE, [0, under - 0.36, 0], [2.02, 0.31, 0.34]);
    kit.box('trim', GOLD, [0, under - 0.05, 0], [2.1, 0.05, 0.4]);
  });
}

function tunnel(kit: StreetKit) {
  kit.shape(DISC, 'trim', 0x0c1012, [HALL.x, TRACK + 1.35, WALL - 0.35], [2.7, 2.7, 1]);
  const stones = kit.fine ? 22 : 12;
  for (let i = 0; i < stones; i++) {
    const turn = ((i + 0.5) / stones) * Math.PI;
    kit.slab(
      'trim',
      i % 2 ? 0xe9dfca : GOLD,
      [HALL.x + Math.cos(turn) * 2.85, TRACK + 1.35 + Math.sin(turn) * 2.85, WALL + 0.25],
      [0.46, (Math.PI * 2.85) / stones - 0.03, 0.5],
      [0, 0, turn]
    );
  }
  for (const side of [-1, 1]) kit.slab('trim', 0xb9bfc2, [HALL.x + side * 0.8, TRACK - 0.32, WALL + 4], [0.12, 0.1, 8]);
  pylon(kit);
}

export const kingsCross: Restyle = {
  hour: 'day',
  atlas: [1024, 1024],
  signs: {
    name: nameBoard({
      text: 'KING’S CROSS',
      field: '#14161b',
      ink: '#f0c667',
      edge: '#d2a03c',
      font: '700 {} "Gill Sans", "Trebuchet MS", sans-serif',
    }),
    dial,
    departures,
  },
  add: (stage) => {
    const { kit, atlas, group, fine, onTick } = stage;
    onTick(tributeTrain(group, fine));
    tunnel(kit);
    redCarpet(stage, COURSE, 1.42, 'trim');
    for (const side of [-1, 1])
      for (const run of ROPES)
        velvetRope(
          kit,
          'trim',
          run.map((z) => [side * ROPED, 0.055, z] as const)
        );

    const red = atlas.cell('banner', 200, 460, capitolBanner());
    const black = atlas.cell('banner-dark', 200, 460, capitolBanner('#17181d', '#f0c667'));
    for (const side of [-1, 1]) {
      hangBanner(kit, black, [side * 2.35, 12.6, WALL + 1.35], 1.7, 4, 1.16);
      hangBanner(kit, red, [side * END_PIER, 12.6, WALL + 0.86], 1.3, 3.05, 0.32);
    }
    publicScreen(kit, atlas.cell('welcome', 512, 288, welcome), [8.2, 5.6, WALL + 1.1], 6.4, 3.6);

    fans(kit, atlas);
    if (fine) lobby(kit, atlas);
    if (fine) {
      const chalk = atlas.cell('chalk', 128, 128, (ctx, _glow, w, h) => {
        ctx.clearRect(0, 0, w, h);
        rebelBadge(ctx, w / 2, h / 2, w * 0.44, '#9c2a1e');
      });
      kit.sheet('cutout', 0xffffff, [15.48, 1.05, WALL + 0.57], [0.8, 0, 0], [0, 0.8, 0], 0xffffff, chalk);
    }

    onTick(
      flames(
        group,
        [-1, 1].flatMap((side) => [
          torch(kit, [side * 3, 0.05, -25.6], 2.5, 1.1),
          torch(kit, [side * END_PIER, 13.9, WALL + 0.24], 1.1, 1.5),
        ]),
        fine
      )
    );
    for (const side of [-1, 1]) {
      roseUrn(kit, [side * 2.7, 0.05, -23.4], 0.8);
      peacekeeper(kit, [side * 2.6, 0.05, -20.6], side * -0.3, side > 0 ? { nod: 0.42, glance: 0.3 } : {});
    }
    onTick(
      parachutes(group, [
        { x: 4.6, z: -20, top: 19, bottom: 2.4, seconds: 17 },
        ...(fine
          ? [
              { x: -6, z: -24, top: 21, bottom: 5, seconds: 21, from: 0.55 },
              { x: 12, z: -23, top: 22, bottom: 3, seconds: 24, from: 0.3 },
            ]
          : []),
      ])
    );
    if (!fine) return;
    onTick(
      songbirds(group, [
        { centre: [2, 16, -24], radius: 9, speed: 5 },
        { centre: [2, 17, -24], radius: 9, speed: 5, from: 0.5 },
        { centre: [2, 15.4, -24], radius: 10, speed: 5, from: 0.95 },
      ])
    );
  },
};
