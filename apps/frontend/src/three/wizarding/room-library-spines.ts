import { area, line, oval, type Spot, tone } from '../painted-people';
import { SANS, SERIF } from '../print-kit';
import { makeRng } from '../rng';
import type { Ctx } from '../street-atlas';
import { lettered } from './room-library-signs';
import { paintMoth } from './room-library-wings';

export const CLOTHS = {
  moss: '#3f6138',
  rust: '#a04a2a',
  ochre: '#c8932f',
  lilac: '#7f6aa6',
  blue: '#2f5f86',
  cream: '#d8c79c',
  coal: '#3b3640',
  rose: '#a8515f',
  teal: '#2c6d68',
} as const;
export type Cloth = keyof typeof CLOTHS;
const PALE: ReadonlySet<Cloth> = new Set(['cream', 'ochre']);

const SHELVED: readonly (readonly [Cloth, readonly string[]])[] = [
  [
    'moss',
    [
      'Moss, Annotated',
      'An Apology for Geese',
      'Parsley at War',
      'A Field Guide to Fields',
      'My Years as a Hedge',
      'Advice for Snails',
      'Nettles: The Soft Side',
      'Hedges of Distinction',
      'The Patient Cabbage',
      'Gardens, Slowly',
      '',
      '',
      '',
      '',
    ],
  ],
  [
    'rust',
    [
      'The Polite Volcano',
      'Sandwiches of State',
      'Forty Ways to Boil Water',
      'The Damp Almanac',
      'Biscuits of the Deep',
      'How to Fold a River',
      'Marmalade Law',
      'Chimneys at Rest',
      'A Toast to Toast',
      'The Brick That Stayed',
      'Which Way Up?',
      '',
      '',
      '',
    ],
  ],
  [
    'ochre',
    [
      'Tuesdays',
      'A Short History of Ladders',
      'The Republic of Porridge',
      'Crumbs',
      'More Crumbs',
      'The Shorter Queue',
      'Queueing, Advanced',
      'Straw Hats in Winter',
      'Custard Through the Ages',
      'Yellow, Explained',
      '',
      '',
      '',
    ],
  ],
  [
    'lilac',
    [
      'Moths I Have Met',
      'The Quiet Trombone',
      'A Brief Nap',
      'A Longer Nap',
      'The Accidental Choir',
      'Lullabies for Kettles',
      'Hum, Continued',
      'The Dusk Timetable',
      'Yawning in Company',
      'Dreams, Returned Unread',
      '',
      '',
      '',
      '',
    ],
  ],
  [
    'blue',
    [
      'Fog: A Cookbook',
      'Tea at Low Tide',
      'Unfinished Bridges',
      'Eels, Briefly',
      'Ferries That Waited',
      'Soup, and Other Seas',
      'Rain, Sorted by Size',
      'Buses, Mostly Wrong',
      'Whistling Indoors',
      'The Slow Telegram',
      'Umbrellas in Love',
      'Puddles of Note',
      'The Sea, Abridged',
      'A Harbour Without a Town',
      '',
      '',
      '',
      '',
    ],
  ],
  [
    'cream',
    [
      'Chapter Nine Only',
      'Errata, Corrected',
      'An Honest Map',
      'Two Left Gloves',
      'The Index to Another Book',
      'A Catalogue of Crusts',
      'Gravel',
      'Gravel II',
      'Envelopes',
      'The Unsent Reply',
      'Chalk and Its Rivals',
      '',
      '',
      '',
    ],
  ],
  [
    'coal',
    [
      'Lamps I Have Left On',
      'Thunder for Small Rooms',
      'Nobody’s Umbrella',
      'The Cough in Row Nine',
      'Notes to a Loud Clock',
      'Stairs I Have Known',
      'The Door Was Painted On',
      'Soot: A Memoir',
      'The Last Candle But One',
      'Echoes for Hire',
      '',
      '',
      '',
      '',
    ],
  ],
  [
    'rose',
    [
      'Buttons and Their Enemies',
      'The Reluctant Postbox',
      'On Being Returned Late',
      'Yes, But Where?',
      'The Second Left Sock',
      'A Spoon Abroad',
      'Knots You Will Regret',
      'The Politest Duel',
      'Hats at the Opera',
      'Blushing for Experts',
      '',
      '',
      '',
    ],
  ],
  [
    'teal',
    [
      'What the Kettle Saw',
      'Tortoise in a Hurry',
      'The Thirteenth Spoon',
      'Pigeons: The Other Side',
      'Sleeping Standing Up',
      'Weather for Indoors',
      'The Pier That Grew',
      'The Bath Overflowed',
      'Herons in Office',
      'Tides and Other Excuses',
      '',
      '',
      '',
      '',
    ],
  ],
];

export const COVERED = {
  naps: 'A Brief Nap',
  tuesday: 'Tuesdays',
  geese: 'An Apology for Geese',
  wayUp: 'Which Way Up?',
} as const;
export type Cover = keyof typeof COVERED;
const PRINTED: ReadonlySet<string> = new Set(Object.values(COVERED));

export interface Volume {
  title: string;
  cloth: Cloth;
  wide: number;
  tall: number;
  deep: number;
  strip: 0 | 1;
  from: number;
}

export const STRIP = { long: 2.4, tall: 0.25, scale: 850 };

