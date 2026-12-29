import { isShowcase } from './mock-session';
import { parseUrlSession } from './url-params';

describe('parseUrlSession', () => {
  it.each([
    ['spaces and line breaks', '?name=+Ada%0A++Lovelace+', 'Ada Lovelace'],
    ['the mark of the AI', '?name=AI_Ada', 'Ada'],
    ['more letters than fit', `?name=${'a'.repeat(50)}`, 'a'.repeat(32)],
    ['nothing anybody can see', '?name=%E2%80%8B', ''],
    ['no name at all', '?role=detective2', ''],
  ])('parseUrlSession_withANameThatHas %s_tidiesIt', (_, search, name) => {
    expect(parseUrlSession('/game/abc12', search)?.name).toBe(name);
  });

  it('parseUrlSession_theTour_isAnOpenDemoForANamelessDetective', () => {
    const session = parseUrlSession('/tour', '?role=culprit&name=Ada&theme=barbie');
    expect(session).toMatchObject({ role: 'detective1', name: '', theme: 'classic', isMock: true });
    expect(isShowcase(session?.channel ?? '')).toBe(true);
    expect(parseUrlSession('/Tour/', '')).toEqual(session);
    expect(parseUrlSession('/tours', '')).toBeNull();
  });
});
