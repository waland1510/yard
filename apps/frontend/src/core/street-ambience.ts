import { createSynth, midi, type Synth } from './synth';
import type { ThemeName } from './theme-registry';

export interface Street {
  node: number;
  theme: ThemeName;
  /** Mr. X's own siren warns him that the police are near, so his streets never have a stray one. */
  siren: boolean;
}

export interface StreetAmbience {
  /** Browsers hold sound back until the first click or key press; call this from one. */
  wake: () => void;
  stop: () => void;
}

export type StreetSound =
  | 'bell'
  | 'bicycle'
  | 'car'
  | 'chirps'
  | 'drips'
  | 'footsteps'
  | 'owl'
  | 'pigeons'
  | 'pub'
  | 'siren'
  | 'sprinkler'
  | 'train'
  | 'waves';

const VOLUME = 0.038;
const FADE_IN_SECONDS = 2.5;
const FADE_OUT_SECONDS = 0.5;
const FIRST_SOUND_MS = 900;
/** Longer than any one sound, because they share a place on the pavement. */
const GAP_MS = { least: 6800, spread: 3600 };
const SOUNDS_PER_STREET = 4;

const TOWN: Record<ThemeName, readonly StreetSound[]> = {
  classic: ['bell', 'bicycle', 'chirps', 'drips', 'pigeons', 'pub', 'siren'],
  'harry-potter': ['bell', 'drips', 'owl', 'pub', 'train'],
  barbie: ['bicycle', 'chirps', 'sprinkler', 'waves'],
};
const EVERYWHERE: readonly StreetSound[] = ['footsteps', 'car'];

export function seededRandom(seed: number): () => number {
  let state = Math.imul(seed + 1, 0x9e3779b1);
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 2 ** 32;
  };
}

/** What can be heard at a stop. The same every time, so a street becomes familiar. */
export function streetSounds({ node, theme, siren }: Street): readonly StreetSound[] {
  const random = seededRandom(node);
  const own = TOWN[theme]
    .filter((sound) => siren || sound !== 'siren')
    .map((sound) => ({ sound, rank: random() }))
    .sort((a, b) => a.rank - b.rank)
    .map(({ sound }) => sound);
  return [...EVERYWHERE, ...own.slice(0, SOUNDS_PER_STREET - EVERYWHERE.length)];
}

type Side = -1 | 1;
interface Corner extends Pick<Synth, 'tone' | 'hiss'> {
  /** Sends whatever plays next from one side of the street to the other. */
  cross: (at: number, side: Side, seconds: number) => void;
  random: () => number;
}

