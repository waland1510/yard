import { bronzeDoor, fire, inlaidSeal, laurels, meander, obsidian, sunburst, wingRail } from './panem-art';
import { chalkBird, crateSide, fascia, hexAdvert, liveShow, oddsBoard, plate, poster } from './panem-art-signs';
import { type Trade, vitrine } from './panem-art-wares';
import { homeWindow, skyWindow } from './panem-art-windows';
import type { PanemArt } from './panem-houses-parts';
import { capitolBanner } from './panem-regalia';
import { pickInt } from './rng';
import type { StreetAtlas } from './street-atlas';
import { leafPicture } from './street-props';

interface Trader {
  trade: Trade;
  name: string;
  field: string;
  metal: string;
  wall: string;
  cloth: number;
}

const TRADERS: readonly Trader[] = [
  {
    trade: 'wigs',
    name: 'Effortless, Four Hours a Day',
    field: '#3a1f5e',
    metal: '#e9bd62',
    wall: '#5c3a86',
    cloth: 0x4c2f7f,
  },
  {
    trade: 'cakes',
    name: 'Too Pretty to Eat, So Don’t',
    field: '#16554f',
    metal: '#f2cf7c',
    wall: '#2f8178',
    cloth: 0x1f7f7a,
  },
  {
    trade: 'souvenirs',
    name: 'Slightly Used Glory',
    field: '#17181c',
    metal: '#e6b450',
    wall: '#4a3a24',
    cloth: 0x24252b,
  },
  {
    trade: 'mutts',
    name: 'The Well-Groomed Mutt',
    field: '#1c3f66',
    metal: '#f0cf86',
    wall: '#3a6c98',
    cloth: 0x285a8c,
  },
  {
    trade: 'capes',
    name: 'Barely Flammable Capes',
    field: '#8e1f18',
    metal: '#f6c766',
    wall: '#6d2019',
    cloth: 0xb3261f,
  },
  {
    trade: 'roses',
    name: 'Nothing to Hide, Florist',
    field: '#f1ebdd',
    metal: '#7a5a1c',
    wall: '#7d9476',
    cloth: 0x4d6b3c,
  },
  {
    trade: 'gems',
    name: 'Skin Deep, Gems & Ink',
    field: '#0f4632',
    metal: '#ecc878',
    wall: '#1f6b50',
    cloth: 0x1f5a41,
  },
  {
    trade: 'stew',
    name: 'The Authentic Seam, Stew 480',
    field: '#2a2422',
    metal: '#d8a45c',
    wall: '#5a4230',
    cloth: 0x3b332f,
  },
  { trade: 'gifts', name: 'Gifts From Above', field: '#d9e2e6', metal: '#24586a', wall: '#4b8698', cloth: 0x1f9e97 },
  { trade: 'lashes', name: 'Lashings of Lashes', field: '#5a1540', metal: '#f4c98a', wall: '#8c2f68', cloth: 0x8c2f68 },
  {
    trade: 'odds',
    name: 'Ever in Our Favour, Bets',
    field: '#1a1c22',
    metal: '#ffcf63',
    wall: '#7a5a1c',
    cloth: 0x7a5a1c,
  },
  {
    trade: 'heels',
    name: 'Cannot Walk in These',
    field: '#a3164f',
    metal: '#ffdf9a',
    wall: '#c24a74',
    cloth: 0xa3164f,
  },
];

const SHOPS = 6;
const ADVERTS = [
  ['MORE\nIS MORE', 'ask your stylist', '#ffd27a'],
  ['CLAP\nNOW', 'thank you', '#ff8a70'],
  ['BRING\nA CAPE', 'both nights', '#8ff6ee'],
  ['SMILE!', 'you are on', '#ffd27a'],
] as const;
const CRATES = [
  ['DISTRICT 12', 'COAL, ASSORTED'],
  ['DISTRICT 4', 'NETS & KNOTS'],
  ['DISTRICT 11', 'APPLES'],
  ['DISTRICT 9', 'BREAD, WARM'],
  ['DISTRICT 8', 'WOOL, LOUD'],
] as const;

const number = (hex: string) => Number.parseInt(hex.slice(1), 16);

