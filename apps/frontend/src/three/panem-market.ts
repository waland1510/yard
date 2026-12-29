import { plankSign } from './panem-art-signs';
import { type Goods, MARKET_GOODS, MARKET_HEAPS, note } from './panem-goods';
import type { StreetAtlas } from './street-atlas';
import type { Shade, StreetKit } from './street-kit';
import { type Keeper, tradingStall } from './trading-stall';

export const GOODS: readonly Goods[] = ['coal', 'nets', 'apples', 'bread', 'wool'];

const SIGNS: Record<Goods, readonly [stall: string, card: string]> = {
  coal: ['SOOT LANE · COAL, ASSORTED', 'DIAMONDS, EVENTUALLY'],
  nets: ['TAR WHARF · NETS & KNOTS', 'KNOT FOR BEGINNERS'],
  apples: ['ORCHARD ROW · APPLES', 'ONE CAREFUL WORM'],
  bread: ['MILL END · BREAD, WARM', 'CRUST AT NO CHARGE'],
  wool: ['LOOM YARD · WOOL, LOUD', 'SHEEP NOT INCLUDED'],
};

export function marketSigns(atlas: StreetAtlas) {
  const stalls = GOODS.map((goods) => atlas.cell(`district-${goods}`, 440, 78, plankSign(SIGNS[goods][0])));
  const cards = GOODS.map((goods) => atlas.cell(`district-card-${goods}`, 190, 72, plankSign(SIGNS[goods][1], 1)));
  return { stalls, cards };
}

export type MarketSigns = ReturnType<typeof marketSigns>;

const CLOTHS: Record<Goods, { canvas: readonly [Shade, Shade]; skirt: Shade }> = {
  coal: { canvas: [0x5a5a5e, 0xb0a898], skirt: 0x6a6660 },
  nets: { canvas: [0x2f6f78, 0xe0dac6], skirt: 0x2f6f78 },
  apples: { canvas: [0x4f6b34, 0xe0d5b0], skirt: 0x5a7040 },
  bread: { canvas: [0xb0692f, 0xe8dab4], skirt: 0xa6622f },
  wool: { canvas: [0x7c4d6b, 0xe4d8c8], skirt: 0x7c4d6b },
};

const [BOOTS, SOOT] = [0x1c1614, 0x3a3634];

const KEEPERS: Record<Goods, Keeper> = {
  coal: {
    look: {
      skin: 0xb98a6c,
      hair: 0x2a211c,
      hairstyle: 'crop',
      hat: { kind: 'cap', colour: 0x46423e },
      beard: true,
      cut: 'jacket',
      coat: SOOT,
      legs: 0x2c2a2a,
      shoes: BOOTS,
      shirt: 0x8a8478,
      scarf: 0x8a3028,
    },
    pose: {
      hips: 0.93,
      lean: 0.06,
      glance: 0.25,
      feet: [
        [0.12, 0.08, 0.02],
        [-0.11, 0.08, -0.02],
      ],
      hands: [
        [0.2, 1.08, 0.3],
        [-0.22, 1.08, 0.3],
      ],
    },
  },
  nets: {
    look: {
      skin: 0xd39a72,
      hair: 0xa8602e,
      hairstyle: 'curls',
      cut: 'jacket',
      coat: 0x2c5f66,
      legs: 0x3a4a52,
      shoes: BOOTS,
      shirt: 0xe6dcc0,
    },
    pose: {
      hips: 0.94,
      lean: 0.02,
      glance: -0.3,
      feet: [
        [0.12, 0.08, 0.05],
        [-0.1, 0.08, -0.03],
      ],
      hands: [
        [0.1, 1.22, 0.24],
        [-0.12, 1.16, 0.26],
      ],
    },
  },
  apples: {
    look: {
      skin: 0x6b442c,
      hair: 0x17120f,
      hairstyle: 'bun',
      hat: { kind: 'brim', colour: 0xc9a566 },
      cut: 'jacket',
      coat: 0x6a7a3a,
      legs: 0x4a3a2a,
      shoes: BOOTS,
      shirt: 0xe6d9b8,
    },
    pose: {
      hips: 0.92,
      lean: 0.05,
      nod: 0.1,
      feet: [
        [0.1, 0.08, 0.03],
        [-0.1, 0.08, -0.03],
      ],
      hands: [
        [0.26, 1.34, 0.36],
        [-0.2, 1.06, 0.28],
      ],
    },
  },
  bread: {
    look: {
      skin: 0xe8b896,
      hair: 0xd9b46a,
      hairstyle: 'crop',
      cut: 'jacket',
      coat: 0xe6dcc6,
      legs: 0x4a443c,
      shoes: BOOTS,
      shirt: 0xb8713a,
    },
    pose: {
      hips: 0.94,
      lean: 0.08,
      nod: 0.16,
      feet: [
        [0.12, 0.08, 0],
        [-0.12, 0.08, 0],
      ],
      hands: [
        [0.16, 1.1, 0.34],
        [-0.16, 1.1, 0.34],
      ],
    },
  },
  wool: {
    look: {
      skin: 0xa9714d,
      hair: 0xe6e1d6,
      hairstyle: 'bob',
      cut: 'coat',
      coat: 0x7a4a94,
      legs: 0x3a2a44,
      shoes: BOOTS,
      shirt: 0xd8b25a,
      scarf: 0xd8622f,
    },
    pose: {
      hips: 0.9,
      lean: 0.04,
      nod: 0.12,
      glance: 0.15,
      feet: [
        [0.09, 0.08, 0.02],
        [-0.09, 0.08, -0.02],
      ],
      hands: [
        [0.09, 1.2, 0.27],
        [-0.09, 1.19, 0.28],
      ],
    },
  },
};

const CARD_AT: Record<Goods, number> = { coal: 0.12, nets: -0.02, apples: 0.36, bread: 0.44, wool: -0.03 };

export function districtStall(kit: StreetKit, which: number, signs: MarketSigns) {
  const goods = GOODS[which];
  const keeper = kit.fine ? KEEPERS[goods] : undefined;
  tradingStall(
    kit,
    {
      ...CLOTHS[goods],
      goods: (inner, width) => {
        MARKET_GOODS[goods](inner, width);
        note(inner, signs.cards[which], CARD_AT[goods] * width);
      },
      heaps: MARKET_HEAPS[goods],
      sign: signs.stalls[which],
      keeper,
      keepsAt: which % 2 ? 0.45 : -0.45,
      lamps: () => undefined,
    },
    { plain: true }
  );
}
