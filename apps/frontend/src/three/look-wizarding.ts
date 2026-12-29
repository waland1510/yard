import { brickwork } from './brickwork';
import type { DistrictLook, Dressing, Rng } from './district-look';
import { ARCHIVOLT, beam, reveal, spandrels } from './front-shapes';
import { pickFloat, pickInt } from './rng';
import type { StreetAtlas } from './street-atlas';
import type { StreetKit } from './street-kit';
import { FRONTAGE } from './street-plan';
import {
  boards,
  darkLeads,
  daub,
  ivyLeaves,
  litLeads,
  notice,
  passage,
  plankDoor,
  rubble,
  shingles,
  shopBoard,
  type Trade,
  timbered,
  tradeSign,
  wares,
} from './wizard-art';
import { lanternRope, skyBridge, towers } from './wizard-court';
import { crookedHouse, down, FRONTS, type Front, turret, type WizardArt } from './wizard-houses';
import { market, marketSigns } from './wizard-market';
import { cask, cauldron, crate, fingerPost, streetLantern, wallLantern } from './wizard-props';
import { pump } from './wizard-pump';

const TRADES: readonly (readonly [Trade, string, string, string])[] = [
  ['cauldrons', 'Grimble & Daughters, Cauldrons', '#2a3a34', '#e8c274'],
  ['brooms', 'Birch & Bramble, Besoms', '#5a2430', '#f0cf8a'],
  ['books', 'The Crooked Spine, Books', '#26304e', '#ecc87c'],
  ['bottles', 'Tansy & Thrift, Tinctures', '#33254a', '#e6d08e'],
  ['cages', 'The Feathered Lodger', '#4a3420', '#f2d694'],
  ['hats', 'Pointed Remarks, Hatters', '#1f1c2c', '#d9b060'],
  ['sweets', 'Fizzwick’s Boiled Sweets', '#6a2a4a', '#ffdc9c'],
  ['candles', 'Tallow & Wick, Chandlers', '#4c3a1c', '#f6dc9a'],
  ['globes', 'Orrery & Sons, Skies Mapped', '#1c3648', '#e9c77c'],
  ['herbs', 'Mother Yarrow’s Herbs', '#2f4426', '#ead08a'],
];

const CORNERS: readonly Front[] = [
  { storeys: ['braced', 'close'], roof: 'eaves', ground: 'bow', jetty: 0.32, lean: 0, width: [7, 7] },
  { storeys: ['nogged', 'nogged'], roof: 'eaves', ground: 'stall', jetty: 0.32, lean: 0, width: [7, 7] },
  { storeys: ['stone', 'close'], roof: 'eaves', ground: 'arches', jetty: 0.28, lean: 0, width: [7, 7] },
  { storeys: ['square', 'plaster'], roof: 'eaves', ground: 'twin-bows', jetty: 0.32, lean: 0, width: [7, 7] },
];

