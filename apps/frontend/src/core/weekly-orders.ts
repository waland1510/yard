import { GAME_GRAPH, type Move, type MoveType, type RoleType } from '@yard/shared-utils';
import type { ChaseLeg, ChaseStory } from './chase-story';
import { BAKER_STREET, BUCKINGHAM_PALACE, CHINATOWN, LANDMARK_NAMES, SOMERSET_HOUSE, WESTMINSTER } from './map-data';
import type { ThemeName } from './theme-registry';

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

interface CheckedOrder extends Order {
  done: (game: Casework) => boolean;
}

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
const visited = ({ rides }: Casework, stop: number) => rides.some(({ to }) => to === stop);
const rode = ({ rides }: Casework, by: MoveType) => rides.filter((ride) => ride.by === by).length;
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
    name: 'Smile, Please',
    task: 'Be seen at Westminster, and still get away.',
    praise: 'Seen right outside Parliament. Nobody there noticed, naturally.',
    done: ({ won, story }) => won && seen(story).some(({ to }) => to === WESTMINSTER),
  },
  {
    id: 'nothing-to-declare',
    side: 'fugitive',
    name: 'Nothing to Declare',
    task: 'Get away without using a single secret ticket.',
    praise: 'Not one secret ticket? I didn’t know you had it in you. That worries me.',
    done: ({ won, story }) => won && story.secretTickets === 0,
  },
  {
    id: 'now-you-see-me',
    side: 'fugitive',
    name: 'Now You See Me',
    task: 'Start a double move on a round when you’re seen, and get away.',
    praise: 'I had you in my sights. I blinked. I shan’t blink again.',
    done: ({ won, story }) => won && seen(story).some(({ double }) => double),
  },
  {
    id: 'yours-sincerely',
    side: 'fugitive',
    name: 'Yours Sincerely',
    task: 'Leave all three calling cards, and have two of them found.',
    praise: 'Two cards on my desk by lunch. Lovely handwriting. No manners.',
    done: ({ cards }) => cards.played >= CARDS_TO_LEAVE && cards.found >= CARDS_TO_FIND,
  },
  {
    id: 'one-at-a-time',
    side: 'fugitive',
    name: 'One at a Time',
    task: 'Get away without using a double move.',
    praise: 'One step at a time, like a gentleman. A gentleman I’m going to arrest.',
    done: ({ won, story }) => won && story.legs.every(({ double }) => !double),
  },
  {
    id: 'scene-of-the-crime',
    side: 'fugitive',
    name: 'The Scene of the Crime',
    task: 'Go back to a stop where you were seen, and still get away.',
    praise: 'They always come back. I’ve said so for years. I was at lunch.',
    done: ({ won, story: { legs } }) =>
      won && legs.some(({ to }, i) => legs.slice(0, i).some((leg) => leg.revealed && leg.to === to)),
  },
  {
    id: 'sea-legs',
    side: 'fugitive',
    name: 'Sea Legs',
    task: 'Take the ferry twice in one game.',
    praise: 'Twice across the Thames. I get queasy in the bath.',
    done: (game) => rode(game, 'river') >= FERRIES,
  },
  {
    id: 'who-goes-there',
    side: 'fugitive',
    name: 'Who Goes There?',
    task: 'In a full game, use secret tickets three moves running, and get away.',
    length: 'full',
    praise: 'Three secret tickets in a row. My map is now one large question mark.',
    done: ({ won, story }) =>
      won && runsOf(story.legs, SECRETS_RUNNING).some((run) => run.every(({ secret }) => secret)),
  },
  {
    id: 'the-full-set',
    side: 'fugitive',
    name: 'The Full Set',
    task: 'Ride a taxi, a bus, the Tube and a ferry in one game, and get away.',
    praise: 'Taxi, bus, Tube and boat. You missed the penny-farthing.',
    done: (game) => game.won && [...GROUND_TRANSPORT, 'river' as const].every((by) => rode(game, by) > 0),
  },
  {
    id: 'one-for-the-album',
    side: 'fugitive',
    name: 'One for the Album',
    task: 'Be seen at two different famous places, and still get away.',
    praise: 'Charming holiday snaps. Do send the ones from prison.',
    done: ({ won, story }) =>
      won && new Set(seen(story).flatMap(({ to }) => (isLandmark(to) ? [to] : []))).size >= SEEN_AT_LANDMARKS,
  },
  {
    id: 'afternoon-tea',
    side: 'fugitive',
    name: 'Afternoon Tea',
    task: 'Stop at Buckingham Palace and at Baker Street in one game, and get away.',
    praise: 'Tea at the Palace, then a biscuit at 221B. Nobody thought to invite me.',
    done: (game) => game.won && visited(game, BUCKINGHAM_PALACE) && visited(game, BAKER_STREET),
  },
];

