export type Steps<T> = Generator<void, T>;

export const nextFrame = () => new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));

/** Await this before heavy work: until that ends, the screen keeps its last picture. */
export async function drawn(): Promise<void> {
  await nextFrame();
  await nextFrame();
}

const LONGEST_FRAME = 0.1;

export function eachFrame(signal: AbortSignal, step: (dt: number) => boolean): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal.aborted) return resolve();
    let last = performance.now();
    let frame = 0;
    const settle = () => {
      cancelAnimationFrame(frame);
      signal.removeEventListener('abort', end);
    };
    const end = () => {
      settle();
      resolve();
    };
    const next = (now: number) => {
      const dt = Math.min(LONGEST_FRAME, Math.max(0, (now - last) / 1000));
      last = Math.max(last, now);
      try {
        if (step(dt)) return end();
      } catch (error) {
        settle();
        return reject(error);
      }
      frame = requestAnimationFrame(next);
    };
    signal.addEventListener('abort', end);
    frame = requestAnimationFrame(next);
  });
}

export function atOnce<T>(steps: Steps<T>): T {
  let step = steps.next();
  while (!step.done) step = steps.next();
  return step.value;
}

export const LEFT = new DOMException('The page was left', 'AbortError');

export async function inTurns<T>(steps: Steps<T>, signal: AbortSignal, ms: number): Promise<T> {
  for (;;) {
    if (signal.reason === LEFT) steps.throw(LEFT);
    if (signal.aborted) {
      await drawn();
      return atOnce(steps);
    }
    await nextFrame();
    const until = performance.now() + ms;
    do {
      const step = steps.next();
      if (step.done) return step.value;
    } while (performance.now() < until);
  }
}
