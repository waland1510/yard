import { chord, writeMelody } from './chase-tunes';
import { shuffledLine } from './dialogue';
import { createSynth, midi } from './synth';

export type TitleSound = 'bus' | 'step' | 'hat' | 'door' | 'cab-leaves' | 'cab-arrives' | 'bell';

export interface TitleScore {
  /** Browsers hold sound back until the first click or key press; call this from one. */
  resume: () => void;
  /** Quieter while the player is filling in the setup steps. */
  setHushed: (hushed: boolean) => void;
  play: (sound: TitleSound) => void;
  stop: () => void;
}

const SILENT: TitleScore = {
  resume: () => undefined,
  setHushed: () => undefined,
  play: () => undefined,
  stop: () => undefined,
};

const VOLUME = 0.5;
const HUSHED = 0.4;
const BEAT = 60 / 84;
const SWING = 2 / 3;
const LOOKAHEAD_SECONDS = 0.25;
const CHORUS_BEATS = 32;
const FADE_SECONDS = 0.9;

type Horn = readonly (readonly [beat: number, key: number, beats: number])[];

/** Eight bars: one bass note per beat, one chord per bar. */
interface Chorus {
  chords: string;
  bass: readonly number[];
  horn?: Horn;
}

const SIGNATURE: Horn = [
  [2 + SWING, 69, 1.2],
  [4, 74, 2.2],
  [6 + SWING, 72, 0.4],
  [7, 69, 1.4],
  [8 + SWING, 70, 1],
  [10, 67, 3.4],
  [16 + SWING, 70, 0.4],
  [17, 69, 0.8],
  [18, 67, 0.8],
  [19, 64, 1],
  [20, 61, 3],
  [24 + SWING, 64, 0.4],
  [25, 65, 4],
];
const CHORUSES: readonly Chorus[] = [
  {
    chords: 'Dm9 Dm9 Gm9 Gm9 Em7b5 A7b9 Dm9 A7b9',
    bass: [
      38, 41, 45, 48, 50, 48, 45, 41, 43, 46, 50, 53, 43, 50, 46, 43, 40, 43, 46, 50, 45, 43, 40, 37, 38, 45, 41, 40,
      33, 37, 40, 43,
    ],
    horn: SIGNATURE,
  },
  {
    chords: 'Gm9 C9 Fmaj9 Bbmaj7 Em7b5 A7b9 Dm9 A7b9',
    bass: [
      43, 46, 50, 47, 48, 46, 43, 40, 41, 45, 48, 45, 46, 50, 46, 41, 40, 43, 46, 44, 45, 43, 40, 37, 38, 41, 45, 46,
      45, 40, 37, 39,
    ],
  },
  {
    chords: 'Bbmaj7 Am9 Gm9 Dm9 Bbmaj7 Gm9 Em7b5 A7b9',
    bass: [
      46, 50, 46, 44, 45, 48, 45, 42, 43, 46, 50, 45, 38, 41, 45, 47, 46, 41, 46, 44, 43, 46, 43, 41, 40, 43, 46, 44,
      45, 43, 40, 37,
    ],
  },
];
/** What the band does with a chorus. The rain gets one in four to itself. */
const SET: readonly ('tune' | 'rhythm' | 'rain')[] = ['tune', 'rhythm', 'tune', 'rain'];

/** The menu's own tune first, then a new one over other chords each time. */
function chorusFor(turn: number, seed: string): { bass: readonly number[]; harmony: number[][]; horn: Horn } {
  const { chords, bass, horn } = turn ? shuffledLine(CHORUSES, turn, seed) : CHORUSES[0];
  const harmony = chords.split(' ').map((name) => chord(name));
  const halves = [harmony.slice(0, 4), harmony.slice(4)];
  const written = halves.flatMap((half, i) =>
    writeMelody(half, 0, `${seed}:${turn}:${i}`).flatMap((notes, bar) =>
      notes.map(([beat, key, beats]) => [(i * 4 + bar) * 4 + beat, key, beats] as const)
    )
  );
  return { bass, harmony: harmony.map(({ keys }) => [...keys]), horn: (turn ? undefined : horn) ?? written };
}

