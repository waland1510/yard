import type { ThemeName } from '../../core/theme-registry';
import type { Ticket } from '../facts';
import { themes } from './themes';

const all = new Intl.ListFormat('en-GB', { type: 'conjunction' });
const either = new Intl.ListFormat('en-GB', { type: 'disjunction' });

export const allOf = (items: readonly string[]) => all.format(items);
export const eitherOf = (items: readonly string[]) => either.format(items);

/** "no lamps", "one lamp", "14 lamps". */
export function counted(count: number, one: string): string {
  if (count === 1) return `one ${one}`;
  return `${count === 0 ? 'no' : count} ${one}s`;
}

export const rounds = (count: number) => `${count} ${count === 1 ? 'round' : 'rounds'}`;
export const stops = (count: number) => counted(count, 'stop');
export const times = (count: number) => (count === 1 ? 'once' : count === 2 ? 'twice' : `${count} times`);

export const ticket = (theme: ThemeName, kind: Ticket) => themes[theme].transportation[kind];
