import type { RoleType } from '@yard/shared-utils';
import type { ThemeName } from '../../core/theme-registry';
import type { Gender, Person } from '../facts';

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
    detective1: {
      gender: 'm',
      nom: 'Pewniak',
      gen: 'Pewniaka',
      dat: 'Pewniakowi',
      acc: 'Pewniaka',
      ins: 'Pewniakiem',
      voc: 'Pewniaku',
    },
    detective2: {
      gender: 'f',
      nom: 'Nowina',
      gen: 'Nowiny',
      dat: 'Nowinie',
      acc: 'Nowinę',
      ins: 'Nowiną',
      voc: 'Nowino',
    },
    detective3: {
      gender: 'f',
      nom: 'Rutyna',
      gen: 'Rutyny',
      dat: 'Rutynie',
      acc: 'Rutynę',
      ins: 'Rutyną',
      voc: 'Rutyno',
    },
    detective4: {
      gender: 'm',
      nom: 'Druczek',
      gen: 'Druczka',
      dat: 'Druczkowi',
      acc: 'Druczka',
      ins: 'Druczkiem',
      voc: 'Druczku',
    },
    detective5: {
      gender: 'm',
      nom: 'Gołąbek',
      gen: 'Gołąbka',
      dat: 'Gołąbkowi',
      acc: 'Gołąbka',
      ins: 'Gołąbkiem',
      voc: 'Gołąbku',
    },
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
  toronto: {
    culprit: {
      gender: 'm',
      nom: 'Rocco',
      gen: 'Rocca',
      dat: 'Roccowi',
      acc: 'Rocca',
      ins: 'Rokkiem',
      voc: 'Rocco',
    },
    detective1: fixed('Queenie', 'f'),
    detective2: { gender: 'm', nom: 'Duff', gen: 'Duffa', dat: 'Duffowi', acc: 'Duffa', ins: 'Duffem', voc: 'Duff' },
    detective3: { gender: 'f', nom: 'Dina', gen: 'Diny', dat: 'Dinie', acc: 'Dinę', ins: 'Diną', voc: 'Dino' },
    detective4: {
      gender: 'm',
      nom: 'Winston',
      gen: 'Winstona',
      dat: 'Winstonowi',
      acc: 'Winstona',
      ins: 'Winstonem',
      voc: 'Winston',
    },
    detective5: {
      gender: 'm',
      nom: 'Roncy',
      gen: 'Roncy’ego',
      dat: 'Roncy’emu',
      acc: 'Roncy’ego',
      ins: 'Roncym',
      voc: 'Roncy',
    },
  },
};

/** A name somebody typed stays as it is, behind a noun that declines for it. */
export function declined({ role, theme, name, typed }: Person): Declined {
  if (!typed) return CAST[theme][role];
  const noun = role === 'culprit' ? 'gracz' : 'detektyw';
  return {
    nom: name,
    gen: `${noun}a ${name}`,
    dat: `${noun}owi ${name}`,
    acc: `${noun}a ${name}`,
    ins: `${noun}em ${name}`,
    voc: name,
  };
}

export const fugitiveOf = (theme: ThemeName): Declined => CAST[theme].culprit;

/** The part's own form of a word, a man's first. */
export const agree = ({ role, theme }: Pick<Person, 'role' | 'theme'>, he: string, she: string): string =>
  CAST[theme][role].gender === 'f' ? she : he;
