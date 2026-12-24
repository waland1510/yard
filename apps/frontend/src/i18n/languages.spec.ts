import { chooseLanguage, pickLanguage } from './languages';

const speaks = (...tags: string[]) => vi.spyOn(navigator, 'languages', 'get').mockReturnValue(tags);
const visit = (search: string) => window.history.replaceState(null, '', `/${search}`);

describe('languages', () => {
  beforeEach(() => {
    window.localStorage.clear();
    visit('');
  });
  afterEach(() => vi.restoreAllMocks());

  it.each([
    [['uk-UA', 'en'], 'uk'],
    [['de_AT'], 'de'],
    [['it', 'fr-CA', 'pl'], 'fr'],
    [['ja', 'it'], 'en'],
  ])('pickLanguage_aBrowserThatSpeaks %s_picks %s', (tags, expected) => {
    speaks(...tags);
    expect(pickLanguage()).toBe(expected);
  });

  it('pickLanguage_onceThePlayerHasChosen_ignoresTheBrowser', () => {
    speaks('uk');
    window.localStorage.setItem('yard-language', 'pl');
    expect(pickLanguage()).toBe('pl');
  });

  it('pickLanguage_withALanguageInTheAddress_usesItWithoutKeepingIt', () => {
    speaks('uk');
    visit('?lang=de');
    expect(pickLanguage()).toBe('de');
    visit('');
    expect(pickLanguage()).toBe('uk');
  });

  it.each(['?lang=klingon', '?lang='])('pickLanguage_withNonsenseInTheAddress %s_fallsBack', (search) => {
    speaks('fr');
    visit(search);
    expect(pickLanguage()).toBe('fr');
  });

  it('chooseLanguage_fromAGame_keepsTheSeatAndDropsTheOldLanguageFromTheAddress', () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    visit('game/abc?role=detective1&lang=de');
    chooseLanguage('fr');
    expect(window.location.search).toBe('?role=detective1');
    expect(pickLanguage()).toBe('fr');
  });
});
