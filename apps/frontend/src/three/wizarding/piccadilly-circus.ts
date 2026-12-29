import { candles, owls } from '../enchantments';
import { RING } from '../front-shapes';
import type { UvRect } from '../mesh-batch';
import { nameBoard } from '../name-board';
import { livingPicture } from '../stagecraft/piccadilly-circus-living';
import { FACETS, hung, relit } from '../stagecraft/piccadilly-circus-plan';
import { reglazed } from '../stagecraft/piccadilly-circus-window';
import type { Painter } from '../street-atlas';
import { lit, type StreetKit } from '../street-kit';
import type { Restyle } from '../world-set';
import { GONE_OUT, OMEN, OMEN_SHEET, omenSheet } from './piccadilly-circus-omen';
import { phoenix } from './piccadilly-circus-phoenix';
import { PORTRAIT, PORTRAIT_SHEET, portraitSheet } from './piccadilly-circus-portrait';
import { catNaps, chase, quarrel } from './piccadilly-circus-scenes';

const GOLD = 0xc4933c;
const DEEP_GOLD = 0x7d5420;
const SHOPS = [
  'HUMBUG & HEX',
  'CURSED CURIOS',
  'THE TWITCHING TEACUP',
  'WANDS WHILE YOU WAIT',
  'OWL POST',
  'SECOND-HAND SPELLS',
  'POINTED HATS',
];

const board = (text: string, field: string, size = 0.6): Painter =>
  nameBoard({ text, field, ink: '#f3d58c', edge: '#a87b35', font: '700 {} Georgia, serif', size, glow: 0.6 });

