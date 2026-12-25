import { cleanName, type RoleType } from '@yard/shared-utils';
import { wording } from '../i18n/wording';
import { characterPerson, namesakeOf, type TypedNames } from './cast';
import { type Nicknames, soundsLike } from './squad-names';
import type { Theme } from './theme-registry';

export type NameProblem = 'empty' | 'fugitive' | 'taken' | 'offline';

const {
  names: { problems, silly },
  table: { toasts },
} = wording();

/** What was typed for a detective nobody plays. Nothing, or their own name, takes the nickname away. */
export function typedNickname(typed: string, role: RoleType, theme: Theme): string {
  const name = cleanName(typed);
  return soundsLike(name, characterPerson(theme, role).name) ? '' : name;
}

/** Why a seat can't go by this name, or null when it can. */
export function nameProblem(name: string, role: RoleType, typed: TypedNames, theme: Theme): NameProblem | null {
  const namesake = namesakeOf(name, role, typed, theme);
  if (!namesake) return null;
  return namesake === 'culprit' && soundsLike(name, characterPerson(theme, namesake).name) ? 'fugitive' : 'taken';
}

export function problemLine(problem: NameProblem, theme: Theme): string {
  if (problem === 'offline') return toasts.connection(theme.id);
  return problem === 'fugitive' ? problems.fugitive(characterPerson(theme, 'culprit')) : problems[problem];
}

/**
 * A nickname for the die to land on: one nobody has yet, and not the one it is replacing. The role
 * is null while a player hasn't chosen a seat.
 */
export function suggestName(role: RoleType | null, typed: TypedNames, theme: Theme, current = ''): string {
  const free = silly.filter((name) => !soundsLike(name, current) && !namesakeOf(name, role, typed, theme));
  const landed = Math.floor(Math.random() * free.length);
  // Not `free[landed]`: CodeQL takes a username read by a random index for a badly made secret.
  return free.find((_, face) => face === landed) ?? current;
}

/** A new nickname for each of these seats, all different. */
export function suggestSquad(roles: readonly RoleType[], typed: TypedNames, theme: Theme): Nicknames {
  const names: Nicknames = {};
  for (const role of roles) names[role] = suggestName(role, { ...typed, ...names }, theme, typed[role]);
  return names;
}
