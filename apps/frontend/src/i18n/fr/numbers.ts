import { counter } from '../grammar';

const { form, count: figures } = counter('fr-FR');

export { figures };

const WORDS = ['zéro', 'un', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf', 'dix'];

const all = new Intl.ListFormat('fr-FR', { type: 'conjunction' });
const either = new Intl.ListFormat('fr-FR', { type: 'disjunction' });

export const allOf = (items: readonly string[]) => all.format(items);
export const eitherOf = (items: readonly string[]) => either.format(items);

export const inWords = (count: number) => WORDS[count] ?? String(count);

function counted(count: number, one: string, other: string): string {
  const forms = { one, other };
  return WORDS[count] ? `${WORDS[count]} ${form(count, forms)}` : figures(count, forms);
}

export const rounds = (count: number) => counted(count, 'tour', 'tours');
export const stops = (count: number) => counted(count, 'arrêt', 'arrêts');
export const times = (count: number) => (count === 1 ? 'une fois' : counted(count, 'fois', 'fois'));
export const roundsInFigures = (count: number) => figures(count, { one: 'tour', other: 'tours' });
export const stopsInFigures = (count: number) => figures(count, { one: 'arrêt', other: 'arrêts' });

/** "une lampe", but "14 lampes": figures, to match the chart beside them. */
function lit(count: number, one: string, other: string): string {
  if (count === 0) return `aucune ${one}`;
  return count === 1 ? `une ${one}` : figures(count, { one, other });
}

export const lamps = (count: number) => lit(count, 'lampe', 'lampes');
export const lampsLit = (count: number) => lit(count, 'lampe allumée', 'lampes allumées');

/** Intl writes "1 janvier", and French says "1er janvier". */
export const onDate = (date: Date, options: Intl.DateTimeFormatOptions) =>
  date.toLocaleDateString('fr-FR', options).replace(/\b1(?=\s)/, '1er');
