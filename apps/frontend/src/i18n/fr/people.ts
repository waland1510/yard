import type { RoleType } from '@yard/shared-utils';
import type { ThemeName } from '../../core/theme-registry';
import type { Gender, Person, Words } from '../facts';
import { capital } from '../grammar';
import { de, slots } from './grammar';
import { allOf } from './numbers';

/** The classic squad are "le détective 1" and "la détective 2"; anybody else is called by name. */
const WOMEN: readonly RoleType[] = ['detective2', 'detective3'];

interface PersonForms {
  /** For the start of a sentence. A player's own name stays as they wrote it. */
  opening: string;
  le: string;
  de: string;
  a: string;
}

export function called({ role, theme, name, human }: Person): PersonForms {
  if (human || theme !== 'classic' || role === 'culprit')
    return { opening: name, le: name, de: de(name), a: `à ${name}` };
  const number = name.toLowerCase();
  if (WOMEN.includes(role))
    return { opening: `La ${number}`, le: `la ${number}`, de: `de la ${number}`, a: `à la ${number}` };
  return { opening: `Le ${number}`, le: `le ${number}`, de: `du ${number}`, a: `au ${number}` };
}

/** `{who}`, `{Who}`, `{who.de}` and `{who.a}`, for one person or several. */
export function peopleSlots(key: string, people: readonly Person[]): Words {
  const forms = people.map(called);
  const joined = (form: 'le' | 'de' | 'a') => allOf(forms.map((person) => person[form]));
  const [first, ...others] = forms;
  return {
    ...slots(key, { '': joined('le'), de: joined('de'), a: joined('a') }),
    [capital(key)]: allOf([first.opening, ...others.map(({ le }) => le)]),
  };
}

const FUGITIVES: Record<ThemeName, Gender> = { classic: 'm', 'harry-potter': 'f', barbie: 'f', 'hunger-games': 'm' };

export const fugitiveGender = (theme: ThemeName): Gender => FUGITIVES[theme];
