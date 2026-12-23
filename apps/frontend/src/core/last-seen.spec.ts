import {
  FULL_GAME,
  GAME_GRAPH,
  type Move,
  type MoveType,
  type Player,
  type RoleType,
  VALID_STARTING_NODES,
} from '@yard/shared-utils';
import { escapeRoutes, lastSeen, lastSeenLine } from './last-seen';
import { isRevealRound } from './map-data';
import { whereabouts } from './whereabouts';

const KINDS: readonly MoveType[] = ['taxi', 'bus', 'underground', 'river'];
const DETECTIVES: readonly RoleType[] = ['detective1', 'detective2'];
const player = (role: RoleType, position: number) => ({ role, position }) as Player;
const his = (position: number, extra: Partial<Move> = {}): Move => ({
  role: 'culprit',
  type: 'taxi',
  position,
  ...extra,
});

/** A random legal game, long enough to pass several sightings. */
function randomGame(seed: number): { moves: Move[]; players: Player[] } {
  let state = seed * 7919 + 1;
  const pick = <T>(items: readonly T[]): T => {
    state = (state * 48271) % 2147483647;
    return items[state % items.length];
  };
  const offset = pick([0, 3, 6, 9]);
  const at = new Map<RoleType, number>(
    (['culprit', ...DETECTIVES] as const).map((role, i) => [role, VALID_STARTING_NODES[offset + i]])
  );
  const moves: Move[] = [];
  for (let round = 0; round < 16; round++) {
    for (const [role, from] of [...at]) {
      const exits = KINDS.flatMap((type) =>
        (GAME_GRAPH.get(from)?.[type] ?? []).map((position) => ({ role, type, position }))
      ).filter(({ position }) => ![...at.values()].includes(position));
      if (exits.length === 0) continue;
      const move = { ...pick(exits), secret: role === 'culprit' && pick([true, false, false]) };
      at.set(role, move.position);
      moves.push(move);
    }
  }
  return { moves, players: [...at].map(([role, position]) => player(role, position)) };
}

const mask = (moves: readonly Move[]) => {
  let round = 0;
  return moves.map((move) =>
    move.role === 'culprit' && !isRevealRound(++round, FULL_GAME) ? { ...move, position: 1 + (round % 5) } : move
  );
};

function forEveryMoment(check: (moves: Move[], players: Player[]) => void) {
  for (let seed = 1; seed <= 12; seed++) {
    const { moves, players } = randomGame(seed);
    for (let n = 1; n <= moves.length; n++) check(moves.slice(0, n), players);
  }
}

describe('lastSeen', () => {
  it('lastSeen_beforeHisFirstReveal_isNothing', () => {
    expect(lastSeen([], FULL_GAME)).toBeNull();
    expect(lastSeen([his(10), his(11)], FULL_GAME)).toBeNull();
  });

  it('lastSeen_afterAReveal_countsTheRoundsSince', () => {
    const moves = [his(10), his(11), his(12)];
    expect(lastSeen(moves, FULL_GAME)).toEqual({ node: 12, roundsAgo: 0 });
    expect(
      lastSeen([...moves, { role: 'detective1', type: 'taxi', position: 60 }, his(13), his(14)], FULL_GAME)
    ).toEqual({
      node: 12,
      roundsAgo: 2,
    });
  });

  it('lastSeen_atTheNextReveal_movesOn', () => {
    expect(
      lastSeen(
        [1, 2, 3, 4, 5, 6, 7, 8].map((node) => his(node)),
        FULL_GAME
      )
    ).toEqual({ node: 8, roundsAgo: 0 });
  });

  it.each([
    [0, 'Seen here just now'],
    [1, 'Seen here, 1 round ago'],
    [2, 'Seen here, 2 rounds ago'],
  ])('lastSeenLine_after%iRounds_reads: %s', (roundsAgo, line) => {
    expect(lastSeenLine({ node: 5, roundsAgo })).toBe(line);
  });

  it('lastSeen_whenHiddenPositionsChange_givesTheSameAnswer', () => {
    forEveryMoment((moves) => expect(lastSeen(mask(moves), FULL_GAME)).toEqual(lastSeen(moves, FULL_GAME)));
  });
});

describe('escapeRoutes', () => {
  it('escapeRoutes_beforeAnyMoveSinceTheSighting_areEmpty', () => {
    expect(escapeRoutes([his(10), his(11)], [], FULL_GAME)).toEqual([]);
    expect(escapeRoutes([his(10), his(11), his(12)], [], FULL_GAME)).toEqual([]);
  });

  it('escapeRoutes_overRandomGames_leadFromTheSightingToExactlyThePossibleStops', () => {
    let checked = 0;
    forEveryMoment((moves, players) => {
      const routes = escapeRoutes(moves, players, FULL_GAME);
      if (routes.length === 0) return;
      checked++;
      expect(routes).toHaveLength(lastSeen(moves, FULL_GAME)?.roundsAgo ?? 0);
      expect(new Set(routes[0].map(({ from }) => from))).toEqual(new Set([lastSeen(moves, FULL_GAME)?.node]));
      expect(new Set(routes[routes.length - 1].map(({ to }) => to))).toEqual(whereabouts(moves, players, FULL_GAME));
    });
    expect(checked).toBeGreaterThan(100);
  });

  it('escapeRoutes_whenHiddenPositionsChange_giveTheSameAnswer', () => {
    forEveryMoment((moves, players) => {
      const hidden = players.map((p) => (p.role === 'culprit' ? { ...p, position: -1 } : p));
      expect(escapeRoutes(mask(moves), hidden, FULL_GAME)).toEqual(escapeRoutes(moves, players, FULL_GAME));
    });
  });
});
