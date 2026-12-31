import type { Broadcast } from '@yard/shared-utils';
import { useEffect, useState } from 'react';
import { getBroadcast } from '../net/rest-client';

/** A viewer never joins a room. Poll one public snapshot at a time and keep
 * the last good frame through interruptions. Moves are append-only. */
export function useBroadcast(token: string) {
  const [feed, setFeed] = useState<Broadcast | null>();
  const [retrying, setRetrying] = useState(false);
  useEffect(
    () =>
      subscribe(token, (next) => {
        setRetrying(next === undefined);
        if (next !== undefined)
          setFeed((previous) =>
            next && previous && previous.moves.length === next.moves.length && previous.finished === next.finished
              ? previous
              : next
          );
      }),
    [token]
  );
  return { feed, retrying };
}

function subscribe(token: string, receive: (next: Broadcast | null | undefined) => void) {
  const controller = new AbortController();
  let timer: number | undefined;
  let busy = false;
  let done = false;
  let delay = 2500;
  async function read() {
    window.clearTimeout(timer);
    if (done || busy || document.hidden) return;
    busy = true;
    const next = await getBroadcast(token, controller.signal);
    busy = false;
    if (controller.signal.aborted) return;
    receive(next);
    done = next === null || !!next?.finished;
    delay = next === undefined ? Math.min(20000, delay * 2) : 2500;
    if (!done) timer = window.setTimeout(read, delay);
  }
  document.addEventListener('visibilitychange', read);
  void read();
  return () => {
    document.removeEventListener('visibilitychange', read);
    window.clearTimeout(timer);
    controller.abort();
  };
}
