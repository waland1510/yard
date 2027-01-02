import type { MoveType, RoleType } from '@yard/shared-utils';
import { wording } from '../i18n/wording';
import { type CareerSide, type CaseRecord, pointsOn, standingFor } from './career';
import { chaptersCleared, MIDNIGHT } from './midnight';
import type { Season, SeasonalWorld } from './seasons';
import type { ThemeName } from './theme-registry';

type LondonOutfit =
  | 'trench'
  | 'midnight'
  | 'tourist'
  | 'jogger'
  | 'sweep'
  | 'gent'
  | 'pearly'
  | 'beefeater'
  | 'phone-box'
  | 'snowman'
  | 'tulip'
  | 'ice-cream'
  | 'bedsheet';
type WizardingOutfit = 'dark-robes' | 'witch' | 'prisoner' | 'seeker' | 'armour';
type DreamOutfit = 'stage' | 'pink' | 'roller' | 'astronaut' | 'flamingo';
type CapitolOutfit = 'president' | 'usher' | 'grand-wig' | 'candelabra' | 'weathercock';
export type TorontoOutfit =
  | 'commuter'
  | 'goalie'
  | 'inspector'
  | 'green-bin'
  | 'stacked'
  | 'four-coats'
  | 'cherry-tree'
  | 'traffic-cone'
  | 'pumpkin';
export type OutfitId = LondonOutfit | WizardingOutfit | DreamOutfit | CapitolOutfit | TorontoOutfit;
export type VehicleStyleId = 'standard' | 'black' | 'jack' | 'wartime' | 'christmas' | 'steam' | 'barge';

type Unlock =
  | { kind: 'start' }
  | { kind: 'midnight' }
  | { kind: 'rank'; side: CareerSide; rank: number }
  | { kind: 'medal'; id: string }
  | { kind: 'season'; season: Season };

interface Garment {
  name: string;
  icon: string;
  line: string;
  /** How to earn it. Empty for what everybody starts with. */
  how: string;
  unlock: Unlock;
}

export interface Outfit extends Garment {
  type: 'outfit';
  id: OutfitId;
  world: ThemeName;
}

export interface VehicleStyle extends Garment {
  type: 'vehicle';
  id: VehicleStyleId;
  kind: MoveType;
}

export type WardrobeItem = Outfit | VehicleStyle;

export interface Wardrobe {
  outfits: Readonly<Record<ThemeName, OutfitId>>;
  vehicles: Readonly<Record<MoveType, VehicleStyleId>>;
}

/** How Mr. X and his transport appear to one viewer. */
export interface Look {
  outfit: OutfitId;
  vehicles: Readonly<Record<MoveType, VehicleStyleId>>;
}

export interface Progress {
  ranks: Readonly<Record<CareerSide, number>>;
  midnight?: boolean;
  medals: ReadonlySet<string>;
  /** Seasons whose mission has been done, each with its world: `winter-classic`. */
  seasons: ReadonlySet<string>;
}

const { outfits, vehicles } = wording().wardrobe;

const START: Pick<Garment, 'how' | 'unlock'> = { how: '', unlock: { kind: 'start' } };
const rank = (side: CareerSide, needed: number): Unlock => ({ kind: 'rank', side, rank: needed });
const medal = (id: string): Unlock => ({ kind: 'medal', id });
const seasonal = (world: SeasonalWorld, season: Season, id: OutfitId & keyof typeof outfits, icon: string): Outfit => ({
  type: 'outfit',
  id,
  world,
  icon,
  how: '',
  ...outfits[id],
  unlock: { kind: 'season', season },
});

