import { type RefObject, useEffect, useLayoutEffect } from 'react';
import { silenceLocationAudio, startLandmarkAmbience } from '../core/audio-bus';
import { MUSICAL_LANDMARKS } from '../core/chase-music-composer';
import type { LandmarkScene } from '../core/map-data';
import { selectEffectsLevel, useRunnerStore } from '../stores/runner-store';
import { useOverheard } from './use-overheard';

/** Returns whether the public chase music should give way to a local tune. */
export function useLandmarkAudio(landmark: LandmarkScene | null, visitStart: RefObject<number | null>): boolean {
  const quiet = useRunnerStore((s) => selectEffectsLevel(s) === 0 || s.revealing);
  const hunted = useRunnerStore((s) => s.myRole === 'culprit' || s.viewingAs === 'culprit');
  const protectLocation = useOverheard() && hunted;
  const audible = quiet || protectLocation ? null : landmark;

  // Cut even the fading tail of a previous street or ride before the mic can pick it up.
  useLayoutEffect(() => {
    if (protectLocation) silenceLocationAudio();
  }, [protectLocation]);

  // The landmark's animation clock keeps running through calls and mute toggles.
  useEffect(() => {
    visitStart.current = landmark ? performance.now() : null;
  }, [landmark, visitStart]);

  useEffect(() => {
    const start = visitStart.current;
    if (!audible || start === null) return;
    return startLandmarkAmbience(audible, (performance.now() - start) / 1000);
  }, [audible, visitStart]);

  return audible !== null && MUSICAL_LANDMARKS.has(audible);
}
