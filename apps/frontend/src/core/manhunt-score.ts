import { createSynth } from './synth';

export interface ManhuntScore {
  /** One lub-dub. Strength runs from 0 to 1. */
  heartbeat: (strength: number) => void;
  /** A two-tone siren that comes near and passes. */
  siren: () => void;
  /** The breath held, then let go. */
  closeCall: () => void;
  stop: () => void;
}

const VOLUME = 0.55;
const SIREN_SECONDS = 5.5;
const SIREN_NOTE_SECONDS = 0.55;
const SIREN_HIGH = 930;
const SIREN_LOW = 720;

export function createManhuntScore(): ManhuntScore | null {
  const synth = createSynth(VOLUME, 'effects', 'location');
  if (!synth) return null;
  const { audio, master, tone, hiss, close } = synth;

  // Laptop and phone speakers drop the lowest octave, so each thump also has a softer body above it.
  const thump = (at: number, peak: number) => {
    tone('sine', 66, at, { peak, decay: 0.16, slideTo: 38 });
    tone('triangle', 128, at, { peak: peak * 0.45, decay: 0.09, slideTo: 70, cutoff: 320 });
  };

  return {
    heartbeat: (strength) => {
      const at = audio.currentTime + 0.01;
      thump(at, 0.75 * strength);
      thump(at + 0.21, 0.48 * strength);
    },
    siren: () => {
      const start = audio.currentTime;
      const pass = start + SIREN_SECONDS * 0.55;
      const end = start + SIREN_SECONDS;
      const horn = audio.createOscillator();
      horn.type = 'sawtooth';
      for (let i = 0; i * SIREN_NOTE_SECONDS < SIREN_SECONDS; i++) {
        const at = start + i * SIREN_NOTE_SECONDS;
        // Pitched up as it approaches and down once it has gone by.
        horn.frequency.setValueAtTime((i % 2 ? SIREN_LOW : SIREN_HIGH) * (at < pass ? 1.03 : 0.95), at);
      }
      const streets = audio.createBiquadFilter();
      streets.type = 'lowpass';
      streets.frequency.setValueAtTime(500, start);
      streets.frequency.linearRampToValueAtTime(1700, pass);
      streets.frequency.linearRampToValueAtTime(450, end);
      const swell = audio.createGain();
      swell.gain.setValueAtTime(0.0001, start);
      swell.gain.exponentialRampToValueAtTime(0.12, pass);
      swell.gain.exponentialRampToValueAtTime(0.0001, end);
      const side = audio.createStereoPanner();
      side.pan.setValueAtTime(-0.8, start);
      side.pan.linearRampToValueAtTime(0.8, end);
      horn.connect(streets).connect(swell).connect(side).connect(master);
      horn.start(start);
      horn.stop(end);
    },
    closeCall: () => {
      const at = audio.currentTime;
      tone('sine', 104, at, { peak: 0.8, decay: 1.5, slideTo: 27 });
      hiss(at, { peak: 0.2, attack: 0.02, decay: 0.7, cutoff: 500 });
      thump(at + 1.05, 0.7);
      thump(at + 1.3, 0.45);
      hiss(at + 1.75, { peak: 0.12, attack: 0.25, decay: 0.8, cutoff: 1500 });
    },
    stop: () => close(0.4),
  };
}