const SOUNDS: Record<StreetSound, (corner: Corner, at: number, side: Side) => void> = {
  footsteps: ({ tone, hiss, cross, random }, at, side) => {
    const steps = 9;
    const stride = 0.46 + random() * 0.14;
    cross(at, side, steps * stride);
    for (let i = 0; i < steps; i++) {
      const near = Math.sin(((i + 1) / (steps + 1)) * Math.PI);
      const step = at + i * stride + random() * 0.02;
      tone('sine', i % 2 ? 176 : 194, step, { peak: 0.3 * near, decay: 0.05, slideTo: 110 });
      hiss(step, { peak: 0.36 * near, decay: 0.03, cutoff: i % 2 ? 1500 : 1750 });
      hiss(step + 0.07, { peak: 0.12 * near, decay: 0.04, cutoff: 900 });
    }
  },
  car: ({ hiss, tone, cross }, at, side) => {
    cross(at, side, 4.4);
    hiss(at, { peak: 0.5, attack: 2.1, decay: 2.6, cutoff: 480 });
    hiss(at + 0.2, { peak: 0.13, attack: 1.9, decay: 1.7, cutoff: 2300 });
    tone('sawtooth', 74, at, { peak: 0.2, attack: 2.1, decay: 2.4, cutoff: 190, slideTo: 58 });
  },
  chirps: ({ tone, cross, random }, at, side) => {
    cross(at, side, 0.1);
    for (let phrase = 0; phrase < 3; phrase++) {
      const start = at + phrase * (0.7 + random() * 0.4);
      const pitch = 2700 + random() * 900;
      for (let note = 0; note < 3 + Math.floor(random() * 3); note++) {
        tone('sine', pitch * (1 + random() * 0.24), start + note * 0.11, {
          peak: 0.1,
          attack: 0.01,
          decay: 0.07,
          slideTo: pitch * (0.8 + random() * 0.5),
        });
      }
    }
  },
  pigeons: ({ tone, cross }, at, side) => {
    cross(at, side, 0.1);
    for (const [when, length, pitch] of [
      [0, 0.22, 420],
      [0.3, 0.5, 505],
      [0.92, 0.3, 430],
      [1.9, 0.22, 410],
      [2.2, 0.52, 492],
    ]) {
      tone('triangle', pitch, at + when, {
        peak: 0.2,
        attack: length * 0.4,
        decay: length,
        cutoff: 700,
        slideTo: pitch * 0.86,
      });
    }
  },
  pub: ({ tone, hiss, cross, random }, at, side) => {
    cross(at, side, 0.1);
    hiss(at, { peak: 0.2, decay: 0.04, cutoff: 1300 });
    tone('sawtooth', 310, at + 0.05, { peak: 0.03, attack: 0.2, decay: 0.26, cutoff: 1400, slideTo: 430 });
    hiss(at + 0.2, { peak: 0.4, attack: 0.5, decay: 2.6, cutoff: 620 });
    [60, 64, 67, 72, 69, 67, 64, 65].forEach((key, i) => {
      tone('triangle', midi(key), at + 0.4 + i * 0.27, { peak: 0.17, attack: 0.02, decay: 0.24, cutoff: 1150 });
    });
    for (let laugh = 0; laugh < 6; laugh++) {
      tone('sawtooth', 170 + random() * 150, at + 1.1 + laugh * 0.15, {
        peak: 0.1,
        attack: 0.03,
        decay: 0.1,
        cutoff: 760,
      });
    }
    tone('sine', 96, at + 3, { peak: 0.46, decay: 0.14, slideTo: 50 });
    hiss(at + 3, { peak: 0.18, decay: 0.06, cutoff: 700 });
  },
  siren: ({ tone, cross }, at, side) => {
    cross(at, side, 6);
    for (let i = 0; i < 10; i++) {
      const near = Math.sin(((i + 1) / 11) * Math.PI);
      tone('triangle', i % 2 ? 640 : 835, at + i * 0.6, { peak: 0.12 * near, attack: 0.05, decay: 0.58, cutoff: 900 });
    }
  },
  drips: ({ tone, hiss, cross, random }, at, side) => {
    cross(at, side, 0.1);
    let drop = at;
    for (let i = 0; i < 8; i++) {
      const pitch = 900 + random() * 900;
      tone('sine', pitch, drop, { peak: 0.13, attack: 0.002, decay: 0.07, slideTo: pitch * 1.7 });
      hiss(drop, { peak: 0.05, decay: 0.03, cutoff: 3800 });
      drop += 0.25 + random() * 0.55;
    }
  },
  bicycle: ({ tone, hiss, cross }, at, side) => {
    cross(at, side, 2.6);
    for (const ring of [0.3, 0.42, 0.54, 1.1, 1.22]) {
      tone('sine', 2480, at + ring, { peak: 0.09, attack: 0.002, decay: 0.3 });
      tone('sine', 3730, at + ring, { peak: 0.05, attack: 0.002, decay: 0.2 });
    }
    for (let click = 0; click < 24; click++) hiss(at + click * 0.1, { peak: 0.05, decay: 0.012, cutoff: 4600 });
  },
  bell: ({ tone, cross }, at, side) => {
    cross(at, side, 0.1);
    for (let toll = 0; toll < 3; toll++) {
      for (const [ratio, share] of [
        [0.5, 0.5],
        [1, 1],
        [1.19, 0.4],
        [2.01, 0.25],
      ]) {
        tone('sine', 392 * ratio, at + toll * 1.6, { peak: 0.13 * share, attack: 0.01, decay: 2.2 });
      }
    }
  },
  owl: ({ tone, cross }, at, side) => {
    cross(at, side, 0.1);
    for (const [when, length] of [
      [0, 0.5],
      [0.95, 0.16],
      [1.2, 0.16],
      [1.45, 0.9],
    ]) {
      tone('sine', 388, at + when, { peak: 0.24, attack: length * 0.3, decay: length, slideTo: 352 });
    }
  },
  train: ({ tone, hiss, cross }, at, side) => {
    cross(at, side, 4);
    for (const [when, length] of [
      [0, 0.6],
      [0.8, 1.6],
    ]) {
      for (const key of [70, 73, 77]) {
        tone('triangle', midi(key), at + when, { peak: 0.07, attack: 0.12, decay: length, cutoff: 1300 });
      }
      hiss(at + when, { peak: 0.09, attack: 0.1, decay: length, cutoff: 1700 });
    }
  },
  sprinkler: ({ hiss, cross }, at, side) => {
    cross(at, side, 3);
    for (let tick = 0; tick < 18; tick++) hiss(at + tick * 0.15, { peak: 0.18, decay: 0.05, cutoff: 5200 });
  },
  waves: ({ hiss, cross }, at, side) => {
    cross(at, side, 5);
    hiss(at, { peak: 0.5, attack: 1.7, decay: 2.4, cutoff: 560 });
    hiss(at + 1.1, { peak: 0.2, attack: 0.9, decay: 2.2, cutoff: 2600 });
  },
};

