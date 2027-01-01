import {
  type Ending,
  GAME_GRAPH,
  type GameRules,
  type Move,
  type MoveType,
  nextStep,
  type Player,
  type RoleType,
  RULES,
  VALID_STARTING_NODES,
} from '@yard/shared-utils';
import { coordsForNode } from '../game/london-coords';
import { FULL_ARREST, FULL_STRANDED, QUICK_ARREST, QUICK_CORNERED, QUICK_ESCAPE } from '../test/recorded-games';
import {
  HEURISTIC_V_CRAFTY_FULL_4,
  HEURISTIC_V_CRAFTY_FULL_5,
  HEURISTIC_V_CRAFTY_FULL_14,
  HEURISTIC_V_CRAFTY_FULL_39,
  HEURISTIC_V_CRAFTY_QUICK_19,
  HEURISTIC_V_RANDOM_QUICK_17,
  RANDOM_V_CRAFTY_FULL_10,
  SHY_V_FLEEING_FULL_20,
} from '../test/reviewed-games';
import { buildCaseReview, type CaseReview, type TurningPoint, type TurningPointKind } from './case-review';
import { CASE_REVIEW_DEMO, finishedState, type RecordedGame } from './case-review-demo';
import { SEATS } from './challenge';
import { buildChaseStory, milesBetween } from './chase-story';
import { getawayDemoState } from './getaway-demo';
import { validateMove } from './move-validator';
import { whereabouts } from './whereabouts';

const LINES = ['taxi', 'bus', 'underground'] as const;
const EVERY_LINE = [...LINES, 'river'] as const;
const SQUAD = SEATS.slice(1);
const OUT_OF_SIGHT = 0;
const LEAST_WIDENING = { full: 10, quick: 5 };

type Line = (typeof LINES)[number];
type Purse = Record<MoveType, number>;

interface Played {
  moves: readonly Move[];
  players: readonly Player[];
  rules: GameRules;
  /** Mr. X, then the five detectives. */
  starts: readonly number[];
  dealt: (role: RoleType) => Purse;
  ending: Ending;
  captor: RoleType | null;
  wall: readonly RoleType[];
  rounds: number;
}

type Outcome = Pick<Played, 'ending' | 'captor' | 'wall' | 'rounds'>;

interface Board {
  round: number;
  hideout: number;
  squad: ReadonlyMap<RoleType, number>;
  purses: ReadonlyMap<RoleType, Purse>;
}

interface Study {
  game: Played;
  review: CaseReview;
  /** The table before anybody moved, then after each entry of the log: a move and its step share an index. */
  boards: readonly Board[];
  lamps: readonly ReadonlySet<number>[];
}

const ARREST_IN_ROUND_ONE: RecordedGame = { length: 'full', starts: [13, 34, 26, 29, 50, 53], log: '0u46 1b46' };

const ARREST_IN_ROUND_FOUR: RecordedGame = {
  length: 'full',
  starts: [103, 112, 117, 29, 50, 155],
  log: `
0t85 1t100 2t116 3b15 4t37 5t154
0t84* 1b111 2b86 3b41 4t23 5t153
0t85 1u67 2t103 3b52 4t13 5u111
0t68 1t68`,
};

const ARREST_AFTER_A_DOUBLE: RecordedGame = {
  length: 'quick',
  starts: [155, 29, 91, 13, 103, 34],
  log: `
0t168 1b15 2t105 3u67 4t86 5b46
0t155 1b29 2t89 3u111 4b116 5u13
0t168 1b55 2u140 3u153 4b142 5u89
0t155 1t71 2t156 3t167 4b157 5u140
0t154*+ 0t153 1t89 2t155 3t153`,
};

const BLOWN_OPEN_BY_A_DOUBLE: RecordedGame = {
  length: 'quick',
  starts: [26, 138, 141, 197, 34, 174],
  log: `
0t15* 1t124 2t133 3t184 4b46 5t161
0b41 1t111 2t140 3b153 4u13 5b159
0b87 1u67 2u89 3u111 4b52 5u140
0t70 1b102 2t71 3u67 4b41 5u89
0t54+ 0t53* 1b86 2t70 3b52 4b87 5t105
0t40 1t69 2t54 3t40`,
};

const CORNERED_IN_ROUND_SIX: RecordedGame = {
  length: 'quick',
  starts: [141, 117, 50, 13, 112, 197],
  log: `
0t158 1t116 2t49 3u89 4t100 5t184
0t171 1b142 2t66 3u159 4b111 5t185
0t170*+ 0t171 1t158 2t67 3t172 4u153 5t170
0t186* 1t171 2u89 3t159 4u185 5t157
0t198 1t186 2u140 3b187 4u159 5b185`,
};

// Over only if the squad is dealt just these rides: detective1 twice rides away from an arrest, then nobody can move.
const STRANDED_IN_ROUND_TWO: RecordedGame = {
  length: 'full',
  starts: [13, 34, 26, 29, 50, 53],
  log: '0u46 1b22 2t15 0b34 1t11 2t5',
};

// Over only if the squad is dealt just this ride: detective1 stands one ride away, rides off, and nobody can move.
const STRANDED_IN_ROUND_ONE: RecordedGame = { length: 'full', starts: [13, 34, 26, 29, 50, 53], log: '0u46 1t22' };

// Cornered only if he is dealt just these two rides: he stops with no ticket left and detective1 one stop away.
const CORNERED_OUT_OF_TICKETS: RecordedGame = {
  length: 'full',
  starts: [13, 34, 26, 29, 50, 53],
  log: '0t4 1t10 0t3 1t11',
};

const ARREST_IN_ROUND_THREE: RecordedGame = {
  length: 'full',
  starts: [112, 138, 26, 155, 174, 29],
  log: `
0t125 1t124 2t39 3t154 4t161 5t41
0t113 1t111 2t52 3b140 4b135 5t40
0t100 1b100`,
};

const ARREST_IN_ROUND_TWO: RecordedGame = {
  length: 'full',
  starts: [13, 34, 26, 29, 50, 53],
  log: '0u46 1t22 0b34 1b34',
};

const ARREST_ON_HIS_LAST_TICKET: RecordedGame = {
  length: 'full',
  starts: [13, 34, 26, 29, 50, 53],
  log: '0u46 1t22 0t47 1t34 0t46 1b46',
};

const RECORDINGS = Object.entries({
  theDemo: CASE_REVIEW_DEMO,
  aQuickArrest: QUICK_ARREST,
  aQuickEscape: QUICK_ESCAPE,
  aQuickCorner: QUICK_CORNERED,
  aStrandedSquad: FULL_STRANDED,
  aLateArrest: FULL_ARREST,
  heuristicVCraftyFull39: HEURISTIC_V_CRAFTY_FULL_39,
  heuristicVCraftyFull14: HEURISTIC_V_CRAFTY_FULL_14,
  heuristicVCraftyFull5: HEURISTIC_V_CRAFTY_FULL_5,
  heuristicVRandomQuick17: HEURISTIC_V_RANDOM_QUICK_17,
  randomVCraftyFull10: RANDOM_V_CRAFTY_FULL_10,
  shyVFleeingFull20: SHY_V_FLEEING_FULL_20,
  heuristicVCraftyFull4: HEURISTIC_V_CRAFTY_FULL_4,
  heuristicVCraftyQuick19: HEURISTIC_V_CRAFTY_QUICK_19,
  anArrestAfterADouble: ARREST_AFTER_A_DOUBLE,
  aDoubleThatBlewItOpen: BLOWN_OPEN_BY_A_DOUBLE,
  aCornerInRoundSix: CORNERED_IN_ROUND_SIX,
  anArrestInRoundFour: ARREST_IN_ROUND_FOUR,
  anArrestInRoundThree: ARREST_IN_ROUND_THREE,
  anArrestInRoundOne: ARREST_IN_ROUND_ONE,
});

function recorded(game: RecordedGame, outcome: Outcome): Played {
  const { moves, players } = finishedState(game, 'any');
  const rules = RULES[game.length];
  const { taxiTickets: taxi, busTickets: bus, undergroundTickets: underground } = rules.tickets.detective;
  return {
    moves,
    players,
    rules,
    starts: game.starts,
    dealt: () => ({ taxi, bus, underground, river: 0 }),
    ...outcome,
  };
}

/** For a game that deals other tickets than the rules do: what each detective rode, and what they have left. */
const rodeAndKept =
  (moves: readonly Move[], players: readonly Player[]): Played['dealt'] =>
  (role) => {
    const kept = players.find((player) => player.role === role);
    const rode = (line: Line) => moves.filter((move) => move.role === role && move.type === line).length;
    return {
      taxi: rode('taxi') + (kept?.taxiTickets ?? 0),
      bus: rode('bus') + (kept?.busTickets ?? 0),
      underground: rode('underground') + (kept?.undergroundTickets ?? 0),
      river: 0,
    };
  };

function withNoTicketLeft(game: Played): Played {
  const players = game.players.map((player) =>
    player.role === 'culprit' ? player : { ...player, taxiTickets: 0, busTickets: 0, undergroundTickets: 0 }
  );
  return { ...game, players, dealt: rodeAndKept(game.moves, players) };
}

// The demo's own GETAWAY_DEMO_STARTS puts two detectives on stops their first rides do not leave from.
const GETAWAY_STARTS = [34, 117, 29, 53, 174, 50];

function getaway(): Played {
  const { moves, players } = getawayDemoState();
  return {
    moves,
    players,
    rules: RULES.full,
    starts: GETAWAY_STARTS,
    dealt: rodeAndKept(moves, players),
    ending: 'escaped',
    captor: null,
    wall: [],
    rounds: 24,
  };
}

const CHASES = {
  theDemo: recorded(CASE_REVIEW_DEMO, { ending: 'escaped', captor: null, wall: [], rounds: 24 }),
  aQuickArrest: recorded(QUICK_ARREST, { ending: 'caught', captor: 'detective3', wall: [], rounds: 9 }),
  aQuickEscape: recorded(QUICK_ESCAPE, { ending: 'escaped', captor: null, wall: [], rounds: 12 }),
  aQuickCorner: recorded(QUICK_CORNERED, {
    ending: 'cornered',
    captor: 'detective5',
    wall: ['detective5', 'detective3', 'detective2'],
    rounds: 9,
  }),
  aStrandedSquad: recorded(FULL_STRANDED, { ending: 'stranded', captor: null, wall: [], rounds: 23 }),
  aLateArrest: recorded(FULL_ARREST, { ending: 'caught', captor: 'detective5', wall: [], rounds: 22 }),
  theGetawayDemo: getaway(),
};

