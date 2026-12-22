import { createSynth, midi } from './synth';

const PLUCKS = [67, 71, 74, 79, 78, 79];
const PLUCK_SECONDS = 0.13;
const TAIL_MS = 2200;

/** A card slapped on the table, then a smug little tune. Returns a function that cuts it short. */
export function playCallingCard(): () => void {
  const synth = createSynth(0.5);
  if (!synth) return () => undefined;
  const { audio, tone, hiss, close } = synth;
  const at = audio.currentTime + 0.05;
  hiss(at, { peak: 0.25, attack: 0.18, decay: 0.12, cutoff: 3200 });
  tone('sine', 150, at + 0.3, { peak: 0.5, decay: 0.12, slideTo: 60 });
  hiss(at + 0.3, { peak: 0.35, decay: 0.06, cutoff: 1800 });
  PLUCKS.forEach((note, i) => {
    const beat = at + 0.62 + i * PLUCK_SECONDS + (i >= 4 ? PLUCK_SECONDS : 0);
    tone('triangle', midi(note), beat, { peak: 0.3, decay: 0.22, cutoff: 2600 });
    tone('sine', midi(note - 12), beat, { peak: 0.18, decay: 0.16 });
  });
  let open = true;
  const stop = () => {
    if (open) close(0.15);
    open = false;
  };
  const timer = window.setTimeout(stop, TAIL_MS);
  return () => {
    window.clearTimeout(timer);
    stop();
  };
}
