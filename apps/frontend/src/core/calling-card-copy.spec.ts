import type { FoundCard, Player } from '@yard/shared-utils';
import { writeCallingCard } from './calling-card-copy';
import { HOLBORN } from './map-data';
import { getTheme } from './theme-registry';

const seat = { position: 1, taxiTickets: 1, busTickets: 1, undergroundTickets: 1 };
const PLAYERS: Player[] = [
  { id: 1, role: 'culprit', username: 'Sam', ...seat },
  { id: 2, role: 'detective1', username: 'Ada', ...seat },
  { id: 3, role: 'detective2', username: 'AI_detective2', isAI: true, ...seat },
];
const CARD: FoundCard = { text: 'Too slow', node: HOLBORN, round: 4, finder: 'detective1' };
const classic = getTheme('classic');

describe('writeCallingCard', () => {
  it('writeCallingCard_forTheFinder_saysItWasLeftForThem', () => {
    const copy = writeCallingCard(CARD, PLAYERS, classic, 'detective1');
    expect(copy).toMatchObject({
      kicker: 'Mr. X left you a card',
      place: 'Holborn',
      clue: 'Mr. X was here in round 4.',
    });
  });

  it('writeCallingCard_forMrX_warnsWhatItGaveAway', () => {
    const copy = writeCallingCard(CARD, PLAYERS, classic, 'culprit');
    expect(copy).toMatchObject({ kicker: 'Ada found your card', clue: 'Now they know you were here in round 4.' });
  });

  it('writeCallingCard_atTheStartingStop_saysHeStartedThere', () => {
    const card = { ...CARD, round: 0 };
    expect(writeCallingCard(card, PLAYERS, classic, 'detective1').clue).toBe('Mr. X started here.');
    expect(writeCallingCard(card, PLAYERS, classic, 'culprit').clue).toBe('Now they know you started here.');
  });

  it('writeCallingCard_foundByAnAiSeat_usesTheCharacterName', () => {
    const card: FoundCard = { ...CARD, finder: 'detective2' };
    expect(writeCallingCard(card, PLAYERS, getTheme('barbie'), 'detective1').kicker).toBe('Skipper found a card');
  });
});
