import type { MoveType, Player, RoleType } from '@yard/shared-utils';
import { wording } from '../i18n/wording';
import { personOf } from './cast';
import { type ChaseStory, placeOf } from './chase-story';
import { type Theme, type ThemeName, transportLabel } from './theme-registry';

export type KeepsakeKind = 'chart' | 'album';

/** The souvenir each world makes out of a finished chase. London keeps its newspaper. */
const KEEPSAKES: Partial<Record<ThemeName, KeepsakeKind>> = {
  'harry-potter': 'chart',
  barbie: 'album',
  'hunger-games': 'chart',
};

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

/** How many of each a language names. */
const TEMPERS = 7;
const FIGURES = 11;

/** The same chase always makes the same figure, whoever's screen it is on. */
function nameOf(route: readonly number[], caught: boolean): string {
  const seed = route.reduce((sum, node) => (Math.imul(sum, 31) + node) >>> 0, 17);
  return wording().keepsake.constellation(
    caught ? 'caught' : 'free',
    seed % TEMPERS,
    Math.floor(seed / TEMPERS) % FIGURES
  );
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

/** Always the same twelve frames, so an album shows what a game was missing too. */
export function fillAlbum(story: ChaseStory, players: readonly Player[], theme: Theme): Sticker[] {
  const { stickers } = wording().keepsake;
  const { legs, captor, cornered, closeCall, rules } = story;
  const tally = (id: MoveType | 'secret', count: number): Sticker => ({
    id,
    art: id,
    title: transportLabel(theme, id),
    note: count ? stickers.times(count) : stickers.missing,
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
      title: stickers.seen(round),
      note: leg ? placeOf(leg.to, theme.id).name : stickers.missing,
      earned: leg !== undefined,
    };
  });

  const near = closeCall === null ? null : legs[closeCall];
  const close: Sticker = {
    id: 'close-call',
    art: 'closeCall',
    title: stickers.closeCall,
    note: near?.hunter && near.gap ? stickers.gap(personOf(near.hunter, players, theme), near.gap) : stickers.missing,
    earned: Boolean(near?.hunter && near.gap),
  };
  const ending: Sticker = {
    id: 'ending',
    art: captor ? 'caught' : 'escaped',
    title: captor ? (cornered ? stickers.cornered : stickers.caught) : stickers.escaped,
    note: personOf(captor ?? 'culprit', players, theme).name,
    earned: true,
    face: captor ?? 'culprit',
  };
  return [...rides, tally('secret', disguises), ...sightings, close, ending];
}
