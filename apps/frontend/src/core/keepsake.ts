import type { MoveType, Player, RoleType } from '@yard/shared-utils';
import { type ChaseStory, placeOf } from './chase-story';
import { castName } from './front-page-copy';
import { type Theme, type ThemeName, transportLabel } from './theme-registry';

export type KeepsakeKind = 'chart' | 'album';

/** The souvenir each world makes out of a finished chase. London keeps its newspaper. */
const KEEPSAKES: Partial<Record<ThemeName, KeepsakeKind>> = { 'harry-potter': 'chart', barbie: 'album' };

export const keepsakeFor = (theme: ThemeName): KeepsakeKind | null => KEEPSAKES[theme] ?? null;

export interface ChartStar {
  node: number;
  /** Every round he stood here. */
  rounds: readonly number[];
  /** Rounds when he had to show himself here. */
  seen: readonly number[];
}

export interface StarChart {
  name: string;
  /** His stops in order. One may come up more than once. */
  route: readonly number[];
  stars: readonly ChartStar[];
}

const TEMPERS = {
  caught: ['Netted', 'Drowsy', 'Tangled', 'Sorry', 'Bashful', 'Flustered', 'Startled'],
  free: ['Vanishing', 'Unhurried', 'Laughing', 'Slippery', 'Moonlit', 'Tiptoeing', 'Wandering'],
} as const;
const FIGURES = [
  'Heron',
  'Teapot',
  'Weasel',
  'Umbrella',
  'Moth',
  'Magpie',
  'Kettle',
  'Hare',
  'Lamplighter',
  'Eel',
  'Badger',
] as const;

/** The same chase always makes the same figure, whoever's screen it is on. */
function nameOf(route: readonly number[], caught: boolean): string {
  const seed = route.reduce((sum, node) => (Math.imul(sum, 31) + node) >>> 0, 17);
  const tempers = TEMPERS[caught ? 'caught' : 'free'];
  const temper = tempers[seed % tempers.length];
  return `The ${temper} ${FIGURES[Math.floor(seed / tempers.length) % FIGURES.length]}`;
}

export function drawStarChart({ legs, captor }: ChaseStory): StarChart {
  const stars = new Map<number, { rounds: number[]; seen: number[] }>();
  for (const { to, round, revealed } of legs) {
    const star = stars.get(to) ?? { rounds: [], seen: [] };
    star.rounds.push(round);
    if (revealed) star.seen.push(round);
    stars.set(to, star);
  }
  const route = legs.map(({ to }) => to);
  return {
    name: nameOf(route, captor !== null),
    route,
    stars: [...stars].map(([node, star]) => ({ node, ...star })),
  };
}

export type StickerArt = MoveType | 'secret' | 'sighting' | 'closeCall' | 'caught' | 'escaped';

export interface Sticker {
  id: string;
  art: StickerArt;
  title: string;
  note: string;
  /** False leaves an empty frame in the album. */
  earned: boolean;
  /** Whose face is on it. */
  face?: RoleType;
}

const RIDES: readonly MoveType[] = ['taxi', 'bus', 'underground', 'river'];
const NOT_EARNED = 'Not this time';
const times = (count: number) => (count === 1 ? 'Once' : `${count} times`);

/** Always the same twelve frames, so an album shows what a game was missing too. */
export function fillAlbum(story: ChaseStory, players: readonly Player[], theme: Theme): Sticker[] {
  const { legs, captor, cornered, closeCall, rules } = story;
  const tally = (id: MoveType | 'secret', count: number): Sticker => ({
    id,
    art: id,
    title: transportLabel(theme, id),
    note: count ? times(count) : NOT_EARNED,
    earned: count > 0,
  });
  const rides = RIDES.map((ride) => tally(ride, legs.filter(({ transport }) => transport === ride).length));
  // A boat is secret by nature, and has a sticker of its own.
  const disguises = legs.filter(({ secret, transport }) => secret && transport !== 'river').length;

  const sightings = rules.reveals.map((round): Sticker => {
    const leg = legs.find((candidate) => candidate.round === round);
    return {
      id: `sighting-${round}`,
      art: 'sighting',
      title: `Seen in round ${round}`,
      note: leg ? placeOf(leg.to, theme.id).name : NOT_EARNED,
      earned: leg !== undefined,
    };
  });

  const near = closeCall === null ? null : legs[closeCall];
  const close: Sticker = {
    id: 'close-call',
    art: 'closeCall',
    title: 'Closest call',
    note:
      near?.hunter && near.gap
        ? `${castName(near.hunter, players, theme)}, ${near.gap === 1 ? 'one stop' : `${near.gap} stops`}`
        : NOT_EARNED,
    earned: Boolean(near?.hunter && near.gap),
  };
  const ending: Sticker = {
    id: 'ending',
    art: captor ? 'caught' : 'escaped',
    title: captor ? (cornered ? 'Cornered!' : 'Caught!') : 'Got away!',
    note: castName(captor ?? 'culprit', players, theme),
    earned: true,
    face: captor ?? 'culprit',
  };
  return [...rides, tally('secret', disguises), ...sightings, close, ending];
}
