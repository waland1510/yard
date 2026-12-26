import { GAME_GRAPH, type Move, type MoveType, type RoleType } from '@yard/shared-utils';
import { wording } from '../i18n/wording';
import type { ChaseLeg, ChaseStory } from './chase-story';
import { BAKER_STREET, BUCKINGHAM_PALACE, CHINATOWN, LANDMARK_NAMES, SOMERSET_HOUSE, WESTMINSTER } from './map-data';
import type { ThemeName } from './theme-registry';

const written = wording().orders.jobs;

export type OrderSide = 'fugitive' | 'detective' | 'either';

export interface Order {
  id: string;
  side: OrderSide;
  name: string;
  task: string;
  /** Mudge, on hearing it has been done. */
  praise: string;
  /** The world to play it in, when Classic London won't do. */
  world?: ThemeName;
  /** The game to play it in, when a quick one doesn't deal enough tickets. */
  length?: 'full';
}

export interface Ride {
  to: number;
  by: MoveType;
}

/** Everything about a finished game that an order may ask about. */
export interface Casework {
  story: ChaseStory;
  role: RoleType;
  theme: ThemeName;
  won: boolean;
  /** The player's own rides, hidden ones included. */
  rides: readonly Ride[];
  cards: CardTally;
}

export interface CardTally {
  played: number;
  found: number;
}

interface CheckedOrder extends Omit<Order, 'name' | 'task' | 'praise'> {
  id: OrderId;
  done: (game: Casework) => boolean;
}

type OrderId = keyof typeof written;

const CARDS_TO_LEAVE = 3;
const CARDS_TO_FIND = 2;
const FERRIES = 2;
const SEEN_AT_LANDMARKS = 2;
const FOOTPRINTS = 2;
const LAST_PHOTOGRAPH = 3;
const BUSES_RUNNING = 3;
const SECRETS_RUNNING = 3;
const TUBE_RIDES = 3;
const SIGHTS = 4;
const GROUND_TRANSPORT: readonly MoveType[] = ['taxi', 'bus', 'underground'];

const isLandmark = (stop: number) => LANDMARK_NAMES[stop] !== undefined;
const isStation = (stop: number) => (GAME_GRAPH.get(stop)?.underground?.length ?? 0) > 0;
export const visited = ({ rides }: Casework, stop: number) => rides.some(({ to }) => to === stop);
export const rode = ({ rides }: Casework, by: MoveType) => rides.filter((ride) => ride.by === by).length;
const runsOf = <T>(items: readonly T[], length: number) =>
  items.slice(length - 1).map((_, i) => items.slice(i, i + length));
const seen = ({ legs }: ChaseStory): ChaseLeg[] => legs.filter(({ revealed }) => revealed);

/** Stops he had already used by the time the player stood on them. */
function footprints({ story, role }: Casework): Set<number> {
  return new Set(
    story.legs.flatMap(({ after }, i) => {
      const stop = after.get(role);
      return stop !== undefined && story.legs.slice(0, i).some(({ to }) => to === stop) ? [stop] : [];
    })
  );
}

// The week number walks down these lists, so an order may be added at the end of one. Moving,
// removing or inserting one changes orders that people are already working on.
const FUGITIVE: readonly CheckedOrder[] = [
  {
    id: 'smile-please',
    side: 'fugitive',
    done: ({ won, story }) => won && seen(story).some(({ to }) => to === WESTMINSTER),
  },
  {
    id: 'nothing-to-declare',
    side: 'fugitive',
    done: ({ won, story }) => won && story.secretTickets === 0,
  },
  {
    id: 'now-you-see-me',
    side: 'fugitive',
    done: ({ won, story }) => won && seen(story).some(({ double }) => double),
  },
  {
    id: 'yours-sincerely',
    side: 'fugitive',
    done: ({ cards }) => cards.played >= CARDS_TO_LEAVE && cards.found >= CARDS_TO_FIND,
  },
  {
    id: 'one-at-a-time',
    side: 'fugitive',
    done: ({ won, story }) => won && story.legs.every(({ double }) => !double),
  },
  {
    id: 'scene-of-the-crime',
    side: 'fugitive',
    done: ({ won, story: { legs } }) =>
      won && legs.some(({ to }, i) => legs.slice(0, i).some((leg) => leg.revealed && leg.to === to)),
  },
  {
    id: 'sea-legs',
    side: 'fugitive',
    done: (game) => rode(game, 'river') >= FERRIES,
  },
  {
    id: 'who-goes-there',
    side: 'fugitive',
    length: 'full',
    done: ({ won, story }) =>
      won && runsOf(story.legs, SECRETS_RUNNING).some((run) => run.every(({ secret }) => secret)),
  },
  {
    id: 'the-full-set',
    side: 'fugitive',
    done: (game) => game.won && [...GROUND_TRANSPORT, 'river' as const].every((by) => rode(game, by) > 0),
  },
  {
    id: 'one-for-the-album',
    side: 'fugitive',
    done: ({ won, story }) =>
      won && new Set(seen(story).flatMap(({ to }) => (isLandmark(to) ? [to] : []))).size >= SEEN_AT_LANDMARKS,
  },
  {
    id: 'afternoon-tea',
    side: 'fugitive',
    done: (game) => game.won && visited(game, BUCKINGHAM_PALACE) && visited(game, BAKER_STREET),
  },
];

