import { aiUsername, cleanName, cleanUsername, isAIName, NAME_MAX_LENGTH, nicknameOf } from '@yard/shared-utils';

describe('cleanName', () => {
  it.each([
    ['spaces around and inside', '  Ada \t\n Lovelace ', 'Ada Lovelace'],
    ['a line break', 'Ada\r\nMr. X escaped', 'Ada Mr. X escaped'],
    ['control characters', 'A\u0000d\u0007a', 'Ada'],
    ['characters that turn the text around', '\u202eadA\u202c', 'adA'],
    ['half a character', 'Ada\ud83d', 'Ada'],
    ['characters no picture may contain', 'Ada\uffff\ufffe', 'Ada'],
    ['the mark of an AI seat', 'AI_Ada', 'Ada'],
    ['the mark twice', ' AI_ AI_Ada', 'Ada'],
    ['letters built from two characters', 'Ame\u0301lie', 'Amélie'],
    ['an ordinary name', 'Аліса О’Коннор-Ґудзь', 'Аліса О’Коннор-Ґудзь'],
    ['markup', '<b>Ada</b>', '<b>Ada</b>'],
    ['emoji built from several', '👩🏽‍🚀 🏴󠁧󠁢󠁥󠁮󠁧󠁿', '👩🏽‍🚀 🏴󠁧󠁢󠁥󠁮󠁧󠁿'],
  ])('cleanName_with %s_isTidy', (_, typed, name) => {
    expect(cleanName(typed)).toBe(name);
  });

  it.each([
    ['nothing', ''],
    ['spaces', ' \u00a0\u3000 '],
    ['characters nobody can see', '\u200b\u200d\u2060\ufeff'],
    ['blanks that pass for letters', '\u3164\u115f\uffa0'],
    ['a braille blank', '\u2800'],
    ['the stand-in for a pasted picture', '\ufffc'],
    ['an accent without a letter', '\u0301\u0301'],
    ['only the mark of an AI seat', 'AI_'],
    ['a number', 7],
    ['an object', { toString: () => 'Ada' }],
    ['nothing at all', undefined],
  ])('cleanName_of %s_isEmpty', (_, typed) => {
    expect(cleanName(typed)).toBe('');
  });

  it('cleanName_tooLong_isCutBetweenCharacters', () => {
    expect(cleanName('🦊'.repeat(40))).toBe('🦊'.repeat(NAME_MAX_LENGTH));
    expect(cleanName(`${'a'.repeat(NAME_MAX_LENGTH - 1)} b`)).toBe('a'.repeat(NAME_MAX_LENGTH - 1));
  });

  it('cleanName_ofAHugeText_onlyReadsTheStart', () => {
    const { normalize } = String.prototype;
    const tidied: number[] = [];
    vi.spyOn(String.prototype, 'normalize').mockImplementation(function (this: string, form?: string) {
      tidied.push(this.length);
      return normalize.call(this, form);
    });
    expect(cleanName(`Ada${'\u0301'.repeat(5_000_000)}`)).toMatch(/^Adá/);
    vi.restoreAllMocks();
    expect(Math.max(...tidied)).toBeLessThanOrEqual(1000);
  });

  it('cleanName_ofACleanName_changesNothing_soPageAndServerNeverDisagree', () => {
    const PIECES = [
      ...'aé я🦊 \t\n\u0000\u00a0\u00ad\u0301\u0308\u115f\u200b\u200c\u200d\u200e\u2028\u202e\u2800\u3164\ufe0f\ufeff',
      '\u1100\u1161',
      '\u2000',
      '\u2126',
      '\ud83d',
      '\udc00',
      '\u{e0067}',
      '\u{10ffff}',
      'AI_',
      'A',
      'I_',
    ];
    let seed = 1;
    const next = (below: number) => {
      seed = (seed * 48_271) % 2_147_483_647;
      return seed % below;
    };
    const unstable: string[] = [];
    for (let i = 0; i < 40_000; i++) {
      const typed = Array.from({ length: next(45) }, () => PIECES[next(PIECES.length)]).join('');
      const name = cleanName(typed);
      const settled = cleanName(name) === name && cleanName(JSON.parse(JSON.stringify(name))) === name;
      if (!settled || [...name].length > NAME_MAX_LENGTH || isAIName(name)) unstable.push(JSON.stringify(typed));
    }
    expect(unstable).toEqual([]);
  });
});

describe('the name of an AI seat', () => {
  it('aiUsername_withANickname_keepsItBehindTheMark', () => {
    expect(aiUsername('detective2', '  Biscuit ')).toBe('AI_Biscuit');
    expect(nicknameOf('detective2', 'AI_Biscuit')).toBe('Biscuit');
  });

  it.each(['', '   ', undefined, 'detective2'])('aiUsername_with "%s"_hasNoNickname', (typed) => {
    expect(aiUsername('detective2', typed)).toBe('AI_detective2');
    expect(nicknameOf('detective2', 'AI_detective2')).toBeNull();
  });

  it.each(['Biscuit', '', null, undefined])('nicknameOf_whenAPersonIsCalled "%s"_isNull', (username) => {
    expect(nicknameOf('detective2', username)).toBeNull();
  });

  it.each([
    ['AI_detective2', 'AI_detective2'],
    ['AI_ Tea\u0000 Leaf ', 'AI_Tea Leaf'],
    [' Ada\u200b ', 'Ada'],
  ])('cleanUsername_of "%s"_keepsWhoItBelongsTo', (username, clean) => {
    expect(cleanUsername(username)).toBe(clean);
  });
});
