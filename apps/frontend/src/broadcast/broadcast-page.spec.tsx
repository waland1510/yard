import { act, cleanup, render, screen } from '@testing-library/react';
import type { Broadcast } from '@yard/shared-utils';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { wording } from '../i18n/wording';
import { installMatchMedia } from '../test/match-media';
import { BroadcastPage } from './broadcast-page';

const t = wording().settings.atTheTable.broadcast;
const token = '6da040bc-141f-4f6e-97f1-f4a907d6a5cd';
const base: Broadcast = { theme: 'classic', length: 'quick', moves: [], detectives: [], winner: null, finished: false };

async function watch(code = token) {
  installMatchMedia();
  await act(async () => {
    render(
      <MemoryRouter initialEntries={[`/watch/${code}?role=culprit&channel=private`]}>
        <Routes>
          <Route path="/watch/:token" element={<BroadcastPage />} />
        </Routes>
      </MemoryRouter>
    );
  });
}

async function advance(ms: number) {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(ms);
  });
}

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

it('watch_publicFeed_holdsAReplayAcrossUpdatesAndStopsAfterFinal', async () => {
  let snapshot = base;
  const request = vi.fn(async () => Response.json(snapshot));
  vi.stubGlobal('fetch', request);
  await watch();
  expect(screen.getByText(t.waiting)).toBeTruthy();
  snapshot = {
    ...base,
    moves: [
      { role: 'culprit', round: 1, node: null, ticket: 'secret', double: true },
      { role: 'culprit', round: 2, node: 46, ticket: 'bus', double: false },
    ],
  };
  await advance(2500);
  expect(screen.getByText(t.sighting)).toBeTruthy();
  await advance(4200);
  expect(screen.getByRole('button', { name: t.back })).toBeTruthy();
  snapshot = {
    ...snapshot,
    finished: true,
    winner: 'detectives',
    moves: [...snapshot.moves, { role: 'detective1', round: 2, ticket: 'taxi', node: 46, double: false }],
  };
  await advance(2500);
  expect(screen.getByText(t.sighting)).toBeTruthy();
  const calls = request.mock.calls.length;
  await advance(7000);
  expect(screen.getByRole('heading').textContent).toBe(t.squad);
  expect(request).toHaveBeenCalledTimes(calls);
  expect(request).toHaveBeenCalledWith(
    expect.stringMatching(new RegExp(`/api/broadcasts/${token}$`)),
    expect.objectContaining({ credentials: 'omit', cache: 'no-store' })
  );
});

it('watch_connectionLost_retriesThenStopsOnExpiry', async () => {
  const request = vi
    .fn()
    .mockRejectedValueOnce(new Error('offline'))
    .mockResolvedValueOnce(new Response(null, { status: 404 }));
  vi.stubGlobal('fetch', request);
  await watch();
  expect(screen.getByText(t.retry)).toBeTruthy();
  await advance(5000);
  expect(screen.getByText(t.expired)).toBeTruthy();
  await advance(30000);
  expect(request).toHaveBeenCalledTimes(2);
});

it('watch_playerCode_neverRequestsAGame', async () => {
  const request = vi.fn();
  vi.stubGlobal('fetch', request);
  await watch('private');
  expect(screen.getByText(t.expired)).toBeTruthy();
  expect(request).not.toHaveBeenCalled();
});

it('watch_voice_speaksOnlyWithAnInstalledVoiceAfterOptIn', async () => {
  const speak = vi.fn();
  const cancel = vi.fn();
  vi.stubGlobal(
    'speechSynthesis',
    Object.assign(new EventTarget(), {
      speak,
      cancel,
      getVoices: () => [
        { localService: false, name: 'Remote', lang: 'en-US' },
        { localService: true, name: 'Local', lang: 'en-US' },
      ],
    })
  );
  vi.stubGlobal(
    'SpeechSynthesisUtterance',
    class {
      constructor(readonly text: string) {}
    }
  );
  vi.stubGlobal(
    'fetch',
    vi.fn(async () =>
      Response.json({ ...base, moves: [{ role: 'culprit', round: 1, node: null, ticket: 'secret', double: false }] })
    )
  );
  await watch();
  expect(speak).not.toHaveBeenCalled();
  const button = screen.getByRole('button', { name: t.voice });
  act(() => button.click());
  expect(speak.mock.lastCall?.[0]).toMatchObject({ text: t.lost('Mr. X'), voice: { name: 'Local' } });
  act(() => button.click());
  expect(cancel).toHaveBeenCalledOnce();
});
