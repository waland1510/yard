import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { ServerWait } from '../hud/server-wait';
import { wording } from '../i18n/wording';

const { toMenu } = wording().tour;

const SLOW_MS = 2500;
const SCENE_KEY = 'yard-tour-scene';

const Tour = lazy(async () => ({ default: (await import('./tour')).Tour }));

/** Where the last wait stopped, so the next one shows something new. */
function lastScene(): number {
  try {
    return Number(window.localStorage.getItem(SCENE_KEY)) || 0;
  } catch {
    return 0;
  }
}

function rememberScene(scene: number) {
  try {
    window.localStorage.setItem(SCENE_KEY, String(scene));
  } catch {
    // Private browsing: the next wait starts from the beginning.
  }
}

/** Shows the player around while a sleeping server wakes. A quick start never sees it. */
export function useWaitingRoom(waiting: boolean) {
  const [open, setOpen] = useState(false);
  const [enter, setEnter] = useState<(() => void) | null>(null);
  const openRef = useRef(false);
  useEffect(() => {
    if (!waiting) return;
    const timer = window.setTimeout(() => {
      openRef.current = true;
      setOpen(true);
    }, SLOW_MS);
    return () => {
      window.clearTimeout(timer);
      openRef.current = false;
      setOpen(false);
      setEnter(null);
    };
  }, [waiting]);
  /** Goes straight into the game, or lets a player who is being shown around choose the moment. */
  const admit = useCallback((go: () => void) => {
    if (openRef.current) setEnter(() => go);
    else go();
  }, []);
  return { open, enter, admit };
}

interface WaitingRoomProps {
  room: Pick<ReturnType<typeof useWaitingRoom>, 'open' | 'enter'>;
  onLeave: () => void;
  leaveLabel?: string;
}

export function WaitingRoom({ room: { open, enter }, onLeave, leaveLabel = toMenu }: WaitingRoomProps) {
  const [startAt] = useState(lastScene);
  if (!open) return null;
  return (
    <Suspense fallback={<ServerWait onCancel={onLeave} />}>
      <Tour
        game={enter ? 'ready' : 'waking'}
        onPlay={enter ?? undefined}
        onLeave={onLeave}
        leaveLabel={leaveLabel}
        startAt={startAt}
        onScene={rememberScene}
      />
    </Suspense>
  );
}
