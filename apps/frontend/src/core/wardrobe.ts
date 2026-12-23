import type { MoveType, RoleType } from '@yard/shared-utils';
import { type CareerSide, type CaseRecord, pointsOn, standingFor } from './career';
import type { ThemeName } from './theme-registry';

export type OutfitId =
  'trench' | 'tourist' | 'jogger' | 'sweep' | 'gent' | 'pearly' | 'beefeater' | 'phone-box' | 'witch' | 'pink';
export type VehicleStyleId = 'standard' | 'black' | 'jack' | 'wartime' | 'christmas' | 'steam' | 'barge';

type Unlock = { kind: 'start' } | { kind: 'rank'; side: CareerSide; rank: number } | { kind: 'medal'; id: string };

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
  medals: ReadonlySet<string>;
}

const START: Pick<Garment, 'how' | 'unlock'> = { how: '', unlock: { kind: 'start' } };
const rank = (side: CareerSide, needed: number): Unlock => ({ kind: 'rank', side, rank: needed });
const medal = (id: string): Unlock => ({ kind: 'medal', id });

const TRENCH: Omit<Outfit, 'world'> = {
  type: 'outfit',
  id: 'trench',
  name: 'The Trench Coat',
  icon: '🕵️',
  line: 'Collar up. Briefcase full of somebody else’s papers.',
  ...START,
};

export const OUTFITS: readonly Outfit[] = [
  { ...TRENCH, world: 'classic' },
  {
    type: 'outfit',
    id: 'tourist',
    world: 'classic',
    name: 'Lost Tourist',
    icon: '📷',
    line: 'Asks detectives the way. Goes the other one.',
    ...START,
  },
  {
    type: 'outfit',
    id: 'jogger',
    world: 'classic',
    name: 'Midnight Jogger',
    icon: '👟',
    line: 'Nobody stops a man who is clearly in training.',
    how: 'Become a Fare Dodger. He runs because he hasn’t paid.',
    unlock: rank('fugitive', 1),
  },
  {
    type: 'outfit',
    id: 'sweep',
    world: 'classic',
    name: 'Chimney Sweep',
    icon: '🧹',
    line: 'Leaves by the roof. Leaves a mess.',
    how: 'Become a Cat Burglar. They keep meeting on the same roofs.',
    unlock: rank('fugitive', 2),
  },
  {
    type: 'outfit',
    id: 'gent',
    world: 'classic',
    name: 'City Gent',
    icon: '☂️',
    line: 'Under the bowler, a smaller bowler.',
    how: 'Win the Close Shave medal. Mind the moustache.',
    unlock: medal('close-shave'),
  },
  {
    type: 'outfit',
    id: 'pearly',
    world: 'classic',
    name: 'Pearly King',
    icon: '👑',
    line: 'Four thousand buttons, and not one of them quiet.',
    how: 'Become a Getaway Artist. Sewing on the buttons takes that long.',
    unlock: rank('fugitive', 4),
  },
  {
    type: 'outfit',
    id: 'beefeater',
    world: 'classic',
    name: 'Beefeater',
    icon: '🏰',
    line: 'Counts the Crown Jewels nightly. One fewer each time.',
    how: 'Become Crown Jeweller. The Tower doesn’t check references.',
    unlock: rank('fugitive', 6),
  },
  {
    type: 'outfit',
    id: 'phone-box',
    world: 'classic',
    name: 'Phone Box',
    icon: '☎️',
    line: 'Stands perfectly still until you’ve finished your call.',
    how: 'Win The Ghost medal. Nobody looks twice at a phone box.',
    unlock: medal('ghost'),
  },
  { ...TRENCH, world: 'harry-potter' },
  {
    type: 'outfit',
    id: 'witch',
    world: 'harry-potter',
    name: 'Midnight Robes',
    icon: '🧙',
    line: 'The broom is for emergencies. And corners.',
    ...START,
  },
  { ...TRENCH, world: 'barbie' },
  {
    type: 'outfit',
    id: 'pink',
    world: 'barbie',
    name: 'Hot Pink Getaway',
    icon: '👒',
    line: 'If you can’t hide, coordinate.',
    ...START,
  },
];

