import {
  channelFor,
  type Ending,
  FULL_GAME,
  type GameRules,
  type GameState,
  getNextRole,
  initialPlayers,
  type Move,
  type MoveType,
  nextStep,
  type Player,
  type RoleType,
  VALID_STARTING_NODES,
} from '@yard/shared-utils';

export type DetectiveDecider = (gameState: GameState, detective: Player) => Promise<Move | null>;
export type CulpritDecider = (gameState: GameState, culprit: Player) => Promise<Move>;

export interface SimulationOptions {
  seed: number;
  rules?: GameRules;
  decideDetective: DetectiveDecider;
  decideCulprit: CulpritDecider;
  /** Called after each committed move; use it to collect per-turn metrics. */
  onMove?: (gameState: GameState, move: Move) => void;
}

export interface SimulationResult {
  seed: number;
  /** Null when nobody would move although somebody could. */
  ending: Ending | null;
  winner: 'detectives' | 'culprit';
  /** Culprit moves played when the game ended. */
  rounds: number;
  totalMoves: number;
  startingPositions: Record<string, number>;
  captor: RoleType | null;
}

export function makeRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), 1 | t);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function seededStartingPositions(seed: number): Record<RoleType, number> {
  const rng = makeRng(seed);
  const pool = [...VALID_STARTING_NODES];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return {
    culprit: pool[0],
    detective1: pool[1],
    detective2: pool[2],
    detective3: pool[3],
    detective4: pool[4],
    detective5: pool[5],
  };
}

export function initialGameState(seed: number, rules = FULL_GAME): GameState {
  const starts = seededStartingPositions(seed);
  return {
    channel: channelFor(`eval-${seed}`, rules),
    players: initialPlayers.map((p) => ({
      ...p,
      ...rules.tickets[p.role === 'culprit' ? 'culprit' : 'detective'],
      position: starts[p.role],
      previousPosition: starts[p.role],
      isAI: true,
    })),
    currentTurn: 'culprit',
    moves: [],
    isDoubleMove: false,
    status: 'active',
  };
}

function spendTicket(player: Player, type: MoveType, secret: boolean, double: boolean): Player {
  const next = { ...player };
  if (!secret && type === 'taxi') next.taxiTickets = Math.max(0, player.taxiTickets - 1);
  if (!secret && type === 'bus') next.busTickets = Math.max(0, player.busTickets - 1);
  if (!secret && type === 'underground') next.undergroundTickets = Math.max(0, player.undergroundTickets - 1);
  if (secret) next.secretTickets = Math.max(0, (player.secretTickets ?? 0) - 1);
  if (double) next.doubleTickets = Math.max(0, (player.doubleTickets ?? 0) - 1);
  return next;
}

export function applyMove(gameState: GameState, move: Move): GameState {
  const secret = Boolean(move.secret);
  const double = Boolean(move.double);
  const committed: Move = { ...move, secret, double };

  return {
    ...gameState,
    players: gameState.players.map((p) =>
      p.role === move.role
        ? { ...spendTicket(p, move.type, secret, double), previousPosition: p.position, position: move.position }
        : p
    ),
    moves: [...gameState.moves, committed],
    isDoubleMove: double,
    currentTurn: getNextRole(move.role as RoleType, double),
  };
}

export function culpritMoveCount(gameState: GameState): number {
  return gameState.moves.filter((m) => m.role === 'culprit').length;
}

export async function simulateGame({
  seed,
  rules = FULL_GAME,
  decideDetective,
  decideCulprit,
  onMove,
}: SimulationOptions): Promise<SimulationResult> {
  let state = initialGameState(seed, rules);
  const startingPositions = Object.fromEntries(state.players.map((p) => [p.role, p.position]));
  const roleCount = state.players.length;
  // A full cycle of passes with no committed move means the deciders have given up; stop rather than spin.
  let consecutivePasses = 0;
  let next = nextStep(state, rules);

  while (next.turn && consecutivePasses < roleCount) {
    const { turn } = next;
    const mover = state.players.find((p) => p.role === turn);
    if (!mover) throw new Error(`no player for turn ${turn}`);

    let move: Move | null = null;
    if (turn === 'culprit') {
      try {
        move = await decideCulprit(state, mover);
        // The second leg of a double is never itself a double.
        if (state.isDoubleMove && move) move = { ...move, double: false };
      } catch {
        move = null;
      }
    } else {
      move = await decideDetective(state, mover);
    }

    if (!move) {
      consecutivePasses++;
      state = { ...state, isDoubleMove: false };
      next = nextStep(state, rules, turn);
      continue;
    }

    consecutivePasses = 0;
    state = applyMove(state, { ...move, role: turn });
    onMove?.(state, state.moves[state.moves.length - 1]);
    next = nextStep(state, rules);
  }

  const winner = next.winner ?? 'culprit';
  return {
    seed,
    ending: next.ending ?? null,
    winner: winner === 'culprit' ? 'culprit' : 'detectives',
    rounds: culpritMoveCount(state),
    totalMoves: state.moves.length,
    startingPositions,
    captor: winner === 'culprit' ? null : winner,
  };
}
