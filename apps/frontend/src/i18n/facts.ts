import type { MoveType, RoleType } from '@yard/shared-utils';
import type { ThemeName } from '../core/theme-registry';

/**
 * What the game knows, handed over for a language to put into words. Only the language knows which
 * case, gender or preposition its sentence needs, so it gets the facts and never a ready-made phrase.
 */
export type Gender = 'm' | 'f';

export interface Person {
  role: RoleType;
  theme: ThemeName;
  /** The character's name, or whatever somebody typed. */
  name: string;
  /** Somebody typed this name, for themselves or for a detective: it can't be declined, and no gender goes with it. */
  typed: boolean;
}

export interface Stop {
  node: number;
  theme: ThemeName;
}

export type Ticket = MoveType | 'secret' | 'double';

/** Whose screen the words are on: Mr. X's own, or a detective's. */
export type Reader = 'fugitive' | 'squad';

export type Genders = Readonly<Record<string, Gender>>;
export type Words = Readonly<Record<string, string | undefined>>;
