import {
  brass,
  cello,
  ePiano,
  fiddle,
  harp,
  type Instrument,
  organ,
  squeezebox,
  steelPan,
  synthPad,
} from './ambience/instruments';
import type { Soloist } from './chase-tunes';
import { midi, type Synth } from './synth';

export type Voice =
  Soloist | 'bass' | 'swish' | 'tap' | 'pad' | 'strings' | 'pulse' | 'kick' | 'snare' | 'clock' | 'inhale';

export interface Note {
  voice: Voice;
  /** Where it falls in the bar, and how long it rings, both in beats. */
  beat: number;
  beats: number;
  /** MIDI key; 0 for the drums. */
  key: number;
  /** 0 to 1, within what its voice can do. */
  level: number;
}

export interface Band {
  /** Everybody goes through this one. */
  out: GainNode;
  play: (note: Note, at: number, beatSeconds: number, tension: number) => void;
}

const ECHO_SECONDS = 0.41;

const guitar: Instrument = ({ synth: { tone }, out, at, key, seconds, level }) => {
  tone('sawtooth', midi(key), at, { peak: level, attack: 0.003, decay: seconds + 0.7, cutoff: 1300, out });
  tone('triangle', midi(key) * 2, at, { peak: level * 0.3, attack: 0.003, decay: 0.3, cutoff: 3000, out });
};
const reed: Instrument = ({ synth: { tone }, out, at, key, seconds, level }) => {
  tone('square', midi(key), at, { peak: level, attack: 0.05, decay: seconds, cutoff: 950, out });
  tone('sine', midi(key), at, { peak: level * 0.8, attack: 0.07, decay: seconds, out });
};

/** Each guest with the level that seats it beside the vibraphone. */
const GUESTS: Record<Exclude<Soloist, 'horn' | 'vibes'>, readonly [Instrument, number]> = {
  piano: [ePiano, 0.2],
  guitar: [guitar, 0.23],
  reed: [reed, 0.1],
  harp: [harp, 0.22],
  fiddle: [fiddle, 0.2],
  accordion: [squeezebox, 0.18],
  pan: [steelPan, 0.16],
  organ: [organ, 0.13],
  brass: [brass, 0.2],
  cello: [cello, 0.18],
  synth: [synthPad, 0.3],
};

export function createBand(synth: Synth): Band {
  const { audio, tone, hiss } = synth;
  const out = audio.createGain();
  out.connect(synth.master);
  const echo = audio.createDelay(1);
  echo.delayTime.value = ECHO_SECONDS;
  const repeat = audio.createGain();
  repeat.gain.value = 0.3;
  echo.connect(repeat).connect(echo);
  repeat.connect(out);
  const trumpetMute = audio.createBiquadFilter();
  trumpetMute.type = 'bandpass';
  trumpetMute.frequency.value = 1250;
  trumpetMute.Q.value = 0.9;
  trumpetMute.connect(out);
  trumpetMute.connect(echo);
  const room = audio.createGain();
  room.connect(out);
  room.connect(echo);

  function play({ voice, beats, key, level: written }: Note, at: number, beatSeconds: number, tension: number) {
    const length = beats * beatSeconds;
    const pitch = midi(key);
    const level = written * (0.7 + 0.6 * tension);
    switch (voice) {
      case 'bass':
        tone('triangle', pitch, at, { out, peak: 0.28 * level, attack: 0.012, decay: length, cutoff: 900 });
        tone('sine', pitch, at, { out, peak: 0.14 * level, attack: 0.01, decay: length * 0.9 });
        return;
      case 'swish':
        hiss(at, { out, peak: 0.1 * level, attack: 0.06, decay: 0.26, cutoff: 5200 });
        return;
      case 'tap':
        hiss(at, { out, peak: 0.15 * level, decay: 0.09, cutoff: 7400 });
        return;
      case 'vibes':
        tone('sine', pitch, at, { out: room, peak: 0.2 * level, attack: 0.006, decay: length + 0.8 });
        // A slightly sharp twin beats against the first, like the motor of a real vibraphone.
        tone('sine', pitch + 4.5, at, { out: room, peak: 0.11 * level, attack: 0.006, decay: length + 0.6 });
        tone('sine', pitch * 4, at, { out: room, peak: 0.036 * level, decay: 0.3 });
        return;
      case 'horn':
        tone('sawtooth', pitch, at, {
          out: trumpetMute,
          peak: 0.36 * level,
          attack: 0.07,
          decay: length,
          cutoff: 2400,
        });
        return;
      case 'pad':
        tone('sawtooth', pitch, at, {
          out,
          peak: 0.08 * level,
          attack: length * 0.35,
          decay: length * 0.8,
          cutoff: 420 + tension * 500,
        });
        return;
      case 'strings':
        tone('sawtooth', pitch, at, {
          out,
          peak: 0.07 * level,
          attack: length * 0.4,
          decay: length * 0.7,
          cutoff: 2200,
        });
        return;
      case 'pulse':
        tone('sawtooth', pitch, at, { out, peak: 0.2 * level, decay: length, cutoff: 500 + tension * 2400 });
        return;
      case 'kick':
        tone('sine', 105, at, { out, peak: 0.4 * level, decay: 0.18, slideTo: 42 });
        return;
      case 'snare':
        hiss(at, { out, peak: 0.24 * level, decay: 0.12, cutoff: 1900 });
        return;
      case 'clock':
        hiss(at, { out, peak: 0.24 * level, decay: 0.025, cutoff: 3600 });
        tone('sine', written > 0.7 ? 1900 : 1500, at, { out, peak: 0.045 * level, decay: 0.04 });
        return;
      case 'inhale':
        hiss(at, { out, peak: 0.13 * level, attack: length, decay: 0.12, cutoff: 1400 });
        return;
      default: {
        const [instrument, share] = GUESTS[voice];
        instrument({ synth, out: room, at, key, seconds: length, level: level * share });
      }
    }
  }

  return { out, play };
}
