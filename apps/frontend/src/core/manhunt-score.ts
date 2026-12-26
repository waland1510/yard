import { createSynth } from './synth';
import type { ThemeName } from './theme-registry';

export interface ManhuntScore {
  /** One lub-dub. Strength runs from 0 to 1. */
  heartbeat: (strength: number) => void;
  /** The sound of this world's pursuers closing in. */
  siren: (theme: ThemeName) => void;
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
    siren: (theme) => {
      const start = audio.currentTime;
      if (theme === 'harry-potter') {
        // A gust whips past, with a high, glassy tail.
        hiss(start, { peak: 0.32, cutoff: 620, attack: 0.75, decay: 1.8 });
        for (const f of [1240, 1270, 2410])
          tone('sine', f, start, { peak: 0.065, slideTo: f * 0.43, attack: 0.95, decay: 1.7 });
        return;
      }
      if (theme === 'barbie') {
        // Paparazzi shutters and the rising whine of the flash recharging.
        for (const delay of [0, 0.33, 1.15, 1.38]) {
          hiss(start + delay, { peak: 0.36, decay: 0.045, cutoff: 3800 });
          hiss(start + delay + 0.075, { peak: 0.23, decay: 0.065, cutoff: 1550 });
        }
        tone('sine', 810, start + 0.1, { peak: 0.043, attack: 0.2, slideTo: 2950, decay: 1.6 });
        return;
      }
      if (theme === 'hunger-games') {
        // A search aircraft passes overhead.
        for (const f of [86, 91, 172])
          tone('sawtooth', f, start, { peak: 0.11, cutoff: 320, attack: 1.25, slideTo: f * 0.68, decay: 2.4 });
        hiss(start, { peak: 0.26, cutoff: 440, attack: 1.5, decay: 1.95 });
        return;
      }
      if (theme === 'toronto') {
        // Double strike of a streetcar bell, followed by the brakes.
        for (const delay of [0, 0.32]) {
          for (const f of [780, 1178, 2050]) tone('sine', f, start + delay, { peak: 0.075, decay: 1.05 });
        }
        hiss(start + 0.38, { peak: 0.21, cutoff: 1820, attack: 0.43, decay: 1.1 });
        return;
      }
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
