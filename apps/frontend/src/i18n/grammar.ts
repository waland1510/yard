import type { Genders, Words } from './facts';

export const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);
export const uncapital = (text: string) => text.charAt(0).toLowerCase() + text.slice(1);

const SLOT = /\{([\w.]+)(?::([^|{}]*)\|([^{}]*))?\}/g;

/**
 * `{place}` is replaced by its word, and `{Place}` by the same word with a capital. `{x:ran|ran}`
 * picks its first form when `x` is a man and its second when she's a woman, for languages whose
 * verbs care. A slot without a word stays as it is, so that a test can find it.
 */
export function fill(line: string, words: Words, genders: Genders = {}): string {
  return line.replace(SLOT, (slot, key: string, he?: string, she?: string) => {
    if (he !== undefined && she !== undefined) return genders[key] === 'f' ? she : he;
    const exact = words[key];
    if (exact !== undefined) return exact;
    const word = words[uncapital(key)];
    return word === undefined ? slot : capital(word);
  });
}

type Forms = Partial<Record<Intl.LDMLPluralRule, string>> & { other: string };

/** "5 lamps" in a language with any number of plurals: `count(5, { one: 'lamp', other: 'lamps' })`. */
export function counter(locale: string) {
  const rules = new Intl.PluralRules(locale);
  const figures = new Intl.NumberFormat(locale);
  const form = (amount: number, forms: Forms) => forms[rules.select(amount)] ?? forms.other;
  return {
    form,
    count: (amount: number, forms: Forms) => `${figures.format(amount)}\u00a0${form(amount, forms)}`,
  };
}
