import { FULL_GAME, type Player, QUICK_GAME } from '@yard/shared-utils';
import { corneredGame } from '../test/cornered-game';
import { decodeGame, PLAYED_GAMES } from '../test/played-games';
import { SEATS } from './challenge';
import { buildChaseStory } from './chase-story';
import { spendsSecretTicket, validateMove } from './move-validator';
import { type Casework, caseworkFor, ORDERS, ordersDone, ordersFor } from './weekly-orders';
import { sealFor } from './weekly-seals';
import { sealText } from './weekly-share';

const WEEKS = Array.from({ length: 330 }, (_, i) => i + 1);

const GAMES = PLAYED_GAMES.map((played) => {
  const { moves, starts, ...game } = decodeGame(played);
  const players = SEATS.map((role, id) => ({
    id,
    role,
    position: moves.filter((move) => move.role === role).at(-1)?.position ?? starts[id],
    taxiTickets: 0,
    busTickets: 0,
    undergroundTickets: 0,
  }));
  const story = buildChaseStory(moves, players, game.captor ?? 'culprit', FULL_GAME);
  if (!story) throw new Error('A recorded game has no Mr. X');
  return { ...game, moves, starts, casework: caseworkFor(story, moves, game.role, game.theme, game.cards) };
});

const everDone = (casework: Casework) =>
  new Set(WEEKS.flatMap((week) => ordersDone(week, casework).map(({ id }) => id)));
const DONE = GAMES.map(({ casework }) => everDone(casework));

describe('ordersFor', () => {
  // A failure here means people halfway through a letter would find different orders after the next deploy.
  it('ordersFor_firstEightWeeks_neverChange', () => {
    expect(WEEKS.slice(0, 8).map((week) => ordersFor(week).map(({ id }) => id))).toEqual([
      ['smile-please', 'no-buses-tonight', 'skates-on'],
      ['nothing-to-declare', 'the-stakeout', 'fresh-air'],
      ['now-you-see-me', 'report-to-the-yard', 'they-come-in-threes'],
      ['yours-sincerely', 'in-his-footsteps', 'out-of-this-world'],
      ['one-at-a-time', 'no-third-photograph', 'camera-shy'],
      ['scene-of-the-crime', 'fresh-ground', 'a-bit-of-everything'],
      ['sea-legs', 'exact-change', 'table-for-one'],
      ['who-goes-there', 'going-underground', 'missed-the-bus'],
    ]);
  });

  it('ordersFor_everyWeek_givesOneToEachSideAndOneToEither', () => {
    for (const week of WEEKS) {
      expect(ordersFor(week).map(({ side }) => side)).toEqual(['fugitive', 'detective', 'either']);
    }
  });

  it('ordersFor_overAYear_neverRepeatsALetter', () => {
    const letters = WEEKS.slice(0, 60).map((week) =>
      ordersFor(week)
        .map(({ id }) => id)
        .join()
    );
    expect(new Set(letters).size).toBe(letters.length);
  });
});

describe('ORDERS', () => {
  it('orders_asAWhole_areManyDifferentAndNeverNameARoundNumber', () => {
    expect(ORDERS.length).toBeGreaterThanOrEqual(24);
    expect(new Set(ORDERS.map(({ id }) => id)).size).toBe(ORDERS.length);
    expect(new Set(ORDERS.map(({ name }) => name)).size).toBe(ORDERS.length);
    for (const { task } of ORDERS) expect(task).not.toMatch(/\d/);
  });

  it.each(ORDERS.map(({ id }) => id))('orders_%s_isCarriedOutInOneRecordedGameButNotInEveryWin', (id) => {
    const side = ORDERS.find((order) => order.id === id)?.side;
    const sides = side === 'either' ? ['fugitive', 'detective'] : [side];
    for (const played of sides) {
      const games = GAMES.map((game, i) => ({ ...game, done: DONE[i].has(id) })).filter(
        ({ role }) => (role === 'culprit') === (played === 'fugitive')
      );
      expect(games.some(({ done }) => done)).toBe(true);
      expect(games.some(({ done, casework }) => !done && casework.won)).toBe(true);
    }
  });

  it('orders_afterALostGame_leaveOnlyTheOnesThatNeedNoWin', () => {
    const lost = GAMES.flatMap(({ casework }) => [...everDone({ ...casework, won: false })]);
    expect([...new Set(lost)].sort()).toEqual(['sea-legs', 'yours-sincerely']);
  });

  it('orders_forTheOtherSide_areNeverCarriedOut', () => {
    GAMES.forEach(({ role }, i) => {
      const other = role === 'culprit' ? 'detective' : 'fugitive';
      const wrong = ORDERS.filter(({ id, side }) => side === other && DONE[i].has(id));
      expect(wrong).toEqual([]);
    });
  });
});

