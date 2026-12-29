import { createBand, type Note } from './chase-band';
import {
  answerTurn,
  BEATS_PER_BAR,
  beatSeconds,
  chapterAt,
  chordAt,
  composeBar,
  type MusicCue,
  tensionAt,
} from './chase-music-composer';
import { barsIn, type Chapter, PHRASE_BARS, tuneFor } from './chase-tunes';
import { createSynth } from './synth';
import type { ThemeName } from './theme-registry';

export interface ChaseMusic {
  /** Heard from the next bar on, never in the middle of one. */
  setCue: (cue: MusicCue) => void;
  /** Fades out and sleeps, or wakes and starts a fresh bar. */
  setPlaying: (playing: boolean) => void;
  /** Browsers hold sound back until the first click or key press; call this from one. */
  wake: () => void;
  yourTurn: () => void;
  stop: () => void;
}

export interface SetList {
  theme: ThemeName;
  seed: string;
  /** How many tunes this player has heard in the chapter so far, counted across games. */
  next: (chapter: Chapter) => number;
}

const VOLUME = 0.066;
const LOOKAHEAD_SECONDS = 0.25;
const TICK_MS = 60;
const FADE_OUT_SECONDS = 0.35;
const FADE_IN_SECONDS = 2.4;
/** Leaves the turn banner's own chime room to finish. */
const ANSWER_DELAY_SECONDS = 0.3;

/** The band behind the hunt. Null where audio is unavailable. */
export function createChaseMusic(first: MusicCue, { theme, seed, next: nextTurn }: SetList): ChaseMusic | null {
  const synth = createSynth(VOLUME, 'music');
  if (!synth) return null;
  const { audio } = synth;
  const now = () => audio.currentTime;
  const band = createBand(synth);
  band.out.gain.value = 0;

  let wanted = first;
  let cue = first;
  const callTune = (chapter: Chapter) => tuneFor(chapter, nextTurn(chapter), theme, seed);
  let tune = callTune(chapterAt(cue));
  let bar = 0;
  let queue: Note[] = [];
  let barAt = 0;
  let beat = beatSeconds(cue);
  let playing = false;
  let stopped = false;
  let answers = 0;
  let sleepTimer: number | undefined;

  const sound = (note: Note, at: number) => band.play(note, at, beat, tensionAt(cue));

  function newTune() {
    tune = callTune(chapterAt(cue));
    bar = 0;
  }

  function openBar(at: number) {
    const { holding } = cue;
    const turned = chapterAt(cue) !== chapterAt(wanted);
    cue = wanted;
    if (turned || (!cue.holding && (holding || bar >= barsIn(tune)))) newTune();
    else if (cue.holding && !holding) bar = 0;
    barAt = at;
    beat = beatSeconds(cue);
    queue = composeBar(cue, bar, Math.random, tune).sort((a, b) => a.beat - b.beat);
    bar += 1;
  }

  function restart() {
    const resting = cue.holding || bar > tune.form.length * PHRASE_BARS;
    const samePage = chapterAt(cue) === chapterAt(wanted);
    if (bar > 0 && samePage && !resting) newTune();
    queue = [];
    barAt = now() + 0.1 - BEATS_PER_BAR * beat;
  }

  const timer = window.setInterval(() => {
    if (!playing || audio.state !== 'running') return;
    const horizon = now() + LOOKAHEAD_SECONDS;
    for (;;) {
      const next = queue[0];
      const due = barAt + (next?.beat ?? BEATS_PER_BAR) * beat;
      if (due > horizon) return;
      // After a stall the whole bar slides later, so the missed notes don't all sound at once.
      const late = Math.max(0, now() + 0.01 - due);
      if (next) {
        barAt += late;
        queue.shift();
        sound(next, due + late);
      } else {
        openBar(due + late);
      }
    }
  }, TICK_MS);

  const wake = () => {
    if (!stopped && playing) void audio.resume().catch(() => undefined);
  };
  const sleep = () => void audio.suspend().catch(() => undefined);

  return {
    setCue: (next) => {
      wanted = next;
    },
    setPlaying: (next) => {
      if (stopped || next === playing) return;
      playing = next;
      window.clearTimeout(sleepTimer);
      band.out.gain.cancelScheduledValues(now());
      band.out.gain.setTargetAtTime(next ? 1 : 0, now(), (next ? FADE_IN_SECONDS : FADE_OUT_SECONDS) / 4);
      if (next) {
        restart();
        wake();
      } else {
        sleepTimer = window.setTimeout(sleep, FADE_OUT_SECONDS * 1000);
      }
    },
    wake,
    yourTurn: () => {
      if (!playing || audio.state !== 'running') return;
      const beatsIn = Math.ceil((now() + ANSWER_DELAY_SECONDS - barAt) / beat);
      const at = barAt + beatsIn * beat;
      const harmony = chordAt(cue, Math.max(0, bar - 1), tune);
      for (const note of answerTurn(harmony, answers, tune.second)) sound(note, at + note.beat * beat);
      answers += 1;
    },
    stop: () => {
      if (stopped) return;
      stopped = true;
      window.clearInterval(timer);
      window.clearTimeout(sleepTimer);
      synth.close(FADE_OUT_SECONDS);
    },
  };
}
