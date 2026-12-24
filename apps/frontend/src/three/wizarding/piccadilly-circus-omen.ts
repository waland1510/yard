import { paintTexture } from '../canvas-textures';
import { makeRng } from '../rng';
import { blob, brushwork, type Ctx, line, oval, shaded, stamped } from '../stagecraft/piccadilly-circus-brush';
import type { Piece } from '../stagecraft/piccadilly-circus-living';
import { armchair, cat, catEyes, catTail } from './piccadilly-circus-cat';
import { constable, hat, lamp, thief } from './piccadilly-circus-chase';

export const OMEN_SHEET = [2048, 1536] as const;
const [PAGE_W, PAGE_H] = [1040, 1180];
const PHOTO = { x: 40, y: 356, w: 960, h: 500 } as const;
const INK = '#2b211c';

const CELLS = {
  page: [0, 0, PAGE_W, PAGE_H],
  street: [1048, 0, PHOTO.w, PHOTO.h],
  chair: [1048, 510, 640, 727],
  thief: [1700, 510, 190, 330],
  hat: [1700, 850, 130, 80],
  constable: [1700, 940, 230, 340],
  lamp: [1898, 510, 150, 150],
  vanished: [0, 1250, 960, 140],
  everywhere: [970, 1250, 960, 140],
  cat: [0, 1396, 240, 140],
  tail: [250, 1396, 150, 70],
  eyes: [410, 1396, 60, 24],
} as const satisfies Record<string, Piece['cell']>;

export type OmenPart = keyof typeof CELLS;

function headline(text: string) {
  return (c: Ctx) => {
    c.fillStyle = '#ece0c2';
    c.fillRect(0, 0, 960, 140);
    c.fillStyle = INK;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = '900 112px Georgia, serif';
    c.fillText(text, 480, 74, 940);
  };
}

function page(c: Ctx) {
  const rng = makeRng(1313);
  c.fillStyle = shaded(c, [0, 0, PAGE_W, PAGE_H], '#f3e9cf', '#e8dab8', '#d9c69c');
  c.fillRect(0, 0, PAGE_W, PAGE_H);
  for (let i = 0; i < 40; i++)
    oval(c, 'rgba(132, 96, 50, 0.05)', rng() * PAGE_W, rng() * PAGE_H, 20 + rng() * 80, 14 + rng() * 40, rng() * 3);
  c.fillStyle = INK;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.font = '700 122px Luminari, "Old English Text MT", Georgia, serif';
  c.fillText('The Daily Omen', 520, 82, 900);
  for (const y of [146, 192]) c.fillRect(40, y, 960, y > 150 ? 6 : 3);
  c.font = 'italic 700 30px Georgia, serif';
  c.fillText('No. 1,313   ·   Late Edition   ·   One knut, or a decent biscuit', 520, 170, 940);
  c.clearRect(PHOTO.x, PHOTO.y, PHOTO.w, PHOTO.h);
  c.strokeStyle = INK;
  c.lineWidth = 8;
  c.strokeRect(PHOTO.x, PHOTO.y, PHOTO.w, PHOTO.h);
  c.font = 'italic 700 34px Georgia, serif';
  c.fillText('He was in this photograph a moment ago.', 520, 886, 940);
  for (let column = 0; column < 3; column++) {
    const x = 40 + column * 328;
    const boxed = column === 1;
    if (boxed) {
      c.strokeRect(x, 922, 304, 226);
      c.font = '900 44px Georgia, serif';
      c.fillText('BROOMS', x + 152, 962, 280);
      c.font = '700 30px Georgia, serif';
      for (const [i, text] of ['One careful owner,', 'one careless owner,', 'one in hospital.', 'Offers.'].entries())
        c.fillText(text, x + 152, 1008 + i * 36, 280);
      continue;
    }
    c.font = '900 38px Georgia, serif';
    c.fillText(column ? 'WEATHER: YES' : 'FOG DENIES ALL', x + 152, 942, 300);
    c.fillStyle = 'rgba(43, 33, 28, 0.62)';
    for (let row = 0; row < 11; row++) {
      let at = x;
      const end = x + (row === 10 ? 170 : 304);
      while (at < end) {
        const long = Math.min(end - at, 16 + rng() * 46);
        c.fillRect(at, 974 + row * 17, long, 7);
        at += long + 8;
      }
    }
    c.fillStyle = INK;
  }
}