const DETECTIVE: readonly CheckedOrder[] = [
  {
    id: 'no-buses-tonight',
    side: 'detective',
    done: ({ won, story }) => won && (GAME_GRAPH.get(story.finalNode)?.bus?.length ?? 0) > 0,
  },
  {
    id: 'the-stakeout',
    side: 'detective',
    done: ({ won, role, story }) =>
      won && seen(story).length > 0 && seen(story).every(({ before }) => isStation(before.get(role) ?? 0)),
  },
  {
    id: 'report-to-the-yard',
    side: 'detective',
    done: (game) => game.won && visited(game, WESTMINSTER),
  },
  {
    id: 'in-his-footsteps',
    side: 'detective',
    done: (game) => game.won && footprints(game).size >= FOOTPRINTS,
  },
  {
    id: 'no-third-photograph',
    side: 'detective',
    done: ({ won, story }) => won && seen(story).length < LAST_PHOTOGRAPH,
  },
  {
    id: 'fresh-ground',
    side: 'detective',
    done: ({ won, rides }) => won && new Set(rides.map(({ to }) => to)).size === rides.length,
  },
  {
    id: 'exact-change',
    side: 'detective',
    done: ({ won, rides }) => won && rides.at(-1)?.by === 'bus',
  },
  {
    id: 'going-underground',
    side: 'detective',
    done: (game) => game.won && rode(game, 'underground') >= TUBE_RIDES,
  },
  {
    id: 'nowhere-to-run',
    side: 'detective',
    done: ({ won, story }) => {
      const last = story.legs.at(-1);
      const near = GAME_GRAPH.get(story.finalNode);
      return (
        won &&
        [...(last?.after ?? [])].some(
          ([role, stop]) => role !== story.captor && GROUND_TRANSPORT.some((by) => near?.[by]?.includes(stop))
        )
      );
    },
  },
];

const EITHER: readonly CheckedOrder[] = [
  {
    id: 'skates-on',
    side: 'either',
    done: (game) => game.won && visited(game, SOMERSET_HOUSE),
  },
  {
    id: 'fresh-air',
    side: 'either',
    done: (game) => game.won && rode(game, 'underground') === 0,
  },
  {
    id: 'they-come-in-threes',
    side: 'either',
    done: ({ won, rides }) => won && runsOf(rides, BUSES_RUNNING).some((run) => run.every(({ by }) => by === 'bus')),
  },
  {
    id: 'out-of-this-world',
    side: 'either',
    world: 'barbie',
    done: ({ won, theme }) => won && theme !== 'classic',
  },
  {
    id: 'camera-shy',
    side: 'either',
    done: ({ won, rides }) => won && !rides.some(({ to }) => isLandmark(to)),
  },
  {
    id: 'a-bit-of-everything',
    side: 'either',
    done: ({ won, rides }) =>
      won &&
      runsOf(rides, GROUND_TRANSPORT.length).some((run) =>
        GROUND_TRANSPORT.every((kind) => run.some(({ by }) => by === kind))
      ),
  },
  {
    id: 'table-for-one',
    side: 'either',
    done: (game) => game.won && visited(game, CHINATOWN),
  },
  {
    id: 'missed-the-bus',
    side: 'either',
    done: (game) => game.won && rode(game, 'bus') === 0,
  },
  {
    id: 'the-scenic-route',
    side: 'either',
    done: ({ won, rides }) => won && new Set(rides.map(({ to }) => to).filter(isLandmark)).size >= SIGHTS,
  },
  {
    id: 'elementary',
    side: 'either',
    done: (game) => game.won && visited(game, BAKER_STREET),
  },
];

const inWords = (order: CheckedOrder): CheckedOrder & Order => ({ ...order, ...written[order.id] });
const CHECKED = [...FUGITIVE, ...DETECTIVE, ...EITHER].map(inWords);
export const ORDERS: readonly Order[] = CHECKED;

/** One for Mr. X, one for the squad and one for either, the same for everyone. */
export function ordersFor(week: number): Order[] {
  return [FUGITIVE, DETECTIVE, EITHER].map((list) => inWords(list[(week - 1) % list.length]));
}

export function caseworkFor(
  story: ChaseStory,
  moves: readonly Move[],
  role: RoleType,
  theme: ThemeName,
  cards: CardTally
): Casework {
  return {
    story,
    role,
    theme,
    cards,
    won: (story.captor === null) === (role === 'culprit'),
    rides: moves.filter((move) => move.role === role).map(({ position, type }) => ({ to: position, by: type })),
  };
}

const plays = (role: RoleType): OrderSide => (role === 'culprit' ? 'fugitive' : 'detective');

/** Which of the week's orders this game carried out. */
export function ordersDone(week: number, game: Casework): Order[] {
  const ids = new Set(ordersFor(week).map(({ id }) => id));
  return CHECKED.filter(
    ({ id, side, done }) => ids.has(id) && (side === 'either' || side === plays(game.role)) && done(game)
  );
}
