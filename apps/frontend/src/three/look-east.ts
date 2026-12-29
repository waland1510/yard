import { awningBelow, nameFoot } from './awnings';
import { brickwork } from './brickwork';
import { cord } from './cord';
import { EAST_COURTS } from './court-murals';
import type { DistrictLook, Dressing, Rng } from './district-look';
import { crateStack, eastMarket, type MarketStall, marketSigns, SHOPPERS } from './east-market';
import { bricksOver, riseOf } from './front-shapes';
import { entrance } from './house-doors';
import { freshPaint, type GroundFloor, type House } from './house-plan';
import { type Casement, fitWindow } from './house-windows';
import { loadingDoor, rollerShutter } from './loading-doors';
import { MURALS, mural } from './murals';
import { cloakAndSaucer, type PubSign, redHerring } from './pub-signs';
import { pickFloat, pickFrom, pickInt } from './rng';
import { premises, shopFloor } from './shop-fronts';
import type { Painter, StreetAtlas } from './street-atlas';
import { aBoard, cabinet, cycleStands, nearKerb, parkingSign } from './street-furniture';
import { lit, type StreetKit } from './street-kit';
import { FRONTAGE } from './street-plan';
import { bin, bollard, festoon, lantern, leafPicture, ledge } from './street-props';
import { board, lettering, type Shop, shopLight } from './street-shops';
import { homely, quiet } from './street-windows';

const BRICK = [0xb29c76, 0x8f5546, 0x87735f, 0xab6b50, 0xc2b08c, 0x75594c];

export interface Quarter {
  shops: readonly Shop[];
  /** The first and the third are pubs: the two `pubSigns` hang there, in that order. */
  names: readonly [string, string, string, string];
  /** Painted on a gable long ago. */
  ghosts: readonly string[];
  door: string;
  market: readonly MarketStall[];
  wardrobe: 'east' | 'toronto';
  pubSigns: (atlas: StreetAtlas) => readonly [PubSign, PubSign];
  murals: readonly Painter[];
  courts: readonly Painter[];
}

const SHOPS: readonly Shop[] = [
  { name: 'GUMSHOE REPAIRS', goods: 'shoes', paint: '#23474f', letters: '#ffd98a' },
  { name: 'COME CLEAN LAUNDERETTE', goods: 'washing', paint: '#e9b23c', letters: '#28313e' },
  { name: 'BEIGEL & BADGE', goods: 'cakes', paint: '#b8382e', letters: '#fff0cf' },
  { name: 'SECOND-HAND ALIBIS', goods: 'hats', paint: '#4a3a5e', letters: '#ffc9a0' },
  { name: 'TICK TOCK & TELL', goods: 'clocks', paint: '#24402f', letters: '#f0d48c' },
];

const GARMENTS: readonly Painter[] = [
  (ctx, _, w, h) => {
    ctx.fillStyle = '#e8e2d2';
    ctx.fillRect(w * 0.24, 0, w * 0.52, h * 0.3);
    ctx.fillRect(w * 0.24, h * 0.28, w * 0.23, h * 0.7);
    ctx.fillRect(w * 0.53, h * 0.28, w * 0.23, h * 0.7);
    ctx.fillStyle = '#c8433a';
    for (let y = 0.05; y < 1; y += 0.14) ctx.fillRect(w * 0.24, h * y, w * 0.52, h * 0.045);
    ctx.clearRect(w * 0.47, h * 0.31, w * 0.06, h * 0.7);
  },
  (ctx, _, w, h) => {
    ctx.fillStyle = '#3a78b8';
    ctx.fillRect(w * 0.24, 0, w * 0.52, h * 0.8);
    ctx.fillRect(w * 0.02, 0, w * 0.96, h * 0.24);
    ctx.fillStyle = '#ffe07a';
    lettering(ctx, 'X', w / 2, h * 0.42, w * 0.5, h * 0.42);
  },
  (ctx, _, w, h) => {
    ctx.fillStyle = '#fbf6ea';
    ctx.fillRect(0, 0, w, h * 0.94);
    ctx.fillStyle = '#e58a9a';
    for (let i = 0; i < 20; i++) {
      ctx.beginPath();
      ctx.arc(w * (0.1 + (i % 5) * 0.2), h * (0.12 + Math.floor(i / 5) * 0.23), w * 0.04, 0, 7);
      ctx.fill();
    }
  },
  (ctx, _, w, h) => {
    ctx.fillStyle = '#54935f';
    ctx.fillRect(w * 0.12, 0, w * 0.26, h * 0.6);
    ctx.fillRect(w * 0.12, h * 0.48, w * 0.4, h * 0.18);
    ctx.fillStyle = '#e8a23c';
    ctx.fillRect(w * 0.6, 0, w * 0.26, h * 0.66);
    ctx.fillRect(w * 0.6, h * 0.54, w * 0.36, h * 0.18);
  },
];

