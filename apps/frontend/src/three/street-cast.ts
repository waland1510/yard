import type { District } from './districts';
import { pickFloat, pickFrom } from './rng';
import type { Hat, Outfit } from './street-person';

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
  drifting?: { colours: readonly number[]; kind: 'leaf' | 'petal' };
}

export const SKINS = [0xf3c4a2, 0xe2a57c, 0xc78559, 0x9a6242, 0x6f432e, 0xf6d2b6];
export const HAIR = [0x231a17, 0x3a261b, 0x6e4327, 0xa86d3a, 0xe0b062, 0x9c9690, 0xb5492a, 0x15131a];

const NIGHT_LEGS = [0x23283a, 0x1d2027, 0x3a3f55, 0x4a3b34];

export const WARDROBES: Record<District | 'harry-potter' | 'barbie', Wardrobe> = {
  city: {
    coats: [0x2b3550, 0x3f4552, 0x5c4a3c, 0x7a2f3a, 0x46606b, 0xb79a76, 0x23262f],
    legs: NIGHT_LEGS,
    accents: [0xd1495b, 0xedae49, 0x00798c, 0xf2e8d5],
    hats: ['bowler', 'bowler', 'cap', 'beanie'],
    hatted: 0.5,
    umbrellas: 0.12,
    scarves: 0.5,
    bags: ['case', 'case', 'tote', 'handbag'],
  },
  soho: {
    coats: [0xd94f70, 0xf2a541, 0x2ba6a0, 0x6c4ab6, 0x2d3047, 0xe85d3a, 0xf4e3c1, 0x2f5fb3],
    legs: NIGHT_LEGS,
    accents: [0xffd166, 0xef476f, 0x06d6a0, 0xf7fff7],
    hats: ['brim', 'beanie', 'cap'],
    hatted: 0.3,
    umbrellas: 0.72,
    scarves: 0.3,
    bags: ['tote', 'handbag'],
  },
  kensington: {
    coats: [0xe9d3ad, 0x7fb0c9, 0xf3a6a0, 0x2f5d50, 0xffffff, 0xc98b4a, 0x3c4a78, 0xe7c04f],
    legs: [0x3c4a6b, 0xd8c7a6, 0x4b4038, 0xf1ece0],
    accents: [0xd1495b, 0x2f7f86, 0xf2c14e, 0x274b7a],
    hats: ['brim', 'brim', 'cap'],
    hatted: 0.4,
    umbrellas: 0,
    scarves: 0.18,
    bags: ['tote', 'handbag', 'tote'],
  },
  east: {
    coats: [0xe5532d, 0x2a9d8f, 0xf4a261, 0x264653, 0xe9c46a, 0x8a5a83, 0x4f6d3a, 0xf1ede2],
    legs: [0x2f3a56, 0x4a6285, 0x2b2522, 0x6b5a45],
    accents: [0xffd23f, 0xee4266, 0x3bceac, 0xffffff],
    hats: ['beanie', 'beanie', 'cap', 'brim'],
    hatted: 0.5,
    umbrellas: 0,
    scarves: 0.3,
    bags: ['tote', 'tote'],
  },
  southbank: {
    coats: [0xff6b6b, 0xffd93d, 0x4d96ff, 0x6bcb77, 0xffffff, 0xff9f68, 0x845ec2],
    legs: [0x3f6ea8, 0xe8dcc4, 0x33415c, 0xf6f3ea],
    accents: [0xff4f5e, 0x18a7b5, 0xffc52e],
    hats: ['brim', 'cap', 'cap'],
    hatted: 0.42,
    umbrellas: 0,
    scarves: 0,
    bags: ['tote', 'tote', 'handbag'],
  },
  north: {
    coats: [0xb5532f, 0x4f6a4a, 0xd6a13d, 0x7a3b4e, 0x35506b, 0xe8dcc0, 0x8b5e3c],
    legs: [0x33405c, 0x4b3a30, 0x2b2b33, 0x6b6250],
    accents: [0xe8b04a, 0xc8372f, 0xf6ecd6, 0x4c7a6a],
    hats: ['beanie', 'beanie', 'cap', 'brim'],
    hatted: 0.55,
    umbrellas: 0,
    scarves: 0.65,
    bags: ['tote', 'tote', 'handbag'],
    drifting: { colours: [0xf0a63a, 0xe2792c, 0xf6c94c, 0xc9562a], kind: 'leaf' },
  },
  bloomsbury: {
    coats: [0x6b4a86, 0x2f6f73, 0xb5524a, 0xc99a4b, 0x3d4a7a, 0x7d8a5a, 0xe5d5bb],
    legs: NIGHT_LEGS,
    accents: [0xf2c14e, 0xe86a7a, 0xf6ecd6, 0x5fb0a5],
    hats: ['brim', 'cap', 'beanie'],
    hatted: 0.45,
    umbrellas: 0.05,
    scarves: 0.6,
    bags: ['tote', 'case', 'tote'],
    drifting: { colours: [0xffd0e4, 0xffb6d4, 0xfff0f6], kind: 'petal' },
  },
  'harry-potter': {
    coats: [0x1f1b2b, 0x2a2238, 0x3a2030, 0x1c2c34, 0x40304a, 0x2f2418],
    legs: [0x17141d, 0x241d22],
    accents: [0xae2330, 0xe0b040, 0x2c6b46, 0x2d4c92],
    hats: ['wizard', 'wizard', 'wizard', 'brim'],
    hatted: 0.75,
    umbrellas: 0,
    scarves: 0.7,
    bags: ['tote', 'case'],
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
  },
};

export function dressed(rng: Rng, wardrobe: Wardrobe, change: Partial<Outfit> = {}): Outfit {
  const long = rng() < 0.5;
  const hat = rng() < wardrobe.hatted ? pickFrom(rng, wardrobe.hats) : null;
  const umbrella = rng() < wardrobe.umbrellas;
  const bag = rng() < 0.42 ? pickFrom(rng, wardrobe.bags) : null;
  const scarf = rng() < wardrobe.scarves;
  return {
    scale: pickFloat(rng, 0.92, 1.06),
    skin: pickFrom(rng, SKINS),
    hair: pickFrom(rng, HAIR),
    hairstyle: long ? pickFrom(rng, ['bob', 'bun', 'tail', 'bob'] as const) : 'short',
    beard: !long && rng() < 0.32,
    coat: pickFrom(rng, wardrobe.coats),
    cut: long
      ? pickFrom(rng, ['coat', 'dress', 'jacket'] as const)
      : pickFrom(rng, ['coat', 'jacket', 'jacket'] as const),
    legs: pickFrom(rng, wardrobe.legs),
    scarf: scarf ? pickFrom(rng, wardrobe.accents) : undefined,
    hat: hat && !umbrella ? { kind: hat, colour: pickFrom(rng, [...wardrobe.coats, ...wardrobe.accents]) } : undefined,
    umbrella: umbrella ? pickFrom(rng, [...wardrobe.accents, ...wardrobe.coats]) : undefined,
    bag: bag ? { kind: bag, colour: pickFrom(rng, [...wardrobe.accents, 0x6b4428, 0x2a2622]) } : undefined,
    phone: !umbrella && rng() < 0.12,
    ...change,
  };
}
