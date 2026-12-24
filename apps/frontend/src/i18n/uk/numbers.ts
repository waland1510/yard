import { counter } from '../grammar';

export const { count, form } = counter('uk-UA');

const MASCULINE = ['нуль', 'один', 'два', 'три', 'чотири', 'п’ять', 'шість', 'сім', 'вісім', 'дев’ять', 'десять'];
const FEMININE = Object.assign([...MASCULINE], { 1: 'одну', 2: 'дві' });
const GENITIVE = [
  'нуля',
  'одного',
  'двох',
  'трьох',
  'чотирьох',
  'п’яти',
  'шести',
  'семи',
  'восьми',
  'дев’яти',
  'десяти',
];
const TIMES = ['жодного разу', 'один раз', 'двічі', 'тричі'];

const spelled = (amount: number, words: readonly string[]) => words[amount] ?? String(amount);

export const numeral = (amount: number) => spelled(amount, MASCULINE);
export const numeralGen = (amount: number) => spelled(amount, GENITIVE);

/** Nominative and accusative alike: "два ліхтарі". */
export const lamps = (amount: number) =>
  amount === 0
    ? 'жодного ліхтаря'
    : `${spelled(amount, MASCULINE)} ${form(amount, { one: 'ліхтар', few: 'ліхтарі', other: 'ліхтарів' })}`;

/** After "з" and "до": "двох ліхтарів". */
export const lampsGen = (amount: number) =>
  `${spelled(amount, GENITIVE)} ${form(amount, { one: 'ліхтаря', other: 'ліхтарів' })}`;

export const rounds = (amount: number) =>
  `${spelled(amount, MASCULINE)} ${form(amount, { one: 'раунд', few: 'раунди', other: 'раундів' })}`;

/** With a figure, for labels and lists: "24 раунди". */
export const roundsShort = (amount: number) => count(amount, { one: 'раунд', few: 'раунди', other: 'раундів' });

export const roundsGen = (amount: number) =>
  `${spelled(amount, GENITIVE)} ${form(amount, { one: 'раунду', other: 'раундів' })}`;

/** Accusative, as it follows "за": "за одну зупинку". */
export const stops = (amount: number) =>
  `${spelled(amount, FEMININE)} ${form(amount, { one: 'зупинку', few: 'зупинки', other: 'зупинок' })}`;

/** After "бракує" and "до": "двох зупинок". */
export const stopsGen = (amount: number) =>
  `${amount === 1 ? 'однієї' : spelled(amount, GENITIVE)} ${form(amount, { one: 'зупинки', other: 'зупинок' })}`;

/** Beside a chart, where figures line up: "1 зупинка". */
export const stopsShort = (amount: number) => count(amount, { one: 'зупинка', few: 'зупинки', other: 'зупинок' });

export const times = (amount: number) =>
  TIMES[amount] ?? `${spelled(amount, MASCULINE)} ${form(amount, { one: 'раз', few: 'рази', other: 'разів' })}`;

/** "9-й раунд", "9-го раунду", "у 9-му раунді", "перед 9-м раундом". */
export const nth = (round: number) => ({
  nom: `${round}-й`,
  gen: `${round}-го`,
  loc: `${round}-му`,
  ins: `${round}-м`,
});
