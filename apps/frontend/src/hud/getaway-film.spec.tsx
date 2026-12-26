// @vitest-environment jsdom

import { act, render, screen } from '@testing-library/react';
import { FULL_GAME } from '@yard/shared-utils';
import { silenceLocationAudio, startLandmarkAmbience } from '../core/audio-bus';
import type { ChaseLeg, ChaseStory } from '../core/chase-story';
import { getTheme } from '../core/theme-registry';
import { createGetawayFilm } from '../three/getaway-film';
import { GetawayFilm } from './getaway-film';

vi.mock('../three/getaway-film', () => ({ createGetawayFilm: vi.fn(() => ({ still: vi.fn(), dispose: vi.fn() })) }));
vi.mock('../core/audio-bus', async (load) => ({
  ...(await load<object>()),
  startLandmarkAmbience: vi.fn(),
  silenceLocationAudio: vi.fn(),
}));
vi.mock('../core/chase-score', () => ({ createChaseScore: () => ({ stop: vi.fn(), setMood: vi.fn() }) }));

const story: ChaseStory = {
  legs: [],
  captor: null,
  cornered: null,
  closeCall: null,
  miles: 0,
  secretTickets: 0,
  finalNode: 46,
  rules: FULL_GAME,
};

it('getawayFilm_pictureQualityChangedWhilePlaying_doesNotStartOver', () => {
  const film = (quality: 'low' | 'high') => (
    <GetawayFilm story={story} players={[]} theme={getTheme('classic')} quality={quality} onEnd={vi.fn()} />
  );
  const { rerender } = render(film('high'));
  rerender(film('low'));
  expect(createGetawayFilm).toHaveBeenCalledOnce();
});

it.each([
  ['caught', { captor: 'detective1' }, 'Caught!'],
  ['cornered', { captor: 'detective1', cornered: ['detective1', 'detective2'] }, 'Cornered!'],
  ['escaped', {}, 'Got away!'],
] as const)('getawayFilm_ofAFugitiveWhoWas %s_saysSoAtBothEnds', (_, end, title) => {
  vi.mocked(createGetawayFilm).mockClear();
  render(
    <GetawayFilm story={{ ...story, ...end }} players={[]} theme={getTheme('classic')} quality="high" onEnd={vi.fn()} />
  );
  const { onBeat } = vi.mocked(createGetawayFilm).mock.calls[0][0];
  act(() => onBeat({ kind: 'title', duration: 4 }, 0));
  expect(screen.getByText(`${title} Here is how it happened.`)).toBeTruthy();
  act(() => onBeat({ kind: 'finale', duration: 5 }, 1));
  expect(screen.getByRole('heading', { name: title })).toBeTruthy();
});

it('getawayFilm_soundOfACutaway_isMixedUnheardBeforeTheFilmBegins', () => {
  const steps: string[] = [];
  vi.mocked(startLandmarkAmbience).mockImplementation((landmark) => {
    steps.push(landmark);
    return () => steps.push('stop');
  });
  vi.mocked(silenceLocationAudio).mockImplementation(() => void steps.push('silence'));
  const leg: ChaseLeg = {
    round: 1,
    from: null,
    to: 115,
    transport: 'taxi',
    secret: false,
    double: false,
    revealed: true,
    before: new Map(),
    after: new Map(),
    gap: null,
    hunter: null,
  };
  render(
    <GetawayFilm
      story={{ ...story, legs: [leg] }}
      players={[]}
      theme={getTheme('classic')}
      quality="high"
      onEnd={vi.fn()}
    />
  );
  expect(steps).toEqual(['westminster', 'silence', 'stop']);
});