const CASEMENT: Casement = {
  panes: [4, 5],
  frame: 0x2a3135,
  head: 'bricks',
  rise: 0.24,
  drapes: 0,
  guests: ['plant', 'reader', 'dancers', 'lookout'],
  reveal: 0.2,
};

const WALL = [490, 416] as const;
const PUB_SIGN = 7.12;
const COURT_WALLS = [4, 5, 3];
const GATE = 3.2;
const PIER = { inner: 0.55, outer: 0.5 };
const RING = 0x9a4a36;

export function besideTheGate(width: number): readonly { x: number; w: number }[] {
  const w = Math.min(1.4, (width - GATE) / 2 - PIER.inner - PIER.outer);
  const x = (width + GATE) / 4 + (PIER.inner - PIER.outer) / 2;
  return w < 0.8 ? [] : [-1, 1].map((side) => ({ x: side * x, w }));
}

export const brickQuarter =
  ({
    shops: goods,
    names: signs,
    ghosts: lines,
    door,
    market,
    wardrobe,
    pubSigns,
    murals: paintings,
    courts,
  }: Quarter) =>
  (atlas: StreetAtlas, rng: Rng): Dressing => {
    const pick = pickInt(rng, 0, paintings.length);
    const first = pickInt(rng, 0, goods.length);
    const painter = (i: number) =>
      i < paintings.length ? paintings[(pick + i) % paintings.length] : courts[(i - paintings.length) % courts.length];
    const painted = (i: number) => atlas.cell(`mural-${i}`, ...WALL, painter(i));
    const shop = (i: number) =>
      premises(atlas, `shop-${i}`, goods[(first + i) % goods.length], { night: true, mirrored: i % 2 === 1 });

    // All of this fits on the sheet only in this order.
    const murals = [0, 1, 2].map(painted);
    const front = entrance(atlas, 'door', { paint: door, surround: '#2c2a2c', number: '7', light: '#ffcf86' });
    const loading = atlas.cell('loading', 200, 280, (ctx, _, w, h) => {
      ctx.fillStyle = '#2f6a68';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.4)';
      ctx.lineWidth = 5;
      for (let x = 0; x <= w; x += w / 8) ctx.strokeRect(x, 0, w / 8, h);
      ctx.fillStyle = '#1d4644';
      for (const y of [0.12, 0.8]) ctx.fillRect(0, h * y, w, h * 0.07);
      ctx.save();
      ctx.translate(w / 2, h / 2);
      ctx.rotate(-0.9);
      ctx.fillRect(-h * 0.45, -8, h * 0.9, 16);
      ctx.restore();
    });
    murals.push(...[3, 4].map(painted));
    const shops = [shop(0)];
    const leaf = atlas.cell('leaf', 256, 256, leafPicture('leaf'));
    shops.push(...[1, 2, 3].map(shop));
    const iron = { frame: '#26323a', columns: 4, rows: 5, arch: 0.14, bar: 5, glass: ['#e8b79c', '#4a4450'] as const };
    const dark = [
      atlas.cell('iron-a', 220, 260, quiet(iron, null)),
      atlas.cell('iron-b', 220, 260, quiet({ ...iron, glass: ['#aeb4d8', '#3a3c50'] }, null)),
      atlas.cell('iron-c', 220, 260, quiet({ ...iron, frame: '#2f5a5c' }, '#d8a070')),
    ];
    const home = [
      atlas.cell('loft-plant', 220, 260, homely(iron, 'plant', '#ffcf86', '#5a6b4a')),
      atlas.cell('loft-reader', 220, 260, homely(iron, 'reader', '#ffcf86', '#a8573f')),
      atlas.cell('loft-dance', 220, 260, homely(iron, 'dancers', '#ffb27a', '#3a5a6a')),
    ];
    const stallSigns = marketSigns(atlas, market);
    const washing = GARMENTS.map((paint, i) => atlas.cell(`garment-${i}`, 150, 190, paint));
    const pubs = pubSigns(atlas);
    const ghosts = lines.map((line, i) =>
      atlas.cell(`ghost-${i}`, 700, 110, (ctx, _, w, h) => {
        ctx.fillStyle = 'rgba(244, 232, 206, 0.86)';
        lettering(ctx, line, w / 2, h / 2, w * 0.94, h * 0.72);
      })
    );
    const names = signs.map((name, i) =>
      atlas.cell(`name-${i}`, 460, 84, board(name, i % 2 ? '#23474f' : '#8e1f22', '#ffdf9c', true))
    );

    let count = pickInt(rng, 0, 4);
    let markets = 0;
    const yard: GroundFloor = (kit, width, height, random, near, carve) => {
      const n = count++;
      if (n % 3 === 2 && carve) {
        const gate = { x: 0, y: 0, w: GATE, h: height - 0.5, rise: 0.3 };
        const windows = besideTheGate(width).map((at) => ({ ...at, y: 1.1, h: 1.9, rise: 0.2 }));
        carve([gate, ...windows]);
        rollerShutter(kit, gate, 0x3c4a50, 0xb5654a);
        kit.shape(bricksOver(gate, 0.24), 'trim', RING, [0, gate.h - riseOf(gate), near ? 0.012 : 0.02], [1, 1, 1]);
        for (const hole of windows) {
          const [lit, luck] = [kit.extra() < 0.3, kit.extra()];
          const casement = { ...CASEMENT, panes: [3, 4] as const, guests: undefined };
          fitWindow(kit, hole, { casement, brick: RING, trim: 0xb89a78, lit, luck, room: [2.6, height, 1.1] });
        }
        return;
      }
      if (n % 3 === 2) {
        kit.box('solid', 0x3c4a50, [0, 0, 0.03], [GATE + 0.2, height - 0.5, 0.1]);
        for (let y = 0.1; near && y < height - 0.6; y += 0.115)
          kit.sheet('trim', 0x55666c, [-GATE / 2, y, 0.1], [GATE, 0, 0], [0, 0.1, -0.008]);
        for (const { x, w } of besideTheGate(width)) kit.pane(dark[n % 3], x, 1.1, 0.03, w, 1.9);
        return;
      }
      const w = Math.min(width - 0.4, 6.8);
      shopFloor(kit, shops[n % 4], { width: w, height: height - 0.35 }, carve);
      shopLight(kit, 0.5);
      ledge(kit, 0x33383c, [0, height - 0.32, 0], [w + 0.1, 0.16, 0.3]);
      if (near)
        awningBelow(
          kit,
          pickFrom(random, [
            [0xe05038, 0xfdf0d4],
            [0x2f8f8a, 0xfdf0d4],
            [0xf0ae34, 0xfdf0d4],
          ] as const),
          nameFoot(height - 0.35),
          w * 0.95
        );
    };
    const house = (random: Rng, beside?: House): House => {
      const tall = random() < 0.55;
      const ghost = random() < 0.4 ? pickFrom(random, ghosts) : null;
      const size = tall ? pickFloat(random, 7.5, 9.6) : pickFloat(random, 5.4, 6.6);
      const paint = freshPaint(random, BRICK, beside);
      return {
        width: size,
        depth: 8,
        floors: tall ? 3 : 2,
        groundHeight: 3.8,
        floorHeight: 3.25,
        paint,
        wall: paint,
        trim: 0xe0b68a,
        roof: 0x54535c,
        windows: { every: 2.5, width: 1.7, height: 2, rise: 0.55 },
        dark,
        lit: home,
        casement: CASEMENT,
        home: 0.24,
        top: tall ? pickFrom(random, ['gable', 'parapet'] as const) : 'parapet',
        chimneys: !tall,
        ground: yard,
        extra: (kit, { width, floors, groundHeight, floorHeight }, height, _, built) => {
          if (ghost && floors > 2)
            kit.sheet(
              'cutout',
              0xffffff,
              [-width * 0.44, height - 0.98, 0.04],
              [width * 0.88, 0, 0],
              [0, 0.72, 0],
              0xffffff,
              ghost
            );
          if (!tall) return;
          for (let floor = 0; floor < Math.min(floors, 2); floor++) {
            const y = groundHeight + floor * floorHeight + 0.3;
            if (kit.fine && built) loadingDoor(kit, { x: 0, y, w: 1.7, h: 2.35 }, 0x3b5d5a);
            else kit.pane(loading, 0, y, 0.06, 1.7, 2.35);
          }
          kit.slab('solid', 0x2a2c30, [0, height - 0.15, 0.85], [0.18, 0.22, 1.9]);
          cord(kit, 0x2a2c30, [0, height - 0.2, 1.7], [0, height - 2.3, 1.7], 0.02);
          kit.slab('solid', 0xa9733f, [0, height - 2.6, 1.7], [0.7, 0.7, 0.7], [0, 0.4, 0]);
        },
      };
    };
    return {
      house,
      corner: (random, turn) => {
        const base = {
          ...house(random),
          floors: 2 + (turn % 2),
          top: 'parapet' as const,
          chimneys: false,
          extra: undefined,
        };
        return {
          house:
            turn % 2 === 0
              ? base
              : {
                  ...base,
                  home: 0,
                  windows: { ...base.windows, width: 0 },
                  extra: (kit: StreetKit, _: House, height: number) => {
                    const besideTheOther = Math.abs(kit.world(0, 0, 1).x - kit.world(0, 0, 0).x) > 0.5 ? 1 : 0;
                    mural(kit, murals[(turn >> 1) * 2 + besideTheOther], [0, 3.95, 0.04], [7.1, height - 4.3]);
                  },
                },
          front: {
            entrance: front,
            name: names[turn],
            windows: [dark[turn % 3], home[turn % 3]],
            trim: 0xd2ab84,
            from: 4.4,
            storey: 3.25,
          },
          face: (kit, width, height) => {
            ledge(kit, 0xe0b68a, [0, height - 0.1, 0], [width, 0.3, 0.4]);
            if (turn % 2 === 0) pubs[turn >> 1](kit, PUB_SIGN);
          },
        };
      },
      court: (kit, random, reach) => {
        const wall = COURT_WALLS[markets++ % COURT_WALLS.length];
        const painting = { far: painted(wall), painter: painter(wall) };
        eastMarket(kit, random, { stalls: market, signs: stallSigns, painting, leaf, house, reach });
      },
      company: { wardrobe, people: SHOPPERS },
      lamp: (kit, near) => lantern(kit, 0x24413c, lit(0xffd9a0, 2.4), near),
      furniture: (kit, random, spot) => {
        if (spot === 0)
          nearKerb(kit, [
            () => cycleStands(kit, 2),
            () => aBoard(kit, 0, 0),
            () => cabinet(kit, 0, 0, 0x4a4f4c),
            () => parkingSign(kit, 0, 0.1),
          ]);
        else if (spot === 1) {
          const first = Math.floor(random() * 4);
          kit.stall((near) => crateStack(near, first), { plain: true });
        } else if (spot === 2) bin(kit, 0, 0);
        else for (const x of [-1, 1]) bollard(kit, x, 0);
      },
      overhead: (kit, random, z) => {
        festoon(
          FRONTAGE,
          7.6,
          0.85,
          10,
          (x, y, i) => {
            if (random() < 0.18) return;
            const wide = i % 4 === 2 ? 1.3 : 0.95;
            kit.sheet(
              'cloth',
              0xffffff,
              [x - wide / 2, y - 1.12, z],
              [wide, 0, 0],
              [0, 1.14, 0],
              0xffffff,
              washing[(i * 3 + Math.floor(z)) % 4]
            );
          },
          (a, b) => cord(kit, 0xe8e0cc, a, b, 0.012),
          z
        );
      },
    };
  };

