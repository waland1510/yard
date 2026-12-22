import { isServerAwake } from './rest-client';

const ASK_AGAIN_MS = 2000;

export function pause(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve) => {
    if (signal?.aborted) return resolve();
    const done = () => {
      clearTimeout(timer);
      signal?.removeEventListener('abort', done);
      resolve();
    };
    const timer = setTimeout(done, ms);
    signal?.addEventListener('abort', done);
  });
}

/** The game server sleeps when nobody plays, and waking takes it up to a minute. False once aborted. */
export async function waitForServer(signal?: AbortSignal): Promise<boolean> {
  while (!signal?.aborted) {
    if (await isServerAwake(signal)) return !signal?.aborted;
    await pause(ASK_AGAIN_MS, signal);
  }
  return false;
}
