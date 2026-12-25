import { cleanName, type RoleType } from '@yard/shared-utils';
import type { ThemeName } from './theme-registry';

export type Nicknames = Partial<Record<RoleType, string>>;
export type SquadNames = Partial<Record<ThemeName, Nicknames>>;

const { compare } = new Intl.Collator('en', { sensitivity: 'base' });

/** The collator sees past accents by itself. Dropping them here would drop the vowels of Hindi or Thai too. */
function lettersOf(name: string): string {
  const letters = name.normalize('NFKD').replace(/[^\p{L}\p{N}\p{M}]|\p{Default_Ignorable_Code_Point}/gu, '');
  return /[\p{L}\p{N}]/u.test(letters) ? letters : name;
}

/** Capitals, accents, spaces and full stops don't tell two people apart. */
export const soundsLike = (a: string, b: string): boolean => compare(lettersOf(a), lettersOf(b)) === 0;

/** What is left of these nicknames once others go by some of them. */
export const nicknamesBeside = (taken: readonly string[], nicknames: Nicknames = {}): Nicknames =>
  Object.fromEntries(Object.entries(nicknames).filter(([, name]) => !taken.some((other) => soundsLike(other, name))));

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null;

/** Reads what the browser stored, which may be anything. */
export function readSquadNames(stored: unknown): SquadNames {
  if (!isRecord(stored)) return {};
  const tidy = (names: unknown) =>
    Object.fromEntries(
      Object.entries(isRecord(names) ? names : {})
        .map(([role, name]) => [role, cleanName(name)])
        .filter(([, name]) => name)
    );
  return Object.fromEntries(Object.entries(stored).map(([world, names]) => [world, tidy(names)]));
}
