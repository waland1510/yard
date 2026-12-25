import type { District } from './districts';
import type { Cut } from './figure-bodies';
import { makeRng, pickFloat, pickFrom } from './rng';
import { setDress } from './set-dress';
import type { Hairstyle, Hat, Outfit } from './street-mannequin';

type Rng = () => number;

export interface Wardrobe {
  coats: readonly number[];
  legs: readonly number[];
  accents: readonly number[];
  hats: readonly Hat[];
  hatted: number;
  umbrellas: number;
  scarves: number;
  bags: readonly ('tote' | 'case' | 'handbag')[];
  rucksacks: number;
  women: readonly Cut[];
  men: readonly Cut[];
  mixed: number;
  drifting?: { colours: readonly number[]; kind: 'leaf' | 'petal' };
}

const SKINS = [
  0xf0c9ae, 0xe8b896, 0xe0ac86, 0xd39a72, 0xc18660, 0xa86e4a, 0x8c5839, 0x6f432b, 0x553222, 0x43281c, 0xecc2a8,
  0xdba887,
];
const DARK_HAIR = [0x15110f, 0x1c1512, 0x261a14];
const FAIR_HAIR = [0x2a1d16, 0x3b281c, 0x54371f, 0x6d4a2b, 0x8c6438, 0xb08a52, 0x7c3d20, 0x1f1815];
const GREY_HAIR = [0x6f6d6a, 0x94918b, 0x565453, 0xaaa69f];

const DENIM = [0x2b3a55, 0x3a4c68, 0x1f2a3e];
const TOWN_LEGS = [0x20232b, 0x17181d, 0x2a2e38, 0x3a332c, ...DENIM];
const LEATHER = [0x16120f, 0x1d1815, 0x3a2417, 0x4a2e1c];
const TRAINERS = [0x8f8d88, 0x6d6e72, 0x22252b];
const SHIRTS = [0xc8ccd1, 0xb4bdc8, 0x8f9aa8, 0x3a3d44, 0x6d2f33, 0x4d5a48, 0xc9b999];

const TOWN_WOMEN: readonly Cut[] = ['dress', 'dress', 'coat', 'parka', 'jacket'];
const TOWN_MEN: readonly Cut[] = ['coat', 'jacket', 'parka', 'jacket'];

/** The worlds besides London, whose streets have a cast of their own. */
export type ThemedScene = 'harry-potter' | 'barbie' | 'hunger-games' | 'toronto';