const REVIEWED = {
  heuristicVCraftyFull39: recorded(HEURISTIC_V_CRAFTY_FULL_39, {
    ending: 'caught',
    captor: 'detective2',
    wall: [],
    rounds: 14,
  }),
  heuristicVCraftyFull14: recorded(HEURISTIC_V_CRAFTY_FULL_14, {
    ending: 'caught',
    captor: 'detective3',
    wall: [],
    rounds: 10,
  }),
  heuristicVCraftyFull5: recorded(HEURISTIC_V_CRAFTY_FULL_5, {
    ending: 'cornered',
    captor: 'detective3',
    wall: ['detective3', 'detective2'],
    rounds: 18,
  }),
  heuristicVRandomQuick17: recorded(HEURISTIC_V_RANDOM_QUICK_17, {
    ending: 'caught',
    captor: 'detective4',
    wall: [],
    rounds: 2,
  }),
  randomVCraftyFull10: recorded(RANDOM_V_CRAFTY_FULL_10, { ending: 'stranded', captor: null, wall: [], rounds: 18 }),
  shyVFleeingFull20: recorded(SHY_V_FLEEING_FULL_20, {
    ending: 'cornered',
    captor: 'detective5',
    wall: ['detective5', 'detective4', 'detective3', 'detective1'],
    rounds: 8,
  }),
  heuristicVCraftyFull4: recorded(HEURISTIC_V_CRAFTY_FULL_4, {
    ending: 'caught',
    captor: 'detective3',
    wall: [],
    rounds: 4,
  }),
  heuristicVCraftyQuick19: recorded(HEURISTIC_V_CRAFTY_QUICK_19, {
    ending: 'caught',
    captor: 'detective4',
    wall: [],
    rounds: 11,
  }),
};

const SHORT = {
  anArrestAfterADouble: recorded(ARREST_AFTER_A_DOUBLE, {
    ending: 'caught',
    captor: 'detective3',
    wall: [],
    rounds: 6,
  }),
  aDoubleThatBlewItOpen: recorded(BLOWN_OPEN_BY_A_DOUBLE, {
    ending: 'caught',
    captor: 'detective3',
    wall: [],
    rounds: 7,
  }),
  aCornerInRoundSix: recorded(CORNERED_IN_ROUND_SIX, {
    ending: 'cornered',
    captor: 'detective3',
    wall: ['detective3', 'detective1'],
    rounds: 6,
  }),
  aSquadStrandedInRoundTwo: withNoTicketLeft(
    recorded(STRANDED_IN_ROUND_TWO, { ending: 'stranded', captor: null, wall: [], rounds: 2 })
  ),
  aSquadStrandedInRoundOne: withNoTicketLeft(
    recorded(STRANDED_IN_ROUND_ONE, { ending: 'stranded', captor: null, wall: [], rounds: 1 })
  ),
  anArrestInRoundFour: recorded(ARREST_IN_ROUND_FOUR, { ending: 'caught', captor: 'detective1', wall: [], rounds: 4 }),
  anArrestInRoundThree: recorded(ARREST_IN_ROUND_THREE, {
    ending: 'caught',
    captor: 'detective1',
    wall: [],
    rounds: 3,
  }),
  anArrestInRoundOne: recorded(ARREST_IN_ROUND_ONE, { ending: 'caught', captor: 'detective1', wall: [], rounds: 1 }),
  anArrestOnHisLastTicket: withNoTicketLeft(
    recorded(ARREST_ON_HIS_LAST_TICKET, { ending: 'caught', captor: 'detective1', wall: [], rounds: 3 })
  ),
};

// Kept out of SHORT: either of two lines rides to this arrest, so with the capture off the log nobody can tell which ticket it took.
const AN_ARREST_IN_ROUND_TWO = withNoTicketLeft(
  recorded(ARREST_IN_ROUND_TWO, { ending: 'caught', captor: 'detective1', wall: [], rounds: 2 })
);

const HAND_PICKED = Object.entries<Played>(SHORT);
const EVERY = [...Object.entries<Played>({ ...CHASES, ...REVIEWED }), ...HAND_PICKED];

function dealtIn({ length, starts }: RecordedGame): Player[] {
  const { tickets } = RULES[length];
  return SEATS.map((role, seat) => ({
    id: seat + 1,
    role,
    position: starts[seat],
    ...tickets[role === 'culprit' ? 'culprit' : 'detective'],
  }));
}

function boardsOf({ moves, starts, dealt }: Played): Board[] {
  const squad = new Map(SQUAD.map((role, seat) => [role, starts[seat + 1]]));
  const purses = new Map(SQUAD.map((role) => [role, dealt(role)]));
  let round = 0;
  let [hideout] = starts;
  const table = (): Board => ({ round, hideout, squad: new Map(squad), purses: new Map(purses) });
  const boards = [table()];
  for (const { role, type, position } of moves) {
    const purse = role && purses.get(role);
    if (role === 'culprit') {
      round += 1;
      hideout = position;
    } else if (role && purse) {
      squad.set(role, position);
      purses.set(role, { ...purse, [type]: purse[type] - 1 });
    }
    boards.push(table());
  }
  return boards;
}

const black = ({ type, secret }: Move) => !!secret || type === 'river';

/** All a detective's page is told: his stop on the rounds he surfaces, and never what a black ticket rode. */
function publicLog({ moves, rules }: Played): Move[] {
  let round = 0;
  return moves.map((move) => {
    if (move.role !== 'culprit') return move;
    round += 1;
    return {
      ...move,
      type: black(move) ? 'taxi' : move.type,
      secret: black(move),
      position: rules.reveals.includes(round) ? move.position : OUT_OF_SIGHT,
    };
  });
}

const arrested = ({ hideout, squad }: Board) => [...squad.values()].includes(hideout);

function lampsOn(game: Played, boards: readonly Board[]): ReadonlySet<number>[] {
  const log = publicLog(game);
  const lamps = boards.map(({ squad }, entries) => {
    const table = game.players.map((player) => ({ ...player, position: squad.get(player.role) ?? OUT_OF_SIGHT }));
    return whereabouts(log.slice(0, entries), table, game.rules);
  });
  return lamps.map((lit, entries) => (arrested(boards[entries]) ? lamps[entries - 1] : lit));
}

const studies = new Map<Played, Study>();

function study(game: Played): Study {
  const known = studies.get(game);
  if (known) return known;
  const review = buildCaseReview(game.moves, game.players, game.rules);
  if (!review) throw new Error('no review');
  const boards = boardsOf(game);
  const fresh = { game, review, boards, lamps: lampsOn(game, boards) };
  studies.set(game, fresh);
  return fresh;
}

function tableBefore({ game, boards }: Study, entry: number): Player[] {
  const { hideout, squad, purses } = boards[entry];
  const toCome = game.moves.slice(entry).filter(({ role }) => role === 'culprit');
  const still = (spent: (move: Move) => boolean) => toCome.filter(spent).length;
  return game.players.map((player) => {
    const purse = purses.get(player.role);
    if (purse) {
      const position = squad.get(player.role) ?? player.position;
      return {
        ...player,
        position,
        taxiTickets: purse.taxi,
        busTickets: purse.bus,
        undergroundTickets: purse.underground,
      };
    }
    return {
      ...player,
      position: hideout,
      taxiTickets: player.taxiTickets + still((move) => !black(move) && move.type === 'taxi'),
      busTickets: player.busTickets + still((move) => !black(move) && move.type === 'bus'),
      undergroundTickets: player.undergroundTickets + still((move) => !black(move) && move.type === 'underground'),
      secretTickets: (player.secretTickets ?? 0) + still(black),
      doubleTickets: (player.doubleTickets ?? 0) + still((move) => !!move.double),
    };
  });
}

const counted = new Map<number, Map<number, number>>();

function ridesFrom(stop: number): Map<number, number> {
  const known = counted.get(stop);
  if (known) return known;
  const rides = new Map([[stop, 0]]);
  const queue = [stop];
  for (const here of queue) {
    const next = (rides.get(here) ?? 0) + 1;
    for (const line of LINES) {
      for (const neighbour of GAME_GRAPH.get(here)?.[line] ?? []) {
        if (rides.has(neighbour)) continue;
        rides.set(neighbour, next);
        queue.push(neighbour);
      }
    }
  }
  counted.set(stop, rides);
  return rides;
}

function chaseOn({ hideout, squad }: Board) {
  const away = new Map(
    [...squad].map(([role, stop]) => [role, ridesFrom(stop).get(hideout) ?? Number.POSITIVE_INFINITY])
  );
  const gap = Math.min(...away.values());
  const level = SQUAD.filter((role) => away.get(role) === gap);
  return { away, gap, level };
}

function asTheCrowFlies(a: number, b: number): number {
  const [from, to] = [a, b].map((stop) => {
    const { lat, lng } = coordsForNode(stop);
    return { lat: (lat * Math.PI) / 180, lng: (lng * Math.PI) / 180 };
  });
  const chord =
    Math.sin((to.lat - from.lat) / 2) ** 2 +
    Math.cos(from.lat) * Math.cos(to.lat) * Math.sin((to.lng - from.lng) / 2) ** 2;
  return 2 * Math.asin(Math.sqrt(chord));
}

const lastStepOf = ({ boards }: Study, round: number) => boards.map((board) => board.round).lastIndexOf(round);

const squadWonIn = ({ ending, rounds }: Played, round: number) =>
  (ending === 'caught' || ending === 'cornered') && round === rounds;

const secondHalf = ({ moves }: Played, step: number) =>
  moves[step - 1]?.role === 'culprit' && moves[step - 2]?.role === 'culprit' && !!moves[step - 2]?.double;

const surfacing = ({ moves, rules }: Played, boards: readonly Board[], step: number) =>
  moves[step - 1]?.role === 'culprit' && rules.reveals.includes(boards[step].round);