/** The first of each world is what everybody else sees on Mr. X there. */
export const OUTFITS: readonly Outfit[] = [
  {
    type: 'outfit',
    id: 'trench',
    world: 'classic',
    icon: '🕵️',
    ...outfits.trench,
    ...START,
  },
  {
    type: 'outfit',
    id: 'tourist',
    world: 'classic',
    icon: '📷',
    ...outfits.tourist,
    ...START,
  },
  {
    type: 'outfit',
    id: 'midnight',
    world: 'classic',
    icon: '🕰️',
    ...wording().midnight.coat,
    unlock: { kind: 'midnight' },
  },
  {
    type: 'outfit',
    id: 'jogger',
    world: 'classic',
    icon: '👟',
    ...outfits.jogger,
    unlock: rank('fugitive', 1),
  },
  {
    type: 'outfit',
    id: 'sweep',
    world: 'classic',
    icon: '🧹',
    ...outfits.sweep,
    unlock: rank('fugitive', 2),
  },
  {
    type: 'outfit',
    id: 'gent',
    world: 'classic',
    icon: '☂️',
    ...outfits.gent,
    unlock: medal('close-shave'),
  },
  {
    type: 'outfit',
    id: 'pearly',
    world: 'classic',
    icon: '👑',
    ...outfits.pearly,
    unlock: rank('fugitive', 4),
  },
  {
    type: 'outfit',
    id: 'beefeater',
    world: 'classic',
    icon: '🏰',
    ...outfits.beefeater,
    unlock: rank('fugitive', 6),
  },
  {
    type: 'outfit',
    id: 'phone-box',
    world: 'classic',
    icon: '☎️',
    ...outfits['phone-box'],
    unlock: medal('ghost'),
  },
  seasonal('classic', 'winter', 'snowman', '⛄'),
  seasonal('classic', 'spring', 'tulip', '🌷'),
  seasonal('classic', 'summer', 'ice-cream', '🍦'),
  seasonal('classic', 'autumn', 'bedsheet', '👻'),
  {
    type: 'outfit',
    id: 'dark-robes',
    world: 'harry-potter',
    icon: '🖤',
    ...outfits['dark-robes'],
    ...START,
  },
  {
    type: 'outfit',
    id: 'witch',
    world: 'harry-potter',
    icon: '🧙',
    ...outfits.witch,
    ...START,
  },
  {
    type: 'outfit',
    id: 'prisoner',
    world: 'harry-potter',
    icon: '⛓️',
    ...outfits.prisoner,
    unlock: rank('fugitive', 1),
  },
  {
    type: 'outfit',
    id: 'seeker',
    world: 'harry-potter',
    icon: '🥽',
    ...outfits.seeker,
    unlock: rank('fugitive', 3),
  },
  {
    type: 'outfit',
    id: 'armour',
    world: 'harry-potter',
    icon: '🛡️',
    ...outfits.armour,
    unlock: medal('grand-tour'),
  },
  {
    type: 'outfit',
    id: 'stage',
    world: 'barbie',
    icon: '🎤',
    ...outfits.stage,
    ...START,
  },
  {
    type: 'outfit',
    id: 'pink',
    world: 'barbie',
    icon: '👒',
    ...outfits.pink,
    ...START,
  },
  {
    type: 'outfit',
    id: 'roller',
    world: 'barbie',
    icon: '🛼',
    ...outfits.roller,
    unlock: rank('fugitive', 1),
  },
  {
    type: 'outfit',
    id: 'astronaut',
    world: 'barbie',
    icon: '👩‍🚀',
    ...outfits.astronaut,
    unlock: rank('fugitive', 3),
  },
  {
    type: 'outfit',
    id: 'flamingo',
    world: 'barbie',
    icon: '🦩',
    ...outfits.flamingo,
    unlock: medal('double-trouble'),
  },
  {
    type: 'outfit',
    id: 'president',
    world: 'hunger-games',
    icon: '🌹',
    ...outfits.president,
    ...START,
  },
  {
    type: 'outfit',
    id: 'usher',
    world: 'hunger-games',
    icon: '🎟️',
    ...outfits.usher,
    ...START,
  },
  {
    type: 'outfit',
    id: 'grand-wig',
    world: 'hunger-games',
    icon: '🎀',
    ...outfits['grand-wig'],
    unlock: rank('fugitive', 1),
  },
  {
    type: 'outfit',
    id: 'candelabra',
    world: 'hunger-games',
    icon: '🕯️',
    ...outfits.candelabra,
    unlock: rank('fugitive', 3),
  },
  {
    type: 'outfit',
    id: 'weathercock',
    world: 'hunger-games',
    icon: '🐓',
    ...outfits.weathercock,
    unlock: medal('gone-by-morning'),
  },
  {
    type: 'outfit',
    id: 'commuter',
    world: 'toronto',
    icon: '🦝',
    ...outfits.commuter,
    ...START,
  },
  {
    type: 'outfit',
    id: 'goalie',
    world: 'toronto',
    icon: '🏒',
    ...outfits.goalie,
    ...START,
  },
  {
    type: 'outfit',
    id: 'inspector',
    world: 'toronto',
    icon: '🦺',
    ...outfits.inspector,
    unlock: rank('fugitive', 1),
  },
  {
    type: 'outfit',
    id: 'green-bin',
    world: 'toronto',
    icon: '🗑️',
    ...outfits['green-bin'],
    unlock: rank('fugitive', 3),
  },
  {
    type: 'outfit',
    id: 'stacked',
    world: 'toronto',
    icon: '🥞',
    ...outfits.stacked,
    unlock: medal('grand-tour'),
  },
  seasonal('toronto', 'winter', 'four-coats', '🧥'),
  seasonal('toronto', 'spring', 'cherry-tree', '🌸'),
  seasonal('toronto', 'summer', 'traffic-cone', '🚧'),
  seasonal('toronto', 'autumn', 'pumpkin', '🎃'),
];

const standard = (kind: MoveType, icon: string): VehicleStyle => ({
  type: 'vehicle',
  id: 'standard',
  kind,
  icon,
  ...vehicles.standard[kind],
  ...START,
});