/** The quiet life of an ordinary street. Null where audio is unavailable. */
export function startStreetAmbience(street: Street): StreetAmbience | null {
  const synth = createSynth(VOLUME, 'effects', 'location');
  if (!synth) return null;
  const { audio, master } = synth;
  const random = seededRandom(street.node * 31 + 7);
  const sounds = streetSounds(street);

  const pavement = audio.createStereoPanner();
  pavement.connect(master);
  const traffic = synth.noiseBed(150 + random() * 150);
  const air = synth.noiseBed(700 + random() * 500);
  traffic.gain.setTargetAtTime(0.34 + random() * 0.18, audio.currentTime, FADE_IN_SECONDS / 3);
  air.gain.setTargetAtTime(0.025 + random() * 0.025, audio.currentTime, FADE_IN_SECONDS / 3);

  const corner: Corner = {
    random,
    tone: (type, pitch, at, shape) => synth.tone(type, pitch, at, { ...shape, out: pavement }),
    hiss: (at, shape) => synth.hiss(at, { ...shape, out: pavement }),
    cross: (at, side, seconds) => {
      pavement.pan.cancelScheduledValues(at);
      pavement.pan.setValueAtTime(side * 0.75, at);
      pavement.pan.linearRampToValueAtTime(seconds > 1 ? side * -0.75 : side * 0.75, at + seconds);
    },
  };

  let last: StreetSound | null = null;
  let timer = window.setTimeout(function play() {
    if (audio.state === 'running') {
      const others = sounds.filter((sound) => sound !== last);
      last = others[Math.floor(random() * others.length)];
      SOUNDS[last](corner, audio.currentTime + 0.05, random() < 0.5 ? -1 : 1);
    }
    timer = window.setTimeout(play, GAP_MS.least + random() * GAP_MS.spread);
  }, FIRST_SOUND_MS);

  let stopped = false;
  return {
    wake: () => {
      if (!stopped) void audio.resume().catch(() => undefined);
    },
    stop: () => {
      if (stopped) return;
      stopped = true;
      window.clearTimeout(timer);
      synth.close(FADE_OUT_SECONDS);
    },
  };
}
