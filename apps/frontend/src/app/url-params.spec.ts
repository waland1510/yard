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
});
