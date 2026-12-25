import type { Player, RoleType } from '@yard/shared-utils';
import {
  characterPerson,
  DETECTIVES,
  genderOf,
  gendersOf,
  namesakeOf,
  personNamed,
  personOf,
  personOnBoard,
  type TypedNames,
  typedNames,
} from './cast';
import { characterFor, getTheme } from './theme-registry';

const classic = getTheme('classic');
const [hunch, pearl] = classic.characters.detectives.map(({ name }) => name);
const seat = (role: RoleType, player: Partial<Player> = {}): Player => ({
  id: 1,
  role,
  position: 1,
  taxiTickets: 1,
  busTickets: 1,
  undergroundTickets: 1,
  ...player,
});

describe('typedNames', () => {
  it.each([
    ['a person', { username: 'Ada' }, 'Ada'],
    ['a person with an untidy name', { username: ' Ada\u0000 \n Lovelace\u202e ' }, 'Ada Lovelace'],
    ['an AI detective with a nickname', { username: 'AI_Biscuit', isAI: true }, 'Biscuit'],
    ['an AI detective with an untidy nickname', { username: 'AI_ Tea \n Leaf ', isAI: true }, 'Tea Leaf'],
    ['a seat named before anybody sat down', { username: 'AI_Biscuit', isAI: false }, 'Biscuit'],
    ['an AI detective nobody has named', { username: 'AI_detective2', isAI: true }, ''],
    ['a person who has stepped out', { username: 'Ada', isAI: true }, ''],
    ['an empty seat', {}, ''],
  ])('typedNames_of %s_areWhatSomebodyChose', (_, player, name) => {
    expect(typedNames([seat('detective2', player)])).toEqual({ detective2: name });
  });

  it.each([
    ['AI_culprit', ''],
    ['AI_Moriarty', ''],
    ['Sam', 'Sam'],
  ])('typedNames_ofMrXCalled "%s"_leaveTheAiItsAlias', (username, name) => {
    expect(typedNames([seat('culprit', { username })])).toEqual({ culprit: name });
  });

  it('typedNames_withAPersonAndANicknameAlike_leaveItToThePerson', () => {
    const players = [
      seat('detective1', { username: 'AI_Biscuit', isAI: true }),
      seat('detective2', { username: 'BISCUIT' }),
      seat('detective3', { username: 'AI_Kipper', isAI: true }),
    ];
    const names = players.map(({ role }) => personOf(role, players, classic).name);
    expect(names).toEqual([hunch, 'BISCUIT', 'Kipper']);
  });
});

describe('namesakeOf', () => {
  const typed: TypedNames = { culprit: 'Sam', detective1: 'Ada', detective2: 'Tea Leaf', detective3: '' };

  it.each([
    ['the alias of Mr. X', 'mr x', 'detective1', 'culprit'],
    ['the name of whoever plays him', 'SAM', 'detective1', 'culprit'],
    ['another player', 'ada', 'detective3', 'detective1'],
    ['a nickname', 'tealeaf', 'detective1', 'detective2'],
    ['a character who goes by a nickname now', pearl, 'detective1', 'detective2'],
    ['a character nobody has renamed', characterFor(classic, 'detective5').name, 'culprit', 'detective5'],
    ['somebody, before choosing a seat', 'Ada', null, 'detective1'],
    ['their own character', hunch, 'detective1', null],
    ['themselves', 'ada', 'detective1', null],
    ['nobody', 'Zoe', 'detective1', null],
  ] as const)('namesakeOf_whoeverIsCalledLike %s_isFound', (_, name, role, namesake) => {
    expect(namesakeOf(name, role, typed, classic)).toBe(namesake);
  });
});

describe('personNamed', () => {
  it('personNamed_withANickname_goesByIt', () => {
    expect(personNamed('detective2', { detective2: 'Biscuit' }, classic)).toEqual({
      role: 'detective2',
      theme: 'classic',
      name: 'Biscuit',
      typed: true,
    });
  });

  it.each([
    ['nothing', { detective1: 'Ada' }],
    ['their own name', { detective2: pearl.toUpperCase() }],
    ['the name of another character', { detective2: hunch }],
    ['the alias of Mr. X', { detective2: 'mr x' }],
    ['a name somebody else has too', { detective2: 'Ada', detective4: 'ADA' }],
  ])('personNamed_whoTyped %s_goesByTheirCharacter', (_, typed) => {
    expect(personNamed('detective2', typed, classic)).toEqual(characterPerson(classic, 'detective2'));
  });

  it('personNamed_twoWithOneName_bothGoByTheirCharacters', () => {
    const typed = { detective1: 'Ada', detective2: 'ada', detective3: 'Bram' };
    expect(DETECTIVES.slice(0, 3).map((role) => personNamed(role, typed, classic).name)).toEqual([
      hunch,
      pearl,
      'Bram',
    ]);
  });

  it('personNamed_calledAfterACharacterOfAnotherWorld_keepsTheName', () => {
    expect(personNamed('detective2', { detective2: 'Hermione' }, classic).name).toBe('Hermione');
    expect(personNamed('detective1', { detective1: 'Hermione' }, getTheme('harry-potter')).name).toBe('Harry');
  });
});

describe('Mr. X in the news', () => {
  const players = [seat('culprit', { username: 'Sam' }), seat('detective2', { username: 'AI_Biscuit', isAI: true })];

  it('personOnBoard_ofMrX_isHisAliasWhoeverPlaysHim', () => {
    expect(personOnBoard('culprit', players, classic)).toEqual(characterPerson(classic, 'culprit'));
    expect(personOf('culprit', players, classic)).toMatchObject({ name: 'Sam', typed: true });
  });

  it('personOnBoard_ofADetective_isWhateverTheyAreCalled', () => {
    expect(personOnBoard('detective2', players, classic)).toMatchObject({ name: 'Biscuit', typed: true });
    expect(personOnBoard('detective3', players, classic)).toEqual(characterPerson(classic, 'detective3'));
  });
});

describe('genders', () => {
  it.each([
    ['classic', ['Pearl', 'Bailey']],
    ['harry-potter', ['Bellatrix', 'Hermione', 'Tonks']],
    ['barbie', ['Dazzle', 'Juno', 'Priya', 'Odette']],
  ] as const)('genderOf_theWomenIn %s_areThoseInThePortraits', (world, women) => {
    const seats: readonly RoleType[] = ['culprit', ...DETECTIVES];
    const found = seats.filter((role) => genderOf(world, role) === 'f');
    expect(found.map((role) => characterFor(getTheme(world), role).name)).toEqual(women);
  });

  it('gendersOf_aRemarkAboutNobodyInParticular_leavesThemOut', () => {
    expect(gendersOf('classic', { me: 'detective3', x: 'culprit', mate: undefined })).toEqual({ me: 'f', x: 'm' });
  });
});