export const VEHICLE_STYLES: readonly VehicleStyle[] = [
  standard('taxi', '🚕'),
  {
    type: 'vehicle',
    id: 'black',
    kind: 'taxi',
    icon: '🚖',
    ...vehicles.black,
    ...START,
  },
  {
    type: 'vehicle',
    id: 'jack',
    kind: 'taxi',
    icon: '🇬🇧',
    ...vehicles.jack,
    unlock: rank('detective', 2),
  },
  standard('bus', '🚌'),
  {
    type: 'vehicle',
    id: 'wartime',
    kind: 'bus',
    icon: '🪖',
    ...vehicles.wartime,
    unlock: rank('detective', 3),
  },
  {
    type: 'vehicle',
    id: 'christmas',
    kind: 'bus',
    icon: '🎄',
    ...vehicles.christmas,
    unlock: medal('team-effort'),
  },
  standard('underground', '🚇'),
  {
    type: 'vehicle',
    id: 'steam',
    kind: 'underground',
    icon: '🚂',
    ...vehicles.steam,
    unlock: rank('detective', 1),
  },
  standard('river', '⛴️'),
  {
    type: 'vehicle',
    id: 'barge',
    kind: 'river',
    icon: '⚜️',
    ...vehicles.barge,
    unlock: medal('river-rat'),
  },
];

const ITEMS: readonly WardrobeItem[] = [...OUTFITS, ...VEHICLE_STYLES];

export const STANDARD_WARDROBE: Wardrobe = {
  outfits: {
    classic: 'trench',
    'harry-potter': 'dark-robes',
    barbie: 'stage',
    'hunger-games': 'president',
    toronto: 'commuter',
  },
  vehicles: { taxi: 'standard', bus: 'standard', underground: 'standard', river: 'standard' },
};

export const standardLook = (theme: ThemeName): Look => ({
  outfit: STANDARD_WARDROBE.outfits[theme],
  vehicles: STANDARD_WARDROBE.vehicles,
});

/** Only Mr. X sees what he chose to wear. For anybody else it would be a clue. */
export function lookFor(viewer: RoleType | null, { outfits, vehicles }: Wardrobe, theme: ThemeName): Look {
  return viewer === 'culprit' ? { outfit: outfits[theme], vehicles } : standardLook(theme);
}

export function outfitsIn(world: ThemeName): Outfit[] {
  return OUTFITS.filter((outfit) => outfit.world === world);
}

export function isWorn(item: WardrobeItem, { outfits, vehicles }: Wardrobe): boolean {
  return item.type === 'outfit' ? outfits[item.world] === item.id : vehicles[item.kind] === item.id;
}

export function putOn(item: WardrobeItem, { outfits, vehicles }: Wardrobe): Wardrobe {
  return item.type === 'outfit'
    ? { outfits: { ...outfits, [item.world]: item.id }, vehicles }
    : { outfits, vehicles: { ...vehicles, [item.kind]: item.id } };
}

/** Swaps anything not earned for the ordinary one, so an edited or half-lost save can't dress him up. */
export function onlyEarned(wardrobe: Wardrobe, progress: Progress): Wardrobe {
  return ITEMS.filter((item) => isWorn(item, wardrobe) && isEarned(item, progress)).reduce(
    (kept, item) => putOn(item, kept),
    STANDARD_WARDROBE
  );
}

/** Whatever a damaged or older save holds, every choice that still makes sense survives. */
export function readWardrobe(saved: unknown): Wardrobe {
  const field = (from: unknown, key: string): unknown =>
    typeof from === 'object' && from !== null ? (from as Record<string, unknown>)[key] : undefined;
  return ITEMS.reduce((wardrobe, item) => {
    const chosen =
      item.type === 'outfit' ? field(field(saved, 'outfits'), item.world) : field(field(saved, 'vehicles'), item.kind);
    return chosen === item.id ? putOn(item, wardrobe) : wardrobe;
  }, STANDARD_WARDROBE);
}

export function outfitForSeason(season: Season, world: SeasonalWorld): Outfit {
  const outfit = OUTFITS.find(
    ({ world: home, unlock }) => home === world && unlock.kind === 'season' && unlock.season === season
  );
  if (!outfit) throw new Error(`Nothing to wear for ${season} in ${world}`);
  return outfit;
}

export function progressFrom(
  games: readonly CaseRecord[],
  medals: Iterable<string>,
  seasons: Iterable<string> = []
): Progress {
  const rankOn = (side: CareerSide) => standingFor(pointsOn(side, games)).rank;
  return {
    midnight: chaptersCleared(games) === MIDNIGHT.length,
    ranks: { detective: rankOn('detective'), fugitive: rankOn('fugitive') },
    medals: new Set(medals),
    seasons: new Set(seasons),
  };
}

export function isEarned(item: WardrobeItem, { ranks, medals, seasons, midnight }: Progress): boolean {
  const { unlock } = item;
  if (unlock.kind === 'start') return true;
  if (unlock.kind === 'midnight') return !!midnight;
  if (unlock.kind === 'season') return item.type === 'outfit' && seasons.has(`${unlock.season}-${item.world}`);
  return unlock.kind === 'medal' ? medals.has(unlock.id) : ranks[unlock.side] >= unlock.rank;
}

export function newlyEarned(before: Progress, after: Progress): WardrobeItem[] {
  return ITEMS.filter((item) => isEarned(item, after) && !isEarned(item, before));
}
