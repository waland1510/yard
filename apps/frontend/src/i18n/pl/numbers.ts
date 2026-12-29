import { counter } from '../grammar';

export const { count, form } = counter('pl-PL');

const all = new Intl.ListFormat('pl-PL', { type: 'conjunction' });
const either = new Intl.ListFormat('pl-PL', { type: 'disjunction' });

export const allOf = (items: readonly string[]) => all.format(items);
export const eitherOf = (items: readonly string[]) => either.format(items);

type Case = 'nom' | 'gen' | 'acc' | 'loc';
type Forms = readonly [one: string, few: string, many: string];

/** "jedna latarnia", "3 latarnie", "14 latarni", in whichever case the sentence needs. */
const noun =
  (cases: Readonly<Record<Case, Forms>>) =>
  (amount: number, inCase: Case = 'nom') => {
    const [one, few, many] = cases[inCase];
    return amount === 1 ? one : count(amount, { few, many, other: many });
  };

export const lamps = noun({
  nom: ['jedna latarnia', 'latarnie', 'latarni'],
  gen: ['jednej latarni', 'latarni', 'latarni'],
  acc: ['jedną latarnię', 'latarnie', 'latarni'],
  loc: ['jednej latarni', 'latarniach', 'latarniach'],
});

export const rounds = noun({
  nom: ['jedna runda', 'rundy', 'rund'],
  gen: ['jednej rundy', 'rund', 'rund'],
  acc: ['jedną rundę', 'rundy', 'rund'],
  loc: ['jednej rundzie', 'rundach', 'rundach'],
});

export const stops = noun({
  nom: ['jeden przystanek', 'przystanki', 'przystanków'],
  gen: ['jednego przystanku', 'przystanków', 'przystanków'],
  acc: ['jeden przystanek', 'przystanki', 'przystanków'],
  loc: ['jednym przystanku', 'przystankach', 'przystankach'],
});

const TIMES = ['ani razu', 'raz', 'dwa razy', 'trzy razy', 'cztery razy'];
export const times = (amount: number) => TIMES[amount] ?? `${amount} razy`;

const KILOMETRES_IN_A_MILE = 1.609344;
export const oneDecimal = new Intl.NumberFormat('pl-PL', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
/** Always with a decimal, so that "kilometra" fits after any of them. */
export const kilometres = (miles: number) => oneDecimal.format(miles * KILOMETRES_IN_A_MILE);