/** Cells of one height go in together, because the sheet is packed in rows. */
export function paintPanem(atlas: StreetAtlas, rng: () => number): PanemArt {
  const first = pickInt(rng, 0, TRADERS.length);
  const open = Array.from({ length: SHOPS }, (_, i) => TRADERS[(first + i * 5) % TRADERS.length]);
  const windows = open.map(({ trade, wall }) => atlas.cell(`panem-vitrine-${trade}`, 480, 270, vitrine(trade, wall)));
  const screens = [atlas.cell('panem-show', 480, 270, liveShow), atlas.cell('panem-odds', 480, 270, oddsBoard)];
  const signs = open.map(({ trade, name, field, metal }) =>
    atlas.cell(`panem-sign-${trade}`, 480, 72, fascia(name, field, metal))
  );
  const running = {
    laurels: atlas.cell('laurels', 382, 72, laurels),
    meander: atlas.cell('meander', 480, 64, meander),
  };
  const doors = [
    ['#a3763a', '#16323a'],
    ['#7d5a30', '#3a1a1c'],
    ['#b98a48', '#1b2a1e'],
  ].map(([metal, glass], i) => atlas.cell(`bronze-door-${i}`, 170, 330, bronzeDoor(metal, glass)));
  const lit = [
    atlas.cell('home-a', 150, 330, homeWindow('wig', '#ffcf86', '#8c2430')),
    atlas.cell('home-b', 150, 330, homeWindow('toast', '#ffd79a', '#1f6b66')),
    atlas.cell('home-c', 150, 330, homeWindow('nobody', '#ffc878', '#4c2f7f')),
  ];
  const sky = [
    atlas.cell('sky-a', 150, 330, skyWindow(3, null)),
    atlas.cell('sky-b', 150, 330, skyWindow(8, '#e6dcc8')),
  ];
  const banners = [
    atlas.cell('banner-a', 170, 330, capitolBanner()),
    atlas.cell('banner-b', 170, 330, capitolBanner('#1c1b1e', '#e6b450')),
  ];
  const flame = atlas.cell('fire', 120, 240, fire);
  const seal = atlas.cell('inlaid-seal', 380, 380, inlaidSeal);
  const hung = pickInt(rng, 0, ADVERTS.length);
  const adverts = [0, 1, 2].map((i) => {
    const [big, small, tint] = ADVERTS[(hung + i) % ADVERTS.length];
    return atlas.cell(`advert-${(hung + i) % ADVERTS.length}`, 300, 300, hexAdvert(big, small, tint));
  });
  const posters = [
    atlas.cell('poster-a', 200, 300, poster('BE SEEN', ['Attendance is optional.', 'We have a list.'], false)),
    atlas.cell('poster-b', 200, 300, poster('ENJOY!', ['Joy begins at eight.', 'Wear something loud.'], true)),
  ];
  const bird = atlas.cell('chalk-bird', 200, 200, chalkBird);
  const glass = atlas.cell('obsidian', 200, 240, obsidian);
  const leaf = atlas.cell('leaf', 200, 200, leafPicture('leaf'));
  const crates = CRATES.map(([district, goods], i) => atlas.cell(`crate-${i}`, 200, 156, crateSide(district, goods)));
  return {
    ...running,
    sunburst: atlas.cell('sunburst', 300, 150, sunburst),
    obsidian: glass,
    rail: atlas.cell('wing-rail', 480, 100, wingRail),
    leaf,
    fire: flame,
    seal,
    bird,
    banners,
    doors,
    lit,
    sky,
    posters,
    screens,
    adverts,
    crates,
    plates: {
      stew: atlas.cell('plate-stew', 200, 150, plate('TODAY: STEW\nAUTHENTIC\nSPOON EXTRA', '#1c1b1e', '#f1ebdf')),
      photo: atlas.cell('plate-photo', 480, 82, plate('STAND HERE TO LOOK VICTORIOUS', '#16181d', '#e6b450')),
    },
    shops: open.map(({ trade, field, metal, wall, cloth }, i) => ({
      trade,
      window: windows[i],
      sign: signs[i],
      paint: number(field),
      metal: number(metal),
      stripe: [cloth, number(wall)] as const,
    })),
  };
}
