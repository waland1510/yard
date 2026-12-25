import type { LandmarkScene } from '../map-data';
import { seededRandom } from '../street-ambience';
import { type Corner, cornerOf, type Side } from '../street-corner';
import { createSynth, type Synth } from '../synth';
import type { Instrument } from './instruments';

/** Endless noise: wind, water, rain, a crowd. */
export interface Bed {
  cutoff: number;
  level: number;
  /** How much of it comes and goes (0..1), and how many seconds that takes. */
  swell?: readonly [share: number, seconds: number];
}

/** Something heard once in a while. It must be over in `LONGEST_VOICE` seconds. */
export type Voice = (corner: Corner, at: number, side: Side) => void;

/** Notes at even steps through the bar: a MIDI key, a chord, or nothing. */
export type Bar = readonly (number | readonly number[] | null)[];

export interface Part {
  play: Instrument;
  level: number;
  /** How long a note rings, in steps. */
  hold?: number;
  bars: readonly Bar[];
}

export interface Tune {
  /** Seconds in a bar. */
  bar: number;
  parts: readonly Part[];
}

export interface SoundScene {
  beds: readonly Bed[];
  voices: readonly Voice[];
  tune?: Tune;
}

export type SoundScenes = Record<LandmarkScene, SoundScene>;

export const LONGEST_VOICE = 5;
const VOLUME = 0.09;
const BED_SHARE = 0.5;
const VOICE_SHARE = 3;
const FADE_IN_SECONDS = 1.6;
const FADE_OUT_SECONDS = 0.35;
const FIRST_VOICE_MS = 700;
const GAP_MS = { least: LONGEST_VOICE * 1000 + 300, spread: 2600 };
const LOOK_AHEAD = 0.4;
const ASLEEP_MS = 400;

export const barsIn = ({ parts }: Tune) => Math.max(...parts.map(({ bars }) => bars.length));

function playBar({ bar, parts }: Tune, index: number, at: number, synth: Synth, out: AudioNode) {
  for (const { play, level, hold = 1, bars } of parts) {
    const notes = bars[index % bars.length];
    const step = bar / notes.length;
    notes.forEach((keys, i) => {
      if (keys === null) return;
      for (const key of [keys].flat()) play({ synth, out, at: at + i * step, key, seconds: step * hold, level });
    });
  }
}

/** Keeps one bar ahead of the listener, so that a tune needs no buffer mixed beforehand. */
function perform(tune: Tune, synth: Synth, elapsed: number) {
  const { audio } = synth;
  const loop = barsIn(tune) * tune.bar;
  const out = audio.createGain();
  out.gain.value = 0;
  out.connect(synth.master);
  out.gain.setTargetAtTime(1, audio.currentTime, FADE_IN_SECONDS / 3);
  const origin = audio.currentTime + 0.1 - (elapsed % loop);
  let next = Math.ceil((elapsed % loop) / tune.bar);
  let timer = 0;
  const ahead = () => {
    if (audio.state !== 'running') {
      timer = window.setTimeout(ahead, ASLEEP_MS);
      return;
    }
    const due = Math.ceil((audio.currentTime - origin) / tune.bar);
    next = Math.max(next, due);
    const at = origin + next * tune.bar;
    playBar(tune, next % barsIn(tune), at, synth, out);
    next += 1;
    timer = window.setTimeout(ahead, Math.max(0, at + tune.bar - LOOK_AHEAD - audio.currentTime) * 1000);
  };
  ahead();
  return () => window.clearTimeout(timer);
}

function layBed(synth: Synth, { cutoff, level: given, swell }: Bed) {
  const { audio } = synth;
  const level = given * BED_SHARE;
  const { gain } = synth.noiseBed(cutoff);
  gain.setTargetAtTime(level, audio.currentTime, FADE_IN_SECONDS / 3);
  if (!swell) return;
  const [share, seconds] = swell;
  const tide = audio.createOscillator();
  tide.frequency.value = 1 / seconds;
  const depth = audio.createGain();
  depth.gain.value = 0;
  depth.gain.setTargetAtTime(level * share, audio.currentTime, FADE_IN_SECONDS / 3);
  tide.connect(depth).connect(gain);
  tide.start();
}

/** Returns what stops it, or nothing where audio is unavailable. */
export function startSoundScene(scene: SoundScene, seed: number, elapsed: number): (() => void) | undefined {
  const synth = createSynth(VOLUME, 'effects', 'location');
  if (!synth) return;
  const { audio } = synth;
  const random = seededRandom(seed);
  for (const bed of scene.beds) layBed(synth, bed);
  const endTune = scene.tune ? perform(scene.tune, synth, elapsed) : undefined;

  const voices = audio.createGain();
  voices.gain.value = VOICE_SHARE;
  voices.connect(synth.master);
  const corner = cornerOf(synth, random, voices);
  let last: Voice | null = null;
  let timer = window.setTimeout(function play() {
    if (audio.state === 'running') {
      const others = scene.voices.length > 1 ? scene.voices.filter((voice) => voice !== last) : scene.voices;
      last = others[Math.floor(random() * others.length)];
      last(corner, audio.currentTime + 0.05, random() < 0.5 ? -1 : 1);
    }
    timer = window.setTimeout(play, GAP_MS.least + random() * GAP_MS.spread);
  }, FIRST_VOICE_MS);

  let stopped = false;
  return () => {
    if (stopped) return;
    stopped = true;
    window.clearTimeout(timer);
    endTune?.();
    synth.close(FADE_OUT_SECONDS);
  };
}
