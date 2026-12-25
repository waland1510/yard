import type { Player, RoleType } from '@yard/shared-utils';
import type { Gender, Genders, Person } from '../i18n/facts';
import { characterFor, type Theme, type ThemeName } from './theme-registry';

const ROLES: readonly RoleType[] = ['culprit', 'detective1', 'detective2', 'detective3', 'detective4', 'detective5'];

/** As the portraits show them, for languages whose verbs depend on it. */
const GENDERS: Record<ThemeName, readonly Gender[]> = {
  classic: ['m', 'm', 'f', 'f', 'm', 'm'],
  'harry-potter': ['f', 'm', 'f', 'm', 'm', 'f'],
  barbie: ['f', 'm', 'f', 'f', 'm', 'f'],
  'hunger-games': ['m', 'f', 'm', 'm', 'm', 'f'],
};

export const genderOf = (theme: ThemeName, role: RoleType): Gender => GENDERS[theme][ROLES.indexOf(role)];

export function gendersOf(theme: ThemeName, who: Readonly<Record<string, RoleType | undefined>>): Genders {
  return Object.fromEntries(Object.entries(who).flatMap(([key, role]) => (role ? [[key, genderOf(theme, role)]] : [])));
}

/** The part, whoever plays it. */
export const characterPerson = (theme: Theme, role: RoleType): Person => ({
  role,
  theme: theme.id,
  name: characterFor(theme, role).name,
  human: false,
});

/** Whoever sits there: a human by their own name, an AI seat by its character's (the lobby names those `AI_<role>`). */
export function personOf(role: RoleType, players: readonly Player[], theme: Theme): Person {
  const player = players.find((p) => p.role === role);
  const username = player?.username?.trim();
  if (username && !player?.isAI && !username.startsWith('AI_'))
    return { role, theme: theme.id, name: username, human: true };
  return characterPerson(theme, role);
}
