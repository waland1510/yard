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
  /** A player's own name, or the character's for an AI seat. */
  name: string;
  /** Somebody's real name: it can't be declined, and their gender isn't known. */
  human: boolean;
}

export interface Stop {
  node: number;
  theme: ThemeName;
}

export type Ticket = MoveType | 'secret' | 'double';

export type Genders = Readonly<Record<string, Gender>>;
export type Words = Readonly<Record<string, string | undefined>>;