function bound(): Volume[] {
  const rng = makeRng(2210);
  const loose = SHELVED.flatMap(([cloth, titles]) =>
    titles.map((title) => {
      const tall = 0.155 + rng() * 0.09;
      const bound = {
        title,
        cloth,
        wide: 0.021 + rng() ** 1.4 * 0.03 + (title.length < 10 ? 0.006 : 0),
        tall: title.length > 21 ? Math.max(tall, 0.215) : tall,
        deep: 0.12 + (tall - 0.155) * 0.5 + rng() * 0.02,
      };
      return PRINTED.has(title) ? { ...bound, wide: 0.034, tall: 0.219, deep: 0.155 } : bound;
    })
  );
  const mixed = loose
    .map((book) => [rng(), book] as const)
    .sort(([a], [b]) => a - b)
    .map(([, book]) => book);
  const ends: [number, number] = [0, 0];
  return mixed.map((book) => {
    const strip = ends[0] <= ends[1] ? 0 : 1;
    const from = ends[strip];
    ends[strip] += book.wide + 0.002;
    return { ...book, strip, from };
  });
}
export const VOLUMES: readonly Volume[] = bound();

export function volumeOf(title: string): Volume {
  const found = VOLUMES.find((book) => book.title === title);
  if (!found) throw new Error(`"${title}" is not on our shelves`);
  return found;
}

const LEANED = -Math.PI / 2;

function ornament(ctx: Ctx, ink: string, [x, y]: Spot, size: number, kind: number) {
  if (kind % 3 === 0) return paintMoth(ctx, [x, y], size, kind % 2 ? 'ember' : 'dusk', 1);
  if (kind % 3 === 1) {
    for (const up of [-1.1, 0, 1.1])
      area(ctx, ink, [
        [x, y + (up + 0.42) * size],
        [x + size * 0.34, y + up * size],
        [x, y + (up - 0.42) * size],
        [x - size * 0.34, y + up * size],
      ]);
    return undefined;
  }
  for (let i = 0; i < 5; i++)
    oval(ctx, ink, [x, y + (i - 2) * size * 0.52], size * (0.2 - Math.abs(i - 2) * 0.05), size * 0.13);
  return undefined;
}

function spine(ctx: Ctx, { title, cloth, wide, tall, from }: Volume, i: number) {
  const x = from - STRIP.long / 2;
  const colour = CLOTHS[cloth];
  const back = ctx.createLinearGradient(x, 0, x + wide, 0);
  back.addColorStop(0, tone(colour, 0.62));
  back.addColorStop(0.3, tone(colour, 1.14));
  back.addColorStop(0.6, tone(colour, 1));
  back.addColorStop(1, tone(colour, 0.6));
  ctx.fillStyle = back;
  ctx.fillRect(x, 0, wide, tall);
  const gilt = PALE.has(cloth) ? '#5b3a1c' : '#e6bf6e';
  const across = (y: number, thick: number, ink = gilt) =>
    line(ctx, ink, thick, [
      [x + thick / 2, y],
      [x + wide - thick / 2, y],
    ]);
  for (const y of [0.006, tall - 0.006]) across(y, 0.0024, tone(colour, 0.5));
  const style = (i * 7) % 5;
  if (style === 0 || style === 3) for (const y of [0.044, tall - 0.022]) across(y, 0.0034);
  if (style === 1 || style === 3) for (const y of [0.05, tall - 0.028]) across(y, 0.0018);
  if (style === 2)
    for (const share of [0.24, 0.42, 0.6, 0.78]) {
      across(tall * share - 0.0024, 0.0036, tone(colour, 0.55));
      across(tall * share, 0.0036, tone(colour, 1.25));
    }
  const middle = x + wide / 2;
  const slip: Spot[] = [
    [x + wide * 0.16, 0.012],
    [x + wide * 0.84, 0.012],
    [x + wide * 0.84, 0.032],
    [x + wide * 0.16, 0.032],
  ];
  area(ctx, '#efe4c6', slip);
  lettered(ctx, `${'ABCDEFGH'[i % 8]}${(i * 13) % 90}`, [middle, 0.022], 0.0125, '#3a2c20', {
    face: SANS,
    weight: 600,
    wide: wide * 0.6,
  });
  const at: Spot = [middle, 0.036 + (tall - 0.036) / 2 - 0.002];
  if (!title) return ornament(ctx, gilt, at, Math.min(wide * 0.42, 0.018), i);
  const room = tall - 0.098;
  const size = Math.min(0.0215, wide * 0.6);
  if (style === 2 || style === 4)
    area(ctx, PALE.has(cloth) ? '#6b3a20' : '#eadfbd', [
      [x + wide * 0.13, at[1] - room / 2 - 0.004],
      [x + wide * 0.87, at[1] - room / 2 - 0.004],
      [x + wide * 0.87, at[1] + room / 2 + 0.004],
      [x + wide * 0.13, at[1] + room / 2 + 0.004],
    ]);
  const ink = style === 2 || style === 4 ? (PALE.has(cloth) ? '#f0e2bd' : '#33241a') : gilt;
  ctx.save();
  ctx.translate(...at);
  ctx.rotate(LEANED);
  lettered(ctx, title, [0, 0], size, ink, { face: i % 3 ? SERIF : SANS, weight: 700, wide: room });
  ctx.restore();
  return undefined;
}

export function paintStrip(ctx: Ctx, strip: 0 | 1) {
  ctx.fillStyle = '#1a120d';
  ctx.fillRect(-STRIP.long / 2, 0, STRIP.long, STRIP.tall);
  VOLUMES.forEach((book, i) => {
    if (book.strip === strip) spine(ctx, book, i);
  });
}