function street(c: Ctx) {
  const rng = makeRng(131);
  c.fillStyle = shaded(c, [0, 0, 0, PHOTO.h], '#6d5a44', '#b59a72', '#d8c092');
  c.fillRect(0, 0, PHOTO.w, PHOTO.h);
  for (const [tone, base, step] of [
    ['#8d7655', 300, 96],
    ['#5f4c38', 370, 132],
  ] as const)
    for (let x = -20; x < PHOTO.w; x += step) {
      const [w, h] = [step - 8, 130 + rng() * 120];
      c.fillStyle = tone;
      c.fillRect(x, base - h, w, h + 120);
      blob(c, tone, [
        [x - 14, base - h + 4],
        [x + w * 0.42, base - h - 74],
        [x + w * 0.58, base - h - 74],
        [x + w + 14, base - h + 4],
      ]);
      c.fillStyle = '#e7cd8f';
      for (let i = 0; i < 3; i++) if (rng() > 0.35) c.fillRect(x + 12 + i * 26, base - h + 26 + rng() * 60, 13, 22);
    }
  c.fillStyle = shaded(c, [0, 380, 0, PHOTO.h], '#7a6549', '#4a3a2b');
  c.fillRect(0, 396, PHOTO.w, 110);
  for (let i = 0; i < 90; i++)
    oval(c, 'rgba(235, 214, 168, 0.14)', rng() * PHOTO.w, 408 + rng() * 90, 14 + rng() * 16, 5);
  line(c, '#2c221b', 11, [
    [770, 420],
    [770, 150],
    [812, 118],
  ]);
  line(c, '#2c221b', 18, [
    [800, 116],
    [826, 116],
  ]);
  oval(c, '#fff0bd', 813, 144, 15, 21);
}

const PAINTERS: Record<OmenPart, (c: Ctx) => void> = {
  page,
  street,
  chair: armchair,
  thief,
  hat,
  constable,
  lamp,
  vanished: headline('MR X VANISHES AGAIN'),
  everywhere: headline('MR X SEEN EVERYWHERE'),
  cat,
  tail: catTail,
  eyes: catEyes,
};

export const omenSheet = (scale = 1) =>
  paintTexture(OMEN_SHEET[0] * scale, OMEN_SHEET[1] * scale, (c) => {
    c.scale(scale, scale);
    for (const [name, [x, y, w, h]] of Object.entries(CELLS))
      stamped(c, [x, y, w, h], () => PAINTERS[name as OmenPart](c));
    brushwork(c, OMEN_SHEET, 77, 0.6);
  });

const metres = ([, , w, h]: Piece['cell']) => [w / 100, h / 100] as const;
const onPage = (cell: Piece['cell'], x: number, y: number, pivot: Piece['pivot'] = [0.5, 0.5]): Piece => ({
  cell,
  at: [(x - PAGE_W / 2) / 100, (PAGE_H - y) / 100],
  size: metres(cell),
  pivot,
});

/** The page lies over its photograph, so whoever walks out of the picture is gone. */
export const OMEN: readonly (readonly [OmenPart, Piece])[] = [
  ['street', onPage(CELLS.street, 520, PHOTO.y + PHOTO.h / 2)],
  ['lamp', onPage(CELLS.lamp, 853, PHOTO.y + 144)],
  ['thief', onPage(CELLS.thief, 520, 840, [0.5, 0])],
  ['hat', onPage(CELLS.hat, 520, 582, [0.5, 0.2])],
  ['constable', onPage(CELLS.constable, 520, 852, [0.45, 0])],
  ['page', onPage(CELLS.page, 520, PAGE_H / 2)],
  ['vanished', onPage(CELLS.vanished, 520, 272)],
  ['everywhere', onPage(CELLS.everywhere, 520, 272)],
];

const CHAIR = 10.4 / 640;
export const GONE_OUT: readonly (readonly [OmenPart, Piece])[] = [
  ['chair', { cell: CELLS.chair, at: [0, 0], size: [640 * CHAIR, 727 * CHAIR], pivot: [0.5, 0] }],
  ['tail', { cell: CELLS.tail, at: [1.3, 3.75], size: [150 * CHAIR, 70 * CHAIR], pivot: [0.06, 0.8] }],
  ['cat', { cell: CELLS.cat, at: [-0.2, 3.2], size: [240 * CHAIR, 140 * CHAIR], pivot: [0.5, 0] }],
  ['eyes', { cell: CELLS.eyes, at: [-1.15, 4.72], size: [60 * CHAIR, 24 * CHAIR] }],
];
