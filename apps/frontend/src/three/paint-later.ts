import type * as THREE from 'three';

const TURN_MS = 20;

const waiting = new Set<() => void>();

export const breath = () => new Promise<void>((resolve) => setTimeout(resolve));

export function laterInTurns<T>(paint: () => Iterator<void, T>): () => T {
  let made: T;
  let begun: Iterator<void, T> | null = null;
  function turn() {
    const steps = begun ?? paint();
    begun = null;
    const step = steps.next();
    if (step.done) {
      made = step.value;
      waiting.delete(turn);
    } else begun = steps;
  }
  waiting.add(turn);
  return () => {
    while (waiting.has(turn)) turn();
    return made;
  };
}

const inOneGo =
  <T>(paint: () => T) =>
  (): Iterator<void, T> => ({ next: () => ({ done: true, value: paint() }) });

export const later = <T>(paint: () => T): (() => T) => laterInTurns(inOneGo(paint));

/** three.js first reads `source.data` at the upload; reading `texture.image` sooner paints at once. */
export function paintedInTurns<T extends THREE.Texture>(texture: T, paint: () => Iterator<void, object>): T {
  Object.defineProperty(texture.source, 'data', { get: laterInTurns(paint) });
  return texture;
}

export const paintedLater = <T extends THREE.Texture>(texture: T, paint: () => object): T =>
  paintedInTurns(texture, inOneGo(paint));

export function paintNext() {
  const [next] = waiting;
  next?.();
}

export async function paintWaiting(signal?: AbortSignal, ms = TURN_MS): Promise<void> {
  let until = 0;
  for (const turn of waiting) {
    while (waiting.has(turn)) {
      if (performance.now() > until) {
        await breath();
        until = performance.now() + ms;
      } else if (signal?.aborted) return;
      else turn();
    }
  }
}
