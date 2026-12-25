import type { RoleType } from '@yard/shared-utils';
import type { ThemeName } from '../../core/theme-registry';
import type { Gender, Person } from '../facts';
import { themes } from './themes';

type Case = 'nom' | 'gen' | 'dat' | 'acc' | 'ins' | 'voc';
export type Declined = Readonly<Record<Case, string>>;

interface Character extends Declined {
  gender: Gender;
}

/** Foreign women's names that end in a consonant or a silent letter don't decline, and neither does "Beau". */
const fixed = (name: string, gender: Gender): Character => ({
  gender,
  nom: name,
  gen: name,
  dat: name,
  acc: name,
  ins: name,
  voc: name,
});

const detective = (seat: number, gender: Gender): Character => ({
  gender,
  nom: `Detektyw ${seat}`,
  gen: `Detektywa ${seat}`,
  dat: `Detektywowi ${seat}`,
  acc: `Detektywa ${seat}`,
  ins: `Detektywem ${seat}`,
  voc: gender === 'm' ? `Detektywie ${seat}` : `Detektyw ${seat}`,
});

const CAST: Record<ThemeName, Record<RoleType, Character>> = {
  classic: {
    culprit: {
      gender: 'm',
      nom: 'Mister X',
      gen: 'Mistera X',
      dat: 'Misterowi X',
      acc: 'Mistera X',
      ins: 'Misterem X',
      voc: 'Misterze X',
    },
    detective1: detective(1, 'm'),
    detective2: detective(2, 'f'),
    detective3: detective(3, 'f'),
    detective4: detective(4, 'm'),
    detective5: detective(5, 'm'),
  },
  'harry-potter': {
    culprit: fixed('Bellatriks', 'f'),
    detective1: {
      gender: 'm',
      nom: 'Harry',
      gen: 'Harry’ego',
      dat: 'Harry’emu',
      acc: 'Harry’ego',
      ins: 'Harrym',
      voc: 'Harry',
    },
    detective2: {
      gender: 'f',
      nom: 'Hermiona',
      gen: 'Hermiony',
      dat: 'Hermionie',
      acc: 'Hermionę',
      ins: 'Hermioną',
      voc: 'Hermiono',
    },
    detective3: { gender: 'm', nom: 'Ron', gen: 'Rona', dat: 'Ronowi', acc: 'Rona', ins: 'Ronem', voc: 'Ron' },
    detective4: {
      gender: 'm',
      nom: 'Szalonooki',
      gen: 'Szalonookiego',
      dat: 'Szalonookiemu',
      acc: 'Szalonookiego',
      ins: 'Szalonookim',
      voc: 'Szalonooki',
    },
    detective5: fixed('Tonks', 'f'),
  },
  barbie: {
    culprit: fixed('Dazzle', 'f'),
    detective1: { gender: 'm', nom: 'Marlo', gen: 'Marla', dat: 'Marlowi', acc: 'Marla', ins: 'Marlem', voc: 'Marlo' },
    detective2: fixed('Juno', 'f'),
    detective3: { gender: 'f', nom: 'Priya', gen: 'Priyi', dat: 'Priyi', acc: 'Priyę', ins: 'Priyą', voc: 'Priyo' },
    detective4: fixed('Beau', 'm'),
    detective5: fixed('Odette', 'f'),
  },
  'hunger-games': {
    culprit: { gender: 'm', nom: 'Snow', gen: 'Snowa', dat: 'Snowowi', acc: 'Snowa', ins: 'Snowem', voc: 'Snow' },
    detective1: fixed('Katniss', 'f'),
    detective2: { gender: 'm', nom: 'Peeta', gen: 'Peety', dat: 'Peecie', acc: 'Peetę', ins: 'Peetą', voc: 'Peeta' },
    detective3: {
      gender: 'm',
      nom: 'Gale',
      gen: 'Gale’a',
      dat: 'Gale’owi',
      acc: 'Gale’a',
      ins: 'Gale’em',
      voc: 'Gale',
    },
    detective4: {
      gender: 'm',
      nom: 'Finnick',
      gen: 'Finnicka',
      dat: 'Finnickowi',
      acc: 'Finnicka',
      ins: 'Finnickiem',
      voc: 'Finnick',
    },
    detective5: {
      gender: 'f',
      nom: 'Johanna',
      gen: 'Johanny',
      dat: 'Johannie',
      acc: 'Johannę',
      ins: 'Johanną',
      voc: 'Johanno',
    },
  },
};

/** A real player's name stays as it is, behind a noun that declines for it. */
export function declined({ role, theme, name, human }: Person): Declined {
  if (!human) return { ...CAST[theme][role], nom: name };
  return {
    nom: name,
    gen: `gracza ${name}`,
    dat: `graczowi ${name}`,
    acc: `gracza ${name}`,
    ins: `graczem ${name}`,
    voc: name,
  };
}

export const fugitiveOf = (theme: ThemeName): Declined =>
  declined({ role: 'culprit', theme, name: themes[theme].culprit, human: false });

/** The part's own form of a word, a man's first. */
export const agree = ({ role, theme }: Pick<Person, 'role' | 'theme'>, he: string, she: string): string =>
  CAST[theme][role].gender === 'f' ? she : he;
