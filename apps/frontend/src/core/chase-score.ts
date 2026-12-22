import { createSynth, midi } from './synth';

export type ScoreMood = 'overture' | 'chase' | 'danger' | 'street' | 'finale';

export interface ChaseScore {
  setMood: (mood: ScoreMood) => void;
  /** 0 at the start of the chase, 1 at the end; the music tightens as it climbs. */
  setTension: (tension: number) => void;
  shutter: () => void;
  slam: () => void;
  stop: () => void;
}

const SILENT: ChaseScore = {
  setMood: () => undefined,
  setTension: () => undefined,
  shutter: () => undefined,
  slam: () => undefined,
  stop: () => undefined,
};

const VOLUME = 0.55;
const LOOKAHEAD_SECONDS = 0.2;
const FADE_SECONDS = 0.6;

// Four bars of a creeping D minor line, one note per eighth. Null is a rest.
const BASS = [
  38,
  null,
  38,
  41,
  null,
  38,
  44,
  43,
  38,
  null,
  38,
  41,
  null,
  45,
  44,
  41,
  34,
  null,
  34,
  38,
  null,
  34,
  41,
  40,
  33,
  null,
  33,
  37,
  null,
  40,
  43,
  37,
];
const STABS: Record<number, readonly number[]> = {
  6: [62, 65, 69],
  14: [62, 65, 68],
  22: [58, 62, 65],
  30: [57, 61, 67],
};

export function createChaseScore(): ChaseScore {
  const synth = createSynth(VOLUME, 'music');
  if (!synth) return SILENT;
  const { audio, master, tone, hiss } = synth;
  const band = audio.createGain();
  band.connect(master);
  const inBand = { out: band };

  let mood: ScoreMood = 'overture';
  let tension = 0;
  let step = 0;
  let nextAt = audio.currentTime + 0.1;
  let stopped = false;

  function heartbeat(at: number) {
    tone('sine', 62, at, { ...inBand, peak: 0.9, decay: 0.2, slideTo: 38 });
    tone('sine', 56, at + 0.2, { ...inBand, peak: 0.6, decay: 0.24, slideTo: 34 });
  }

  function playStep(at: number, length: number) {
    const eighth = step % 32;
    if (mood === 'overture' || mood === 'finale') {
      if (eighth % 16 === 0) {
        const root = eighth === 0 ? 38 : 34;
        for (const interval of [0, 12, 19, 24, 27]) {
          tone('sawtooth', midi(root + interval), at, {
            ...inBand,
            peak: 0.075,
            attack: 0.9,
            decay: length * 15,
            cutoff: 620,
          });
        }
      }
      if (mood === 'finale' && eighth % 4 === 0) {
        tone('triangle', midi([74, 69, 65, 69, 70, 65, 62, 65][eighth / 4]), at, { ...inBand, peak: 0.14, decay: 1.6 });
      }
      return;
    }
    if (mood === 'street') {
      if (eighth % 4 === 0) hiss(at, { ...inBand, peak: 0.09, decay: 0.05, cutoff: 1900 });
      if (eighth % 16 === 0)
        tone('sawtooth', midi(38), at, { ...inBand, peak: 0.09, attack: 0.5, decay: 2.6, cutoff: 360 });
      return;
    }
    if (mood === 'danger') {
      if (eighth % 4 === 0) heartbeat(at);
      if (eighth % 8 === 0) {
        for (const note of [74, 75])
          tone('sawtooth', midi(note), at, { ...inBand, peak: 0.035, attack: 0.5, decay: 1.6, cutoff: 1900 });
      }
      return;
    }
    const note = BASS[eighth];
    if (note !== null) {
      tone('sawtooth', midi(note), at, { ...inBand, peak: 0.3, decay: length * 0.9, cutoff: 420 + tension * 900 });
      tone('sine', midi(note), at, { ...inBand, peak: 0.32, decay: length * 1.1 });
    }
    hiss(at, { ...inBand, peak: eighth % 2 ? 0.045 : 0.09, decay: 0.035 });
    if (tension > 0.3) hiss(at + length / 2, { ...inBand, peak: 0.04, decay: 0.03 });
    if (eighth % 4 === 0) tone('sine', 120, at, { ...inBand, peak: 0.62, decay: 0.17, slideTo: 42 });
    if (eighth % 8 === 4) hiss(at, { ...inBand, peak: 0.2 + tension * 0.12, decay: 0.12, cutoff: 1700 });
    for (const stab of (tension > 0.15 && STABS[eighth]) || []) {
      tone('sawtooth', midi(stab), at, {
        ...inBand,
        peak: 0.075,
        attack: 0.01,
        decay: 0.22,
        cutoff: 1500 + tension * 1600,
      });
    }
  }

  const timer = window.setInterval(() => {
    if (nextAt < audio.currentTime) nextAt = audio.currentTime + 0.02;
    while (nextAt < audio.currentTime + LOOKAHEAD_SECONDS) {
      const length = 60 / (118 + tension * 30) / 2;
      playStep(nextAt, length);
      nextAt += length;
      step += 1;
    }
  }, 50);

  return {
    setMood: (next) => {
      if (next === mood) return;
      mood = next;
      step = 0;
    },
    setTension: (value) => {
      tension = Math.min(1, Math.max(0, value));
    },
    shutter: () => {
      const at = audio.currentTime;
      hiss(at, { peak: 0.5, decay: 0.04, cutoff: 3600 });
      hiss(at + 0.09, { peak: 0.35, decay: 0.06, cutoff: 2400 });
    },
    slam: () => {
      const at = audio.currentTime;
      band.gain.setTargetAtTime(0.35, at, 0.4);
      tone('sine', 95, at, { peak: 1, decay: 0.5, slideTo: 30 });
      hiss(at, { peak: 0.7, decay: 0.16, cutoff: 900 });
    },
    stop: () => {
      if (stopped) return;
      stopped = true;
      window.clearInterval(timer);
      synth.close(FADE_SECONDS);
    },
  };
}
