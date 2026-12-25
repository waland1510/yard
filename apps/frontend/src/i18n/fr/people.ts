import type { ThemeName } from '../../core/theme-registry';
import type { Gender, Person, Words } from '../facts';
import { capital } from '../grammar';
import { de, slots } from './grammar';
import { allOf } from './numbers';

interface PersonForms {
  /** For the start of a sentence. */
  opening: string;
  le: string;
  de: string;
  a: string;
}

export const called = ({ name }: Person): PersonForms => ({
  opening: name,
  le: name,
  de: de(name),
  a: `à ${name}`,
});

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

const FUGITIVES: Record<ThemeName, Gender> = {
  classic: 'm',
  'harry-potter': 'f',
  barbie: 'f',
  'hunger-games': 'm',
  toronto: 'm',
};

export const fugitiveGender = (theme: ThemeName): Gender => FUGITIVES[theme];
