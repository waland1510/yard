import { FULL_GAME, type Move, type Player, QUICK_GAME } from '@yard/shared-utils';
import {
  type Challenge,
  challengeText,
  challengeUrl,
  duelHeadline,
  duelLine,
  readChallenge,
  readStarts,
  roundsSurvived,
  SEATS,
  settleDuel,
} from './challenge';
import { GETAWAY_DEMO_STARTS } from './getaway-demo';

const STARTS = [13, 26, 29, 34, 50, 53];
const ada: Challenge = { from: 'Ada', rounds: 12, starts: STARTS, theme: 'classic', length: 'full' };
const open = (url: string) => readChallenge(new URL(url).searchParams);
const players = SEATS.map((role, i) => ({ role, position: STARTS[i] })) as Player[];

describe('challenge', () => {
  it.each([
    ada,
    { ...ada, length: 'quick' as const },
    { ...ada, theme: 'barbie' as const },
    { ...ada, from: 'Zoë & Sam #1?' },
  ])('challengeLink_whenOpened_carriesTheSameChallenge', (challenge) => {
    expect(open(challengeUrl('https://yard.test', challenge))).toEqual(challenge);
  });

  it('challengeLink_sentBeforeQuickGames_opensAFullOne', () => {
    expect(open('https://yard.test/challenge?from=Ada&rounds=24&at=13-26-29-34-50-53')).toMatchObject({
      rounds: 24,
      length: 'full',
    });
    expect(challengeUrl('', ada)).toBe('/challenge?from=Ada&rounds=12&at=13-26-29-34-50-53');
  });

  it('challengeLink_editedByHand_cannotCarryMoreThanAName', () => {
    const from = `\u202e${'🦊'.repeat(40)}\n`;
    expect(open(challengeUrl('https://yard.test', { ...ada, from }))?.from).toBe('🦊'.repeat(32));
  });

  it('duel_inAQuickGame_countsTwelveRoundsAsAnEscape', () => {
    const ada = { from: 'Ada', rounds: 12 };
    expect(duelLine(ada, 12, QUICK_GAME)).toBe('You and Ada both got away');
    expect(duelHeadline(ada, 'Val', roundsSurvived(12, true, QUICK_GAME), QUICK_GAME)).toBe(
      'Ada still at large. Val caught in round 11.'
    );
    expect(challengeText(12, 'classic', QUICK_GAME)).toBe('I got clean away as Mr. X. Can you?');
  });

  it.each([
    ['no name', 'rounds=12&at=13-26-29-34-50-53'],
    ['a name with nothing to see', 'from=%E2%80%8B&rounds=12&at=13-26-29-34-50-53'],
    ['no rounds', 'from=Ada&at=13-26-29-34-50-53'],
    ['too many rounds', 'from=Ada&rounds=25&at=13-26-29-34-50-53'],
    ['too many rounds for a quick game', 'from=Ada&rounds=13&at=13-26-29-34-50-53&length=quick'],
    ['a stop twice', 'from=Ada&rounds=12&at=13-13-29-34-50-53'],
    ['a missing stop', 'from=Ada&rounds=12&at=13-26-29-34-50'],
    ['a stop nobody starts from', 'from=Ada&rounds=12&at=13-26-29-34-50-54'],
    ['nothing', ''],
  ])('challengeLink_with %s_isRefused', (_, query) => {
    expect(readChallenge(new URLSearchParams(query))).toBeNull();
  });

  it('readStarts_onceSomeoneHasMoved_knowsNothing', () => {
    expect(readStarts(players, [])).toEqual(STARTS);
    expect(readStarts(players, [{ role: 'culprit', type: 'taxi', position: 23 } as Move])).toBeNull();
    expect(readStarts(players.slice(1), [])).toBeNull();
  });

  it('demoStarts_areARealStart', () => {
    const dealt = players.map((p, i) => ({ ...p, position: GETAWAY_DEMO_STARTS[i] }));
    expect(readStarts(dealt, [])).toEqual(GETAWAY_DEMO_STARTS);
  });

  it.each([
    [12, 19, 'won', 'You outlasted Ada by 7 rounds', 'Ada caught in round 12. Val caught in round 19.'],
    [12, 24, 'won', 'You outlasted Ada by 12 rounds', 'Ada caught in round 12. Val still at large.'],
    [12, 11, 'lost', 'Ada outlasted you by 1 round', 'Ada caught in round 12. Val caught in round 11.'],
    [12, 12, 'level', 'A dead heat with Ada', 'Ada caught in round 12. Val caught in round 12.'],
    [24, 24, 'level', 'You and Ada both got away', 'Ada still at large. Val still at large.'],
  ])('duel_%iAgainst%i_is %s', (theirs, mine, outcome, line, headline) => {
    const rival = { from: 'Ada', rounds: theirs };
    expect(settleDuel(rival, mine)).toBe(outcome);
    expect(duelLine(rival, mine, FULL_GAME)).toBe(line);
    expect(duelHeadline(rival, 'Val', mine, FULL_GAME)).toBe(headline);
  });

  it('duelHeadline_betweenNamesakes_tellsThemApart', () => {
    expect(duelHeadline({ from: 'Rookie', rounds: 5 }, 'Rookie', 9, FULL_GAME)).toMatch(
      /^The other Rookie caught in round 5/
    );
  });

  it('roundsSurvived_whenCaughtOnTheLastMove_isNotAnEscape', () => {
    expect(challengeText(roundsSurvived(24, true, FULL_GAME), 'classic', FULL_GAME)).toBe(
      'I lasted 23 rounds as Mr. X. Can you beat that?'
    );
    expect(challengeText(roundsSurvived(24, false, FULL_GAME), 'classic', FULL_GAME)).toBe(
      'I got clean away as Mr. X. Can you?'
    );
  });

  it('roundsSurvived_whenTheDetectivesRunOutOfTicketsEarly_isAnEscape', () => {
    const rounds = roundsSurvived(19, false, FULL_GAME);
    expect(challengeText(rounds, 'classic', FULL_GAME)).toBe('I got clean away as Mr. X. Can you?');
    expect(duelHeadline(ada, 'Val', rounds, FULL_GAME)).toMatch(/Val still at large\.$/);
  });
});