export function createTitleScore(onRunning: (running: boolean) => void): TitleScore {
  const synth = createSynth(VOLUME);
  if (!synth) return SILENT;
  const { audio, master, track, tone, hiss, noiseBed } = synth;
  const now = () => audio.currentTime;
  const band = audio.createGain();
  const street = audio.createGain();
  band.connect(track('music'));
  street.connect(master);

  const rain = noiseBed(4200);
  const downpour = noiseBed(700);
  const engine = noiseBed(150);
  let hushed = false;
  let beat = 0;
  const seed = String(Math.random());
  let tunes = 0;
  let { bass, harmony, horn } = chorusFor(tunes, seed);
  let nextAt = now() + 0.6;
  let stopped = false;

  function level() {
    band.gain.setTargetAtTime(hushed ? HUSHED : 1, now(), 0.5);
    street.gain.setTargetAtTime(hushed ? 0 : 1, now(), 0.4);
    rain.gain.setTargetAtTime(hushed ? 0.012 : 0.04, now(), 0.6);
    downpour.gain.setTargetAtTime(hushed ? 0.015 : 0.05, now(), 0.6);
  }
  level();

  function playBeat(at: number) {
    const inChorus = beat % CHORUS_BEATS;
    const plan = SET[Math.floor(beat / CHORUS_BEATS) % SET.length];
    if (inChorus === 0 && plan === 'tune' && beat > 0) {
      tunes += 1;
      ({ bass, harmony, horn } = chorusFor(tunes, seed));
    }
    if (plan === 'rain') return;
    const swung = at + BEAT * SWING;
    const note = midi(bass[inChorus]);
    tone('triangle', note, at, { out: band, peak: 0.42, attack: 0.012, decay: BEAT * 1.05, cutoff: 520 });
    tone('sine', note, at, { out: band, peak: 0.3, attack: 0.01, decay: BEAT * 0.9 });

    hiss(at, { out: band, peak: 0.05, attack: 0.05, decay: 0.24, cutoff: 5200 });
    if (inChorus % 2 === 1) {
      hiss(at, { out: band, peak: 0.075, decay: 0.09, cutoff: 7600 });
      hiss(swung, { out: band, peak: 0.035, decay: 0.07, cutoff: 7600 });
    }

    const bar = Math.floor(inChorus / 4);
    const stab = inChorus % 4 === 1 ? swung : inChorus % 8 === 0 ? at : null;
    if (stab !== null) {
      for (const key of harmony[bar]) {
        tone('sine', midi(key), stab, { out: band, peak: 0.06, attack: 0.012, decay: 1.5 });
        tone('triangle', midi(key + 12), stab, { out: band, peak: 0.012, attack: 0.008, decay: 0.5, cutoff: 2400 });
      }
    }

    if (plan === 'rhythm') return;
    for (const [on, key, beats] of horn) {
      if (Math.floor(on) !== inChorus) continue;
      const start = at + (on - inChorus) * BEAT;
      tone('sawtooth', midi(key), start, { out: band, peak: 0.075, attack: 0.07, decay: beats * BEAT, cutoff: 1150 });
      tone('sine', midi(key), start, { out: band, peak: 0.05, attack: 0.09, decay: beats * BEAT });
    }
  }

  const timer = window.setInterval(() => {
    if (audio.state !== 'running') return;
    if (nextAt < now()) nextAt = now() + 0.05;
    while (nextAt < now() + LOOKAHEAD_SECONDS) {
      playBeat(nextAt);
      nextAt += BEAT;
      beat += 1;
    }
  }, 60);

  function drive(peak: number, rise: number, fall: number) {
    const at = now();
    engine.gain.cancelScheduledValues(at);
    engine.gain.setTargetAtTime(peak, at, rise / 3);
    engine.gain.setTargetAtTime(0, at + rise, fall / 3);
    hiss(at, { out: street, peak: peak * 0.3, attack: rise, decay: fall, cutoff: 1500 });
  }

  const SOUNDS: Record<TitleSound, () => void> = {
    bus: () => {
      drive(0.55, 1.5, 2.2);
      tone('sawtooth', 74, now(), { out: street, peak: 0.12, attack: 1.4, decay: 2, cutoff: 260, slideTo: 52 });
    },
    step: () => {
      hiss(now(), { out: street, peak: 0.16, decay: 0.05, cutoff: 1700 });
      hiss(now() + 0.05, { out: street, peak: 0.05, decay: 0.12, cutoff: 4600 });
    },
    hat: () => {
      for (const [i, key] of [77, 81, 84].entries()) {
        tone('sine', midi(key), now() + i * 0.09, { out: street, peak: 0.07, decay: 1.4 });
      }
    },
    door: () => {
      tone('sine', 110, now(), { out: street, peak: 0.6, decay: 0.16, slideTo: 45 });
      hiss(now(), { out: street, peak: 0.28, decay: 0.07, cutoff: 1100 });
    },
    'cab-leaves': () => drive(0.32, 0.8, 3),
    'cab-arrives': () => drive(0.28, 3.4, 1.4),
    bell: () => {
      // The partials that make Big Ben sound like a bell, heard from across the river.
      for (const [ratio, peak, decay] of [
        [0.5, 0.1, 6],
        [1, 0.13, 5],
        [1.2, 0.07, 3.6],
        [1.5, 0.04, 2.6],
        [2, 0.05, 2],
      ]) {
        tone('sine', 165 * ratio, now(), { out: street, peak, attack: 0.02, decay });
      }
    },
  };

  const report = () => {
    if (!stopped) onRunning(audio.state === 'running');
  };
  audio.addEventListener('statechange', report);
  report();
  let wanted = false;
  const wake = () => void audio.resume().catch(() => undefined);
  const followTab = () => {
    if (document.hidden) void audio.suspend().catch(() => undefined);
    else if (wanted) wake();
  };
  document.addEventListener('visibilitychange', followTab);

  return {
    resume: () => {
      if (stopped) return;
      wanted = true;
      wake();
    },
    setHushed: (next) => {
      hushed = next;
      level();
    },
    play: (sound) => {
      // Sounds asked for while the browser is blocking audio would all go off at once later.
      if (!stopped && !hushed && audio.state === 'running') SOUNDS[sound]();
    },
    stop: () => {
      if (stopped) return;
      stopped = true;
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', followTab);
      synth.close(FADE_SECONDS);
    },
  };
}
