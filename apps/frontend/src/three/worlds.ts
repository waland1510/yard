import { arrivals } from '../core/arrivals';
import type { LandmarkScene } from '../core/map-data';
import { LANDMARKS, type LandmarkStaging } from './landmarks';
import { capitolPaint, capitolShowPaint, dreamPaint, torontoPaint, wizardingPaint } from './world-paints';
import { type Hour, type Restyle, restyled, type World, type WorldStaging } from './world-set';

type Sets = Record<LandmarkScene, Restyle>;

interface ThemedWorld extends World {
  fetchSets: () => Promise<Sets>;
  /** Left out where London's own sky stays over each landmark. */
  hour?: Hour;
  /** Sets finished differently from the rest of their world. */
  finishes?: Partial<Record<LandmarkScene, Partial<World>>>;
}

const LONDON_SKY = /^set-sky$|-moon$|^cathedral-sunset$/;

const CAPITOL_SHOW: Partial<World> = {
  paint: capitolShowPaint,
  wall: { kind: 'stone', seed: 74, wear: 0.18 },
  staging: { plate: undefined, wetRoads: false },
  without: new RegExp(`${LONDON_SKY.source}|reflection|^wet-|-mist$|-fog$`),
};

const WORLDS: Partial<Record<string, ThemedWorld>> = {
  'harry-potter': {
    wardrobe: 'harry-potter',
    paint: wizardingPaint,
    wall: { kind: 'brick', seed: 1605, mortar: '#9a8c86' },
    shine: 1.15,
    staging: { plate: undefined },
    without: LONDON_SKY,
    fetchSets: async () => (await import('./wizarding-sets')).WIZARDING_SETS,
    hour: 'dusk',
  },
  barbie: {
    wardrobe: 'barbie',
    paint: dreamPaint,
    wall: { kind: 'stucco', seed: 31, wear: 0.12 },
    shine: 0.85,
    staging: { plate: undefined, wetRoads: false },
    without: new RegExp(`${LONDON_SKY.source}|reflection|^wet-|^painted-glow$|-mist$|-fog$`),
    fetchSets: async () => (await import('./dream-sets')).DREAM_SETS,
    hour: 'day',
  },
  'hunger-games': {
    wardrobe: 'hunger-games',
    paint: capitolPaint,
    wall: { kind: 'stucco', seed: 75, wear: 0.05 },
    shine: 1,
    staging: { plate: undefined },
    without: LONDON_SKY,
    fetchSets: async () => (await import('./capitol-sets')).CAPITOL_SETS,
    hour: 'dusk',
    finishes: {
      'piccadilly-circus': CAPITOL_SHOW,
      'trafalgar-square': CAPITOL_SHOW,
      'covent-garden': CAPITOL_SHOW,
      'kings-cross': CAPITOL_SHOW,
    },
  },
  toronto: {
    wardrobe: 'toronto',
    paint: torontoPaint,
    wall: { kind: 'brick', seed: 1834, mortar: '#b9b2a6' },
    shine: 1,
    staging: { plate: undefined },
    without: LONDON_SKY,
    fetchSets: async () => (await import('./toronto-sets')).TORONTO_SETS,
  },
};

const sets = arrivals(
  Object.fromEntries(Object.entries(WORLDS).map(([theme, world]) => [theme, world?.fetchSets])),
  'Worlds: London stands in for'
);
const known = new Map<string, WorldStaging>();

/** False while a world's landmarks are still to be fetched. London's are always here. */
export const hasWorld = sets.has;

/** A world's landmarks are a large download, so only its players fetch them. Always settles: without them, London's stand there. */
export const loadWorld = sets.load;

export function landmarkStaging(landmark: LandmarkScene, theme: string): LandmarkStaging {
  const world = WORLDS[theme];
  const own = sets.get(theme);
  if (!world || !own) return LANDMARKS[landmark];
  const key = `${theme} ${landmark}`;
  const staging = known.get(key) ?? restyled(landmark, { ...world, ...world.finishes?.[landmark] }, own[landmark]);
  known.set(key, staging);
  return staging;
}

/** The name of the sky over a landmark in a themed world. */
export function worldSky(landmark: LandmarkScene | null, theme: string): string {
  const world = WORLDS[theme];
  if (landmark && world && !world.hour) return landmark;
  const hour = landmark && sets.get(theme)?.[landmark].hour;
  return hour && hour !== world?.hour ? `${theme}-${hour}` : theme;
}
