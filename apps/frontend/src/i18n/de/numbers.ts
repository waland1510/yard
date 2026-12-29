import { counter } from '../grammar';

const all = new Intl.ListFormat('de-DE', { type: 'conjunction' });
const either = new Intl.ListFormat('de-DE', { type: 'disjunction' });
const { count, form } = counter('de-DE');
export const oneDecimal = new Intl.NumberFormat('de-DE', { minimumFractionDigits: 1, maximumFractionDigits: 1 });

const KILOMETRES_PER_MILE = 1.609344;
/** Without the unit: "19,9". */
export const kilometres = (miles: number) => oneDecimal.format(miles * KILOMETRES_PER_MILE);

export const allOf = (items: readonly string[]) => all.format(items);
export const eitherOf = (items: readonly string[]) => either.format(items);

const TO_TWELVE = [
  'keine',
  'eine',
  'zwei',
  'drei',
  'vier',
  'fünf',
  'sechs',
  'sieben',
  'acht',
  'neun',
  'zehn',
  'elf',
  'zwölf',
];

const LAMP = { one: 'Laterne', other: 'Laternen' };
const ROUND = { one: 'Runde', other: 'Runden' };
const STOP = { one: 'Haltestelle', other: 'Haltestellen' };
type Noun = typeof LAMP;

/** All three are feminine, so the dative differs from the rest only in "einer" and "keiner". */
const some = (noun: Noun) => (amount: number) => (amount > 1 ? count(amount, noun) : inWords(amount, noun));
const someDative = (noun: Noun) => (amount: number) =>
  amount > 1 ? count(amount, noun) : `${amount === 1 ? 'einer' : 'keiner'} ${noun.one}`;

function inWords(amount: number, noun: Noun): string {
  const word = TO_TWELVE[amount];
  return word ? `${word} ${form(amount, noun)}` : count(amount, noun);
}

export const lamps = some(LAMP);
export const lampsDative = someDative(LAMP);
/** Dative too: "bei einer brennenden Laterne" */
export const burningLamps = (amount: number) =>
  amount === 1 ? 'einer brennenden Laterne' : `${amount} brennenden Laternen`;
export const rounds = some(ROUND);
export const roundsDative = someDative(ROUND);
export const stops = some(STOP);
export const stopsDative = someDative(STOP);

export const stopsInWords = (amount: number) => inWords(amount, STOP);
export const stopsDativeInWords = (amount: number) => (amount > 1 ? stopsInWords(amount) : stopsDative(amount));
export const roundsInWords = (amount: number) => inWords(amount, ROUND);

/** "einmal", "zweimal", "13-mal". */
export const times = (amount: number) =>
  amount === 1 ? 'einmal' : amount in TO_TWELVE ? `${TO_TWELVE[amount]}mal` : `${amount}-mal`;