export const WARDROBES: Record<District | ThemedScene, Wardrobe> = {
  city: {
    coats: [0x1f2430, 0x2b3242, 0x33353b, 0x16181d, 0x8f7450, 0x4a4037, 0x4d555f, 0x5a2a30],
    legs: [0x1c1f27, 0x2a2e38, 0x16171b, 0x3a3d44],
    accents: [0x8c2a34, 0xb08a3c, 0x2d5a66, 0xc9c0b0, 0x39506e],
    hats: ['brim', 'cap', 'beanie'],
    hatted: 0.2,
    umbrellas: 0.2,
    scarves: 0.5,
    bags: ['case', 'case', 'tote', 'handbag'],
    rucksacks: 0.25,
    women: ['coat', 'dress', 'dress', 'jacket'],
    men: ['coat', 'coat', 'jacket', 'jacket'],
    mixed: 0.25,
  },
  soho: {
    coats: [0x1b1c22, 0x2d3047, 0x5b2333, 0x8a5a2e, 0x2f4f4c, 0x3a2a40, 0x9b8f7c, 0x24344f, 0x6b3a28],
    legs: TOWN_LEGS,
    accents: [0xc08a34, 0xa8324a, 0x3f7f78, 0xcfc8ba],
    hats: ['beanie', 'cap', 'brim'],
    hatted: 0.25,
    umbrellas: 0.66,
    scarves: 0.35,
    bags: ['tote', 'handbag'],
    rucksacks: 0.25,
    women: TOWN_WOMEN,
    men: TOWN_MEN,
    mixed: 0.3,
  },
  kensington: {
    coats: [0xb79f78, 0x6f8494, 0x2f4a40, 0x2b3550, 0xc7bba6, 0x8a5f38, 0x7d3f3a, 0x55585f, 0xd2c7b4],
    legs: [0x34405a, 0x9a8b6f, 0x40372f, 0x24272f, ...DENIM],
    accents: [0x9c3440, 0x356a70, 0xc09a45, 0x2f4a72],
    hats: ['brim', 'cap'],
    hatted: 0.25,
    umbrellas: 0,
    scarves: 0.35,
    bags: ['tote', 'handbag', 'tote'],
    rucksacks: 0.15,
    women: TOWN_WOMEN,
    men: TOWN_MEN,
    mixed: 0.25,
  },
  east: {
    coats: [0x9a4a30, 0x2f5f5a, 0xa8773f, 0x26404a, 0x6a4a68, 0x46563a, 0xb8ae9c, 0x1f2126, 0x3c4a66],
    legs: [...DENIM, 0x2b2522, 0x5a4d3e, 0x1b1c20],
    accents: [0xc99a36, 0xb04050, 0x4f9a88, 0xd0cabd],
    hats: ['beanie', 'beanie', 'cap'],
    hatted: 0.4,
    umbrellas: 0,
    scarves: 0.3,
    bags: ['tote', 'tote'],
    rucksacks: 0.35,
    women: ['parka', 'jacket', 'dress', 'robe', 'coat'],
    men: ['parka', 'jacket', 'parka', 'coat'],
    mixed: 0.42,
  },
  southbank: {
    coats: [0xb5574c, 0xc7a24a, 0x3f648f, 0x5f8a62, 0xc9c5ba, 0xa8683f, 0x4a4660, 0x2a3140],
    legs: [0x3a5a80, 0xa89c82, 0x2f3b52, 0x24272f, ...DENIM],
    accents: [0xb0404a, 0x2f7f8c, 0xc9a03c],
    hats: ['cap', 'cap', 'brim'],
    hatted: 0.3,
    umbrellas: 0,
    scarves: 0.12,
    bags: ['tote', 'tote', 'handbag'],
    rucksacks: 0.4,
    women: ['jacket', 'dress', 'jacket', 'robe'],
    men: ['jacket', 'jacket', 'parka'],
    mixed: 0.35,
  },
  north: {
    coats: [0x8a4a32, 0x47583f, 0x9c7a3c, 0x5a3040, 0x34485c, 0xb5ab95, 0x6b4a32, 0x24272e],
    legs: [0x2f3a50, 0x43362c, 0x26272d, 0x574f42, ...DENIM],
    accents: [0xb98a3c, 0x9c3630, 0xcfc4ae, 0x4c7264],
    hats: ['beanie', 'beanie', 'cap', 'brim'],
    hatted: 0.45,
    umbrellas: 0,
    scarves: 0.6,
    bags: ['tote', 'tote', 'handbag'],
    rucksacks: 0.3,
    women: ['coat', 'parka', 'dress', 'jacket'],
    men: ['parka', 'coat', 'jacket'],
    mixed: 0.3,
    drifting: { colours: [0xf0a63a, 0xe2792c, 0xf6c94c, 0xc9562a], kind: 'leaf' },
  },
  bloomsbury: {
    coats: [0x4f3d62, 0x2f555a, 0x83423c, 0x9a7a44, 0x353f5e, 0x646d4c, 0xb8ac94, 0x26282f],
    legs: TOWN_LEGS,
    accents: [0xbf9540, 0xa8485a, 0xcfc6b4, 0x4f8a82],
    hats: ['cap', 'beanie', 'brim'],
    hatted: 0.3,
    umbrellas: 0.05,
    scarves: 0.6,
    bags: ['tote', 'case', 'tote'],
    rucksacks: 0.45,
    women: ['coat', 'dress', 'jacket', 'parka'],
    men: ['jacket', 'coat', 'jacket', 'parka'],
    mixed: 0.4,
    drifting: { colours: [0xffd0e4, 0xffb6d4, 0xfff0f6], kind: 'petal' },
  },
  'harry-potter': {
    coats: [0x1f1b2b, 0x2a2238, 0x3a2030, 0x1c2c34, 0x40304a, 0x2f2418],
    legs: [0x17141d, 0x241d22],
    accents: [0x8a2430, 0xb8923c, 0x2c5b42, 0x2d4478],
    hats: ['wizard', 'wizard', 'wizard', 'brim'],
    hatted: 0.7,
    umbrellas: 0,
    scarves: 0.6,
    bags: ['tote', 'case'],
    rucksacks: 0,
    women: ['robe', 'robe', 'coat'],
    men: ['robe', 'robe', 'coat'],
    mixed: 0,
  },
  barbie: {
    coats: [0xff5fa8, 0xffa6d0, 0xfff0f6, 0xb48cff, 0x7fd8ff, 0xffe27a, 0xff86bd],
    legs: [0xffffff, 0xff9fcb, 0x8fd6ff, 0xc9a8ff],
    accents: [0xffffff, 0xff3f96, 0xffe27a],
    hats: ['brim', 'cap'],
    hatted: 0.35,
    umbrellas: 0,
    scarves: 0.1,
    bags: ['handbag', 'handbag', 'tote'],
    rucksacks: 0,
    women: ['dress', 'dress', 'jacket'],
    men: ['jacket', 'jacket', 'coat'],
    mixed: 0,
  },
  'hunger-games': {
    coats: [0x1fa39a, 0xb8358c, 0xd9a521, 0x6a2fa0, 0xe2553a, 0x2e7fd0, 0xf0ede4, 0x1a1a1f, 0x7fc241],
    legs: [0x17171c, 0xf0ede4, 0x3a1f5a, 0x0f4a52],
    accents: [0xe8c04a, 0xe2483a, 0x35d0c0, 0xf4f0e6],
    hats: ['brim', 'brim', 'bowler'],
    hatted: 0.55,
    umbrellas: 0,
    scarves: 0.45,
    bags: ['handbag', 'case'],
    rucksacks: 0,
    women: ['gown', 'dress', 'dress', 'coat'],
    men: ['tails', 'coat', 'tails'],
    mixed: 0,
  },
  toronto: {
    coats: [0x1f2a3c, 0xb3262a, 0x2f5d50, 0x3a3d44, 0x1c1f24, 0xc9a24a, 0x4f6f94, 0x7a4a34, 0xd8d3c6, 0x5a3a5c],
    legs: [0x20242c, 0x17181d, 0x3a3d44, ...DENIM],
    accents: [0xc8322c, 0xf2f2ee, 0x2f66a8, 0xf0b22e],
    hats: ['beanie', 'beanie', 'beanie', 'cap'],
    hatted: 0.55,
    umbrellas: 0,
    scarves: 0.6,
    bags: ['tote', 'tote', 'case'],
    rucksacks: 0.42,
    women: ['parka', 'parka', 'coat', 'jacket'],
    men: ['parka', 'parka', 'jacket', 'coat'],
    mixed: 0.4,
    drifting: { colours: [0xd9482b, 0xe9762b, 0xf0a63a, 0xc7352f], kind: 'leaf' },
  },
};

