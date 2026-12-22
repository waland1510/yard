export interface DetailGovernor {
  readonly pixelRatio: number;
  /** Feed the time since the previous frame. True when `pixelRatio` has just changed. */
  frame: (ms: number) => boolean;
  /** Ignore the next stretch of frames: they say nothing about how heavy the street is. */
  settle: (ms?: number) => void;
}

const TARGET_MS = 1000 / 60;
const TOO_SLOW_MS = 20;
const SMOOTH_MS = 17.6;
const WINDOW_MS = 900;
const STALL_MS = 250;
/** One long hitch must not use up the whole settling time. */
const LONGEST_FRAME_MS = 50;
const SETTLE_MS = 1200;
const STEPS = 8;
const SOFTEST = 0.75;
const FIRST_PROBE_MS = 10_000;
const FIRST_RETRY_MS = 30_000;
const LONGEST_WAIT_MS = 300_000;
/** A sharper picture must cost at least this much for a softer one to be worth it. */
const WORTHWHILE = 0.93;

type Trial = { kind: 'lower' | 'raise'; from: number; mean: number };

/**
 * Trades sharpness for smoothness, and back. Every change is a trial: softening that doesn't
 * help (a busy processor, a phone saving power) is undone, and sharpening that stutters is
 * undone too, and each failure doubles the wait before the next try so the picture never pumps.
 */
export function createDetailGovernor(max: number): DetailGovernor {
  const step = max / STEPS;
  const min = Math.min(1, max * SOFTEST);
  let pixelRatio = max;
  let elapsed = 0;
  let frames = 0;
  let ignored = SETTLE_MS;
  let smoothFor = 0;
  let probeAfter = FIRST_PROBE_MS;
  let stuckFor = 0;
  let retryAfter = FIRST_RETRY_MS;
  let trial: Trial | null = null;

  function moveTo(next: number): boolean {
    const clamped = Math.min(max, Math.max(min, next));
    elapsed = frames = 0;
    ignored = Math.max(ignored, 200);
    if (clamped === pixelRatio) return false;
    pixelRatio = clamped;
    return true;
  }

  function judge(mean: number, span: number): boolean {
    const last = trial;
    trial = null;
    if (last?.kind === 'lower' && mean > last.mean * WORTHWHILE) {
      stuckFor = retryAfter;
      retryAfter = Math.min(LONGEST_WAIT_MS, retryAfter * 2);
      return moveTo(last.from);
    }
    if (last?.kind === 'raise' && mean > SMOOTH_MS) {
      probeAfter = Math.min(LONGEST_WAIT_MS, probeAfter * 2);
      smoothFor = 0;
      return moveTo(last.from);
    }
    stuckFor = Math.max(0, stuckFor - span);
    if (mean > TOO_SLOW_MS) {
      smoothFor = 0;
      if (stuckFor > 0 || pixelRatio <= min) return false;
      trial = { kind: 'lower', from: pixelRatio, mean };
      const wanted = pixelRatio * Math.sqrt(TARGET_MS / mean);
      return moveTo(Math.min(pixelRatio - step, Math.ceil(wanted / step) * step));
    }
    smoothFor = mean < SMOOTH_MS ? smoothFor + span : 0;
    if (pixelRatio >= max || smoothFor < probeAfter) return false;
    smoothFor = 0;
    trial = { kind: 'raise', from: pixelRatio, mean };
    return moveTo(pixelRatio + step);
  }

  return {
    get pixelRatio() {
      return pixelRatio;
    },
    settle(ms = SETTLE_MS) {
      ignored = Math.max(ignored, ms);
      elapsed = frames = 0;
    },
    frame(ms) {
      if (ignored > 0) {
        ignored -= Math.min(ms, LONGEST_FRAME_MS);
        return false;
      }
      if (ms > STALL_MS) {
        elapsed = frames = 0;
        return false;
      }
      elapsed += ms;
      frames++;
      if (elapsed < WINDOW_MS) return false;
      const [mean, span] = [elapsed / frames, elapsed];
      elapsed = frames = 0;
      return judge(mean, span);
    },
  };
}
