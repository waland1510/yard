import { useEffect } from 'react';
import { startStreetAmbience } from '../core/street-ambience';
import { useGameStateStore } from '../stores/game-state-store';
import { selectEffectsLevel, useRunnerStore } from '../stores/runner-store';
import { useOverheard } from './use-overheard';
import { useTabHidden } from './use-tab-hidden';

const UNLOCKING_EVENTS = ['click', 'keydown', 'touchend'] as const;

/** The quiet life of an ordinary street. `node` is null wherever something else has the ear. */
export function StreetSounds({ node }: { node: number | null }) {
  const theme = useGameStateStore((s) => s.theme);
  const quiet = useRunnerStore((s) => selectEffectsLevel(s) === 0 || s.revealing);
  const hunted = useRunnerStore((s) => (s.viewingAs ?? s.myRole) === 'culprit');
  const overheard = useOverheard();
  const hidden = useTabHidden();
  const street = quiet || overheard || hidden ? null : node;

  useEffect(() => {
    if (street === null) return;
    const ambience = startStreetAmbience({ node: street, theme, siren: !hunted });
    if (!ambience) return;
    for (const event of UNLOCKING_EVENTS) window.addEventListener(event, ambience.wake);
    return () => {
      for (const event of UNLOCKING_EVENTS) window.removeEventListener(event, ambience.wake);
      ambience.stop();
    };
  }, [street, theme, hunted]);

  return null;
}