/** The tickets in the mover's hand, before the move made on `step`, that ride from where they stood to `stop`. */
function ticketsTo({ game, boards }: Study, step: number, stop: number): Line[] {
  const { role } = game.moves[step - 1];
  const stood = role && boards[step - 1].squad.get(role);
  const purse = role && boards[step - 1].purses.get(role);
  if (!stood || !purse) return [];
  return LINES.filter((line) => purse[line] > 0 && GAME_GRAPH.get(stood)?.[line]?.includes(stop));
}

function arrestInHand(told: Study, step: number) {
  const { game, boards, lamps } = told;
  const by = ticketsTo(told, step, boards[step - 1].hideout);
  if (by.length === 0 || game.moves[step - 1].position === boards[step - 1].hideout) return null;
  const inReach = [...lamps[step - 1]].filter((lamp) => ticketsTo(told, step, lamp).length > 0).length;
  return { by, lit: lamps[step - 1].size, inReach };
}

const arrestPassedUp = (told: Study, step: number) =>
  squadWonIn(told.game, told.boards[step].round) ? null : arrestInHand(told, step);

function searchedOn({ game, boards, lamps }: Study, step: number): boolean {
  const { role, position } = game.moves[step - 1];
  return role !== 'culprit' && lamps[step - 1].has(position) && position !== boards[step].hideout;
}

function standingInHisWay({ game, boards, lamps }: Study, step: number): RoleType[] {
  const move = game.moves[step - 1];
  if (move.role !== 'culprit' || surfacing(game, boards, step)) return [];
  const shown: readonly MoveType[] = black(move) ? EVERY_LINE : [move.type];
  const couldBeHim = (stop: number) =>
    [...lamps[step - 1]].some((lamp) => shown.some((line) => GAME_GRAPH.get(lamp)?.[line]?.includes(stop)));
  return SQUAD.filter((detective) => couldBeHim(boards[step].squad.get(detective) ?? OUT_OF_SIGHT));
}

function pointsOf<K extends TurningPointKind>(kind: K) {
  const ofKind = (point: TurningPoint): point is Extract<TurningPoint, { kind: K }> => point.kind === kind;
  return EVERY.flatMap(([, game]) => {
    const told = study(game);
    return told.review.turningPoints.filter(ofKind).map((point) => ({ told, point }));
  });
}

function frozen<T>(value: T): Readonly<T> {
  if (typeof value === 'object' && value !== null) for (const part of Object.values(value)) frozen(part);
  return Object.freeze(value);
}

const relabelled = (moves: readonly Move[], entry: number, type: MoveType): Move[] =>
  moves.map((move, at) => (at === entry ? { ...move, type } : move));

const startsOffering = ({ type, position }: Move) =>
  VALID_STARTING_NODES.filter((start) => GAME_GRAPH.get(start)?.[type]?.includes(position));

const ridesOffTheBoard = (moves: readonly Move[], boards: readonly Board[]) =>
  moves.flatMap(({ role, type, position }, entry) => {
    const from = role === 'culprit' ? boards[entry].hideout : role && boards[entry].squad.get(role);
    return from && GAME_GRAPH.get(from)?.[type]?.includes(position) ? [] : [entry];
  });

const rodeBeforeTheArrest = ({ moves, captor }: Played) => moves.filter(({ role }) => role === captor).length > 1;

const movesBy = ({ moves }: Played, who: RoleType | null) =>
  moves.flatMap(({ role }, entry) => (role === who ? [entry] : []));

const without = ({ moves }: Played, ...lost: number[]) => moves.filter((_, entry) => !lost.includes(entry));

/** The lines that ride to where the game ended from where the captor stood before the move made on `entry`. */
function linesToTheArrest(game: Played, entry: number): Line[] {
  const boards = boardsOf(game);
  const stood = game.captor && boards[entry].squad.get(game.captor);
  const { hideout } = boards[boards.length - 1];
  return LINES.filter((line) => stood && GAME_GRAPH.get(stood)?.[line]?.includes(hideout));
}

const CAUGHT_AFTER_A_RIDE = EVERY.filter(([, game]) => game.ending === 'caught' && rodeBeforeTheArrest(game));

// One for each detective: every lost move costs a whole review.
function movesWhoseLossLeavesTheBoard({ moves }: Played): number[] {
  return SQUAD.flatMap((role) => {
    const mine = moves.flatMap((move, entry) => (move.role === role ? [entry] : []));
    const lost = mine.slice(1, -1).find((_, turn) => {
      const next = moves[mine[turn + 2]];
      return !GAME_GRAPH.get(moves[mine[turn]].position)?.[next.type]?.includes(next.position);
    });
    return lost === undefined ? [] : [lost];
  });
}

function hiddenElsewhere(told: Study): Move[][] {
  const { moves, rules } = told.game;
  const his = moves.flatMap(({ role }, entry) => (role === 'culprit' ? [entry] : []));
  // Never his last stop: the players hold where the game ended.
  return his.slice(0, -1).flatMap((entry, played) => {
    const [ride, next] = [moves[entry], moves[his[played + 1]]];
    const stood = told.boards[entry].hideout;
    const elsewhere = [...told.lamps[lastStepOf(told, played + 1)]].find(
      (stop) =>
        stop !== ride.position &&
        GAME_GRAPH.get(stood)?.[ride.type]?.includes(stop) &&
        GAME_GRAPH.get(stop)?.[next.type]?.includes(next.position)
    );
    if (rules.reveals.includes(played + 1) || elsewhere === undefined) return [];
    return [moves.map((move, at) => (at === entry ? { ...move, position: elsewhere } : move))];
  });
}

function ridingAnotherLine({ game, boards }: Study): Move[][] {
  return game.moves.flatMap((move, entry) => {
    if (move.role !== 'culprit' || !move.secret) return [];
    return EVERY_LINE.filter(
      (line) => line !== move.type && GAME_GRAPH.get(boards[entry].hideout)?.[line]?.includes(move.position)
    ).map((line) => relabelled(game.moves, entry, line));
  });
}

function searchesInOrder({ game, boards, lamps }: Study) {
  const [seenBy] = game.rules.reveals;
  return game.moves
    .flatMap(({ role }, entry) => {
      const step = entry + 1;
      const { round } = boards[step];
      if (role !== 'culprit' || round >= game.rounds || surfacing(game, boards, step)) return [];
      return [{ step, round, lit: lamps[step].size, settled: round > seenBy }];
    })
    .sort((a, b) => Number(b.settled) - Number(a.settled) || b.lit - a.lit || a.step - b.step);
}

function wideningsLeftBy(told: Study, others: readonly TurningPoint[]): number[] {
  const { game, boards, lamps } = told;
  const [seenBy] = game.rules.reveals;
  const toldElsewhere = others.filter(({ kind }) => kind !== 'ending').map(({ round }) => round);
  return game.moves.flatMap(({ role, double }, entry) => {
    const step = entry + 1;
    const { round } = boards[step];
    if (role !== 'culprit' || double || round <= seenBy || surfacing(game, boards, step)) return [];
    const widening = lamps[step].size - lamps[secondHalf(game, step) ? step - 2 : step - 1].size;
    const free = step < boards.length - 1 && !toldElsewhere.includes(round);
    return free && widening >= LEAST_WIDENING[game.rules.length] ? [widening] : [];
  });
}

describe('recordedGame', () => {
  it.each(HAND_PICKED)('recordedGame_%s_breaksNoRuleFromItsFirstMoveToItsLast', (_name, game) => {
    const told = study(game);
    const refused = game.moves.flatMap(({ role = 'culprit', type, position, secret, double }, entry) => {
      const players = tableBefore(told, entry);
      const { turn } = nextStep({ players, moves: game.moves.slice(0, entry) }, game.rules);
      const { ok } = validateMove(
        { role, transport: type, targetNodeId: position, secret, double },
        { currentTurn: role, players }
      );
      return turn === role && ok ? [] : [entry];
    });
    expect(refused).toEqual([]);
    expect(nextStep(game, game.rules)).toEqual({ ending: game.ending, winner: game.captor ?? 'culprit' });
  });
});

