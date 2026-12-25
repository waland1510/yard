import { spikes, swirl, tower } from './big-hair';
import { type Grain, mix, Sculpt } from './figure-sculpt';
import { makeRng, pickFloat, pickFrom } from './rng';
import { FLAT, type Outfit } from './street-mannequin';
import type { Prop } from './street-puppets';

/** The mannequin presses hair flat under a hat, and a ruff counts as one. */
const wig = (name: string, model: (grain: Grain) => ReturnType<Prop['model']>): Prop => ({
  name,
  model: (grain) => model(grain).scale(1 / FLAT[0], 1 / FLAT[1], 1 / FLAT[2]),
});

export const TOWER = wig('wig-tower', tower);
export const SWIRL = wig('wig-swirl', swirl);
export const SPIKES = wig('wig-spikes', spikes);

export const RUFF: Prop = {
  name: 'ruff',
  model: (grain) => {
    const pleats = grain === 'near' ? 20 : 8;
    const sculpt = new Sculpt();
    for (const [low, wide] of [
      [-0.045, 0.172],
      [-0.022, 0.15],
    ])
      sculpt.sheet(4, pleats * 2, (r, c) => {
        const angle = (c / (pleats * 2)) * Math.PI * 2;
        const [far, top] = [r === 1 || r === 2, r > 1];
        const reach = far ? wide * (c % 2 ? 1 : 0.95) : 0.052;
        return {
          x: Math.sin(angle) * reach,
          y: low + (top ? 0.012 : 0) + (far ? (c % 2 ? 0.013 : -0.009) - 0.022 * Math.cos(angle) : 0.006),
          z: Math.cos(angle) * reach - 0.008,
          tone: far ? (c % 2 ? 1.06 : 0.76) : 0.5,
        };
      });
    return sculpt.finish();
  },
};

export const FAN_COLLAR: Prop = {
  name: 'fan-collar',
  model: (grain) => {
    const ribs = grain === 'near' ? 15 : 7;
    return new Sculpt()
      .sheet(
        3,
        ribs,
        (r, c) => {
          const angle = mix(0.36, 1.64, c / (ribs - 1)) * Math.PI;
          const behind = Math.max(0, -Math.cos(angle));
          const out = [0.07, 0.135, 0.19][r] + (r === 2 && c % 2 ? 0.014 : 0);
          return {
            x: Math.sin(angle) * out,
            y: [-0.055, -0.01, 0.03][r] + r * 0.052 * behind,
            z: Math.cos(angle) * out - 0.012,
            tone: (c % 2 ? 1.08 : 0.8) * (r === 0 ? 0.7 : 1),
          };
        },
        false
      )
      .finish();
  },
};

const WIGS = [TOWER, SWIRL, SPIKES] as const;
export const DYES = [0xf4f1ea, 0x27b3a6, 0x7a4fc9, 0xe3b13f, 0xf4f1ea, 0xe8684a] as const;
const FRILLS = [0xfaf5e8, 0xf0c45a, 0x9fe3da, 0xf2a08a, 0xfaf5e8] as const;
const POWDER = 0xf3e9e2;

const PLAIN_WOOL = [0x6d665b, 0x7b6a52, 0x565b54, 0x80786a, 0x5b4f45] as const;

/** Three in four are dressed to be looked at; the fourth came straight from work. */
export function finery(seed: number, fine = true) {
  const rng = makeRng(seed);
  return (outfit: Outfit): Outfit => {
    const own = makeRng(Math.floor(rng() * 2 ** 32));
    const small = outfit.scale < 0.8;
    if (own() < 0.26) return workaday(own, outfit, fine ? 'jacket' : 'coat');
    const collar = own() < 0.62;
    const dressed: Outfit = {
      ...outfit,
      hairstyle: pickFrom(own, WIGS),
      hair: pickFrom(own, DYES),
      beard: false,
      hat: {
        kind: collar ? RUFF : FAN_COLLAR,
        colour: pickFrom(own, FRILLS),
        look: collar ? 'cloth' : 'thin',
      },
      skin: own() < 0.2 ? POWDER : outfit.skin,
      scarf: undefined,
      cowl: undefined,
    };
    if (small) return dressed;
    return {
      ...dressed,
      stoop: Math.min(0, outfit.stoop) - 0.02,
      physique: { ...outfit.physique, shoulders: pickFloat(own, 1.08, 1.17), girth: outfit.physique.girth * 0.97 },
    };
  };
}

function workaday(own: () => number, outfit: Outfit, plain: 'jacket' | 'coat'): Outfit {
  const coat = pickFrom(own, PLAIN_WOOL);
  return {
    ...outfit,
    cut: outfit.cut === 'gown' ? 'dress' : outfit.cut === 'tails' ? plain : outfit.cut,
    coat,
    trim: 0xa8987c,
    shirt: 0xb9ad95,
    legs: 0x3b342d,
    shoes: 0x3a2a1e,
    scarf: own() < 0.4 ? 0x9a6a45 : undefined,
    hat: own() < 0.45 ? { kind: 'cap', colour: 0x4d463c } : undefined,
  };
}
