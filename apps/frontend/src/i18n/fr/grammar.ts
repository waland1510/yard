import type { Words } from '../facts';

/** The H of Hermione, Hélène and Honoré is silent, Harry's and Holborn's are not. */
const SILENT_H =
  'h(adrien|el[eio]|enri|ector|erbert|ercule|erm|erv|ilaire|ippolyte|omere|onor|orace|ortense|ub|ug[ou]|yacinthe)';
const VOWEL_SOUND = new RegExp(`^([aeiouæœø]|y[^aeiou]|${SILENT_H})`, 'i');

const elides = (name: string) => VOWEL_SOUND.test(name.normalize('NFD').replace(/\p{M}/gu, ''));

export const de = (name: string) => (elides(name) ? `d’${name}` : `de ${name}`);
export const que = (name: string) => (elides(name) ? `qu’${name}` : `que ${name}`);

/** `slots('place', { '': 'Holborn', de: 'de Holborn' })` fills `{place}` and `{place.de}`. */
export const slots = (key: string, forms: Words): Words =>
  Object.fromEntries(Object.entries(forms).map(([form, word]) => [form ? `${key}.${form}` : key, word]));