describe('buildCaseReview', () => {
  it.each(EVERY)('buildCaseReview_%s_tellsHowItEndedAndByWhom', (_name, game) => {
    const { review } = study(game);
    expect([review.ending, review.captor, review.wall]).toEqual([game.ending, game.captor, game.wall]);
    expect(review.rules).toEqual(game.rules);
    expect(review.rounds).toHaveLength(game.rounds);
    expect(review.steps).toHaveLength(game.moves.length + 1);
  });

  it.each(RECORDINGS)('buildCaseReview_%sAtAnyMoveBeforeItsLast_returnsNull', (_name, game) => {
    const entries = game.log.trim().split(/\s+/);
    const answered = entries.flatMap((_, played) => {
      const { moves, players } =
        played === 0
          ? { moves: [], players: dealtIn(game) }
          : finishedState({ ...game, log: entries.slice(0, played).join(' ') }, 'any');
      return buildCaseReview(moves, players, RULES[game.length]) ? [played] : [];
    });
    expect(answered).toEqual([]);
  });

  it('buildCaseReview_beforeAnybodyHasMoved_returnsNull', () => {
    expect(buildCaseReview([], dealtIn(QUICK_ESCAPE), RULES.quick)).toBeNull();
  });

  it('buildCaseReview_gameOverBeforeHeHasMoved_returnsNull', () => {
    const [hideout] = QUICK_ESCAPE.starts;
    const stranded = dealtIn(QUICK_ESCAPE).map((player) =>
      player.role === 'culprit' ? player : { ...player, taxiTickets: 0, busTickets: 0, undergroundTickets: 0 }
    );
    const caught = dealtIn(QUICK_ESCAPE).map((player) =>
      player.role === 'detective3' ? { ...player, position: hideout } : player
    );
    expect(nextStep({ players: stranded, moves: [] }, RULES.quick).ending).toBe('stranded');
    expect(nextStep({ players: caught, moves: [] }, RULES.quick).ending).toBe('caught');
    expect(buildCaseReview([], stranded, RULES.quick)).toBeNull();
    expect(buildCaseReview([], caught, RULES.quick)).toBeNull();
  });

  it.each([
    ['MrX', 'culprit'],
    ['ADetective', 'detective5'],
  ] as const)('buildCaseReview_firstRideOf%sNoStartingStopOffers_returnsNull', (_whose, role) => {
    const { moves, players, rules } = SHORT.anArrestInRoundFour;
    const forged = relabelled(
      moves,
      moves.findIndex((move) => move.role === role),
      'bus'
    );
    const first = forged.find((move) => move.role === role);
    expect(first && startsOffering(first)).toEqual([]);
    expect(nextStep({ players, moves: forged }, rules).ending).toBe('caught');
    expect(buildCaseReview(forged, players, rules)).toBeNull();
  });

  it.each([
    ['MrX', 0],
    ['AnotherDetective', 1],
  ] as const)('buildCaseReview_aDetectiveOnTheStartingStopOf%s_returnsNull', (_whose, seat) => {
    const { moves, players, rules, starts } = SHORT.anArrestInRoundOne;
    const crowded = players.map((player) =>
      player.role === 'detective2' ? { ...player, position: starts[seat] } : player
    );
    expect(buildCaseReview(moves, crowded, rules)).toBeNull();
  });

  it('buildCaseReview_ticketThatCouldNotHaveMadeHisRide_returnsNull', () => {
    const { moves, players, rules } = CHASES.theDemo;
    const second = moves.findIndex(({ role }, entry) => role === 'culprit' && entry > 0);
    expect(GAME_GRAPH.get(moves[second].position)?.underground).toBeUndefined();
    expect(buildCaseReview(relabelled(moves, second, 'underground'), players, rules)).toBeNull();
  });

  it('buildCaseReview_noMrXAmongThePlayers_returnsNull', () => {
    const { moves, players, rules } = CHASES.aQuickEscape;
    const squad = players.filter(({ role }) => role !== 'culprit');
    expect(nextStep({ players: squad, moves }, rules).ending).toBe('escaped');
    expect(buildCaseReview(moves, squad, rules)).toBeNull();
  });

  it('buildCaseReview_captureOffTheLogByADetectiveItNeverSawMove_returnsNull', () => {
    const { moves, players, rules } = SHORT.anArrestInRoundOne;
    const elsewhere = 198;
    const forged = players.map((player) =>
      player.role === 'culprit' || player.role === 'detective1' ? { ...player, position: elsewhere } : player
    );
    expect(nextStep({ players: forged, moves: moves.slice(0, 1) }, rules).winner).toBe('detective1');
    expect(buildCaseReview(moves.slice(0, 1), players, rules)).toBeNull();
    expect(buildCaseReview(moves.slice(0, 1), forged, rules)).toBeNull();
  });

  it.each(CAUGHT_AFTER_A_RIDE)('buildCaseReview_%sWithTheCaptureOffTheLog_stillEndsOnTheArrest', (_name, game) => {
    const whole = study(game).review;
    const arrest = whole.steps[whole.steps.length - 1];
    expect(arrest).toMatchObject({ arrest: true, gap: 0, mover: game.captor, to: arrest.hideout });
    expect(buildCaseReview(game.moves.slice(0, -1), game.players, game.rules)).toEqual({
      ...whole,
      steps: [...whole.steps.slice(0, -1), { ...arrest, transport: null, ticket: null }],
    });
  });

  it.each(EVERY.filter(([, game]) => game.ending === 'caught' && !rodeBeforeTheArrest(game)))(
    'buildCaseReview_%sWithTheCaptureOffTheLogAndItsCaptorNeverSeenToMove_returnsNull',
    (_name, game) => {
      expect(buildCaseReview(game.moves.slice(0, -1), game.players, game.rules)).toBeNull();
    }
  );

  it('buildCaseReview_captureOffTheLogThatTookTheCaptorsLastTicketOfTheOnlyLineThere_stillTellsTheArrestHePassedUp', () => {
    const game = SHORT.anArrestOnHisLastTicket;
    const { boards } = study(game);
    const { hideout, squad } = boards[boards.length - 2];
    const stood = squad.get('detective1') ?? OUT_OF_SIGHT;
    const offTheLog = buildCaseReview(game.moves.slice(0, -1), game.players, game.rules);
    expect(LINES.filter((line) => GAME_GRAPH.get(stood)?.[line]?.includes(hideout))).toEqual(['bus']);
    expect(game.players.find(({ role }) => role === 'detective1')).toMatchObject({ busTickets: 0 });
    expect(offTheLog?.steps[2].missed).toEqual({ lit: 3, inReach: 1, by: 'bus' });
    expect(offTheLog?.turningPoints.map(({ kind, round, step, who }) => [kind, round, step, who])).toEqual([
      ['missed-arrest', 1, 2, 'detective1'],
      ['closest-call', 2, 4, 'detective1'],
      ['ending', 3, 6, 'detective1'],
    ]);
  });

  it('buildCaseReview_captureOffTheLogByOneOfTwoLinesWithTheCaptorOutOfEither_returnsNull', () => {
    const game = AN_ARREST_IN_ROUND_TWO;
    expect(linesToTheArrest(game, game.moves.length - 1)).toEqual(['taxi', 'bus']);
    for (const left of [
      { taxiTickets: 0, busTickets: 0 },
      { taxiTickets: 0, busTickets: 2 },
      { taxiTickets: 2, busTickets: 0 },
    ]) {
      const players = game.players.map((player) => (player.role === 'detective1' ? { ...player, ...left } : player));
      expect(nextStep({ players, moves: game.moves.slice(0, -1) }, game.rules).winner).toBe('detective1');
      expect(buildCaseReview(game.moves, players, game.rules)).not.toBeNull();
      expect(buildCaseReview(game.moves.slice(0, -1), players, game.rules)).toBeNull();
    }
  });

  it('buildCaseReview_captureOffTheLogByOneOfTwoLinesWithTheCaptorHoldingBoth_stillTellsTheArrestHePassedUp', () => {
    const game = AN_ARREST_IN_ROUND_TWO;
    const players = game.players.map((player) =>
      player.role === 'detective1' ? { ...player, taxiTickets: 1, busTickets: 1 } : player
    );
    expect(buildCaseReview(game.moves.slice(0, -1), players, game.rules)?.turningPoints).toMatchObject([
      { kind: 'missed-arrest', round: 1, step: 2, who: 'detective1', by: 'bus' },
      { kind: 'ending', round: 2, step: 4, who: 'detective1' },
    ]);
  });

  it('buildCaseReview_captureOffTheLogFromAStopWithNoRideToTheArrest_returnsNull', () => {
    const lost = CAUGHT_AFTER_A_RIDE.flatMap(([name, game]) => {
      const mine = movesBy(game, game.captor);
      const [before, capture] = mine.slice(-2);
      const adrift = mine.length > 2 && linesToTheArrest(game, before).length === 0;
      return adrift ? [{ name, game, moves: without(game, before, capture) }] : [];
    });
    expect(lost.length).toBeGreaterThan(0);
    for (const { name, game, moves } of lost) {
      expect(nextStep({ players: game.players, moves }, game.rules).winner, name).toBe(game.captor);
      expect(ridesOffTheBoard(moves, boardsOf({ ...game, moves })), name).toEqual([]);
      expect(buildCaseReview(moves, game.players, game.rules), name).toBeNull();
    }
  });

  it.each(CAUGHT_AFTER_A_RIDE)(
    'buildCaseReview_%sWithHisLastMoveLostAndTheArrestStillLogged_returnsNull',
    (_name, game) => {
      const moves = without(game, movesBy(game, 'culprit').at(-1) ?? 0);
      expect(nextStep({ players: game.players, moves }, game.rules).winner).toBe(game.captor);
      expect(buildCaseReview(moves, game.players, game.rules)).toBeNull();
    }
  );

  it.each(EVERY.filter(([, game]) => game.ending === 'caught' || game.ending === 'escaped'))(
    'buildCaseReview_%sWithADetectivesLastMoveLost_returnsNull',
    (_name, game) => {
      const lasts = SQUAD.flatMap((role) => {
        const mine = movesBy(game, role);
        return role !== game.captor && mine.length > 1 ? mine.slice(-1) : [];
      });
      const stale = lasts.map((lost) => without(game, lost));
      const offTheBoard = stale.map((moves) => ridesOffTheBoard(moves, boardsOf({ ...game, moves })).length);
      const endings = stale.map((moves) => nextStep({ players: game.players, moves }, game.rules).ending);
      expect(offTheBoard).toEqual(stale.map(() => 0));
      // Without the last answer to his last move, the chase still looks to be on.
      expect(endings.map((ending) => ending ?? game.ending)).toEqual(stale.map(() => game.ending));
      expect(stale.map((moves) => buildCaseReview(moves, game.players, game.rules))).toEqual(stale.map(() => null));
    }
  );

  it.each(EVERY)('buildCaseReview_%sWithEveryRideOnTheBoard_givesAReview', (_name, game) => {
    expect(ridesOffTheBoard(game.moves, boardsOf(game))).toEqual([]);
    expect(buildCaseReview(game.moves, game.players, game.rules)).not.toBeNull();
  });

  it.each(EVERY.filter(([, game]) => movesWhoseLossLeavesTheBoard(game).length > 0))(
    'buildCaseReview_%sWithADetectiveMoveLostSoThatTheirNextRideLeavesTheBoard_returnsNull',
    (_name, game) => {
      const stale = movesWhoseLossLeavesTheBoard(game).map((lost) => game.moves.filter((_, entry) => entry !== lost));
      const offTheBoard = stale.map((moves) => ridesOffTheBoard(moves, boardsOf({ ...game, moves })).length);
      const endings = stale.map((moves) => nextStep({ players: game.players, moves }, game.rules).ending);
      expect(offTheBoard).toEqual(stale.map(() => 1));
      expect(endings).toEqual(stale.map(() => game.ending));
      expect(stale.map((moves) => buildCaseReview(moves, game.players, game.rules))).toEqual(stale.map(() => null));
    }
  );

  it('buildCaseReview_blackTicketLoggedOnALineThatDoesNotJoinItsTwoStops_returnsNull', () => {
    const game = CHASES.theDemo;
    const { boards } = study(game);
    const entry = game.moves.findIndex(
      (move, at) => at > 0 && !!move.secret && !GAME_GRAPH.get(boards[at].hideout)?.taxi?.includes(move.position)
    );
    const forged = relabelled(game.moves, entry, 'taxi');
    expect(entry).toBeGreaterThan(0);
    expect(publicLog({ ...game, moves: forged })).toEqual(publicLog(game));
    expect(buildCaseReview(forged, game.players, game.rules)).toBeNull();
  });

  it('buildCaseReview_entriesThatNameNoPlayer_areLeftOut', () => {
    const game = CHASES.aQuickCorner;
    const stray: Move = { type: 'taxi', position: 1 };
    const noisy = game.moves.flatMap((move) => [stray, move, stray]);
    expect(buildCaseReview(noisy, game.players, game.rules)).toEqual(study(game).review);
  });

  it.each(EVERY)('buildCaseReview_%sGivenFrozenInputs_readsThemWithoutChangingThem', (_name, game) => {
    const moves = frozen(game.moves.map((move) => ({ ...move })));
    const players = frozen(game.players.map((player) => ({ ...player })));
    const rules = frozen(structuredClone(game.rules));
    expect(buildCaseReview(moves, players, rules)).toEqual(study(game).review);
  });

  it.each(EVERY)('buildCaseReview_%sAskedTwice_answersTheSame', (_name, game) => {
    expect(buildCaseReview(game.moves, game.players, game.rules)).toEqual(study(game).review);
  });
});