const wanted: Painter = (ctx, _, w, h) => {
  ctx.fillStyle = '#e7d6ae';
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#33241c';
  ctx.textAlign = 'center';
  ctx.font = `900 ${w * 0.21}px Georgia, serif`;
  ctx.fillText('WANTED', w / 2, h * 0.17, w * 0.86);
  ctx.beginPath();
  ctx.arc(w / 2, h * 0.47, w * 0.15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(w * 0.22, h * 0.38, w * 0.56, h * 0.035);
  ctx.fillRect(w * 0.34, h * 0.25, w * 0.32, h * 0.14);
  ctx.fillRect(w * 0.26, h * 0.56, w * 0.48, h * 0.14);
  ctx.font = `700 ${w * 0.13}px Georgia, serif`;
  ctx.fillText('MR X', w / 2, h * 0.83, w * 0.86);
  ctx.fillText('Reward: soup', w / 2, h * 0.94, w * 0.86);
};

/** A carved and gilded frame round an opening that stands on `y`. */
function gilded(kit: StreetKit, x: number, y: number, w: number, h: number, rail: number) {
  for (const side of [-1, 1]) {
    const [rx, ry] = [x + side * (w / 2 + rail / 2), side < 0 ? y - rail / 2 : y + h + rail / 2];
    kit.slab('trim', GOLD, [x, ry, 0.64], [w + rail * 2, rail, 0.46]);
    kit.slab('trim', GOLD, [rx, y + h / 2, 0.64], [rail, h, 0.46]);
    for (const [inset, thick, colour] of [
      [0.02, 0.09, 0xe9c46c],
      [rail * 0.5, 0.13, DEEP_GOLD],
      [rail * 0.96, 0.12, 0xe2b757],
    ] as const) {
      const [l, r] = [x - w / 2 - inset, x + w / 2 + inset];
      const [low, high] = [y - inset, y + h + inset];
      kit.rod('trim', colour, [l, side < 0 ? low : high, 0.88], [r, side < 0 ? low : high, 0.88], thick);
      kit.rod('trim', colour, [side < 0 ? l : r, low, 0.88], [side < 0 ? l : r, high, 0.88], thick);
    }
    for (const up of [y - rail / 2, y + h + rail / 2]) {
      kit.shape(RING, 'trim', 0xe9c46c, [rx, up, 0.92], [rail * 0.62, rail * 0.62, 1]);
      kit.ball('trim', 0xf0cd7a, [rx, up, 0.92], [rail * 0.36, rail * 0.36, 0.2]);
    }
  }
  if (!kit.fine) return;
  for (let i = 1; i < Math.round(w / 0.62); i++) {
    const at = x - w / 2 + (i * w) / Math.round(w / 0.62);
    for (const up of [y - rail * 0.24, y + h + rail * 0.24])
      kit.ball('trim', 0xe9c46c, [at, up, 0.9], [0.2, 0.1, 0.09]);
  }
}

function shopSigns(kit: StreetKit, signs: readonly UvRect[], bill: UvRect) {
  const out = kit.fine ? 0.76 : 1;
  let bay = 0;
  for (const { side, x, z, yaw, middle } of FACETS) {
    const [count, clear] = side ? [2, 10.5] : [3, 16.8];
    kit.at(x, 0, z, yaw, () => {
      for (let i = 0; i < count; i++) {
        const at = middle + ((i + 0.5) / count - 0.5) * clear;
        kit.slab('trim', DEEP_GOLD, [at, 3.62, out], [4.1, 0.7, 0.05]);
        kit.pane(signs[bay++], at, 3.31, out + 0.04, 3.96, 0.62);
        if (i) kit.pane(bill, middle + (i / count - 0.5) * clear, 1.22, 0.09, 0.5, 0.72);
      }
    });
  }
}

export const piccadillyCircus: Restyle = {
  without: ['piccadilly-screen', 'screen-reflections', 'winged-archer', 'piccadilly-shop-names', 'piccadilly-bills'],
  atlas: [1024, 1024],
  *add({ kit, atlas, group, london, fine, onTick, keep }) {
    relit(london, [0xffb45e, 0xffa04a]);
    if (!fine)
      keep(
        reglazed(london, {
          back: ['#ffd488', '#b8662c'],
          frame: '#2c1a16',
          shelf: '#5a3018',
          goods: ['#4a1f2c', '#274a44', '#3a2c5c', '#7a4520', '#8c2f2a', '#20283c'],
        })
      );
    const scale = fine ? 1 : 0.5;
    const portrait = livingPicture(
      'talking-portrait',
      keep(portraitSheet(scale)),
      PORTRAIT_SHEET,
      PORTRAIT,
      'room',
      1.15
    );
    yield;
    const omen = keep(omenSheet(scale));
    const news = livingPicture('daily-omen', omen, OMEN_SHEET, OMEN, 'page');
    const empty = livingPicture('empty-portrait', omen, OMEN_SHEET, GONE_OUT, 'chair');
    hung(group, [empty, portrait, news]);
    onTick(quarrel(portrait.move));
    onTick(chase(news.move));
    onTick(catNaps(empty.move));

    const name = atlas.cell('name', 1000, 150, board('PICCADILLY CIRCUS', '#2a1016', 0.72));
    const [hers, his] = [
      atlas.cell('hers', 420, 56, board('LADY AGATHA PUFFIN · Always right', '#4a3212')),
      atlas.cell('his', 420, 56, board('LORD PUFFIN · Asleep since 1743', '#4a3212')),
    ];
    const fields = ['#4a1a2c', '#1d3a36', '#2c2650', '#4a2a16'];
    const signs = SHOPS.map((shop, i) => atlas.cell(shop, 320, 50, board(shop, fields[i % 4])));
    yield;
    shopSigns(kit, signs, atlas.cell('wanted', 150, 216, wanted));
    for (const { side, x, z, yaw, middle } of FACETS)
      kit.at(x, 0, z, yaw, () => {
        if (side) {
          gilded(kit, middle, 4.88, 9.68, 11, 0.34);
          return;
        }
        gilded(kit, 0, 5.25, 14.9, 10.2, 0.75);
        kit.slab('trim', 0x3a2016, [0, 16.1, 0.98], [13.5, 2.02, 0.2]);
        kit.pane(name, 0, 15.17, 1.1, 13, 1.86);
        for (const end of [-1, 1]) {
          kit.shape(RING, 'trim', GOLD, [end * 6.95, 16.1, 1], [0.7, 0.7, 1.6]);
          kit.ball('trim', 0xe9c46c, [end * 6.95, 16.1, 1], [0.34, 0.34, 0.24]);
        }
        for (const [plate, at] of [
          [hers, -5.05],
          [his, 5.05],
        ] as const)
          kit.pane(plate, at, 4.56, 1.03, 4.5, 0.6);
      });
    onTick(phoenix(group, [0, 4.3, -15.3], fine));
    candles(
      kit,
      Array.from({ length: 12 }, (_, i) => {
        const angle = ((i + 0.5) / 12) * Math.PI * 2;
        return [Math.sin(angle) * 4.6, 5 + (i % 3) * 0.8, -15.3 + Math.cos(angle) * 1.6] as const;
      })
    );
    kit.light({ colour: 0xffb866, intensity: 1.4, reach: 14, size: 1.5 }, [0, 13, -20.5]);
    kit.slab('glow', lit(0xffc873, 1.6), [0, 17.18, -22.95], [12.8, 0.05, 0.05]);
    onTick(
      owls(
        group,
        [
          { centre: [0, 11.6, -17], radius: 8, speed: 3 },
          { centre: [6, 19.5, -22], radius: 9, speed: -3.4, from: 2 },
          { centre: [-6, 21, -23], radius: 10, speed: 3.8, from: 4 },
        ],
        fine
      )
    );
  },
};
