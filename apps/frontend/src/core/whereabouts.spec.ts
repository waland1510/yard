import {
  FULL_GAME,
  GAME_GRAPH,
  type Move,
  type MoveType,
  type Player,
  type RoleType,
  VALID_STARTING_NODES,
} from '@yard/shared-utils';
import { isRevealRound } from './map-data';
import { moveTicketKind } from './move-validator';
import { searchAfter, whereabouts } from './whereabouts';

const DETECTIVES: readonly RoleType[] = ['detective1', 'detective2', 'detective3', 'detective4', 'detective5'];
const KINDS: readonly MoveType[] = ['taxi', 'bus', 'underground', 'river'];
const player = (role: RoleType, position: number) => ({ role, position }) as Player;

function randomFrom(seed: number) {
  let state = seed * 7919 + 1;
  return <T>(items: readonly T[]): T => {
    state = (state * 48271) % 2147483647;
    return items[state % items.length];
  };
}

/** Plays a random legal game, calling back after every move that did not end it. */
function play(seed: number, onMove: (moves: Move[], players: Player[], truth: number) => void) {
  const pick = randomFrom(seed);
  const starts = [...VALID_STARTING_NODES];
  const deal = () => starts.splice(starts.indexOf(pick(starts)), 1)[0];
  const at = new Map<RoleType, number>([['culprit', deal()], ...DETECTIVES.map((role) => [role, deal()] as const)]);
  const moves: Move[] = [];
  const step = (role: RoleType, extra: Partial<Move> = {}) => {
    const taken = new Set(DETECTIVES.map((d) => at.get(d)));
    const exits = KINDS.filter((type) => role === 'culprit' || type !== 'river').flatMap((type) =>
      (GAME_GRAPH.get(at.get(role) ?? 0)?.[type] ?? [])
        .filter((n) => !taken.has(n))
        .map((position) => ({ type, position }))
    );
    if (exits.length === 0) return true;
    const move = { role, ...pick(exits), ...extra };
    at.set(role, move.position);
    moves.push(move);
    const truth = at.get('culprit') ?? 0;
    if (role !== 'culprit' && move.position === truth) return false;
    onMove(
      moves,
      [...at].map(([r, position]) => player(r, position)),
      truth
    );
    return true;
  };
  for (let round = 0; round < 24; round++) {
    const double = pick([true, false, false, false]);
    if (!step('culprit', { secret: pick([true, false, false]), double })) return;
    if (double) step('culprit');
    for (const role of DETECTIVES) if (!step(role)) return;
  }
}

describe('whereabouts', () => {
  it('whereabouts_overRandomGames_alwaysLightsTheStopMrXIsAt', () => {
    let checked = 0;
    for (let seed = 1; seed <= 60; seed++) {
      play(seed, (moves, players, truth) => {
        checked++;
        const lit = whereabouts(moves, players, FULL_GAME);
        if (!lit.has(truth)) throw new Error(`game ${seed}, move ${moves.length}: ${truth} is dark`);
        for (const { role, position } of players) if (role !== 'culprit') expect(lit.has(position)).toBe(false);
      });
    }
    expect(checked).toBeGreaterThan(1000);
  });

  it('whereabouts_whenHiddenPositionsChange_givesTheSameAnswer', () => {
    play(3, (moves, players) => {
      let round = 0;
      const masked = moves.map((move) =>
        move.role === 'culprit' && !isRevealRound(++round, FULL_GAME) ? { ...move, position: -1 } : move
      );
      const hidden = players.map((p) => (p.role === 'culprit' ? { ...p, position: -1 } : p));
      expect(whereabouts(masked, hidden, FULL_GAME)).toEqual(whereabouts(moves, players, FULL_GAME));
    });
  });

  it('searchAfter_overRandomGames_foretellsTheSearchHisMoveLeaves', () => {
    let checked = 0;
    for (let seed = 1; seed <= 20; seed++) {
      play(seed, (played, players) => {
        const his = played[played.length - 1];
        const round = played.filter(({ role }) => role === 'culprit').length;
        if (his.role !== 'culprit' || isRevealRound(round, FULL_GAME)) return;
        const ticket = moveTicketKind(his.type, his.secret);
        const moves = [...played.slice(0, -1), { ...his, secret: ticket === 'secret' }];
        const before = whereabouts(moves.slice(0, -1), players, FULL_GAME);
        expect(searchAfter(before, ticket, players)).toBe(whereabouts(moves, players, FULL_GAME).size);
        checked++;
      });
    }
    expect(checked).toBeGreaterThan(100);
  });

  it('whereabouts_beforeAnyMove_lightsTheStartsNobodyTook', () => {
    const lit = whereabouts([], [player('culprit', 13), player('detective1', 26)], FULL_GAME);
    expect(lit).toEqual(new Set(VALID_STARTING_NODES.filter((n) => n !== 26)));
  });
});
