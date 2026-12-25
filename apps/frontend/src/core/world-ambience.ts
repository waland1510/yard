import { type SoundScenes, startSoundScene } from './ambience/sound-scene';
import { arrivals } from './arrivals';
import { startLandmarkAmbience } from './audio-bus';
import { MUSICAL_LANDMARKS } from './chase-music-composer';
import type { LandmarkScene } from './map-data';

const sounds = arrivals<SoundScenes>(
  {
    'harry-potter': async () => (await import('./ambience/wizarding')).WIZARDING_SOUNDS,
    barbie: async () => (await import('./ambience/dream')).DREAM_SOUNDS,
    'hunger-games': async () => (await import('./ambience/capitol')).CAPITOL_SOUNDS,
    toronto: async () => (await import('./ambience/toronto')).TORONTO_SOUNDS,
  },
  'Ambience: London is heard in'
);

export const hasSounds = sounds.has;
export const loadSounds = sounds.load;

/** London's sounds are mixed on first use, which takes a moment. A world's own are played as they come. */
export const needsMixing = (theme: string) => sounds.get(theme) === null;

const seedOf = (landmark: string) => [...landmark].reduce((sum, letter) => sum * 31 + letter.charCodeAt(0), 7) | 0;

/** What a landmark sounds like in a world. London's sounds stand in where the world's own never arrived. */
export function startWorldAmbience(landmark: LandmarkScene, theme: string, elapsed = 0): (() => void) | undefined {
  const scene = sounds.get(theme)?.[landmark];
  return scene ? startSoundScene(scene, seedOf(landmark), elapsed) : startLandmarkAmbience(landmark, elapsed);
}

/** Whether a landmark has a tune of its own there, to which the chase music gives way. */
export function hasTune(landmark: LandmarkScene, theme: string): boolean {
  const scene = sounds.get(theme)?.[landmark];
  return scene ? scene.tune !== undefined : MUSICAL_LANDMARKS.has(landmark);
}
