import type { Words } from '../facts';

/** Hermione's H is silent, Harry's and Holborn's are not. */
const ELIDES = /^([aeiouàâäéèêëîïôöûüœ]|y[^aeiou]|hermione)/i;

export const de = (name: string) => (ELIDES.test(name) ? `d’${name}` : `de ${name}`);
export const que = (name: string) => (ELIDES.test(name) ? `qu’${name}` : `que ${name}`);

/** `slots('place', { '': 'Holborn', de: 'de Holborn' })` fills `{place}` and `{place.de}`. */
export const slots = (key: string, forms: Words): Words =>
  Object.fromEntries(Object.entries(forms).map(([form, word]) => [form ? `${key}.${form}` : key, word]));