describe('lineUp', () => {
  it.each(EVERY)('lineUp_%s_putsEveryPieceOnItsStartingStopWithNobodyTheMover', (_name, game) => {
    const [lineUp] = study(game).review.steps;
    const [hideout, ...squad] = game.starts;
    expect(lineUp).toMatchObject({
      round: 0,
      mover: null,
      from: null,
      to: null,
      transport: null,
      ticket: null,
      double: null,
      sighting: false,
      arrest: false,
      searched: false,
      blockedBy: [],
      missed: null,
      hideout,
    });
    expect(lineUp.detectives).toEqual(new Map(SQUAD.map((role, seat) => [role, squad[seat]])));
  });

  it.each(EVERY)('lineUp_%s_lightsEveryStartingStopNoDetectiveStandsOn', (_name, game) => {
    const [lineUp] = study(game).review.steps;
    const [, ...squad] = game.starts;
    expect(lineUp.lit).toEqual(new Set(VALID_STARTING_NODES.filter((stop) => !squad.includes(stop))));
  });

  it('lineUp_anyFirstRideOnThisBoard_leavesFromOnlyOneStartingStop', () => {
    const rides = VALID_STARTING_NODES.flatMap((start) =>
      EVERY_LINE.flatMap((line) => (GAME_GRAPH.get(start)?.[line] ?? []).map((stop) => `${line} to ${stop}`))
    );
    expect(new Set(rides).size).toBe(rides.length);
  });
});

describe('lamps', () => {
  it.each(EVERY)('lamps_%sAtEveryStep_areAllThatPublicKnowledgeAllowsAndNoFewer', (_name, game) => {
    const { review, lamps } = study(game);
    expect(review.steps.map(({ lit }) => lit)).toEqual(lamps);
  });

  it.each(EVERY)('lamps_%sAtEveryStep_holdHisStopAndNoDetectiveButHisCaptor', (_name, game) => {
    const { steps } = study(game).review;
    const lostHim = steps.flatMap(({ lit, hideout }, step) => (lit.has(hideout) ? [] : [step]));
    const stoodOn = steps.flatMap(({ lit, hideout, detectives }, step) =>
      [...detectives.values()].some((stop) => stop !== hideout && lit.has(stop)) ? [step] : []
    );
    expect(lostHim).toEqual([]);
    expect(stoodOn).toEqual([]);
  });

  it.each(EVERY.filter(([, { rules, rounds }]) => rounds >= rules.reveals[0]))(
    'lamps_%sWhenHeSurfaces_areHisStopAlone',
    (_name, game) => {
      const sightings = study(game).review.steps.filter(({ sighting }) => sighting);
      expect(sightings.length).toBeGreaterThan(0);
      expect(sightings.map(({ lit }) => [...lit])).toEqual(sightings.map(({ hideout }) => [hideout]));
    }
  );

  it.each(EVERY)('lamps_%sHadHeHiddenOnAnotherLitStop_areTheSame', (_name, game) => {
    const told = study(game);
    const lamps = told.review.steps.map(({ lit }) => lit);
    for (const twin of hiddenElsewhere(told)) {
      expect(publicLog({ ...game, moves: twin })).toEqual(publicLog(game));
      expect(buildCaseReview(twin, game.players, game.rules)?.steps.map(({ lit }) => lit)).toEqual(lamps);
    }
  });

  it('lamps_anotherLitStopHeCouldHaveHiddenOn_isThereInEveryLongGameAndInMostGames', () => {
    const hideable = EVERY.filter(([, game]) => hiddenElsewhere(study(game)).length > 0).map(([name]) => name);
    expect(hideable).toEqual(expect.arrayContaining(Object.keys(CHASES)));
    expect(hideable.length).toBeGreaterThan(EVERY.length / 2);
  });

  it.each(EVERY)('lamps_%sWhateverHisBlackTicketsReallyRode_areTheSame', (_name, game) => {
    const told = study(game);
    const lamps = told.review.steps.map(({ lit }) => lit);
    for (const twin of ridingAnotherLine(told)) {
      expect(publicLog({ ...game, moves: twin })).toEqual(publicLog(game));
      expect(buildCaseReview(twin, game.players, game.rules)?.steps.map(({ lit }) => lit)).toEqual(lamps);
    }
  });

  it('lamps_anotherLineABlackTicketCouldHaveRidden_isThereInSeveralGames', () => {
    const disguisable = EVERY.filter(([, game]) => ridingAnotherLine(study(game)).length > 0);
    expect(disguisable.length).toBeGreaterThanOrEqual(3);
  });
});

describe('steps', () => {
  it.each(EVERY)('steps_%s_followTheLogOneMoveAtATime', (_name, game) => {
    const { review, boards } = study(game);
    const told = review.steps.slice(1).map(({ round, mover, from, to, transport, ticket, hideout, detectives }) => ({
      round,
      mover,
      from,
      to,
      transport,
      ticket,
      hideout,
      detectives,
    }));
    const played = game.moves.map((move, entry) => ({
      round: boards[entry + 1].round,
      mover: move.role,
      from: move.role === 'culprit' ? boards[entry].hideout : move.role && boards[entry].squad.get(move.role),
      to: move.position,
      transport: move.type,
      ticket: black(move) ? 'secret' : move.type,
      hideout: boards[entry + 1].hideout,
      detectives: boards[entry + 1].squad,
    }));
    expect(told).toEqual(played);
  });

  it.each(EVERY)('steps_%s_markHisSightingsBothHalvesOfADoubleAndTheArrest', (_name, game) => {
    const { review, boards } = study(game);
    const told = review.steps.slice(1).map(({ sighting, double, arrest }) => ({ sighting, double, arrest }));
    const played = game.moves.map(({ double }, entry) => ({
      sighting: surfacing(game, boards, entry + 1),
      double: double ? 'first' : secondHalf(game, entry + 1) ? 'second' : null,
      arrest: game.ending === 'caught' && entry === game.moves.length - 1,
    }));
    expect(told).toEqual(played);
  });

  it.each(EVERY)('steps_%s_countTheRidesFromEveryDetectiveToHimWithoutTheFerry', (_name, game) => {
    const { review, boards } = study(game);
    const chases = boards.map(chaseOn);
    const told = review.steps.map(({ away, gap }) => ({ away, gap }));
    const notNearest = review.steps.flatMap(({ hunter }, step) =>
      hunter && chases[step].level.includes(hunter) ? [] : [step]
    );
    expect(told).toEqual(chases.map(({ away, gap }) => ({ away, gap })));
    expect(notNearest).toEqual([]);
  });

  it.each(EVERY)('steps_%sWithDetectivesLevelOnRides_nameThePhysicallyNearest', (_name, game) => {
    const { review, boards } = study(game);
    const passedOver = boards.flatMap((board, step) => {
      const crow = (role: RoleType | null) => {
        const stop = role && board.squad.get(role);
        return stop ? asTheCrowFlies(stop, board.hideout) : Number.POSITIVE_INFINITY;
      };
      const nearest = Math.min(...chaseOn(board).level.map(crow));
      return crow(review.steps[step].hunter) - nearest < 1e-12 ? [] : [step];
    });
    expect(passedOver).toEqual([]);
  });

  it('steps_twoDetectivesLevelOnRidesByRoad_nameTheOneFewerMilesAway', () => {
    const { review, boards } = study(CHASES.aLateArrest);
    const { hideout, squad } = boards[1];
    expect([hideout, squad.get('detective3'), squad.get('detective5')]).toEqual([118, 29, 132]);
    expect(chaseOn(boards[1])).toMatchObject({ gap: 4, level: ['detective3', 'detective5'] });
    expect(asTheCrowFlies(29, 118)).toBeLessThan(asTheCrowFlies(132, 118));
    expect(review.steps[1].hunter).toBe('detective3');
  });

  it('steps_mrXOnAPierWithADetectiveOneFerryRideAway_nameTheNearestOfThoseLevelByRoad', () => {
    const { review, boards } = study(CHASES.aLateArrest);
    const step = 33;
    const { hideout, squad } = boards[step];
    const miles = (role: RoleType) => asTheCrowFlies(squad.get(role) ?? OUT_OF_SIGHT, hideout);
    expect(GAME_GRAPH.get(hideout)?.river).toContain(squad.get('detective1'));
    expect(chaseOn(boards[step])).toMatchObject({ gap: 3, level: ['detective1', 'detective2', 'detective4'] });
    expect(miles('detective2')).toBeLessThan(Math.min(miles('detective1'), miles('detective4')));
    expect(review.steps[step].hunter).toBe('detective2');
  });

  it.each(EVERY)('steps_%s_flagEveryLitStopADetectiveSteppedOntoAndFoundEmpty', (_name, game) => {
    const told = study(game);
    expect(told.review.steps.slice(1).map(({ searched }) => searched)).toEqual(
      game.moves.map((_, entry) => searchedOn(told, entry + 1))
    );
  });

  it.each(EVERY)('steps_%s_nameTheDetectivesStandingWhereHisTicketCouldHaveTakenHim', (_name, game) => {
    const told = study(game);
    expect(told.review.steps.slice(1).map(({ blockedBy }) => [...blockedBy].sort())).toEqual(
      game.moves.map((_, entry) => standingInHisWay(told, entry + 1).sort())
    );
  });

  it.each(EVERY)('steps_%s_flagEveryArrestThatWasInHandAndPassedUp', (_name, game) => {
    const told = study(game);
    const misses = game.moves.map((_, entry) => arrestPassedUp(told, entry + 1));
    const flagged = told.review.steps.slice(1).map(({ missed }) => missed);
    const wrongTicket = flagged.flatMap((missed, entry) =>
      missed && !misses[entry]?.by.includes(missed.by) ? [entry + 1] : []
    );
    expect(flagged.map((missed) => missed && { lit: missed.lit, inReach: missed.inReach })).toEqual(
      misses.map((miss) => miss && { lit: miss.lit, inReach: miss.inReach })
    );
    expect(wrongTicket).toEqual([]);
  });

  it('steps_detectiveWithNoTicketForALine_countNoLampOnThatLineAsInReach', () => {
    const told = study(SHORT.aSquadStrandedInRoundTwo);
    const step = 5;
    const { role } = told.game.moves[step - 1];
    const before = told.boards[step - 1];
    const stood = role && before.squad.get(role);
    const oneRideAway = [...told.lamps[step - 1]].filter((lamp) => stood && ridesFrom(stood).get(lamp) === 1);
    expect(role && before.purses.get(role)).toEqual({ taxi: 1, bus: 0, underground: 0, river: 0 });
    expect(told.review.steps[step].missed).toEqual({ lit: 11, inReach: 2, by: 'taxi' });
    expect(oneRideAway.length).toBeGreaterThan(2);
  });

  it.each([
    ['aQuickCorner', CHASES.aQuickCorner],
    ['aLateArrest', CHASES.aLateArrest],
  ] as const)('steps_%sInTheRoundTheSquadWon_callNoArrestLeftForAColleagueAMiss', (_name, game) => {
    const told = study(game);
    const leftForAColleague = told.boards.flatMap(({ round }, step) =>
      round === game.rounds && arrestInHand(told, step) ? [step] : []
    );
    expect(leftForAColleague.length).toBeGreaterThan(0);
    expect(leftForAColleague.map((step) => told.review.steps[step].missed)).toEqual(leftForAColleague.map(() => null));
  });
});