describe('orders in a quick game', () => {
  it('orders_thatNeedMoreTicketsThanAQuickGameDeals_openAFullOne', () => {
    const { secretTickets, doubleTickets } = QUICK_GAME.tickets.culprit;
    expect([secretTickets, doubleTickets]).toEqual([2, 1]);
    expect(ORDERS.filter(({ length }) => length === 'full').map(({ id }) => id)).toEqual(['who-goes-there']);
  });

  it('caseworkFor_whenMrXIsCornered_isAWinForTheSquadAlone', () => {
    const { players, moves } = corneredGame();
    const story = buildChaseStory(moves, players, 'detective4', QUICK_GAME);
    if (!story) throw new Error('no story');
    const casework = (role: Player['role']) => caseworkFor(story, moves, role, 'classic', { played: 0, found: 0 });
    expect(casework('culprit').won).toBe(false);
    expect(casework('detective1').won).toBe(true);
    expect(everDone(casework('culprit'))).toEqual(new Set());
    expect(everDone(casework('detective4'))).toContain('no-third-photograph');
    expect(everDone(casework('detective4'))).toContain('nowhere-to-run');
  });
});

describe('PLAYED_GAMES', () => {
  it('playedGames_replayedFromTheStart_breakNoRules', () => {
    for (const { starts, moves } of GAMES) {
      const players: Player[] = SEATS.map((role, id) => ({
        id,
        role,
        position: starts[id],
        taxiTickets: role === 'culprit' ? 24 : 10,
        busTickets: role === 'culprit' ? 24 : 8,
        undergroundTickets: role === 'culprit' ? 24 : 4,
        secretTickets: role === 'culprit' ? 5 : 0,
        doubleTickets: role === 'culprit' ? 2 : 0,
      }));
      for (const { role = 'culprit', type, position, secret, double } of moves) {
        const verdict = validateMove(
          { role, transport: type, targetNodeId: position, secret, double },
          { currentTurn: role, players }
        );
        expect(verdict).toEqual({ ok: true });
        const mover = players[SEATS.indexOf(role)];
        mover.position = position;
        if (spendsSecretTicket(type, secret)) mover.secretTickets = (mover.secretTickets ?? 0) - 1;
        else if (type === 'taxi') mover.taxiTickets -= 1;
        else if (type === 'bus') mover.busTickets -= 1;
        else mover.undergroundTickets -= 1;
        if (double) mover.doubleTickets = (mover.doubleTickets ?? 0) - 1;
      }
    }
  });
});

describe('sealText', () => {
  it('sealText_forAFinishedWeek_namesTheOrdersAndEndsWithTheSite', () => {
    const lines = sealText(1, ordersFor(1), 'https://yard.test').split('\n');
    expect(lines[0]).toContain('week 1: all 3 done');
    expect(lines.slice(1, 4)).toEqual(['🎩 Smile, Please ✅', '🚨 No Buses Tonight ✅', '🎲 Skates On ✅']);
    expect(lines.at(-1)).toBe('https://yard.test');
  });
});

describe('sealFor', () => {
  it('sealFor_overFortyWeeks_neverLooksTheSameTwice', () => {
    const looks = WEEKS.slice(0, 40).map((week) => `${sealFor(week).emblem} ${sealFor(week).wax[1]}`);
    expect(new Set(looks).size).toBe(looks.length);
  });
});