const [CREAM, RED, TEAL, GOLD, PLUM] = [0xfff2d8, 0xe8503a, 0x2f8f8a, 0xf0ae34, 0x7a4a86];
const MARKET: readonly MarketStall[] = [
  {
    trade: 'fruit',
    name: 'APPLES & ALIBIS',
    paint: '#24402f',
    letters: '#ffe08a',
    canvas: [TEAL, CREAM],
    skirt: 0x2f5a3c,
  },
  {
    trade: 'beigels',
    name: 'BEIGELS: BOILED, NEVER GRILLED',
    paint: '#8e1f22',
    letters: '#fff0cf',
    canvas: [RED, CREAM],
    skirt: 0x8a3a30,
  },
  {
    trade: 'disguises',
    name: 'DISGUISES, NEARLY NEW',
    paint: '#4a3a5e',
    letters: '#ffc9a0',
    canvas: [PLUM, CREAM],
    skirt: 0x4a3a5e,
  },
  {
    trade: 'lost',
    name: 'LOST PROPERTY, FOUND',
    paint: '#23474f',
    letters: '#ffd98a',
    canvas: [GOLD, CREAM],
    skirt: 0x35505a,
  },
];

export const EAST: DistrictLook = {
  wall: brickwork(77, '#cdbfae', 34),
  road: 0xf2e8e2,
  paving: 0xf4e2d4,
  night: true,
  shine: 0.62,
  lamps: { colour: 0xffbe7c, intensity: 0.9, reach: 11 },
  setback: 0,
  sheet: 2648,
  dress: brickQuarter({
    shops: SHOPS,
    names: ['THE RED HERRING', 'PIE & MOTIVE', 'THE CLOAK & SAUCER', 'THE LONG COAT'],
    ghosts: ['FINE TEAS & ALIBIS', 'HOBBS & DAUGHTERS · LOCKSMITHS', 'TRY OUR INVISIBLE INK'],
    door: '#a63a28',
    market: MARKET,
    wardrobe: 'east',
    pubSigns: () => [redHerring, cloakAndSaucer],
    murals: MURALS,
    courts: EAST_COURTS,
  }),
};
