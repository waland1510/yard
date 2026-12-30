import {
  DIFFICULTIES,
  difficultyOf,
  FULL_GAME,
  initialPlayers,
  knowsTheRules,
  QUICK_GAME,
  rulesFor,
} from '@yard/shared-utils';
import { createGameState } from './create-game';

describe('game rules', () => {
  it('rulesFor_everyCodeAnOlderServerCouldMake_isAFullGame', () => {
    for (let i = 0; i < 50_000; i++) {
      expect(rulesFor(Math.random().toString(36).substring(7)).length).toBe('full');
    }
    for (const code of ['', 'quick', 'quick12', 'mock-quick-1', 'eval-3']) expect(rulesFor(code)).toBe(FULL_GAME);
  });

  it.each([FULL_GAME, QUICK_GAME])('createGameState_$length_carriesItsRulesInTheCode', (rules) => {
    const { channel, players } = createGameState('classic', undefined, rules);
    expect(rulesFor(channel)).toBe(rules);
    expect(encodeURIComponent(channel)).toBe(channel);
    for (const player of players) {
      expect(player).toMatchObject(rules.tickets[player.role === 'culprit' ? 'culprit' : 'detective']);
    }
  });

  it.each([FULL_GAME, QUICK_GAME])('createGameState_$length_carriesItsDifficultyInTheCodeToo', (rules) => {
    for (const difficulty of DIFFICULTIES) {
      const { channel } = createGameState('classic', undefined, rules, difficulty);
      expect(difficultyOf(channel)).toBe(difficulty);
      expect(rulesFor(channel)).toBe(rules);
      expect(channel.length).toBeLessThanOrEqual(50);
    }
  });

  it.each(['', 'y6o8gi', 'quick-y6o8gi', 'hard', 'easy1', 'quick-rookie-ab12', 'mock-hard-1'])(
    'difficultyOf_theCode "%s"_isNormal',
    (code) => {
      expect(difficultyOf(code)).toBe('normal');
    }
  );

  it.each([FULL_GAME, QUICK_GAME])('gameRules_$length_canAlwaysBePlayedToTheEnd', ({ rounds, reveals, tickets }) => {
    expect(reveals.at(-1)).toBe(rounds);
    expect([...reveals]).toEqual([...new Set(reveals)].sort((a, b) => a - b));
    // Every stop has a taxi, so Mr. X can never run out of ways to move.
    expect(tickets.culprit.taxiTickets).toBeGreaterThanOrEqual(rounds);
  });

  it('fullGame_tickets_areTheOnesDealtSinceTheBeginning', () => {
    expect(initialPlayers[0]).toMatchObject(FULL_GAME.tickets.detective);
    expect(initialPlayers[5]).toMatchObject(FULL_GAME.tickets.culprit);
  });

  it('knowsTheRules_onlyQuickGamesAsk', () => {
    expect(knowsTheRules('y6o8gi', undefined)).toBe(true);
    expect(knowsTheRules('quick-y6o8gi', undefined)).toBe(false);
    expect(knowsTheRules('quick-y6o8gi', FULL_GAME.rounds)).toBe(false);
    expect(knowsTheRules('quick-y6o8gi', QUICK_GAME.rounds)).toBe(true);
  });
});
