import type * as THREE from 'three';

const TURN_MS = 20;

const waiting = new Set<() => unknown>();

export const breath = () => new Promise<void>((resolve) => setTimeout(resolve));

export function later<T>(paint: () => T): () => T {
  let made: T;
  const get = () => {
    if (waiting.has(get)) {
      made = paint();
      waiting.delete(get);
    }
    return made;
  };
  waiting.add(get);
  return get;
}

/** three.js first reads `source.data` at the upload; reading `texture.image` sooner paints at once. */
export function paintedLater<T extends THREE.Texture>(texture: T, paint: () => object): T {
  Object.defineProperty(texture.source, 'data', { get: later(paint) });
  return texture;
}

export function paintNext() {
  const [next] = waiting;
  next?.();
}

export async function paintWaiting(signal?: AbortSignal): Promise<void> {
  let until = 0;
  for (const paint of waiting) {
    if (performance.now() > until) {
      await breath();
      until = performance.now() + TURN_MS;
    }
    if (signal?.aborted) return;
    paint();
  }
}
