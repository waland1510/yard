import { LANGUAGE_CODES } from '../i18n/languages';
import { wording } from '../i18n/wording';
import { DETECTIVES, type TypedNames } from './cast';
import { nameProblem, problemLine, suggestName } from './naming';
import { getTheme } from './theme-registry';

const classic = getTheme('classic');
const { problems, silly } = wording().names;
const [hunch, pearl] = classic.characters.detectives.map(({ name }) => name);

function everyThrow<T>(land: () => T): T[] {
  const random = vi.spyOn(Math, 'random');
  return silly.map((_, i) => {
    random.mockReturnValue(i / silly.length);
    return land();
  });
}

afterEach(() => vi.restoreAllMocks());

describe('nameProblem', () => {
  const typed: TypedNames = { culprit: 'Sam', detective1: 'Ada', detective2: 'Biscuit' };

  it.each([
    ['the alias of Mr. X', 'fugitive', 'mr x', 'detective1'],
    ['the name of whoever plays him', 'taken', 'sam', 'detective1'],
    ['a nickname', 'taken', 'biscuit', 'detective1'],
    ['a character who goes by a nickname now', 'taken', pearl, 'detective1'],
    ['a name nobody has', null, 'Zoe', 'detective1'],
    ['their own character', null, hunch, 'detective1'],
    ['nothing', null, '', 'detective2'],
    ['Mr. X, by Mr. X', null, 'Mr. X', 'culprit'],
  ] as const)('nameProblem_whenCalled %s_is %s', (_, problem, name, role) => {
    expect(nameProblem(name, role, typed, classic)).toBe(problem);
  });

  it('problemLine_ofEachProblem_saysWhatIsWrongInThisWorld', () => {
    const barbie = getTheme('barbie');
    expect(problemLine('empty', barbie)).toBe(problems.empty);
    expect(problemLine('taken', barbie)).toBe(problems.taken);
    expect(problemLine('fugitive', barbie)).toContain(barbie.characters.culprit.name);
    expect(problemLine('offline', barbie)).toBe(wording().table.toasts.connection('barbie'));
  });
});

describe('suggestName', () => {
  it.each(['detective1', null] as const)('suggestName_forSeat %s_isNeverTakenNorTheOneItReplaces', (role) => {
    const [his, hers, current, ...free] = silly;
    const typed = { culprit: his.toUpperCase(), detective2: hers };
    const suggested = everyThrow(() => suggestName(role, typed, classic, current.toLowerCase()));
    expect(new Set(suggested)).toEqual(new Set(free));
  });
});

describe.each(LANGUAGE_CODES)('the die in %s', (code) => {
  it('suggestSquad_inEveryWorld_givesEachANewNameNobodyElseHas', { timeout: 20_000 }, async () => {
    vi.resetModules();
    const { loadWording, wording } = await import('../i18n/wording');
    await loadWording(code);
    const { nameProblem, suggestSquad } = await import('./naming');
    const { THEMES } = await import('./theme-registry');
    const { silly } = wording().names;
    const typed: TypedNames = { culprit: silly[0], detective1: silly[1], detective5: silly[2] };

    for (const theme of Object.values(THEMES)) {
      for (const names of everyThrow(() => suggestSquad(DETECTIVES, typed, theme))) {
        const wrong = DETECTIVES.filter((role) => {
          const name = names[role] ?? '';
          return (
            !silly.includes(name) || name === typed[role] || nameProblem(name, role, { ...typed, ...names }, theme)
          );
        });
        expect(wrong, JSON.stringify(names)).toEqual([]);
      }
    }
  });
});
