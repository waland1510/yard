import {
  canMove,
  corneredBy,
  FULL_GAME,
  GAME_GRAPH,
  initialPlayers,
  type Move,
  type MoveType,
  nextStep,
  type Player,
  QUICK_GAME,
  type RoleType,
} from '@yard/shared-utils';
import { applyMove, initialGameState, makeRng } from '../../eval/simulate-game';
import { decideCraftyMove } from './crafty-culprit';

// Stop 56 has two ways out by road, 42 and 91. Westminster (157) also has a pier.
const DEAD_END = 56;
const EXITS = [42, 91];
const PIER = 157;

const NO_TICKETS = { taxiTickets: 0, busTickets: 0, undergroundTickets: 0, secretTickets: 0, doubleTickets: 0 };

function squad(positions: Partial<Record<RoleType, number>>, tickets: Partial<Player> = {}): Player[] {
  const elsewhere: Record<string, number> = {
    detective1: 1,
    detective2: 5,
    detective3: 7,
    detective4: 12,
    detective5: 21,
  };
  return initialPlayers.map((player) => ({
    ...player,
    ...(player.role === 'culprit' ? tickets : {}),
    position: positions[player.role] ?? elsewhere[player.role] ?? DEAD_END,
  }));
}

const by = (role: RoleType, position: number, extra: Partial<Move> = {}): Move => ({
  role,
  type: 'taxi',
  position,
  ...extra,
});
const walled = { detective2: EXITS[0], detective4: EXITS[1] };

describe('nextStep', () => {
  it('nextStep_whenDetectivesHoldEveryExitOnHisTurn_isAnArrestByTheLastToArrive', () => {
    const players = squad(walled);
    const moves = [
      by('culprit', DEAD_END),
      by('detective2', EXITS[0]),
      by('detective4', EXITS[1]),
      by('detective5', 21),
    ];
    for (const rules of [FULL_GAME, QUICK_GAME]) {
      expect(nextStep({ players, moves }, rules)).toEqual({ ending: 'cornered', winner: 'detective4' });
    }
    expect(corneredBy(players, moves)).toEqual(['detective4', 'detective2']);
  });

  it('nextStep_whileADetectiveHasStillToMove_isNotOver', () => {
    const moves = [by('culprit', DEAD_END), by('detective4', EXITS[1])];
    expect(nextStep({ players: squad(walled), moves }, FULL_GAME)).toEqual({ turn: 'detective5' });
  });

  describe('in the last round', () => {
    const hisLast = Array.from({ length: 12 }, () => by('culprit', DEAD_END));
    const answered = [...hisLast, by('detective4', EXITS[1])];
    const freedom = { ending: 'escaped', winner: 'culprit' };

    it('nextStep_afterHisLastMove_isTheDetectivesTurn', () => {
      expect(nextStep({ players: squad({}), moves: hisLast }, QUICK_GAME)).toEqual({ turn: 'detective1' });
      expect(nextStep({ players: squad({}), moves: answered }, QUICK_GAME)).toEqual({ turn: 'detective5' });
    });

    it('nextStep_whenADetectiveReachesHimInTheLastRound_isAnArrest', () => {
      const moves = [...answered, by('detective5', DEAD_END)];
      const players = squad({ detective5: DEAD_END });
      expect(nextStep({ players, moves }, QUICK_GAME)).toEqual({ ending: 'caught', winner: 'detective5' });
    });

    it('nextStep_onceEveryDetectiveHasAnswered_isAnEscapeEvenWhenHeIsWalledIn', () => {
      const moves = [...answered, by('detective5', 21)];
      expect(nextStep({ players: squad(walled), moves }, QUICK_GAME)).toEqual(freedom);
      expect(nextStep({ players: squad(walled), moves }, FULL_GAME)).toMatchObject({ ending: 'cornered' });
      expect(nextStep({ players: squad({}), moves: answered }, QUICK_GAME, 'detective5')).toEqual(freedom);
    });

    it('nextStep_whenNoDetectiveCanAnswer_isAnEscape', () => {
      const players = squad({}).map((player) =>
        player.role === 'culprit' ? player : { ...player, ...NO_TICKETS, secretTickets: undefined }
      );
      expect(nextStep({ players, moves: hisLast }, QUICK_GAME)).toEqual(freedom);
    });

    it('nextStep_afterADoubleTicketOnHisLastMove_givesHimNoSecondHalf', () => {
      const moves = [...hisLast.slice(1), by('culprit', DEAD_END, { double: true })];
      expect(nextStep({ players: squad({}), moves }, QUICK_GAME)).toEqual({ turn: 'detective1' });
      expect(nextStep({ players: squad({}), moves }, FULL_GAME)).toEqual({ turn: 'culprit' });
    });
  });

  it('canMove_whenOnlyTheFerryIsLeft_needsASecretTicket', () => {
    const roads = new Set(
      (['taxi', 'bus', 'underground'] as const).flatMap((type) => GAME_GRAPH.get(PIER)?.[type] ?? [])
    );
    const guards = [...roads].map((position, i) => ({ ...initialPlayers[i % 5], id: i, position }));
    const him = (secretTickets: number): Player => ({ ...initialPlayers[5], position: PIER, secretTickets });
    expect(canMove(him(1), [him(1), ...guards])).toBe(true);
    expect(canMove(him(0), [him(0), ...guards])).toBe(false);
  });

  it('corneredBy_whenTheOnlyOpenExitNeedsATicketHeLacks_creditsTheDetectivesOnTheOthers', () => {
    const byBusOnly = ({ taxi = [], bus = [] }: { taxi?: number[]; bus?: number[] }) =>
      bus.filter((stop) => !taxi.includes(stop));
    const stop = [...GAME_GRAPH.values()].find((node) => node.taxi?.length === 3 && byBusOnly(node).length > 1);
    if (!stop) throw new Error('No such stop on the map');
    const him: Player = { ...initialPlayers[5], ...NO_TICKETS, taxiTickets: 3, position: stop.id };
    const guards = (stop.taxi ?? []).map((position, i) => ({ ...initialPlayers[i], position }));
    const spare = { ...initialPlayers[4], position: byBusOnly(stop)[0] };
    const players = [him, ...guards, spare];
    expect(corneredBy(players, []).sort()).toEqual(['detective1', 'detective2', 'detective3']);
    expect(corneredBy([{ ...him, busTickets: 1 }, ...guards, spare], [])).toEqual([]);
  });

  it('nextStep_betweenTheHalvesOfADoubleMove_asksWhetherHeCanGoOn', () => {
    const moves = [by('culprit', DEAD_END, { double: true })];
    expect(nextStep({ players: squad({ detective2: EXITS[0] }), moves }, FULL_GAME)).toEqual({ turn: 'culprit' });
    expect(nextStep({ players: squad(walled), moves }, FULL_GAME)).toMatchObject({ ending: 'cornered' });
  });

  it('nextStep_whenADetectiveIsStranded_skipsThem', () => {
    const players = squad({}).map((p) => (p.role === 'detective2' ? { ...p, ...NO_TICKETS } : p));
    expect(nextStep({ players, moves: [by('detective1', 1)] }, FULL_GAME)).toEqual({ turn: 'detective3' });
  });

  it('nextStep_whenNoDetectiveCanMove_letsHimGoUnlessHeIsWalledInToo', () => {
    const broke = (players: Player[]) => players.map((p) => (p.role === 'culprit' ? p : { ...p, ...NO_TICKETS }));
    const moves = [by('culprit', DEAD_END), by('detective1', 1)];
    expect(nextStep({ players: broke(squad({})), moves }, FULL_GAME)).toEqual({
      ending: 'stranded',
      winner: 'culprit',
    });
    expect(nextStep({ players: broke(squad(walled)), moves }, FULL_GAME)).toMatchObject({ ending: 'cornered' });
  });
});

