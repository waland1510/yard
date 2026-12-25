import { DISC, DRUM } from '../front-shapes';
import { nameBoard } from '../name-board';
import { parachutes, songbirds } from '../panem-air';
import { flames, GOLD, torch } from '../panem-fire';
import { capitolBanner, hangBanner, peacekeeper, publicScreen, rebelBadge, roseUrn, seal } from '../panem-regalia';
import { HALL, TRACK, WALL } from '../stagecraft/kings-cross-engine';
import type { Painter } from '../street-atlas';
import { type StreetKit, tinted } from '../street-kit';
import { clockDial } from '../wall-clock';
import type { Restyle } from '../world-set';
import { tributeTrain } from './kings-cross-train';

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

const placard =
  (text: string, field: string, ink: string): Painter =>
  (ctx, _glow, w, h) => {
    ctx.fillStyle = field;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = ink;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `800 ${h * 0.34}px "Trebuchet MS", sans-serif`;
    const lines = text.split('|');
    lines.forEach((line, i) => {
      ctx.fillText(line, w / 2, h * (0.5 + (i - (lines.length - 1) / 2) * 0.38), w * 0.88);
    });
  };

const PLACARDS = [
  ['CATCH HIM,|KATNISS', '#f6c7d8', '#6a1f4a', -10.4, -18.2, 0.5],
  ['SIGN MY|WIG', '#ffe08a', '#3a2650', -5.2, -16.6, 0.2],
  ['12 IS THE|NEW 1', '#1c1b1e', '#ff9a3c', 6.4, -16.8, -0.25],
  ['PEETA, BAKE|ME A CAKE', '#fff6e6', '#b23a2c', 10.3, -18.3, -0.5],
] as const;

function carpet(kit: StreetKit) {
  const [near, far] = [-12.6, -26.9];
  kit.floor('trim', GOLD, -1.42, far, 1.42, near, 0.072);
  kit.floor('trim', tinted(0xb3261f, 1.05), -1.3, far, 1.3, near + 0.12, 0.08);
  for (const side of [-1, 1])
    for (let i = 0; i < 6; i++) {
      const z = -13.4 - i * 2.3;
      kit.post('trim', GOLD, [side * 1.75, 0.06, z], 0.035, 0.95);
      kit.shape(DRUM, 'trim', GOLD, [side * 1.75, 0.06, z], [0.15, 0.04, 0.15]);
      kit.bud('trim', GOLD, [side * 1.75, 1.05, z], 0.07, 0);
      if (i === 5) continue;
      const sag = [side * 1.75, 0.72, z - 1.15] as const;
      kit.rod('trim', 0x8c1f2b, [side * 1.75, 0.95, z], sag, 0.03);
      kit.rod('trim', 0x8c1f2b, sag, [side * 1.75, 0.95, z - 2.3], 0.03);
    }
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
  add: ({ kit, atlas, group, fine, onTick }) => {
    onTick(tributeTrain(group, fine));
    tunnel(kit);
    carpet(kit);

    const red = atlas.cell('banner', 200, 460, capitolBanner());
    const black = atlas.cell('banner-dark', 200, 460, capitolBanner('#17181d', '#f0c667'));
    for (const [x, cloth] of [
      [-15.7, red],
      [-2.35, black],
      [2.35, black],
      [15.7, red],
    ] as const)
      hangBanner(kit, cloth, [x, 12.6, WALL + 1.35], 1.7, 4);
    publicScreen(kit, atlas.cell('welcome', 512, 288, welcome), [8.2, 5.6, WALL + 1.1], 6.4, 3.6);

    PLACARDS.forEach(([text, field, ink, x, z, yaw], i) => {
      const rect = atlas.cell(`placard-${i}`, 240, 150, placard(text, field, ink));
      kit.at(x, 0, z, yaw, () => {
        kit.rod('trim', 0x8a6a44, [0, 0.9, -0.03], [0, 2.4, -0.03], 0.025);
        kit.pane(rect, 0, 2.05, 0, 1.15, 0.72);
      });
    });
    if (fine) {
      const chalk = atlas.cell('chalk', 128, 128, (ctx, _glow, w, h) => {
        ctx.clearRect(0, 0, w, h);
        rebelBadge(ctx, w / 2, h / 2, w * 0.44, '#f7f3ea');
      });
      kit.sheet('cutout', 0xffffff, [16.62, 1.1, WALL + 1.32], [0.8, 0, 0], [0, 0.8, 0], 0xffffff, chalk);
    }

    onTick(
      flames(
        group,
        [-1, 1].flatMap((side) => [
          torch(kit, [side * 3, 0.05, -25.6], 2.5, 1.1),
          torch(kit, [side * 15.7, 13.7, WALL + 0.6], 1.1, 1.5),
        ]),
        fine
      )
    );
    for (const side of [-1, 1]) {
      roseUrn(kit, [side * 2.7, 0.05, -23.4], 0.9);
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
