import { type RefObject, useEffect, useLayoutEffect, useState } from 'react';
import { silenceLocationAudio } from '../core/audio-bus';
import type { LandmarkScene } from '../core/map-data';
import { hasSounds, hasTune, loadSounds, startWorldAmbience } from '../core/world-ambience';
import { selectEffectsLevel, useRunnerStore } from '../stores/runner-store';
import { useOverheard } from './use-overheard';

function useSounds(theme: string): boolean {
  const [, setArrived] = useState('');
  const here = hasSounds(theme);
  useEffect(() => {
    if (here) return;
    let left = false;
    void loadSounds(theme).then(() => {
      if (!left) setArrived(theme);
    });
    return () => {
      left = true;
    };
  }, [here, theme]);
  return here;
}

/** Returns whether the public chase music should give way to a local tune. */
export function useLandmarkAudio(
  landmark: LandmarkScene | null,
  theme: string,
  visitStart: RefObject<number | null>
): boolean {
  const here = useSounds(theme);
  const quiet = useRunnerStore((s) => selectEffectsLevel(s) === 0 || s.revealing);
  const hunted = useRunnerStore((s) => s.myRole === 'culprit' || s.viewingAs === 'culprit');
  const protectLocation = useOverheard() && hunted;
  const audible = quiet || protectLocation || !here ? null : landmark;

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
    return startWorldAmbience(audible, theme, (performance.now() - start) / 1000);
  }, [audible, theme, visitStart]);

  return audible !== null && hasTune(audible, theme);
}
