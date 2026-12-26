import { FULL_GAME } from '@yard/shared-utils';
import { decodeGame, PLAYED_GAMES, SEASONAL_GAMES } from '../test/played-games';
import { SEATS } from './challenge';
import { buildChaseStory } from './chase-story';
import { missionDone, missionFor, missionsOf } from './season-missions';
import { SEASONAL_WORLDS, SEASONS } from './seasons';
import type { ThemeName } from './theme-registry';
import { type Casework, caseworkFor } from './weekly-orders';

const GAMES = [...PLAYED_GAMES, ...SEASONAL_GAMES].map((played) => {
  const { moves, starts, role, captor, cards } = decodeGame(played);
  const players = SEATS.map((seat, id) => ({
    id,
    role: seat,
    position: moves.filter((move) => move.role === seat).at(-1)?.position ?? starts[id],
    taxiTickets: 0,
    busTickets: 0,
    undergroundTickets: 0,
  }));
  const story = buildChaseStory(moves, players, captor ?? 'culprit', FULL_GAME);
  if (!story) throw new Error('A recorded game has no Mr. X');
  return (theme: ThemeName) => caseworkFor(story, moves, role, theme, cards);
});
const EVERY = SEASONS.flatMap((season) => SEASONAL_WORLDS.map((world) => [season, world] as const));

describe('missionDone', () => {
  it.each(EVERY)('missionDone_%s_%s_isDoneInSomeRealGamesButNotInAll', (season, world) => {
    const won = GAMES.map((game) => game(world)).filter((game) => game.won);
    const done = won.filter((game) => missionDone(season, game));
    expect(done.length).toBeGreaterThan(0);
    expect(done.length).toBeLessThan(won.length);
    expect(missionDone(season, done[0])).toEqual(missionFor(season, world));
  });

  it.each(EVERY)('missionDone_%s_%s_needsAWin', (season, world) => {
    const lost = (game: Casework): Casework => ({ ...game, won: false });
    expect(GAMES.some((game) => missionDone(season, lost(game(world))))).toBe(false);
  });

  it('missionDone_inAWorldWithoutSeasons_isNull', () => {
    for (const theme of ['barbie', 'harry-potter', 'hunger-games'] as const) {
      expect(SEASONS.some((season) => GAMES.some((game) => missionDone(season, game(theme))))).toBe(false);
    }
  });
});

it('missionsOf_everySeason_hasOneForEachWorldAndNoNameTwice', () => {
  const missions = SEASONS.flatMap(missionsOf);
  expect(missions.map(({ world }) => world)).toEqual(SEASONS.flatMap(() => [...SEASONAL_WORLDS]));
  expect(new Set(missions.map(({ name }) => name)).size).toBe(missions.length);
});