const HI_VIS = [0xd8dc2a, 0xe8752a];
const SARIS = [0x7a2440, 0x9a5a24, 0x1f5a58, 0x3a2f6a, 0x7f3a2a];
const SHARED = { umbrella: undefined, bag: undefined, phone: false, rucksack: undefined } as const;

export function createDresser(rng: Rng, usual: Wardrobe) {
  const { wardrobe: borrowed } = setDress();
  const wardrobe = borrowed ? WARDROBES[borrowed] : usual;
  const worn: number[] = [];

  function coatFor(own: Rng) {
    for (let i = 0; i < 6; i++) {
      const coat = pickFrom(own, wardrobe.coats);
      if (!worn.includes(coat)) return coat;
    }
    return pickFrom(own, wardrobe.coats);
  }

  function grownUp(own: Rng, woman = own() < 0.5): Outfit {
    const old = own() < 0.16;
    const skin = pickFrom(own, SKINS);
    const dark = ((skin >> 16) & 255) < 0xc8;
    const coat = coatFor(own);
    const cut = pickFrom(own, woman ? wardrobe.women : wardrobe.men);
    const heavy = own() ** 1.8;
    const umbrella =
      own() < wardrobe.umbrellas
        ? pickFrom(own, [0x15171c, 0x1a1c22, 0x15171c, 0x26282e, 0x1f2a3c, 0x2a2c30, ...wardrobe.accents])
        : undefined;
    const bag =
      own() < 0.36
        ? { kind: pickFrom(own, wardrobe.bags), colour: pickFrom(own, [...LEATHER, 0x6b4428, 0x8f887a]) }
        : undefined;
    const hat = own() < wardrobe.hatted ? pickFrom(own, wardrobe.hats) : null;
    const styles: readonly Hairstyle[] = woman
      ? dark
        ? ['bun', 'curls', 'long', 'bob', 'tail']
        : ['bob', 'long', 'bun', 'tail', 'bob']
      : dark
        ? ['crop', 'crop', 'curls']
        : ['crop', 'crop', 'crop', old ? 'none' : 'crop'];
    const tie = !woman && (cut === 'coat' || cut === 'jacket') && own() < 0.6;
    const shirt = pickFrom(own, SHIRTS);
    return {
      scale: (woman ? pickFloat(own, 0.885, 0.975) : pickFloat(own, 0.955, 1.055)) - (old ? 0.02 : 0),
      physique: {
        girth: (woman ? 0.91 : 0.95) + heavy * 0.24,
        shoulders: woman ? pickFloat(own, 0.92, 0.97) : pickFloat(own, 1, 1.05),
        hips: woman ? pickFloat(own, 1.0, 1.08) : pickFloat(own, 0.93, 0.99),
        legs: pickFloat(own, 0.975, 1.03),
        head: (woman ? 1.0 : 0.985) + pickFloat(own, -0.02, 0.03),
      },
      stoop: old ? pickFloat(own, 0.09, 0.17) : pickFloat(own, -0.01, 0.035),
      skin,
      hair: pickFrom(own, old ? GREY_HAIR : dark ? DARK_HAIR : FAIR_HAIR),
      hairstyle: pickFrom(own, styles),
      beard: !woman && own() < 0.34,
      coat,
      cut,
      weave: cut === 'parka' ? pickFrom(own, ['quilt', 'plain'] as const) : 'plain',
      shirt,
      trim: tie || cut === 'robe' ? pickFrom(own, wardrobe.accents) : shirt,
      legs: pickFrom(own, wardrobe.legs),
      shoes: pickFrom(own, cut === 'parka' || own() < 0.25 ? TRAINERS : LEATHER),
      gloves: own() < 0.3 ? pickFrom(own, [0x17171a, 0x2b2320, 0x3a3d44]) : undefined,
      scarf: own() < wardrobe.scarves ? pickFrom(own, wardrobe.accents) : undefined,
      hat:
        hat && umbrella === undefined
          ? { kind: hat, colour: pickFrom(own, [...wardrobe.coats, ...wardrobe.accents]) }
          : undefined,
      umbrella,
      bag,
      rucksack:
        !bag && own() < wardrobe.rucksacks ? pickFrom(own, [0x23262d, 0x2b3a4a, 0x4a4336, 0x5a2f2a]) : undefined,
      phone: umbrella === undefined && own() < 0.14,
    };
  }

  function character(own: Rng, base: Outfit): Outfit {
    const roll = own();
    const woman = base.physique.hips >= 1;
    if (roll < 0.22) {
      return {
        ...base,
        cut: 'jacket',
        weave: 'hiVis',
        coat: pickFrom(own, HI_VIS),
        shirt: 0x2a2d35,
        trim: 0x2a2d35,
        legs: 0x23283a,
        shoes: 0x2a2018,
        hat: { kind: 'beanie', colour: 0x24272e },
        scarf: undefined,
        cowl: undefined,
      };
    }
    if (roll < 0.42 && woman) {
      const cloth = pickFrom(own, [0x2a2d38, 0x6a5a6a, 0x8f8574, 0x2f4550, ...wardrobe.accents]);
      return {
        ...base,
        cut: own() < 0.5 ? 'robe' : 'coat',
        trim: base.coat,
        cowl: cloth,
        scarf: undefined,
        hat: undefined,
      };
    }
    if (roll < 0.55 && woman) {
      const sari = pickFrom(own, SARIS);
      return {
        ...base,
        cut: 'robe',
        coat: sari,
        trim: pickFrom(own, [0xb08a3c, 0x8a3040, 0x2f6a68]),
        skin: pickFrom(own, [0xa86e4a, 0x8c5839, 0xc18660]),
        hair: DARK_HAIR[0],
        hairstyle: 'bun',
        shoes: LEATHER[2],
        hat: undefined,
      };
    }
    if (roll < 0.7) return { ...base, cowl: base.coat, cut: 'parka', weave: 'plain', hat: undefined, scarf: undefined };
    if (roll < 0.85) return { ...base, cut: 'jacket', weave: 'stripes', shirt: base.coat, trim: base.coat };
    return { ...base, cut: woman ? 'coat' : 'jacket', weave: 'check' };
  }

  function remember(outfit: Outfit) {
    worn.push(outfit.coat);
    if (worn.length > 4) worn.shift();
    return outfit;
  }

  return {
    dress(change: Partial<Outfit> = {}, woman?: boolean): Outfit {
      const own = makeRng(Math.floor(rng() * 2 ** 32));
      const base = grownUp(own, woman);
      const outfit = own() < wardrobe.mixed ? character(own, base) : base;
      return remember({ ...outfit, ...change });
    },
    child(change: Partial<Outfit> = {}): Outfit {
      const own = makeRng(Math.floor(rng() * 2 ** 32));
      const base = grownUp(own);
      const uniform = own() < 0.5 && wardrobe.mixed > 0;
      return remember({
        ...base,
        ...SHARED,
        scale: pickFloat(own, 0.66, 0.74),
        physique: { girth: 0.98, shoulders: 0.92, hips: 0.95, legs: 0.9, head: 1.3 },
        stoop: 0,
        beard: false,
        cut: uniform ? 'jacket' : 'parka',
        weave: uniform ? 'plain' : base.weave,
        coat: uniform ? pickFrom(own, [0x1c2a4a, 0x4a1f2a, 0x1f3a2e]) : base.coat,
        shirt: 0xd9dde2,
        trim: uniform ? pickFrom(own, [0x8a2a34, 0xb08a3c, 0x2f5a8a]) : 0xd9dde2,
        legs: uniform ? 0x3a3d44 : base.legs,
        cowl: undefined,
        ...change,
      });
    },
  };
}

export type Dresser = ReturnType<typeof createDresser>;