describe('rounds', () => {
  it.each(EVERY)('rounds_%s_areOneForEachMoveOfHisFromThatMoveToTheLastReply', (_name, game) => {
    const told = study(game);
    const rounds = told.boards.map(({ round }) => round);
    expect(told.review.rounds.map(({ round, first, last }) => ({ round, first, last }))).toEqual(
      Array.from({ length: game.rounds }, (_, played) => ({
        round: played + 1,
        first: rounds.indexOf(played + 1),
        last: lastStepOf(told, played + 1),
      }))
    );
  });

  it.each(EVERY)('rounds_%s_takeTheirTicketFromHisMoveAndTheirCountsFromTheLastReply', (_name, game) => {
    const { rounds, steps } = study(game).review;
    const told = rounds.map(({ ticket, transport, double, sighting, lit, gap, hunter }) => ({
      ticket,
      transport,
      double,
      sighting,
      lit,
      gap,
      hunter,
    }));
    const read = rounds.map(({ first, last }) => {
      const { ticket, transport, double, sighting } = steps[first];
      const { lit, gap, hunter } = steps[last];
      return { ticket, transport, double, sighting, lit: lit.size, gap, hunter };
    });
    expect(told).toEqual(read);
  });

  it.each(EVERY)('rounds_%s_showHimOnTheRoundsTheRulesSayAndNoOthers', (_name, game) => {
    const sightings = study(game)
      .review.rounds.filter(({ sighting }) => sighting)
      .map(({ round }) => round);
    expect(sightings).toEqual(game.rules.reveals.filter((round) => round <= game.rounds));
  });

  it.each(EVERY)('rounds_%sWithADoubleMove_areTwoRoundsWithNoReplyBetween', (_name, game) => {
    const { rounds } = study(game).review;
    const doubles = game.moves
      .filter(({ role }) => role === 'culprit')
      .flatMap(({ double }, played) => (double ? [played + 1] : []));
    const halves = rounds.flatMap(({ round, double }) => (double ? [[round, double]] : []));
    const replies = rounds.filter(({ double }) => double === 'first').map(({ first, last }) => last - first);
    expect(halves).toEqual(
      doubles.flatMap((round) => [
        [round, 'first'],
        [round + 1, 'second'],
      ])
    );
    expect(replies).toEqual(doubles.map(() => 0));
  });

  it('rounds_theDemo_holdItsTwoDoubleMoves', () => {
    const doubled = study(CHASES.theDemo)
      .review.rounds.filter(({ double }) => double)
      .map(({ round, double }) => [round, double]);
    expect(doubled).toEqual([
      [7, 'first'],
      [8, 'second'],
      [19, 'first'],
      [20, 'second'],
    ]);
  });
});

