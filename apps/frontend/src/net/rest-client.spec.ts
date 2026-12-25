import { getGame, getPresence } from './rest-client';

const answers = vi.fn<typeof fetch>();
const says = (status: number, body: unknown = {}) => Response.json(body, { status });

beforeEach(() => vi.stubGlobal('fetch', answers));
afterEach(() => vi.unstubAllGlobals());

it('getGame_gameIsThere_returnsIt', async () => {
  answers.mockResolvedValueOnce(says(200, { channel: 'abc12', status: 'active' }));
  expect(await getGame('abc12')).toMatchObject({ channel: 'abc12', status: 'active' });
});

it.each([400, 404, 409])('getGame_serverSays%i_thereIsNoSuchGame', async (status) => {
  answers.mockResolvedValueOnce(says(status));
  expect(await getGame('abc12')).toBeNull();
});

it.each([408, 429, 500, 502, 503])('getGame_serverSays%i_nobodyKnows', async (status) => {
  answers.mockResolvedValueOnce(says(status));
  expect(await getGame('abc12')).toBeUndefined();
});

it('getGame_requestFails_nobodyKnows', async () => {
  answers.mockRejectedValueOnce(new TypeError('Failed to fetch'));
  expect(await getGame('abc12')).toBeUndefined();
});

it.each([
  ['getGame', getGame, undefined],
  ['getPresence', getPresence, null],
] as const)('%s_requestIsNeverAnswered_givesUpAfterTwentySeconds', async (_, ask, outcome) => {
  const limit = new AbortController();
  const timeout = vi.spyOn(AbortSignal, 'timeout').mockReturnValue(limit.signal);
  answers.mockImplementationOnce(
    (_url, init) =>
      new Promise((_resolve, reject) => init?.signal?.addEventListener('abort', () => reject(init.signal?.reason)))
  );
  const asked = ask('abc12');
  limit.abort();
  expect(await asked).toBe(outcome);
  expect(timeout).toHaveBeenCalledWith(20_000);
  timeout.mockRestore();
});
