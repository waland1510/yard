import type { UvRect } from '../mesh-batch';
import type { Painter } from '../street-atlas';
import { type Point, type StreetKit, tinted } from '../street-kit';
import { through } from '../street-limits';
import type { Restyle } from '../world-set';
import { streetcarBull } from './bank-bull';
import { delayTape } from './bank-tape';
import { behindGlass, lobby } from './lobbies';
import { cone, DARK, postedSign, shelter } from './pieces';
import { lamplit, ledBoard, notice } from './signs';
import { raze } from './tower-hill-raze';
import { riders } from './vehicle-art-riders';

const STOREYS = 18;
const FRONT = -25.6;
const [WIDE, ROOF] = [30, 8.3];

const offices =
  (frame: string, dark: readonly string[], lamps: readonly [string, string], columns: number, luck: number): Painter =>
  (ctx, glow, w, h) => {
    ctx.fillStyle = frame;
    ctx.fillRect(0, 0, w, h);
    const [cw, ch] = [w / columns, h / STOREYS];
    for (let row = 0; row < STOREYS; row++)
      for (let column = 0; column < columns; column++) {
        const draw = (row * 31 + column * 17 + ((row * column) % 7) * 5) % 23;
        const on = draw < luck;
        const at = [column * cw + cw * 0.14, row * ch + ch * 0.2, cw * 0.72, ch * 0.7] as const;
        ctx.fillStyle = on ? lamps[0] : dark[draw % dark.length];
        ctx.fillRect(...at);
        if (!on) continue;
        glow.fillStyle = lamps[1];
        glow.fillRect(...at);
      }
  };
const blackSteel = offices('#0c0f13', ['#1c2630', '#222f3a', '#18212a'], ['#ffd79a', '#e8b46c'], 9, 7);
const goldGlass = offices('#8a5c14', ['#f0b838', '#d99a26', '#ffd060', '#c98a1e'], ['#fff0b8', '#c89a48'], 4, 5);

function blackTower(kit: StreetKit, picture: UvRect, [x, y, z]: Point, [w, h, d]: Point) {
  const [half, runs] = [w / 2, Math.max(1, Math.round(h / 34))];
  const each = h / runs;
  for (let i = 0; i < runs; i++) {
    kit.sheet('pane', 0xffffff, [x - half, y + i * each, z], [w, 0, 0], [0, each, 0], 0xffffff, picture);
    for (const side of [-1, 1])
      kit.sheet(
        'pane',
        0xffffff,
        [x + side * half, y + i * each, side > 0 ? z : z - d],
        [0, 0, -side * d],
        [0, each, 0],
        0xffffff,
        picture
      );
  }
  const ribs = kit.fine ? 18 : 9;
  for (let i = 0; i <= ribs; i++) kit.box('solid', 0x2a323a, [x - half + (i / ribs) * w, y, z], [0.12, h, 0.3]);
  kit.box('solid', 0x11151a, [x, y + h, z - d / 2], [w + 0.3, 1.6, d + 0.3]);
}

function goldTower(kit: StreetKit, picture: UvRect, [x, y, z]: Point, [w, h]: readonly [number, number]) {
  const folds = 8;
  const step = w / folds;
  const deep = (i: number) => (i % 2 ? 1.3 : 0);
  for (let i = 0; i < folds; i++) {
    const tone = i % 2 ? 0xffffff : tinted(0xffe2a0, 0.72);
    const [from, to] = [deep(i), deep(i + 1)];
    kit.sheet(
      'pane',
      tone,
      [x - w / 2 + i * step, y, z + from],
      [step, 0, to - from],
      [0, h, 0],
      tinted(0xffe9b0, i % 2 ? 1.25 : 0.95),
      picture
    );
  }
  for (const side of [-1, 1])
    kit.sheet(
      'pane',
      0xe0b050,
      [x + (side * w) / 2, y, side > 0 ? z : z - 11],
      [0, 0, -side * 11],
      [0, h, 0],
      0xffd884,
      picture
    );
  kit.box('solid', 0xb98222, [x, y + h, z - 4], [w * 0.8, 1.2, 7]);
}