describe('turningPoints', () => {
  it.each(EVERY.filter(([, { rounds }]) => rounds > 2))(
    'turningPoints_%s_areThreeToFiveInTheOrderTheyHappenedWithTheEndingLast',
    (_name, game) => {
      const { review } = study(game);
      const steps = review.turningPoints.map(({ step }) => step);
      expect(steps.length).toBeGreaterThanOrEqual(3);
      expect(steps.length).toBeLessThanOrEqual(5);
      expect(steps).toEqual([...steps].sort((a, b) => a - b));
      expect(review.turningPoints[steps.length - 1]).toMatchObject({
        kind: 'ending',
        step: review.steps.length - 1,
        round: game.rounds,
        who: game.captor ?? 'culprit',
      });
    }
  );

  it.each(EVERY)('turningPoints_%s_tellNoKindTwiceAndNoRoundTwiceBeforeTheEnding', (_name, game) => {
    const points = study(game).review.turningPoints;
    const kinds = points.map(({ kind }) => kind);
    const rounds = points.slice(0, -1).map(({ round }) => round);
    expect(new Set(kinds).size).toBe(kinds.length);
    expect(new Set(rounds).size).toBe(rounds.length);
    expect(new Set(points.map(({ step }) => step)).size).toBe(points.length);
  });

  it.each(EVERY)('turningPoints_%s_eachSitOnAMoveOfTheRoundTheyName', (_name, game) => {
    const { review, boards } = study(game);
    const points = review.turningPoints;
    expect(points.map(({ round }) => round)).toEqual(points.map(({ step }) => boards[step].round));
    expect(points.filter(({ step, score }) => step < 1 || !(score > 0 && score <= 1))).toEqual([]);
  });

  it.each([
    [
      'theDemo',
      CHASES.theDemo,
      [
        ['out-of-reach', 9, 46, 'detective2'],
        ['blown-open', 12, 62, 'culprit'],
        ['missed-arrest', 20, 106, 'detective1'],
        ['tightest-net', 21, 116, null],
        ['ending', 24, 129, 'culprit'],
      ],
    ],
    [
      'heuristicVCraftyFull4',
      REVIEWED.heuristicVCraftyFull4,
      [
        ['widest-search', 2, 7, null],
        ['closest-call', 3, 18, 'detective2'],
        ['ending', 4, 22, 'detective3'],
      ],
    ],
    [
      'heuristicVRandomQuick17',
      REVIEWED.heuristicVRandomQuick17,
      [
        ['closest-call', 1, 1, 'detective4'],
        ['ending', 2, 6, 'detective4'],
      ],
    ],
    [
      'anArrestAfterADouble',
      SHORT.anArrestAfterADouble,
      [
        ['tightest-net', 3, 18, null],
        ['closest-call', 4, 24, 'detective2'],
        ['ending', 6, 29, 'detective3'],
      ],
    ],
    [
      'aDoubleThatBlewItOpen',
      SHORT.aDoubleThatBlewItOpen,
      [
        ['tightest-net', 3, 18, null],
        ['closest-call', 5, 25, 'detective4'],
        ['blown-open', 6, 26, 'culprit'],
        ['ending', 7, 35, 'detective3'],
      ],
    ],
    [
      'aCornerInRoundSix',
      SHORT.aCornerInRoundSix,
      [
        ['widest-search', 3, 13, null],
        ['closest-call', 5, 25, 'detective1'],
        ['ending', 6, 31, 'detective3'],
      ],
    ],
    [
      'aSquadStrandedInRoundTwo',
      SHORT.aSquadStrandedInRoundTwo,
      [
        ['missed-arrest', 1, 2, 'detective1'],
        ['ending', 2, 6, 'culprit'],
      ],
    ],
    ['aSquadStrandedInRoundOne', SHORT.aSquadStrandedInRoundOne, [['ending', 1, 2, 'culprit']]],
    [
      'anArrestInRoundFour',
      SHORT.anArrestInRoundFour,
      [
        ['widest-search', 2, 7, null],
        ['closest-call', 3, 18, 'detective2'],
        ['ending', 4, 20, 'detective1'],
      ],
    ],
    [
      'anArrestInRoundThree',
      SHORT.anArrestInRoundThree,
      [
        ['widest-search', 1, 1, null],
        ['closest-call', 2, 12, 'detective1'],
        ['ending', 3, 14, 'detective1'],
      ],
    ],
    ['anArrestInRoundOne', SHORT.anArrestInRoundOne, [['ending', 1, 2, 'detective1']]],
    [
      'anArrestOnHisLastTicket',
      SHORT.anArrestOnHisLastTicket,
      [
        ['missed-arrest', 1, 2, 'detective1'],
        ['closest-call', 2, 4, 'detective1'],
        ['ending', 3, 6, 'detective1'],
      ],
    ],
  ] as const)('turningPoints_%s_areTheMomentsThatGameTurnedOn', (_name, game, moments) => {
    const points = study(game).review.turningPoints;
    expect(points.map(({ kind, round, step, who }) => [kind, round, step, who])).toEqual(moments);
  });

  it('turningPoints_gameThatEndedOnItsFewestLamps_tellTheTightestNetOfAnEarlierRound', () => {
    const told = study(SHORT.anArrestAfterADouble);
    const litAtTheEndOf = (round: number) => told.lamps[lastStepOf(told, round)].size;
    const [net] = told.review.turningPoints.filter(({ kind }) => kind === 'tightest-net');
    expect(litAtTheEndOf(told.game.rounds)).toBeLessThan(litAtTheEndOf(net.round));
    expect(net.round).toBeLessThan(told.game.rounds);
  });

  it('turningPoints_doubleMoveThatBlewTheSearchOpen_countItsLampsFromBeforeItsFirstHalf', () => {
    const { review, lamps } = study(SHORT.aDoubleThatBlewItOpen);
    const secondHalfStep = 26;
    const [before, between, after] = lamps.slice(secondHalfStep - 2, secondHalfStep + 1).map(({ size }) => size);
    const blown = review.turningPoints.filter(({ kind }) => kind === 'blown-open');
    expect(review.steps[secondHalfStep].double).toBe('second');
    expect([before, between, after]).toEqual([1, 2, 6]);
    expect(after - between).toBeLessThan(LEAST_WIDENING.quick);
    expect(blown).toMatchObject([{ round: 6, step: secondHalfStep, who: 'culprit', from: before, to: after }]);
  });

  it('turningPoints_detectiveWhoPassedUpTwoArrests_tellTheNarrowerOneAndNeverThatATicketWasMissing', () => {
    const told = study(SHORT.aSquadStrandedInRoundTwo);
    const passedUp = told.game.moves.flatMap((_, entry) => (arrestPassedUp(told, entry + 1) ? [entry + 1] : []));
    const [first, second] = passedUp.map((step) => told.lamps[step - 1].size);
    const points = told.review.turningPoints;
    expect(passedUp).toEqual([2, 5]);
    expect(first).toBeLessThan(second);
    expect(points.filter(({ kind }) => kind === 'missed-arrest').map(({ step }) => step)).toEqual([2]);
    expect(points.filter(({ kind }) => kind === 'out-of-reach')).toEqual([]);
  });

  it('turningPoints_missedArrest_wasInHandOnThatTicketAndTheDetectiveRodeElsewhere', () => {
    const points = pointsOf('missed-arrest');
    expect(points.length).toBeGreaterThan(0);
    for (const { told, point } of points) {
      const { role, position } = told.game.moves[point.step - 1];
      const before = told.boards[point.step - 1];
      expect(point.who).toBe(role);
      expect(ticketsTo(told, point.step, before.hideout)).toContain(point.by);
      expect(position).not.toBe(before.hideout);
      expect(squadWonIn(told.game, point.round)).toBe(false);
      expect({ lit: point.lit, inReach: point.inReach }).toEqual({
        lit: told.lamps[point.step - 1].size,
        inReach: arrestInHand(told, point.step)?.inReach,
      });
    }
  });

  it('turningPoints_outOfReach_wasOneRideAwayWithNoTicketForAnyLineThatGoesThere', () => {
    const points = pointsOf('out-of-reach');
    expect(points.length).toBeGreaterThan(0);
    for (const { told, point } of points) {
      const { role } = told.game.moves[point.step - 1];
      const before = told.boards[point.step - 1];
      const stood = role && before.squad.get(role);
      const purse = role && before.purses.get(role);
      const lines = LINES.filter((line) => stood && GAME_GRAPH.get(stood)?.[line]?.includes(before.hideout));
      expect(point.who).toBe(role);
      expect(lines.length).toBeGreaterThan(0);
      expect(point.needed).toEqual(lines);
      expect(lines.map((line) => purse?.[line])).toEqual(lines.map(() => 0));
      expect(point.lit).toBe(told.lamps[point.step - 1].size);
      expect(squadWonIn(told.game, point.round)).toBe(false);
    }
  });

  it('turningPoints_blownOpen_countTheLampsBeforeHisTurnAndRightAfterIt', () => {
    const points = pointsOf('blown-open');
    expect(points.length).toBeGreaterThan(0);
    for (const { told, point } of points) {
      const { game, lamps } = told;
      const { role, double } = game.moves[point.step - 1];
      const before = secondHalf(game, point.step) ? point.step - 2 : point.step - 1;
      expect([role, !!double, point.who]).toEqual(['culprit', false, 'culprit']);
      expect(point.round).toBeGreaterThan(game.rules.reveals[0]);
      expect(game.rules.reveals).not.toContain(point.round);
      expect([point.from, point.to]).toEqual([lamps[before].size, lamps[point.step].size]);
      expect(point.to - point.from).toBeGreaterThanOrEqual(LEAST_WIDENING[game.rules.length]);
    }
  });

  it('turningPoints_tightestNet_isTheFewestLampsARoundOutOfSightEndedOn', () => {
    const points = pointsOf('tightest-net');
    expect(points.length).toBeGreaterThan(0);
    for (const { told, point } of points) {
      const { game, lamps } = told;
      const [seenBy] = game.rules.reveals;
      const outOfSight = game.moves
        .filter(({ role }) => role === 'culprit')
        .flatMap(({ double }, played) => {
          const round = played + 1;
          const hidden = round > seenBy && round < game.rounds && !game.rules.reveals.includes(round) && !double;
          return hidden ? [{ round, last: lastStepOf(told, round) }] : [];
        });
      expect(point.who).toBeNull();
      expect(outOfSight).toContainEqual({ round: point.round, last: point.step });
      expect(lamps[point.step].size).toBe(Math.min(...outOfSight.map(({ last }) => lamps[last].size)));
    }
  });

  it('turningPoints_closestCall_isTheNearestARoundEndedShortOfTheSquadWinning', () => {
    const points = pointsOf('closest-call');
    const endings = new Set(points.map(({ told }) => told.game.ending));
    expect(endings).toEqual(new Set(['caught', 'cornered', 'escaped', 'stranded']));
    for (const { told, point } of points) {
      const { game, boards } = told;
      const ends = Array.from({ length: game.rounds }, (_, played) => played + 1)
        .filter((round) => !squadWonIn(game, round))
        .map((round) => chaseOn(boards[lastStepOf(told, round)]).gap);
      const { gap, level } = chaseOn(boards[point.step]);
      expect(point.step).toBe(lastStepOf(told, point.round));
      expect(squadWonIn(game, point.round)).toBe(false);
      expect(gap).toBe(Math.min(...ends));
      expect(level).toContain(point.who);
    }
  });

  it('turningPoints_gameThatEndsWithHimCorneredNearerThanAnyRoundBefore_tellNoClosestCall', () => {
    const { moves, players, rules } = recorded(CORNERED_OUT_OF_TICKETS, {
      ending: 'cornered',
      captor: 'detective1',
      wall: [],
      rounds: 2,
    });
    const spent = { taxiTickets: 0, busTickets: 0, undergroundTickets: 0, secretTickets: 0, doubleTickets: 0 };
    const review = buildCaseReview(
      moves,
      players.map((player) => ({ ...player, ...spent })),
      rules
    );
    expect(review).toMatchObject({ ending: 'cornered', captor: 'detective1' });
    expect(review?.rounds.map(({ gap }) => gap)).toEqual([3, 1]);
    expect(review?.turningPoints.map(({ kind }) => kind)).toEqual(['widest-search', 'ending']);
  });

  it('turningPoints_closestCall_isTheRoundTheFilmCallsTheCloseCall', () => {
    const points = pointsOf('closest-call');
    const told = points.map(({ point }) => point.round);
    const filmed = points.map(({ told: { game } }) => {
      const story = buildChaseStory(game.moves, game.players, game.captor ?? 'culprit', game.rules);
      return story?.closeCall === null || story?.closeCall === undefined ? null : story.closeCall + 1;
    });
    expect(told).toEqual(filmed);
  });

  it('turningPoints_closestCallAmongRoundsThatEndedAsNearByRoad_isTheFewestMilesAwayAndThenTheLatest', () => {
    const points = pointsOf('closest-call');
    const ranked = points.map(({ told }) =>
      Array.from({ length: told.game.rounds }, (_, played) => played + 1)
        .filter((round) => !squadWonIn(told.game, round))
        .map((round) => {
          const board = told.boards[lastStepOf(told, round)];
          const { gap, level } = chaseOn(board);
          const miles = level.map((role) => milesBetween(board.hideout, board.squad.get(role) ?? OUT_OF_SIGHT));
          return { round, gap, miles: Math.min(...miles) };
        })
        .sort((a, b) => a.gap - b.gap || a.miles - b.miles || b.round - a.round)
    );
    const level = ranked.filter(([nearest, next]) => nearest.gap === next?.gap);
    expect(level.filter(([nearest, next]) => nearest.miles < next.miles).length).toBeGreaterThan(0);
    expect(level.filter(([nearest, next]) => nearest.miles === next.miles).length).toBeGreaterThan(0);
    expect(points.map(({ point }) => point.round)).toEqual(ranked.map(([nearest]) => nearest.round));
  });

  it('turningPoints_widestSearch_isHisWidestRoundOutOfSightThatNoOtherPointTells', () => {
    const points = pointsOf('widest-search');
    const afterHisFirstSighting = points.map(({ told, point }) => point.round > told.game.rules.reveals[0]);
    expect(new Set(afterHisFirstSighting)).toEqual(new Set([true, false]));
    for (const { told, point } of points) {
      const elsewhere = told.review.turningPoints.filter((other) => other !== point).map(({ round }) => round);
      const [widest] = searchesInOrder(told).filter(({ round }) => !elsewhere.includes(round));
      expect({ step: point.step, round: point.round, who: point.who, score: point.score }).toEqual({
        step: widest.step,
        round: widest.round,
        who: null,
        score: widest.settled ? 0.3 : 0.1,
      });
    }
  });

  it('turningPoints_widestSearchInTheRoundTheClosestCallTells_tellHisNextWidestRoundInstead', () => {
    const told = study(SHORT.anArrestInRoundThree);
    const [widest, next] = searchesInOrder(told);
    expect([widest.round, next.round]).toEqual([2, 1]);
    expect(widest.lit).toBeGreaterThan(next.lit);
    expect(told.review.turningPoints.map(({ kind, round, step }) => [kind, round, step])).toEqual([
      ['widest-search', 1, next.step],
      ['closest-call', 2, lastStepOf(told, 2)],
      ['ending', 3, told.boards.length - 1],
    ]);
  });

  it('turningPoints_gameToldInFewerThanThreePoints_hasNoRoundOutOfSightLeftToTell', () => {
    const brief = EVERY.map(([, game]) => study(game)).filter(({ review }) => review.turningPoints.length < 3);
    expect(brief.filter((told) => searchesInOrder(told).length > 0).length).toBeGreaterThan(1);
    for (const told of brief) {
      const tellsOf = told.review.turningPoints.map(({ round }) => round);
      expect(searchesInOrder(told).filter(({ round }) => !tellsOf.includes(round))).toEqual([]);
    }
  });

  it('turningPoints_blownOpen_isHisWidestTurnOfTheRoundsNoOtherPointTells', () => {
    const points = pointsOf('blown-open');
    const widenings = points.map(({ point }) => point.to - point.from);
    const widestOfAll = points.map(({ told }) => Math.max(...wideningsLeftBy(told, [])));
    const widestLeft = points.map(({ told, point }) =>
      Math.max(
        ...wideningsLeftBy(
          told,
          told.review.turningPoints.filter((other) => other !== point)
        )
      )
    );
    expect(points.filter(({ told }) => wideningsLeftBy(told, []).length > 1).length).toBeGreaterThan(3);
    expect(widenings.filter((widening, game) => widening < widestOfAll[game]).length).toBeGreaterThan(0);
    expect(widenings).toEqual(widestLeft);
  });

  it('turningPoints_gameWithRoomLeftThatTellsNoBlownOpen_hadNoTurnOfHisBlowTheSearchOpen', () => {
    const quiet = EVERY.map(([, game]) => study(game)).filter(
      ({ review }) => review.turningPoints.length < 5 && !review.turningPoints.some(({ kind }) => kind === 'blown-open')
    );
    expect(quiet.length).toBeGreaterThan(0);
    for (const told of quiet) expect(wideningsLeftBy(told, told.review.turningPoints)).toEqual([]);
  });

  it('turningPoints_arrestOnTheLastTicketTheCaptorHeld_tellTheArrestHePassedUpTheRoundBefore', () => {
    const game = AN_ARREST_IN_ROUND_TWO;
    const nothing = { taxi: 0, bus: 0, underground: 0, river: 0 };
    expect(SQUAD.map((role) => game.dealt(role))).toEqual([
      { ...nothing, taxi: 1, bus: 1 },
      nothing,
      nothing,
      nothing,
      nothing,
    ]);
    expect(study(game).review.turningPoints).toMatchObject([
      { kind: 'missed-arrest', round: 1, step: 2, who: 'detective1', by: 'bus' },
      { kind: 'ending', round: 2, step: 4, who: 'detective1' },
    ]);
  });

  it.each(EVERY)('turningPoints_%sInTheRoundTheSquadWon_tellNoNearMiss', (_name, game) => {
    const nearMisses = study(game).review.turningPoints.filter(
      ({ kind, round }) =>
        squadWonIn(game, round) && (kind === 'missed-arrest' || kind === 'out-of-reach' || kind === 'closest-call')
    );
    expect(nearMisses).toEqual([]);
  });
});

