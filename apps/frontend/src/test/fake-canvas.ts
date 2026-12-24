import { vi } from 'vitest';

/** jsdom has no 2D canvas; this one accepts every drawing and shows nothing. */
export function installFakeCanvas(): void {
  const nothing = () => undefined;
  const answers: Record<string, () => unknown> = {
    measureText: () => ({ width: 10 }),
    createLinearGradient: () => ({ addColorStop: nothing }),
    createRadialGradient: () => ({ addColorStop: nothing }),
    createImageData: () => ({ data: [] }),
  };
  const ctx: unknown = new Proxy({}, { get: (_, key) => answers[String(key)] ?? nothing, set: () => true });
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(ctx as CanvasRenderingContext2D);
}
