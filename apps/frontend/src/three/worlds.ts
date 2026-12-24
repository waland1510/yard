import type { LandmarkScene } from '../core/map-data';
import { LANDMARKS, type LandmarkStaging } from './landmarks';
import { dreamPaint, wizardingPaint } from './world-paints';
import { type Hour, type Restyle, restyled, type World, type WorldStaging } from './world-set';

type Sets = Record<LandmarkScene, Restyle>;

interface ThemedWorld extends World {
  fetchSets: () => Promise<Sets>;
  hour: Hour;
}

const LONDON_SKY = /^set-sky$|-moon$|^cathedral-sunset$/;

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
};

const arrived = new Map<string, Sets | null>();
const underway = new Map<string, Promise<void>>();
const known = new Map<string, WorldStaging>();

/** False while a world's landmarks are still to be fetched. London's are always here. */
export const hasWorld = (theme: string): boolean => !WORLDS[theme] || arrived.has(theme);

async function fetchWorld(theme: string, { fetchSets }: ThemedWorld) {
  try {
    arrived.set(theme, await fetchSets());
  } catch (error) {
    console.error('Worlds: London stands in for', theme, error);
    arrived.set(theme, null);
  }
}

/** A world's landmarks are a large download, so only its players fetch them. Always settles: without them, London's stand there. */
export function loadWorld(theme: string): Promise<void> {
  const world = WORLDS[theme];
  if (!world) return Promise.resolve();
  const loading = underway.get(theme) ?? fetchWorld(theme, world);
  underway.set(theme, loading);
  return loading;
}

export function landmarkStaging(landmark: LandmarkScene, theme: string): LandmarkStaging {
  const world = WORLDS[theme];
  const sets = arrived.get(theme);
  if (!world || !sets) return LANDMARKS[landmark];
  const key = `${theme} ${landmark}`;
  const staging = known.get(key) ?? restyled(landmark, world, sets[landmark]);
  known.set(key, staging);
  return staging;
}

/** The name of the sky over a landmark in a themed world. */
export function worldSky(landmark: LandmarkScene | null, theme: string): string {
  const hour = landmark && arrived.get(theme)?.[landmark].hour;
  return hour && hour !== WORLDS[theme]?.hour ? `${theme}-${hour}` : theme;
}