const standard = (kind: MoveType, icon: string, name: string, line: string): VehicleStyle => ({
  type: 'vehicle',
  id: 'standard',
  kind,
  icon,
  name,
  line,
  ...START,
});

export const VEHICLE_STYLES: readonly VehicleStyle[] = [
  standard('taxi', '🚕', 'Yellow cab', 'Easy to hail. Easy to describe to the police.'),
  {
    type: 'vehicle',
    id: 'black',
    kind: 'taxi',
    icon: '🚖',
    name: 'Black cab',
    line: 'Knows a short cut. It isn’t.',
    ...START,
  },
  {
    type: 'vehicle',
    id: 'jack',
    kind: 'taxi',
    icon: '🇬🇧',
    name: 'Union Jack cab',
    line: 'Blends in at royal weddings.',
    how: 'Become a Detective Sergeant. The stripes come with a flag.',
    unlock: rank('detective', 2),
  },
  standard('bus', '🚌', 'Red bus', 'Three of these will be along in a minute.'),
  {
    type: 'vehicle',
    id: 'wartime',
    kind: 'bus',
    icon: '🪖',
    name: 'Wartime bus',
    line: 'Lights out, netting up, still late.',
    how: 'Become a Detective Inspector. It has been waiting for one since 1941.',
    unlock: rank('detective', 3),
  },
  {
    type: 'vehicle',
    id: 'christmas',
    kind: 'bus',
    icon: '🎄',
    name: 'Christmas bus',
    line: 'Every light works. Nobody can find the bell.',
    how: 'Win the Team Effort medal. Somebody has to hold the ladder.',
    unlock: medal('team-effort'),
  },
  standard('underground', '🚇', 'Modern station', 'Mind the gap.'),
  {
    type: 'vehicle',
    id: 'steam',
    kind: 'underground',
    icon: '🚂',
    name: 'Steam-age station',
    line: 'Opened in 1863. The smoke is still leaving.',
    how: 'Become a Detective Constable. New constables start at the bottom.',
    unlock: rank('detective', 1),
  },
  standard('river', '⛴️', 'Thames clipper', 'Only Mr. X ever catches it.'),
  {
    type: 'vehicle',
    id: 'barge',
    kind: 'river',
    icon: '⚜️',
    name: 'Royal barge',
    line: 'Needs eight oarsmen. You have a briefcase.',
    how: 'Win the River Rat medal. Rats travel first class.',
    unlock: medal('river-rat'),
  },
];

const ITEMS: readonly WardrobeItem[] = [...OUTFITS, ...VEHICLE_STYLES];

export const STANDARD_WARDROBE: Wardrobe = {
  outfits: { classic: 'trench', 'harry-potter': 'trench', barbie: 'trench' },
  vehicles: { taxi: 'standard', bus: 'standard', underground: 'standard', river: 'standard' },
};

export const STANDARD_LOOK: Look = { outfit: 'trench', vehicles: STANDARD_WARDROBE.vehicles };

/** Only Mr. X sees what he chose to wear. For anybody else it would be a clue. */
export function lookFor(viewer: RoleType | null, { outfits, vehicles }: Wardrobe, theme: ThemeName): Look {
  return viewer === 'culprit' ? { outfit: outfits[theme], vehicles } : STANDARD_LOOK;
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

export function progressFrom(games: readonly CaseRecord[], medals: Iterable<string>): Progress {
  const rankOn = (side: CareerSide) => standingFor(pointsOn(side, games)).rank;
  return { ranks: { detective: rankOn('detective'), fugitive: rankOn('fugitive') }, medals: new Set(medals) };
}

export function isEarned({ unlock }: WardrobeItem, { ranks, medals }: Progress): boolean {
  if (unlock.kind === 'start') return true;
  return unlock.kind === 'medal' ? medals.has(unlock.id) : ranks[unlock.side] >= unlock.rank;
}

export function newlyEarned(before: Progress, after: Progress): WardrobeItem[] {
  return ITEMS.filter((item) => isEarned(item, after) && !isEarned(item, before));
}