const TRANSPORTS: readonly MoveType[] = ['taxi', 'bus', 'underground', 'river'];

function legalMoves(player: Player, players: readonly Player[]): Move[] {
  const taken = new Set(players.filter((p) => p.role !== 'culprit' && p.role !== player.role).map((p) => p.position));
  const his = player.role === 'culprit';
  const tickets = {
    taxi: player.taxiTickets,
    bus: player.busTickets,
    underground: player.undergroundTickets,
    river: 0,
  };
  return TRANSPORTS.flatMap((type) =>
    (GAME_GRAPH.get(player.position)?.[type] ?? [])
      .filter((position) => !taken.has(position))
      .flatMap((position) => [
        ...(tickets[type] > 0 ? [by(player.role, position, { type })] : []),
        ...(his && (player.secretTickets ?? 0) > 0 ? [by(player.role, position, { type, secret: true })] : []),
      ])
  );
}

it.each([QUICK_GAME, FULL_GAME])('nextStep_in200RandomGames_alwaysNamesSomebodyWhoCanMoveOrAnEnding', (rules) => {
  const endings = new Set<string>();
  for (let seed = 1; seed <= 200; seed++) {
    const random = makeRng(seed);
    const pick = <T>(items: readonly T[]): T => items[Math.floor(random() * items.length)];
    let game = initialGameState(seed, rules);
    let next = nextStep(game, rules);
    for (let steps = 0; next.turn; steps++) {
      expect(steps).toBeLessThan(200);
      const { turn } = next;
      const player = game.players.find(({ role }) => role === turn);
      if (!player) throw new Error('Nobody holds the turn');
      const options = legalMoves(player, game.players);
      if (options.length === 0) throw new Error(`${turn} has the turn and no move in game ${seed}`);
      if (turn === 'culprit' && seed % 20 === 0) expect(decideCraftyMove(game, player, random)).not.toBeNull();
      const his = game.players.find(({ role }) => role === 'culprit')?.position;
      const closing =
        turn === 'culprit' ? [] : options.filter(({ position }) => GAME_GRAPH.get(his ?? 0)?.taxi?.includes(position));
      const move = closing.length > 0 ? pick(closing) : pick(options);
      const double = turn === 'culprit' && !game.isDoubleMove && (player.doubleTickets ?? 0) > 0 && random() < 0.1;
      game = applyMove(game, { ...move, double });
      next = nextStep(game, rules);
    }
    endings.add(next.ending);
  }
  expect(endings).toContain('caught');
  expect(endings).toContain('cornered');
});