describe('detectiveCredits', () => {
  it.each(EVERY)('detectiveCredits_%s_areOneForEachDetectiveInSeatOrder', (_name, game) => {
    expect(study(game).review.detectives.map(({ role }) => role)).toEqual(SQUAD);
  });

  it.each(EVERY)('detectiveCredits_%s_countTheRoundsEachEndedNearestToHim', (_name, game) => {
    const told = study(game);
    const { detectives, rounds } = told.review;
    const ends = game.moves
      .filter(({ role }) => role === 'culprit')
      .flatMap(({ double }, played) => (double ? [] : [chaseOn(told.boards[lastStepOf(told, played + 1)]).level]));
    for (const { role, nearest } of detectives) {
      expect(nearest).toBe(rounds.filter(({ hunter, double }) => hunter === role && double !== 'first').length);
      expect(nearest).toBeGreaterThanOrEqual(ends.filter((level) => level.join() === role).length);
      expect(nearest).toBeLessThanOrEqual(ends.filter((level) => level.includes(role)).length);
    }
    expect(detectives.reduce((sum, { nearest }) => sum + nearest, 0)).toBe(ends.length);
  });

  it.each(EVERY)('detectiveCredits_%s_giveTheNearestEachStoodAfterTheLineUpShortOfTheArrest', (_name, game) => {
    const { review, boards } = study(game);
    const nearest = SQUAD.map((role) => {
      const stood = boards.flatMap((board, step) => {
        const gap = chaseOn(board).away.get(role);
        return step === 0 || arrested(board) || gap === undefined ? [] : [{ gap, round: board.round, step }];
      });
      const fewest = Math.min(...stood.map(({ gap }) => gap));
      return stood.find(({ gap }) => gap === fewest) ?? null;
    });
    expect(review.detectives.map(({ closest }) => closest)).toEqual(nearest);
  });

  it('detectiveCredits_detectiveNearestBeforeTheirOwnFirstMove_giveThatGapAndNotTheWiderOneTheyRodeTo', () => {
    const { review, boards } = study(SHORT.aSquadStrandedInRoundOne);
    expect(boards.map((board) => chaseOn(board).away.get('detective1'))).toEqual([2, 1, 2]);
    expect(review.detectives[0]).toMatchObject({ role: 'detective1', closest: { gap: 1, round: 1, step: 1 } });
  });

  it('detectiveCredits_captorWhoseOnlyMoveWasTheArrest_giveHowNearTheyStoodBeforeIt', () => {
    const { review, boards } = study(REVIEWED.heuristicVRandomQuick17);
    expect(boards.map((board) => chaseOn(board).away.get('detective4'))).toEqual([3, 2, 1, 1, 1, 1, 0]);
    expect(review.detectives[3]).toMatchObject({ role: 'detective4', closest: { gap: 1, round: 2, step: 2 } });
  });

  it.each(EVERY)('detectiveCredits_%s_countWhatEachRuledOutOnceHeHadBeenSeen', (_name, game) => {
    const told = study(game);
    const [seenBy] = game.rules.reveals;
    const since = told.boards.flatMap(({ round }, step) => (step > 0 && round >= seenBy ? [step] : []));
    const tally = told.review.detectives.map(({ searched, blocked }) => ({ searched, blocked }));
    expect(tally).toEqual(
      SQUAD.map((role) => ({
        searched: since.filter((step) => game.moves[step - 1].role === role && searchedOn(told, step)).length,
        blocked: since.filter((step) => standingInHisWay(told, step).includes(role)).length,
      }))
    );
  });

  it.each(EVERY)('detectiveCredits_%s_giveTheArrestOrTheWallToThoseWhoMadeIt', (_name, game) => {
    const honours = study(game).review.detectives.flatMap(({ role, best, top }) =>
      best === 'arrest' || best === 'wall' ? [{ role, best, top }] : []
    );
    const due = SQUAD.flatMap((role) => {
      if (game.wall.includes(role)) return [{ role, best: 'wall', top: role === game.wall[0] }];
      return game.ending === 'caught' && role === game.captor ? [{ role, best: 'arrest', top: true }] : [];
    });
    expect(honours).toEqual(due);
  });

  it.each(EVERY)('detectiveCredits_%sMarkedTop_wereOutdoneByNobodyOnTheSquad', (_name, game) => {
    const { detectives } = study(game).review;
    const ruledOut = ({ searched, blocked }: { searched: number; blocked: number }) => searched + blocked;
    const outdone = detectives.filter((credit) => {
      const others = detectives.filter((other) => other !== credit);
      if (!credit.top) return false;
      if (credit.best === 'ruled-out') return others.some((other) => ruledOut(other) > ruledOut(credit));
      if (credit.best === 'nearest') return others.some((other) => other.nearest > credit.nearest);
      if (credit.best !== 'closest') return false;
      return others.some((other) => other.closest && other.closest.gap <= (credit.closest?.gap ?? 0));
    });
    expect(outdone).toEqual([]);
  });

  it.each(EVERY)('detectiveCredits_%s_praiseNothingThatDidNotHappen', (_name, game) => {
    const hollow = study(game).review.detectives.filter(
      ({ best, top, searched, blocked, nearest, closest }) =>
        (best === 'ruled-out' && top && searched + blocked === 0) ||
        (best === 'nearest' && nearest === 0) ||
        (best === 'closest' && !closest)
    );
    expect(hollow).toEqual([]);
  });
});

describe('culpritCredit', () => {
  it.each(EVERY)('culpritCredit_%s_countsTheRoundsOutOfSightThatEndedOnOneLampAndWentOn', (_name, game) => {
    const told = study(game);
    const { boards, lamps } = told;
    const [seenBy] = game.rules.reveals;
    const ends = game.moves
      .filter(({ role }) => role === 'culprit')
      .flatMap(({ double }, played) => {
        const round = played + 1;
        const last = lastStepOf(told, round);
        const hidden = round > seenBy && !game.rules.reveals.includes(round) && !double && !arrested(boards[last]);
        return hidden ? [{ lit: lamps[last].size, slipped: last < boards.length - 1 }] : [];
      });
    expect(told.review.culprit.pinned).toBe(ends.filter(({ lit, slipped }) => lit === 1 && slipped).length);
  });

  it('culpritCredit_gameThatEndsWithHimPinned_countsOnlyThePinHeSlipped', () => {
    const told = study(SHORT.aCornerInRoundSix);
    const litAtTheEndOf = (round: number) => told.lamps[lastStepOf(told, round)].size;
    expect([litAtTheEndOf(5), litAtTheEndOf(6)]).toEqual([1, 1]);
    expect(told.review.culprit.pinned).toBe(1);
  });

  it.each(EVERY)('culpritCredit_%s_findsTheFirstRoundToEndOnTheMostLampsOnceHeHadBeenSeen', (_name, game) => {
    const told = study(game);
    const [seenBy] = game.rules.reveals;
    const ends = game.moves
      .filter(({ role }) => role === 'culprit')
      .flatMap((_move, played) => {
        const round = played + 1;
        const step = lastStepOf(told, round);
        const dark = round > seenBy && !game.rules.reveals.includes(round);
        return dark ? [{ lit: told.lamps[step].size, round, step }] : [];
      });
    const most = Math.max(...ends.map(({ lit }) => lit));
    expect(told.review.culprit.peak).toEqual(ends.find(({ lit }) => lit === most) ?? null);
  });

  it.each(EVERY)('culpritCredit_%s_quotesALampCountTheChartShowsForThatRound', (_name, game) => {
    const { review } = study(game);
    const { peak } = review.culprit;
    const charted = review.rounds.find(({ round }) => round === peak?.round);
    expect(peak?.lit).toBe(charted?.lit);
    expect(peak?.step).toBe(charted?.last);
  });
});
