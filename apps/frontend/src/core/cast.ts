import { cleanName, isAIName, nicknameOf, type Player, type RoleType } from '@yard/shared-utils';
import type { Gender, Genders, Person } from '../i18n/facts';
import { nicknamesBeside, soundsLike } from './squad-names';
import { characterFor, type Theme, type ThemeName } from './theme-registry';

export const DETECTIVES: readonly RoleType[] = ['detective1', 'detective2', 'detective3', 'detective4', 'detective5'];
export const SEATS: readonly RoleType[] = ['culprit', ...DETECTIVES];

/** As the portraits show them, for languages whose verbs depend on it. */
const GENDERS: Record<ThemeName, readonly Gender[]> = {
  classic: ['m', 'm', 'f', 'f', 'm', 'm'],
  'harry-potter': ['f', 'm', 'f', 'm', 'm', 'f'],
  barbie: ['f', 'm', 'f', 'f', 'm', 'f'],
  'hunger-games': ['m', 'f', 'm', 'm', 'm', 'f'],
  toronto: ['m', 'f', 'm', 'f', 'm', 'm'],
};

export const genderOf = (theme: ThemeName, role: RoleType): Gender => GENDERS[theme][SEATS.indexOf(role)];

export function gendersOf(theme: ThemeName, who: Readonly<Record<string, RoleType | undefined>>): Genders {
  return Object.fromEntries(Object.entries(who).flatMap(([key, role]) => (role ? [[key, genderOf(theme, role)]] : [])));
}

/** What people typed, by seat: their own names, and nicknames for the detectives nobody plays. */
export type TypedNames = Readonly<Partial<Record<RoleType, string>>>;

function typedName({ role, username, isAI }: Player): string {
  // Everything in the story calls Mr. X by his alias, so an AI in his seat can't have a nickname.
  if (isAIName(username)) return (role !== 'culprit' && nicknameOf(role, username)) || '';
  return isAI ? '' : cleanName(username);
}

/** A detective nobody plays gives up a nickname that somebody at the table goes by. */
export function typedNames(players: readonly Player[]): TypedNames {
  const typedBy = (nobody: boolean): TypedNames =>
    Object.fromEntries(
      players.filter(({ username }) => isAIName(username) === nobody).map((seat) => [seat.role, typedName(seat)])
    );
  const people = typedBy(false);
  return { ...nicknamesBeside(Object.values(people), typedBy(true)), ...people };
}

/** Another seat this name could be mistaken for, going by its character's name or a typed one. */
export function namesakeOf(name: string, role: RoleType | null, typed: TypedNames, theme: Theme): RoleType | null {
  const isCalled = (other: RoleType) =>
    [characterFor(theme, other).name, typed[other]].some((taken) => taken && soundsLike(name, taken));
  return SEATS.find((other) => other !== role && isCalled(other)) ?? null;
}

/** The part, whoever plays it. */
export const characterPerson = (theme: Theme, role: RoleType): Person => ({
  role,
  theme: theme.id,
  name: characterFor(theme, role).name,
  typed: false,
});

/**
 * Whoever sits there, by the name somebody typed for them, or else as their character. Two seats with
 * the same name both go by their characters', or nobody could tell who is meant.
 */
export function personNamed(role: RoleType, typed: TypedNames, theme: Theme): Person {
  const character = characterPerson(theme, role);
  const name = typed[role];
  if (!name || soundsLike(name, character.name) || namesakeOf(name, role, typed, theme)) return character;
  return { ...character, name, typed: true };
}

export const personOf = (role: RoleType, players: readonly Player[], theme: Theme): Person =>
  personNamed(role, typedNames(players), theme);

/** For news from the board, where Mr. X goes by his alias whoever plays him. */
export const personOnBoard = (role: RoleType, players: readonly Player[], theme: Theme): Person =>
  role === 'culprit' ? characterPerson(theme, role) : personOf(role, players, theme);