function pavilion(kit: StreetKit, picture: UvRect) {
  const height = 6.6;
  const [glass, span, bays] = [FRONT - 2.4, WIDE - 1.2, 16];
  kit.box('solid', 0x14181d, [0, height, FRONT - 6], [WIDE, ROOF - height, 12], 0x20262c);
  const halls = bays / 4;
  for (let hall = 0; hall < halls; hall++) {
    const x = ((hall + 0.5) / halls - 0.5) * span;
    for (const [y, tall] of [
      [0.1, 3.3],
      [3.56, 3.04],
    ])
      behindGlass(kit, picture, [x, y, glass], [span / halls, tall], { room: [span / halls, 3.4, 8, 0.05] });
  }
  for (let i = 0; i <= bays; i++) {
    const x = (i / bays - 0.5) * span;
    kit.box('solid', DARK, [x, 0.1, FRONT - 2.3], [0.12, 6.5, 0.16]);
    if (i % 4 === 0) kit.box('solid', 0x1a2026, [x, 0.05, FRONT - 0.4], [0.5, 6.6, 0.5]);
  }
  kit.box('solid', DARK, [0, 3.4, FRONT - 2.2], [span, 0.16, 0.16]);
  for (const y of [ROOF - 1.68, ROOF + 0.02]) kit.box('solid', 0xd9a23a, [0, y, FRONT + 0.03], [WIDE + 0.1, 0.09, 0.1]);
}

const PLINTH = { at: [0, 0.05, -19.4], size: [7.4, 1.25, 3.4] } as const;

function plinth(kit: StreetKit, plaque: UvRect) {
  const { at, size } = PLINTH;
  const [x, y, z] = at;
  const [w, , d] = size;
  kit.box('solid', 0x4a5058, at, size, 0x6a727c);
  kit.box('solid', 0x30363d, at, [w + 0.24, 0.2, d + 0.24]);
  kit.box('solid', 0xd9a23a, [x, y + 0.94, z], [w + 0.07, 0.08, d + 0.07]);
  for (const face of [0, Math.PI])
    kit.at(x, y, z, face, () => {
      kit.box('solid', 0xd9a23a, [0, 0.27, d / 2 + 0.02], [3.2, 0.6, 0.04]);
      kit.pane(plaque, 0, 0.3, d / 2 + 0.045, 3.1, 0.54);
    });
}

export const bank: Restyle = {
  staging: { limits: [{ line: through(-30, -9.6, -36.3, -8.6) }, { line: through(-9.6, -30, -8.6, -36.3) }] },
  without: [
    'gherkin',
    'city-towers',
    'city-tower',
    'city-beacon',
    'bank-second-hand',
    'bank-tape',
    'bank-sign',
    'bank-dial',
  ],
  atlas: [1024, 512],
  add: (stage) => {
    const { kit, atlas, group, london, onTick, keep } = stage;
    raze(london, ({ y, z }, name) => y > 0.14 && z < -19.6 && z > -58 && name !== 'set-sky');
    const black = atlas.cell('black-steel', 216, 320, blackSteel);
    const gold = atlas.cell('gold-glass', 96, 320, goldGlass);
    const closed = atlas.cell(
      'closed',
      380,
      240,
      notice({ title: 'MARKETS CLOSED', lines: ['SO IS THE', 'ELEVATOR'], band: '#17130f' })
    );
    const blind = atlas.cell('bull-blind', 120, 40, ledBoard(['BULL']));
    const advert = atlas.cell(
      'advert',
      120,
      210,
      lamplit(notice({ lines: ['BUY', 'LOW', 'WAIT', 'LONG'], field: '#1c5f8c', ink: '#ffffff' }))
    );
    const hall = atlas.cell('lobby', 420, 160, lobby);
    const plaque = atlas.cell(
      'plaque',
      330,
      58,
      notice({ lines: ['CHARGES AT ALL TIMES', 'NO TRANSFERS'], field: '#2b2118', ink: '#f3cd73' })
    );
    const aboard = [riders(['toque', 'raccoon']), riders(['beard', 'hockey'])].map((who, i) =>
      atlas.cell(`aboard ${i}`, 96, 90, who)
    );

    pavilion(kit, hall);
    onTick(delayTape(group, [0, ROOF - 0.8, FRONT + 0.06], [WIDE, 1.5], keep));
    blackTower(kit, black, [-7.6, ROOF, -30.5], [11, 26, 10]);
    blackTower(kit, black, [-17.5, 0, -52], [12, 46, 10]);
    blackTower(kit, black, [1.2, 0, -56], [10, 50, 10]);
    goldTower(kit, gold, [7.6, ROOF, -31.5], [11.6, 19]);
    goldTower(kit, gold, [18.6, 0, -47], [10, 30]);

    plinth(kit, plaque);
    streetcarBull(kit, group, [-0.2, 1.3, -19.4], -0.34, { blind, riders: aboard });
    postedSign(kit, closed, [-10.2, 0.06, -21], [4.2, 2.6], 2.2, 0.22);
    shelter(stage, [8.4, 0.06, -22.6], advert, -0.3);
    for (const x of [-7.4, -12.6]) cone(kit, [x, 0.06, -20.2], 1.2);
  },
};