const DETECTIVE: readonly CheckedOrder[] = [
  {
    id: 'no-buses-tonight',
    side: 'detective',
    name: 'No Buses Tonight',
    task: 'Win with an arrest at a bus stop.',
    praise: 'Nicked at a bus stop. He’d been waiting twenty minutes. So had the bus.',
    done: ({ won, story }) => won && (GAME_GRAPH.get(story.finalNode)?.bus?.length ?? 0) > 0,
  },
  {
    id: 'the-stakeout',
    side: 'detective',
    name: 'The Stakeout',
    task: 'Be at an Underground station every time he’s seen, and win.',
    praise: 'At a station every single time. That’s not luck. That’s a flask and a good coat.',
    done: ({ won, role, story }) =>
      won && seen(story).length > 0 && seen(story).every(({ before }) => isStation(before.get(role) ?? 0)),
  },
  {
    id: 'report-to-the-yard',
    side: 'detective',
    name: 'Report to the Yard',
    task: 'Call in at Westminster during the chase, and win.',
    praise: 'Good of you to drop in. You left with my biscuits. We’ll discuss it.',
    done: (game) => game.won && visited(game, WESTMINSTER),
  },
  {
    id: 'in-his-footsteps',
    side: 'detective',
    name: 'In His Footsteps',
    task: 'Stand on two stops he’s already used, and win.',
    praise: 'You followed him step by step. My knees ache just hearing it.',
    done: (game) => game.won && footprints(game).size >= FOOTPRINTS,
  },
  {
    id: 'no-third-photograph',
    side: 'detective',
    name: 'No Third Photograph',
    task: 'Win before he’s been seen three times.',
    praise: 'Caught before his third photograph. The newspapers are livid.',
    done: ({ won, story }) => won && seen(story).length < LAST_PHOTOGRAPH,
  },
  {
    id: 'fresh-ground',
    side: 'detective',
    name: 'Fresh Ground',
    task: 'Win without ever stopping at the same stop twice.',
    praise: 'Never the same stop twice. The last fellow went round Holborn for a week.',
    done: ({ won, rides }) => won && new Set(rides.map(({ to }) => to)).size === rides.length,
  },
  {
    id: 'exact-change',
    side: 'detective',
    name: 'Exact Change',
    task: 'Win, with a bus as your very last ride.',
    praise: 'You turned up to an arrest on the number 24. It’s never been so punctual.',
    done: ({ won, rides }) => won && rides.at(-1)?.by === 'bus',
  },
  {
    id: 'going-underground',
    side: 'detective',
    name: 'Going Underground',
    task: 'Ride the Tube three times, and win.',
    praise: 'Three trips on the Tube. You smell of brake dust and victory.',
    done: (game) => game.won && rode(game, 'underground') >= TUBE_RIDES,
  },
  {
    id: 'nowhere-to-run',
    side: 'detective',
    name: 'Nowhere to Run',
    task: 'Win with a second detective just one stop away.',
    praise: 'One to grab him and one to hold his coat. That’s teamwork, that is.',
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
    name: 'Skates On',
    task: 'Stop at Somerset House for the ice rink, and win.',
    praise: 'A triple spin, I’m told. I went once. They had to fetch a crane.',
    done: (game) => game.won && visited(game, SOMERSET_HOUSE),
  },
  {
    id: 'fresh-air',
    side: 'either',
    name: 'Fresh Air',
    task: 'Win without riding the Tube.',
    praise: 'Not one Tube ride. You’ll have seen the sky. What’s it like?',
    done: (game) => game.won && rode(game, 'underground') === 0,
  },
  {
    id: 'they-come-in-threes',
    side: 'either',
    name: 'They Come in Threes',
    task: 'Catch three buses in a row, and win.',
    praise: 'Three buses, one after another. I’ve been waiting for one since March.',
    done: ({ won, rides }) => won && runsOf(rides, BUSES_RUNNING).some((run) => run.every(({ by }) => by === 'bus')),
  },
  {
    id: 'out-of-this-world',
    side: 'either',
    name: 'Out of This World',
    task: 'Win a game in the Harry Potter or the Barbie world.',
    praise: 'Outside my jurisdiction, that. I’ll have to fill in the pink form.',
    world: 'barbie',
    done: ({ won, theme }) => won && theme !== 'classic',
  },
  {
    id: 'camera-shy',
    side: 'either',
    name: 'Camera Shy',
    task: 'Win without stopping at a single famous place.',
    praise: 'All that London and not one postcard. My sister will be so disappointed.',
    done: ({ won, rides }) => won && !rides.some(({ to }) => isLandmark(to)),
  },
  {
    id: 'a-bit-of-everything',
    side: 'either',
    name: 'A Bit of Everything',
    task: 'Take a taxi, a bus and the Tube in three moves running, and win.',
    praise: 'Taxi, bus, Tube, bang, bang, bang. Your expenses form is a work of art.',
    done: ({ won, rides }) =>
      won &&
      runsOf(rides, GROUND_TRANSPORT.length).some((run) =>
        GROUND_TRANSPORT.every((kind) => run.some(({ by }) => by === kind))
      ),
  },
  {
    id: 'table-for-one',
    side: 'either',
    name: 'Table for One',
    task: 'Stop in Chinatown for dumplings, and win.',
    praise: 'You brought me one dumpling. I’ve entered it as evidence. I’ve eaten the evidence.',
    done: (game) => game.won && visited(game, CHINATOWN),
  },
  {
    id: 'missed-the-bus',
    side: 'either',
    name: 'Missed the Bus',
    task: 'Win without catching a single bus.',
    praise: 'Not one bus. The drivers have written in. They miss you.',
    done: (game) => game.won && rode(game, 'bus') === 0,
  },
  {
    id: 'the-scenic-route',
    side: 'either',
    name: 'The Scenic Route',
    task: 'Stop at four different famous places, and win.',
    praise: 'Four sights and a win. I sent you to work, not on holiday.',
    done: ({ won, rides }) => won && new Set(rides.map(({ to }) => to).filter(isLandmark)).size >= SIGHTS,
  },
  {
    id: 'elementary',
    side: 'either',
    name: 'Elementary',
    task: 'Stop at Baker Street, and win.',
    praise: 'You asked at 221B for help? We do not speak of 221B.',
    done: (game) => game.won && visited(game, BAKER_STREET),
  },
];

const CHECKED: readonly CheckedOrder[] = [...FUGITIVE, ...DETECTIVE, ...EITHER];
export const ORDERS: readonly Order[] = CHECKED;

/** One for Mr. X, one for the squad and one for either, the same for everyone. */
export function ordersFor(week: number): Order[] {
  return [FUGITIVE, DETECTIVE, EITHER].map((list) => list[(week - 1) % list.length]);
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