function paint(atlas: StreetAtlas, rng: Rng): WizardArt {
  const first = pickInt(rng, 0, TRADES.length);
  const chosen = [0, 1, 2, 3, 4, 5].map((i) => TRADES[(first + i * 3) % TRADES.length]);
  const insides = chosen.map(([trade]) => atlas.cell(`wares-${trade}`, 600, 270, wares(trade)));
  const slate = atlas.cell('slate', 400, 400, shingles(5, false));
  const scales = atlas.cell('scales', 340, 400, shingles(8, true));
  const daubCell = atlas.cell('daub', 360, 400, daub);
  const studs = atlas.cell('studs', 400, 400, timbered(21, false));
  const braced = atlas.cell('braced', 400, 400, timbered(44, true));
  const doors = [
    atlas.cell('door-a', 150, 330, plankDoor('#4a2420', true)),
    atlas.cell('door-b', 150, 330, plankDoor('#24424a', false)),
    atlas.cell('door-c', 150, 330, plankDoor('#4a3a1e', false)),
  ];
  const lit = [
    atlas.cell('lead-cat', 150, 330, litLeads('cat', '#ffb85c', '#6a2a38', 1)),
    atlas.cell('lead-reader', 150, 330, litLeads('reader', '#ffb04c', '#3a4a5e', 2)),
    atlas.cell('lead-lamp', 150, 330, litLeads('lamp', '#ffc468', '#7a4a2c', 3)),
    atlas.cell('lead-plant', 150, 330, litLeads('plant', '#ffa94e', '#4a3a5e', 4)),
    atlas.cell('lead-blind', 150, 330, litLeads('blind', '#f59a48', '#5e3a2c', 5)),
  ];
  const dark = [
    atlas.cell('lead-dark-a', 150, 330, darkLeads(6, null)),
    atlas.cell('lead-dark-b', 150, 330, darkLeads(7, '#6a5a70')),
    atlas.cell('lead-dark-c', 150, 330, darkLeads(8, '#7a4a48')),
  ];
  const alley = atlas.cell('passage', 190, 330, passage);
  const names = chosen.map(([trade, name, field, gilt]) =>
    atlas.cell(`name-${trade}`, 480, 62, shopBoard(name, field, gilt))
  );
  const signs = chosen.map(([trade, , field]) => atlas.cell(`sign-${trade}`, 150, 172, tradeSign(trade, field)));
  const notices = [
    atlas.cell('notice-a', 124, 172, notice('LOST: ONE TOAD', 3)),
    atlas.cell('notice-b', 124, 172, notice('MOON MARKET', 4)),
    atlas.cell('notice-c', 124, 172, notice('WANTED: MR. X', 5)),
  ];
  const ivy = atlas.cell('ivy', 172, 172, ivyLeaves);
  return {
    daub: daubCell,
    studs,
    braced,
    slate,
    scales,
    boards: atlas.cell('boards', 256, 256, boards),
    rubble: atlas.cell('rubble', 300, 256, rubble),
    passage: alley,
    ivy,
    doors,
    lit,
    dark,
    notices,
    shops: chosen.map(([trade, , field], i) => ({
      trade,
      inside: insides[i],
      name: names[i],
      sign: signs[i],
      paint: Number.parseInt(field.slice(1), 16),
    })),
  };
}

const COURSES = [0.46, 0.31, 0.42, 0.3, 0.38, 0.18];
const TONES = [1, 0.9, 1.05, 0.94, 0.88, 1.02];
const MORTAR = 0.014;

/** Drawn for a portal 1.4 m wide whose arch begins at 2.05 m. */
function masonry(kit: StreetKit, stone: number) {
  const seam = down(stone, 0.42);
  for (const side of [-1, 1]) {
    const across = (from: number, to: number) => [side * from, side * to].sort((a, b) => a - b);
    const [l, r] = across(0.695, 1);
    beam(kit, 'trim', seam, [l, 0, r, 2.05], -0.42, 0.405);
    let y = 0;
    for (const [i, tall] of COURSES.entries()) {
      const [from, to] = across(0.69, i % 2 ? 1.02 : 1.13);
      const tone = down(stone, TONES[(i + (side > 0 ? 3 : 0)) % TONES.length]);
      const last = i === COURSES.length - 1;
      const deep = i % 2 && !last ? 0.42 : 0.44;
      kit.relief('trim', tone, [(from + to) / 2, y, deep / 2 - 0.42], [to - from, last ? tall : tall - MORTAR, deep]);
      y += tall;
    }
  }
  for (let i = 1; i < 10; i++) {
    const turn = (i / 10) * Math.PI;
    if (i === 5) continue;
    const at = [Math.cos(turn) * 0.77, 2.05 + Math.sin(turn) * 0.77, 0.022] as const;
    kit.slab('trim', seam, at, [0.145, MORTAR, 0.006], [0, 0, turn]);
  }
  kit.slab('trim', down(stone, 1.06), [0, 2.05 + 0.79, 0.01], [0.2, 0.24, 0.1]);
}

