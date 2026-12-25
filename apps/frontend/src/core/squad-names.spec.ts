import { DETECTIVES } from './cast';
import { nicknamesBeside, readSquadNames, soundsLike } from './squad-names';
import { THEME_NAMES } from './theme-registry';

describe('readSquadNames', () => {
  it.each([
    ['nothing', null],
    ['nothing at all', undefined],
    ['a string', 'Biscuit'],
    ['a list', ['Biscuit']],
    ['nothing for a world', { classic: null }],
    ['a string for a world', { classic: 'Biscuit' }],
    ['a list for a world', { classic: ['Biscuit'] }],
    ['anything but words for names', { classic: { detective1: { name: 'Biscuit' }, detective2: 7, detective3: null } }],
    ['names nobody can see', { classic: { detective1: '', detective2: ' \n ', detective3: '\u200b' } }],
  ])('readSquadNames_of %s_namesNobody', (_, stored) => {
    const names = readSquadNames(stored);
    expect(THEME_NAMES.flatMap((world) => DETECTIVES.flatMap((role) => names[world]?.[role] ?? []))).toEqual([]);
  });

  it('readSquadNames_withSomethingWrongInOnePlace_tidiesAndKeepsTheRest', () => {
    const stored = {
      classic: { detective1: ' Tea \n Leaf ', detective2: 'AI_Biscuit', detective3: {}, detective4: '' },
      barbie: { detective5: 'Kipper' },
      'harry-potter': [],
    };
    expect(readSquadNames(stored)).toEqual({
      classic: { detective1: 'Tea Leaf', detective2: 'Biscuit' },
      barbie: { detective5: 'Kipper' },
      'harry-potter': {},
    });
  });
});

describe('soundsLike', () => {
  it.each([
    ['capitals', 'PEARL', 'Pearl'],
    ['accents', 'Amelie', 'Amélie'],
    ['letters with a stroke', 'Golabek', 'Gołąbek'],
    ['letters written as one', 'Fol Oeil', 'Fol Œil'],
    ['accents typed as a separate character', 'Ame\u0301lie', 'Amélie'],
    ['spaces', ' Tea  Leaf ', 'Tealeaf'],
    ['full stops', 'mr x', 'Mr. X'],
    ['hyphens and quotation marks', '“Mad Eye”', 'Mad-Eye'],
    ['emoji beside a name', 'Pearl 🦪', 'Pearl'],
    ['a letter nobody can see', 'Mr. X\u3164', 'Mr. X'],
    ['the optional vowels of Arabic', 'مُحَمَّد', 'محمد'],
    ['capitals of another alphabet', 'ВАРЕНИК', 'Вареник'],
    ['an emoji and itself', '🦊', '🦊'],
  ])('soundsLike_with %s_isTheSameName', (_, one, other) => {
    expect(soundsLike(one, other)).toBe(true);
    expect(soundsLike(other, one)).toBe(true);
  });

  it.each([
    ['two emoji', '🦊', '🐙'],
    ['two kinds of punctuation', '?!', '...'],
    ['an emoji and a letter', '🦊', 'F'],
    ['two numbers', 'Agent 1', 'Agent 2'],
    ['two alphabets', 'Рон', 'Ron'],
    ['other vowels in Hindi', 'मीना', 'मीनू'],
    ['other vowels in Thai', 'รัก', 'รุก'],
    ['a breve that makes another letter', 'Гай', 'Гаи'],
    ['a name and nothing', 'Pearl', ''],
  ])('soundsLike_with %s_isTwoNames', (_, one, other) => {
    expect(soundsLike(one, other)).toBe(false);
  });
});

describe('nicknamesBeside', () => {
  const nicknames = { detective1: 'Biscuit', detective2: 'Tea Leaf' };

  it('nicknamesBeside_othersWithOneOfThem_areTheRest', () => {
    expect(nicknamesBeside(['Ada', 'tealeaf'], nicknames)).toEqual({ detective1: 'Biscuit' });
  });

  it.each([
    ['nobody', []],
    ['strangers', ['Ada', '']],
  ])('nicknamesBeside_%s_areAllOfThem', (_, taken) => {
    expect(nicknamesBeside(taken, nicknames)).toEqual(nicknames);
    expect(nicknamesBeside(taken)).toEqual({});
  });
});
