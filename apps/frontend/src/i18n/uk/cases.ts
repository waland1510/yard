import type { Words } from '../facts';

export interface Cases {
  nom: string;
  gen: string;
  dat: string;
  acc: string;
  ins: string;
  voc: string;
}

export const declined = (nom: string, gen: string, dat: string, acc: string, ins: string, voc: string): Cases => ({
  nom,
  gen,
  dat,
  acc,
  ins,
  voc,
});

export const undeclined = (name: string): Cases => declined(name, name, name, name, name, name);

/** `{x}` is the nominative, `{x.gen}` the genitive, and so on. */
export const slots = (key: string, forms: Readonly<Words>): Words =>
  Object.fromEntries(Object.entries(forms).map(([form, text]) => [form === 'nom' ? key : `${key}.${form}`, text]));

const either = new Intl.ListFormat('uk-UA', { type: 'disjunction' });

/** Intl always says "і", but after a vowel it reads "й": "Боу й Одетта". */
export function allOf(items: readonly string[]): string {
  const rest = items.slice(0, -1).join(', ');
  const last = items.at(-1) ?? '';
  return rest ? `${rest} ${/[аеєиіїоуюяaeiouy]$/i.test(rest) ? 'й' : 'і'} ${last}` : last;
}

export const eitherOf = (items: readonly string[]) => either.format(items);
