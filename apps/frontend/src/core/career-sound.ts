import { createSynth, midi, type Synth } from './synth';

const FADE_SECONDS = 0.15;
const TICKS = 14;

function perform(lengthMs: number, score: (synth: Synth, now: number) => void): () => void {
  const synth = createSynth(0.5);
  if (!synth) return () => undefined;
  score(synth, synth.audio.currentTime);
  const stop = () => synth.close(FADE_SECONDS);
  const timer = window.setTimeout(stop, lengthMs);
  return () => {
    window.clearTimeout(timer);
    stop();
  };
}

/** A rubber stamp coming down on a desk. Returns a function that cuts it short. */
export function playStamp(delayMs: number): () => void {
  return perform(delayMs + 1400, ({ tone, hiss }, now) => {
    const at = now + delayMs / 1000;
    tone('sine', 170, at, { peak: 0.9, decay: 0.22, slideTo: 48 });
    hiss(at, { peak: 0.5, decay: 0.07, cutoff: 1500 });
    [67, 71, 74].forEach((note, i) => {
      tone('triangle', midi(note), at + 0.32 + i * 0.09, { peak: 0.2, decay: 0.5, cutoff: 2600 });
    });
  });
}

/** Ticks that quicken with the reward, then a till bell. Returns a function that cuts it short. */
export function playRewardRising(delayMs: number, lengthMs: number): () => void {
  return perform(delayMs + lengthMs + 1200, ({ tone, hiss }, now) => {
    const start = now + delayMs / 1000;
    const length = lengthMs / 1000;
    for (let i = 0; i < TICKS; i++) {
      hiss(start + length * Math.sqrt(i / TICKS), { peak: 0.16, decay: 0.03, cutoff: 3800 });
    }
    tone('sine', midi(88), start + length, { peak: 0.3, decay: 0.7 });
    tone('sine', midi(95), start + length + 0.08, { peak: 0.22, decay: 0.8 });
  });
}

/** A coat coming off its hanger: the rail rings, then the cloth settles. */
export function playClothes(): () => void {
  return perform(900, ({ tone, hiss }, now) => {
    [91, 98].forEach((note, i) => {
      tone('sine', midi(note), now + i * 0.05, { peak: 0.1, decay: 0.3 });
    });
    [0.09, 0.2, 0.27].forEach((at, i) => {
      hiss(now + at, { peak: 0.17 - i * 0.04, decay: 0.12, cutoff: 2100 - i * 350 });
    });
  });
}