function dress(atlas: StreetAtlas, rng: Rng): Dressing {
  const art = paint(atlas, rng);
  const arms = ['Cobblers End', 'Lantern Steps', 'Mothwing Yard'].map((name, i) =>
    atlas.cell(`arm-${i}`, 300, 56, shopBoard(name, '#2a1f1a', '#e8c274'))
  );
  const stalls = marketSigns(atlas);
  const { shops } = art;
  let count = pickInt(rng, 0, FRONTS.length);
  const house = (random: Rng) => {
    const n = count++;
    return crookedHouse(art, FRONTS[(n * 4) % FRONTS.length], shops[(n * 5) % shops.length], random);
  };
  return {
    house,
    corner: (random, turn) => {
      const base = crookedHouse(art, CORNERS[turn % 4], shops[turn % shops.length], random, { floors: 2 });
      return {
        house: base,
        face: (kit, width, height) => {
          const portal = { x: 0, y: 0, w: 1.4, h: 2.75, arched: true };
          const stone = 0xa89c94;
          kit.pane(art.doors[turn % 3], 0, 0.1, 0.02, 1.4, 2.65);
          kit.at(0, 0, 0.03, 0, () => spandrels(kit, portal, base.wall));
          kit.at(0, 0, 0.42, 0, () => {
            reveal(kit, portal, 0.42, 0x8a7e78);
            if (kit.fine) masonry(kit, stone);
            else
              for (const side of [-1, 1])
                beam(kit, 'trim', stone, [side * 0.86 - 0.17, 0, side * 0.86 + 0.17, 2.05], -0.42, 0.42);
            kit.shape(ARCHIVOLT, 'trim', stone, [0, 2.05, -0.42], [1.4, 1.4, 0.44]);
            for (const side of [-1, 1]) wallLantern(kit, side * 0.86, 2.3, 0.3);
          });
          kit.box('trim', 0x8a8088, [0, 0, 0.5], [1.9, 0.13, 0.7]);
          const goods = [
            () => cask(kit, [width / 2 - 0.45, 0.05, 0.4], 0.7, 0x7a5236),
            () => cauldron(kit, [width / 2 - 0.5, 0.05, 0.42], 0.62, 0x35323e),
            () => crate(kit, art.boards, [width / 2 - 0.5, 0.05, 0.4], 0.62, 0.3, 0x9a6c42),
          ];
          goods[turn % 3]();
          kit.at(-width + 0.95, 0, 0, 0, goods[(turn + 1) % 3]);
          turret(kit, art, random, 3.75, height);
        },
      };
    },
    court: (kit, random, reach) => market(kit, random, art, stalls, house, reach),
    lamp: streetLantern,
    furniture: (kit, random, spot) => {
      if (spot === 2) kit.at(0, 0, 0.1, Math.PI, () => pump(kit));
      else if (spot > 0 && random() < 0.6) fingerPost(kit, arms);
      else kit.stall((own) => cask(own, [0, 0, -0.05], 0.8, 0x7a5236), { plain: true });
    },
    overhead: (kit, random, z) => {
      if (z > 24 && z < 34 && random() < 0.35) skyBridge(kit, art, random, FRONTAGE - 0.3, z);
      else lanternRope(kit, FRONTAGE, pickFloat(random, 7.9, 8.5), z, pickInt(random, 0, 5));
    },
    skyline: (kit, random) => towers(kit, random, 118, 1),
  };
}

export const WIZARDING: DistrictLook = {
  wall: brickwork(1605, '#9a8c86', 60),
  road: 0xbab5b8,
  paving: 0xaba3a6,
  roadKind: 'setts',
  markings: 'none',
  wet: 0.5,
  night: true,
  shine: 1.15,
  lamps: { colour: 0xffb566, intensity: 1.3, reach: 13 },
  setback: 0,
  dress,
};
