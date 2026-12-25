import { DOORS_SHUT, JOURNEY_TIMING } from './journey-timing';
import type { TransportKind } from './map-data';
import { createSynth, midi, type Synth } from './synth';
import type { ThemeName } from './theme-registry';

export interface JourneyScore {
  /** The new street has appeared. How long that takes depends on the device, so the ride waits for it. */
  arrive: () => void;
  stop: () => void;
}

export interface JourneySound {
  ride: TransportKind;
  theme: ThemeName;
  hushed: boolean;
}

const VOLUME = 0.2;
const HUSHED_SHARE = 0.5;
const HUSHED_CUTOFF = 620;
const FADE_SECONDS = 0.45;

interface Engine {
  pitch: AudioParam;
  level: AudioParam;
}

interface Kit extends Pick<Synth, 'tone' | 'hiss'> {
  /** Loud bells and horns stay silent on a hidden ticket. */
  hushed: boolean;
  engine: (type: OscillatorType, pitch: number, cutoff: number, throb: number) => Engine;
  bed: (cutoff: number) => AudioParam;
}

/** Plays from `at` and returns what to play on arrival. */
type Piece = (kit: Kit, at: number) => (at: number) => void;

const glide = (param: AudioParam, at: number, value: number, seconds: number) =>
  param.setTargetAtTime(value, at, seconds / 3);

function thunk({ tone, hiss }: Kit, at: number, peak: number) {
  tone('sine', 105, at, { peak, decay: 0.17, slideTo: 44 });
  tone('triangle', 190, at, { peak: peak * 0.4, decay: 0.08, slideTo: 90, cutoff: 500 });
  hiss(at, { peak: peak * 0.5, decay: 0.07, cutoff: 850 });
}

function bell({ tone }: Kit, at: number, pitch: number, peak: number, decay = 0.7) {
  tone('sine', pitch, at, { peak, attack: 0.002, decay });
  tone('sine', pitch * 2.76, at, { peak: peak * 0.35, attack: 0.002, decay: decay * 0.4, cutoff: 9000 });
  tone('sine', pitch * 5.4, at, { peak: peak * 0.12, attack: 0.002, decay: decay * 0.15, cutoff: 12000 });
}

function rainAndWipers(kit: Kit, at: number, seconds: number) {
  for (let i = 0; i < seconds * 14; i++) {
    const drop = at + (i + Math.random()) / 14;
    kit.hiss(drop, { peak: 0.05 + Math.random() * 0.07, decay: 0.02, cutoff: 3000 + Math.random() * 4500 });
  }
  for (let wipe = at; wipe < at + seconds; wipe += 0.9) {
    kit.hiss(wipe, { peak: 0.1, attack: 0.16, decay: 0.24, cutoff: 1250 });
    kit.tone('sine', 120, wipe + 0.4, { peak: 0.09, decay: 0.07, slideTo: 80 });
  }
}

function gull({ tone }: Kit, at: number, peak: number, pitch: number) {
  for (let cry = 0; cry < 3; cry++) {
    const start = at + cry * 0.27;
    tone('sawtooth', pitch * 0.72, start, {
      peak: peak * 0.6,
      attack: 0.03,
      decay: 0.07,
      cutoff: 2600,
      slideTo: pitch,
    });
    tone('sawtooth', pitch, start + 0.08, { peak, attack: 0.02, decay: 0.2, cutoff: 2800, slideTo: pitch * 0.66 });
  }
}

function shipHorn({ tone }: Kit, at: number, peak: number) {
  for (const [pitch, share] of [
    [98, 1],
    [147, 0.7],
    [98.7, 0.6],
  ]) {
    tone('sawtooth', pitch, at, { peak: peak * share, attack: 0.14, decay: 1.5, cutoff: 460 });
    tone('sawtooth', pitch, at + 0.55, { peak: peak * share * 0.22, attack: 0.2, decay: 1.5, cutoff: 300 });
  }
}

function water(kit: Kit, at: number, level: number) {
  const swell = kit.bed(420);
  const spray = kit.bed(2100);
  for (let wave = 0; wave < 8; wave++) {
    glide(swell, at + wave * 0.85, level, 0.4);
    glide(swell, at + wave * 0.85 + 0.4, level * 0.4, 0.5);
    glide(spray, at + wave * 0.85 + 0.15, level * 0.35, 0.25);
    glide(spray, at + wave * 0.85 + 0.4, level * 0.07, 0.5);
  }
}

function sparkle({ tone }: Kit, at: number, keys: readonly number[], peak: number, step = 0.06) {
  keys.forEach((key, i) => {
    tone('sine', midi(key), at + i * step, { peak, attack: 0.003, decay: 0.55 });
    tone('sine', midi(key) * 3, at + i * step, { peak: peak * 0.2, attack: 0.003, decay: 0.16, cutoff: 12000 });
  });
}

const blackCab: Piece = (kit, at) => {
  const { tone, hiss, hushed } = kit;
  const diesel = kit.engine('sawtooth', 41, 240, 20.5);
  const clatter = kit.bed(900);
  glide(diesel.level, at, 0.34, 0.3);
  glide(clatter, at, 0.045, 0.3);
  hiss(at + 0.24, { peak: 0.16, decay: 0.03, cutoff: 2600 });
  thunk(kit, at + 0.42, 0.62);
  glide(diesel.pitch, at + 0.68, 66, 0.7);
  glide(diesel.level, at + 0.68, 0.46, 0.3);
  glide(diesel.pitch, at + 1.45, 49, 0.12);
  glide(diesel.pitch, at + 1.6, 70, 1.1);
  if (!hushed) {
    for (let tick = 0; tick < 5; tick++) {
      const beat = at + 0.62 + tick * 0.36;
      hiss(beat, { peak: 0.22, decay: 0.018, cutoff: tick % 2 ? 1700 : 2700 });
      tone('sine', tick % 2 ? 820 : 1150, beat, { peak: 0.09, decay: 0.025 });
    }
  }
  rainAndWipers(kit, at + 0.6, 2.9);
  return (there) => {
    glide(diesel.pitch, there, 44, 1.1);
    glide(diesel.level, there + 0.5, 0.26, 0.6);
    tone('sine', 2250, there + 0.75, { peak: 0.018, attack: 0.25, decay: 0.3, slideTo: 1900 });
    for (let click = 0; click < 4; click++)
      hiss(there + 1.42 + click * 0.045, { peak: 0.13, decay: 0.018, cutoff: 2100 });
    thunk(kit, there + 1.72, 0.45);
    glide(diesel.level, there + 1.7, 0.0001, 0.6);
    glide(clatter, there + 1.5, 0.0001, 0.6);
  };
};

const routemaster: Piece = (kit, at) => {
  const { hiss, hushed } = kit;
  const engine = kit.engine('sawtooth', 31, 190, 15.5);
  const body = kit.bed(300);
  glide(engine.level, at, 0.42, 0.3);
  hiss(at + 0.06, { peak: 0.3, attack: 0.03, decay: 0.5, cutoff: 4300 });
  thunk(kit, at + 0.52, 0.4);
  if (!hushed) {
    bell(kit, at + 0.72, 2090, 0.2);
    bell(kit, at + 0.94, 2090, 0.2);
  }
  glide(body, at + 1, 0.1, 0.8);
  glide(engine.level, at + 1.05, 0.6, 0.3);
  glide(engine.pitch, at + 1.05, 56, 0.9);
  glide(engine.pitch, at + 1.95, 41, 0.15);
  glide(engine.pitch, at + 2.12, 60, 1);
  for (let pane = 0; pane < 26; pane++) {
    hiss(at + 1.2 + pane * 0.075, { peak: 0.02 + Math.random() * 0.05, decay: 0.02, cutoff: 2200 });
  }
  return (there) => {
    if (!hushed) bell(kit, there + 0.12, 2090, 0.17);
    glide(engine.pitch, there, 32, 1.1);
    hiss(there + 1.12, { peak: 0.32, attack: 0.02, decay: 0.42, cutoff: 5200 });
    hiss(there + 1.6, { peak: 0.2, attack: 0.03, decay: 0.38, cutoff: 3900 });
    glide(engine.level, there + 1.6, 0.0001, 0.7);
    glide(body, there + 0.6, 0.0001, 0.7);
  };
};

const tubeTrain: Piece = (kit, at) => {
  const { tone, hiss, hushed } = kit;
  const doors = at + (JOURNEY_TIMING.underground.approachMs + JOURNEY_TIMING.underground.rideMs * DOORS_SHUT) / 1000;
  const escalator = kit.engine('triangle', 96, 420, 11);
  const wind = kit.bed(560);
  glide(escalator.level, at + 0.15, 0.3, 0.3);
  glide(escalator.level, doors - 0.1, 0.0001, 0.3);
  for (let step = 0; step < 9; step++) hiss(at + 0.35 + step * 0.1, { peak: 0.07, decay: 0.02, cutoff: 1500 });
  glide(wind, at + 0.4, 0.34, 0.8);
  glide(wind, doors - 0.05, 0.03, 0.2);
  if (!hushed) {
    [81, 85, 78].forEach((key, i) => {
      tone('triangle', midi(key), doors - 0.42 + i * 0.16, { peak: 0.15, attack: 0.006, decay: 0.3, cutoff: 3200 });
    });
  }
  hiss(doors - 0.2, { peak: 0.16, attack: 0.12, decay: 0.1, cutoff: 1900 });
  thunk(kit, doors, 0.5);

  const rumble = kit.bed(130);
  const motor = kit.engine('sawtooth', 74, 520, 0);
  glide(rumble, doors + 0.05, 0.9, 0.9);
  glide(motor.level, doors + 0.05, 0.13, 0.4);
  glide(motor.pitch, doors + 0.05, 236, 1.5);
  let joint = doors + 0.32;
  for (let gap = 0.44; joint < doors + 2.4; gap = Math.max(0.26, gap * 0.82)) {
    for (const wheel of [0, 0.085]) {
      tone('sine', 92, joint + wheel, { peak: 0.42, decay: 0.08, slideTo: 50 });
      hiss(joint + wheel, { peak: 0.17, decay: 0.03, cutoff: 1100 });
    }
    joint += gap;
  }
  return (there) => {
    glide(rumble, there, 0.0001, 0.5);
    glide(motor.pitch, there, 90, 0.5);
    glide(motor.level, there + 0.1, 0.0001, 0.4);
    hiss(there + 0.05, { peak: 0.22, attack: 0.06, decay: 0.34, cutoff: 2300 });
    thunk(kit, there + 0.42, 0.26);
    for (const stride of [0.75, 1.02, 1.27]) hiss(there + stride, { peak: 0.1, decay: 0.05, cutoff: 620 });
  };
};

const ferry: Piece = (kit, at) => {
  const { tone, hiss } = kit;
  const putter = kit.engine('sawtooth', 52, 210, 8.5);
  glide(putter.level, at + 0.2, 0.24, 0.6);
  water(kit, at, 0.3);
  thunk(kit, at + 0.5, 0.3);
  shipHorn(kit, at + 0.72, 0.22);
  gull(kit, at + 1.75, 0.045, 1750);
  gull(kit, at + 2.7, 0.025, 2050);
  return (there) => {
    glide(putter.pitch, there, 34, 0.9);
    glide(putter.level, there + 0.9, 0.0001, 0.6);
    bell(kit, there + 0.35, 620, 0.09, 1.2);
    thunk(kit, there + 1.35, 0.42);
    tone('sawtooth', 128, there + 1.45, { peak: 0.05, attack: 0.12, decay: 0.3, cutoff: 700, slideTo: 176 });
    hiss(there + 1.5, { peak: 0.08, attack: 0.1, decay: 0.4, cutoff: 480 });
  };
};

function crack(kit: Kit, at: number, peak: number) {
  kit.hiss(at, { peak, decay: 0.05, cutoff: 2300 });
  kit.hiss(at + 0.012, { peak: peak * 0.6, decay: 0.22, cutoff: 700 });
  kit.tone('sine', 190, at, { peak: peak * 0.8, decay: 0.12, slideTo: 40 });
}

const apparition: Piece = (kit, at) => {
  const hum = kit.engine('triangle', 92, 900, 6);
  const squeeze = kit.bed(700);
  glide(hum.level, at, 0.22, 0.5);
  glide(hum.pitch, at + 0.1, 210, 1);
  crack(kit, at + 0.55, 0.6);
  glide(squeeze, at + 0.6, 0.5, 0.7);
  glide(hum.pitch, at + 0.7, 520, 2);
  sparkle(kit, at + 0.7, [84, 88, 92, 96, 94, 90, 86], 0.05, 0.14);
  return (there) => {
    glide(squeeze, there, 0.0001, 0.25);
    glide(hum.level, there, 0.0001, 0.3);
    crack(kit, there + 0.08, 0.5);
    sparkle(kit, there + 0.3, [96, 92, 88, 84, 80], 0.06, 0.09);
  };
};

const knightBus: Piece = (kit, at) => {
  const { tone, hiss } = kit;
  const engine = kit.engine('sawtooth', 40, 300, 17);
  const wind = kit.bed(800);
  glide(engine.level, at, 0.36, 0.2);
  crack(kit, at + 0.62, 0.62);
  glide(engine.pitch, at + 0.7, 96, 0.8);
  glide(wind, at + 0.7, 0.2, 0.5);
  for (const honk of [0.95, 1.16]) {
    for (const key of [58, 65])
      tone('sawtooth', midi(key), at + honk, { peak: 0.09, attack: 0.02, decay: 0.14, cutoff: 1500 });
  }
  for (const jolt of [1.35, 1.8, 2.2]) {
    thunk(kit, at + jolt, 0.34);
    for (let spring = 0; spring < 4; spring++) {
      tone('triangle', 880 + spring * 190, at + jolt + 0.04 + spring * 0.05, { peak: 0.05, decay: 0.1 });
    }
  }
  return (there) => {
    hiss(there + 0.1, { peak: 0.13, attack: 0.2, decay: 0.7, cutoff: 2700 });
    tone('sine', 1500, there + 0.1, { peak: 0.035, attack: 0.1, decay: 0.8, slideTo: 900 });
    glide(engine.pitch, there, 38, 0.7);
    glide(wind, there, 0.0001, 0.5);
    crack(kit, there + 1.2, 0.42);
    glide(engine.level, there + 1.3, 0.0001, 0.6);
  };
};

const flooFire: Piece = (kit, at) => {
  const { hiss } = kit;
  const roar = kit.bed(330);
  const breath = kit.bed(1150);
  const spin = kit.engine('triangle', 110, 700, 9);
  hiss(at + 0.25, { peak: 0.22, attack: 0.05, decay: 0.3, cutoff: 5200 });
  glide(roar, at + 0.4, 0.75, 0.35);
  glide(breath, at + 0.4, 0.2, 0.3);
  glide(spin.level, at + 0.7, 0.2, 0.6);
  glide(spin.pitch, at + 0.7, 330, 2);
  for (let ember = 0; ember < 34; ember++) {
    hiss(at + 0.45 + ember * 0.08 + Math.random() * 0.05, {
      peak: 0.07 + Math.random() * 0.14,
      decay: 0.018,
      cutoff: 1500 + Math.random() * 4500,
    });
  }
  return (there) => {
    glide(roar, there, 0.0001, 0.4);
    glide(breath, there, 0.0001, 0.3);
    glide(spin.level, there, 0.0001, 0.25);
    thunk(kit, there + 0.35, 0.5);
    hiss(there + 0.4, { peak: 0.14, attack: 0.03, decay: 0.7, cutoff: 900 });
    sparkle(kit, there + 0.5, [79, 83, 86, 91], 0.05, 0.08);
  };
};

const portkey: Piece = (kit, at) => {
  const { hiss } = kit;
  const hum = kit.engine('triangle', 147, 1100, 5);
  const twin = kit.engine('triangle', 148.6, 1100, 7);
  const wind = kit.bed(640);
  for (const { level, pitch } of [hum, twin]) {
    glide(level, at, 0.13, 0.5);
    glide(pitch, at + 0.6, 392, 2.4);
  }
  thunk(kit, at + 0.6, 0.5);
  glide(wind, at + 0.6, 0.48, 0.5);
  for (let turn = 0; turn < 6; turn++) {
    hiss(at + 0.8 + turn * 0.3, { peak: 0.13, attack: 0.12, decay: 0.16, cutoff: 900 + turn * 260 });
  }
  return (there) => {
    glide(wind, there, 0.0001, 0.4);
    glide(hum.level, there, 0.0001, 0.3);
    glide(twin.level, there, 0.0001, 0.3);
    thunk(kit, there + 1.1, 0.55);
    sparkle(kit, there + 1.2, [88, 83, 79], 0.05, 0.1);
  };
};

const convertible: Piece = (kit, at) => {
  const { tone, hiss, hushed } = kit;
  const engine = kit.engine('triangle', 88, 520, 22);
  const breeze = kit.bed(1500);
  thunk(kit, at + 0.38, 0.35);
  glide(engine.level, at + 0.3, 0.26, 0.3);
  glide(engine.pitch, at + 0.7, 176, 1.2);
  glide(breeze, at + 0.8, 0.09, 0.8);
  if (!hushed) {
    for (const beep of [0.62, 0.8]) {
      for (const key of [76, 80]) tone('square', midi(key), at + beep, { peak: 0.045, decay: 0.1, cutoff: 3000 });
    }
    [72, 76, 79, 76, 81, 79, 76, 84].forEach((key, i) => {
      tone('triangle', midi(key), at + 1.1 + i * 0.15, { peak: 0.1, attack: 0.004, decay: 0.24, cutoff: 4000 });
      if (i % 2) hiss(at + 1.1 + i * 0.15, { peak: 0.1, decay: 0.07, cutoff: 1900 });
    });
  }
  return (there) => {
    glide(engine.pitch, there, 90, 0.9);
    glide(engine.level, there + 1, 0.0001, 0.6);
    glide(breeze, there + 0.4, 0.0001, 0.6);
    sparkle(kit, there + 0.9, [79, 83, 86, 91, 95], 0.06);
    thunk(kit, there + 1.6, 0.3);
  };
};

const camper: Piece = (kit, at) => {
  const { hiss, hushed } = kit;
  const engine = kit.engine('triangle', 62, 420, 12);
  glide(engine.level, at, 0.34, 0.3);
  hiss(at + 0.1, { peak: 0.12, attack: 0.1, decay: 0.24, cutoff: 1700 });
  thunk(kit, at + 0.5, 0.32);
  glide(engine.pitch, at + 0.9, 104, 1);
  if (!hushed) {
    bell(kit, at + 0.7, midi(88), 0.12);
    bell(kit, at + 0.92, midi(84), 0.12);
    for (let clap = 0; clap < 6; clap++) hiss(at + 1.35 + clap * 0.22, { peak: 0.14, decay: 0.06, cutoff: 1500 });
  }
  for (let cup = 0; cup < 7; cup++) bell(kit, at + 1.3 + cup * 0.27, 2600 + (cup % 3) * 260, 0.018, 0.2);
  return (there) => {
    glide(engine.pitch, there, 58, 0.9);
    if (!hushed) bell(kit, there + 0.2, midi(91), 0.1);
    glide(engine.level, there + 1.2, 0.0001, 0.7);
    sparkle(kit, there + 1.1, [84, 88, 91], 0.05);
  };
};

const slide: Piece = (kit, at) => {
  const { tone } = kit;
  const rush = kit.bed(1250);
  if (!kit.hushed) {
    tone('sine', midi(72), at + 0.15, { peak: 0.12, attack: 0.05, decay: 0.75, slideTo: midi(93) });
    tone('sine', midi(93), at + 0.95, { peak: 0.13, attack: 0.05, decay: 2, slideTo: midi(65) });
  }
  glide(rush, at + 0.7, 0.34, 0.9);
  for (let bump = 0; bump < 6; bump++)
    tone('sine', 210, at + 1.1 + bump * 0.27, { peak: 0.13, decay: 0.1, slideTo: 120 });
  return (there) => {
    glide(rush, there, 0.0001, 0.35);
    kit.hiss(there + 0.3, { peak: 0.24, attack: 0.02, decay: 0.45, cutoff: 1700 });
    sparkle(kit, there + 0.42, [76, 79, 83, 88, 91], 0.07);
  };
};

const yacht: Piece = (kit, at) => {
  const { tone } = kit;
  water(kit, at, 0.24);
  for (const [i, key] of [67, 72].entries()) {
    tone('triangle', midi(key), at + 0.65 + i * 0.3, { peak: 0.2, attack: 0.03, decay: 0.42, cutoff: 1500 });
    tone('sawtooth', midi(key - 12), at + 0.65 + i * 0.3, { peak: 0.09, attack: 0.03, decay: 0.4, cutoff: 700 });
  }
  gull(kit, at + 1.7, 0.035, 1900);
  sparkle(kit, at + 2.3, [84, 88, 91, 96], 0.04, 0.12);
  return (there) => {
    thunk(kit, there + 1.3, 0.3);
    sparkle(kit, there + 0.8, [79, 84, 88], 0.05, 0.1);
  };
};

function hoof({ tone, hiss }: Kit, at: number, peak: number, pitch: number) {
  tone('triangle', pitch, at, { peak, attack: 0.002, decay: 0.07, slideTo: pitch * 0.48 });
  tone('sine', pitch * 0.4, at, { peak: peak * 0.6, attack: 0.002, decay: 0.06, slideTo: pitch * 0.2 });
  hiss(at, { peak: peak * 0.45, decay: 0.025, cutoff: 1500 });
}

function flare({ tone, hiss }: Kit, at: number, peak: number) {
  tone('sine', 130, at, { peak, attack: 0.02, decay: 0.3, slideTo: 44 });
  hiss(at, { peak, attack: 0.09, decay: 0.95, cutoff: 340 });
  hiss(at + 0.04, { peak: peak * 0.5, attack: 0.12, decay: 0.7, cutoff: 1200 });
  for (let i = 0; i < 9; i++)
    hiss(at + 0.25 + i * 0.09 + (i % 3) * 0.03, { peak: peak * 0.26, decay: 0.016, cutoff: 2600 + (i % 4) * 900 });
}

const tributeChariot: Piece = (kit, at) => {
  const { tone, hiss, hushed } = kit;
  const wheels = kit.bed(210);
  const flames = kit.bed(400);
  const crowd = kit.bed(980);
  const harness = (when: number, peak: number) => {
    tone('sine', 3150, when, { peak, attack: 0.002, decay: 0.22 });
    tone('sine', 4020, when + 0.03, { peak: peak * 0.7, attack: 0.002, decay: 0.18 });
  };
  for (const shake of [0.08, 0.34]) {
    hiss(at + shake, { peak: 0.24, attack: 0.02, decay: 0.08, cutoff: 1500 });
    harness(at + shake + 0.03, 0.06);
  }
  thunk(kit, at + 0.44, 0.34);
  let stride = at + 0.62;
  for (let gap = 0.46; stride < at + 3.3; gap = Math.max(0.29, gap * 0.87)) {
    for (const [beat, pitch, peak] of [
      [0, 640, 0.42],
      [0.24, 560, 0.48],
      [0.5, 500, 0.66],
    ])
      hoof(kit, stride + gap * beat, peak, pitch);
    harness(stride, 0.05);
    stride += gap;
  }
  glide(wheels, at + 0.62, 0.42, 0.7);
  flare(kit, at + 1.05, 0.6);
  glide(flames, at + 1.1, 0.34, 0.4);
  if (!hushed) {
    glide(crowd, at + 1.15, 0.12, 0.4);
    glide(crowd, at + 1.75, 0.03, 0.8);
  }
  return (there) => {
    glide(wheels, there, 0.0001, 1.1);
    glide(crowd, there, 0.0001, 0.6);
    [0, 0.17, 0.37, 0.61, 0.9, 1.25].forEach((step, i) => {
      hoof(kit, there + step, 0.5 - i * 0.05, i % 2 ? 560 : 660);
    });
    glide(flames, there + 0.7, 0.0001, 0.12);
    hiss(there + 0.72, { peak: 0.2, attack: 0.03, decay: 0.4, cutoff: 4600 });
    hiss(there + 1.42, { peak: 0.26, attack: 0.05, decay: 0.09, cutoff: 520 });
    hiss(there + 1.56, { peak: 0.13, attack: 0.02, decay: 0.24, cutoff: 5000 });
    for (let puff = 0; puff < 7; puff++)
      hiss(there + 1.85 + puff * 0.045, { peak: 0.2 - puff * 0.02, attack: 0.008, decay: 0.04, cutoff: 720 });
    harness(there + 1.9, 0.05);
  };
};

const hovercraft: Piece = (kit, at) => {
  const { tone, hiss, hushed } = kit;
  const hum = kit.engine('sawtooth', 43, 230, 5.5);
  const twin = kit.engine('triangle', 64.8, 520, 7);
  const field = kit.engine('sine', 230, 3000, 0);
  const air = kit.bed(560);
  const ramp = (when: number, from: number, to: number) => {
    tone('sawtooth', from, when, { peak: 0.1, attack: 0.1, decay: 0.42, cutoff: 1300, slideTo: to });
    hiss(when, { peak: 0.2, attack: 0.05, decay: 0.42, cutoff: 3900 });
  };
  glide(hum.level, at, 0.4, 0.3);
  glide(twin.level, at, 0.2, 0.3);
  ramp(at + 0.04, 230, 390);
  thunk(kit, at + 0.58, 0.5);
  hiss(at + 0.6, { peak: 0.2, decay: 0.03, cutoff: 2600 });
  if (!hushed) {
    bell(kit, at + 0.78, midi(80), 0.1, 0.9);
    bell(kit, at + 0.98, midi(87), 0.1, 1.1);
  }
  glide(hum.pitch, at + 0.75, 74, 1.3);
  glide(twin.pitch, at + 0.75, 112, 1.3);
  glide(field.level, at + 0.75, 0.05, 0.6);
  glide(field.pitch, at + 0.75, 690, 1.6);
  glide(air, at + 0.8, 0.26, 0.9);
  for (const param of [hum.pitch, twin.pitch]) glide(param, at + 2.05, param === hum.pitch ? 58 : 88, 0.18);
  glide(hum.pitch, at + 2.25, 76, 0.5);
  glide(twin.pitch, at + 2.25, 115, 0.5);
  return (there) => {
    glide(hum.pitch, there, 41, 1.2);
    glide(twin.pitch, there, 62, 1.2);
    glide(field.pitch, there, 210, 1);
    glide(field.level, there + 0.5, 0.0001, 0.5);
    glide(air, there + 0.2, 0.0001, 0.8);
    thunk(kit, there + 0.95, 0.4);
    ramp(there + 1.1, 390, 210);
    thunk(kit, there + 1.68, 0.5);
    glide(hum.level, there + 1.5, 0.0001, 0.7);
    glide(twin.level, there + 1.5, 0.0001, 0.7);
  };
};

const tributeTrain: Piece = (kit, at) => {
  const { tone, hiss, hushed } = kit;
  const doors = at + (JOURNEY_TIMING.underground.approachMs + JOURNEY_TIMING.underground.rideMs * DOORS_SHUT) / 1000;
  const fans = kit.bed(980);
  const rush = kit.bed(720);
  const magnets = kit.engine('triangle', 82, 900, 0);
  const coils = kit.engine('sine', 164, 2400, 9);
  if (!hushed) {
    glide(fans, at, 0.3, 0.5);
    glide(fans, at + 0.7, 0.18, 0.4);
    [73, 80].forEach((key, i) => {
      bell(kit, doors - 0.55 + i * 0.18, midi(key), 0.13, 0.8);
    });
  }
  glide(fans, doors - 0.04, 0.0001, 0.08);
  hiss(doors - 0.32, { peak: 0.24, attack: 0.24, decay: 0.09, cutoff: 3600 });
  thunk(kit, doors, 0.3);
  glide(magnets.level, doors - 0.1, 0.17, 0.4);
  glide(coils.level, doors - 0.1, 0.12, 0.4);
  glide(magnets.pitch, doors + 0.05, 262, 1.6);
  glide(coils.pitch, doors + 0.05, 524, 1.6);
  glide(rush, doors + 0.05, 0.5, 1.1);
  for (const [i, pulse] of [0.1, 0.52, 0.86, 1.14, 1.38, 1.6].entries())
    hiss(doors + pulse, { peak: 0.34, attack: 0.14, decay: 0.2, cutoff: 480 + i * 170 });
  for (let sway = 0; sway < 11; sway++) {
    const clink = doors + 0.35 + sway * 0.2 + (sway % 3) * 0.05;
    bell(kit, clink, 2350 + ((sway * 5) % 4) * 210, 0.13, 0.36);
  }
  return (there) => {
    glide(rush, there, 0.0001, 0.7);
    glide(magnets.pitch, there, 76, 0.8);
    glide(coils.pitch, there, 150, 0.8);
    glide(magnets.level, there + 0.4, 0.0001, 0.5);
    glide(coils.level, there + 0.3, 0.0001, 0.4);
    let wobble = there + 0.35;
    for (let turn = 0; turn < 9; turn++) {
      bell(kit, wobble, 2480, 0.14 * 0.88 ** turn, 0.16);
      wobble += 0.13 * 0.86 ** turn;
    }
    hiss(there + 0.95, { peak: 0.2, attack: 0.05, decay: 0.42, cutoff: 3900 });
    tone('sine', 3300, there + 1.35, { peak: 0.05, attack: 0.002, decay: 0.5 });
  };
};

const districtFourBoat: Piece = (kit, at) => {
  const { tone, hiss, hushed } = kit;
  const timber = (when: number, from: number, to: number, peak: number) => {
    tone('sawtooth', from, when, { peak, attack: 0.26, decay: 0.28, cutoff: 900, slideTo: to });
    tone('sawtooth', from * 1.51, when + 0.05, {
      peak: peak * 0.4,
      attack: 0.24,
      decay: 0.2,
      cutoff: 1500,
      slideTo: to * 1.47,
    });
  };
  const splash = (when: number, peak: number) => {
    tone('sine', 230, when, { peak, decay: 0.13, slideTo: 85 });
    hiss(when, { peak, attack: 0.02, decay: 0.5, cutoff: 1100 });
    hiss(when + 0.05, { peak: peak * 0.5, attack: 0.05, decay: 0.8, cutoff: 3400 });
  };
  water(kit, at, 0.3);
  thunk(kit, at + 0.24, 0.3);
  timber(at + 0.3, 148, 206, 0.1);
  for (const pull of [0.75, 1.6, 2.45]) {
    tone('triangle', 215, at + pull, { peak: 0.2, decay: 0.07, slideTo: 140, cutoff: 900 });
    hiss(at + pull + 0.08, { peak: 0.24, attack: 0.2, decay: 0.36, cutoff: 900 });
    timber(at + pull + 0.2, 180, 238, 0.06);
  }
  if (!hushed) {
    tone('triangle', 208, at + 0.85, { peak: 0.2, attack: 0.3, decay: 1.2, cutoff: 760, slideTo: 221 });
    tone('triangle', 416, at + 0.85, { peak: 0.07, attack: 0.36, decay: 1, cutoff: 1100, slideTo: 443 });
  }
  gull(kit, at + 1.45, 0.1, 1840);
  gull(kit, at + 2.65, 0.06, 2140);
  splash(at + 2.05, 0.36);
  return (there) => {
    gull(kit, there + 0.2, 0.07, 1700);
    thunk(kit, there + 1.05, 0.5);
    timber(there + 1.1, 232, 146, 0.11);
    hiss(there + 1.4, { peak: 0.2, attack: 0.16, decay: 0.06, cutoff: 2400 });
    splash(there + 1.72, 0.2);
  };
};

/** Each piece with the trim that brings it level with the rest. */
const PIECES: Record<ThemeName, Record<TransportKind, readonly [Piece, number]>> = {
  classic: { taxi: [blackCab, 1], bus: [routemaster, 0.8], underground: [tubeTrain, 1.1], river: [ferry, 1.45] },
  'harry-potter': { taxi: [apparition, 1], bus: [knightBus, 1], underground: [flooFire, 0.9], river: [portkey, 1] },
  barbie: { taxi: [convertible, 1.1], bus: [camper, 0.95], underground: [slide, 1.6], river: [yacht, 2.6] },
  'hunger-games': {
    taxi: [tributeChariot, 1.15],
    bus: [hovercraft, 0.8],
    underground: [tributeTrain, 1],
    river: [districtFourBoat, 1.7],
  },
};

/** One trip across town, heard from inside. Null where audio is unavailable. */
export function createJourneyScore({ ride, theme, hushed }: JourneySound): JourneyScore | null {
  const [piece, trim] = PIECES[theme][ride];
  const synth = createSynth(VOLUME * trim * (hushed ? HUSHED_SHARE : 1), 'effects', 'location');
  if (!synth) return null;
  const { audio, master } = synth;
  const cabin = audio.createBiquadFilter();
  cabin.type = 'lowpass';
  cabin.frequency.value = hushed ? HUSHED_CUTOFF : 14000;
  cabin.connect(master);

  const arrive = piece(
    {
      hushed,
      tone: (type, pitch, at, shape) => synth.tone(type, pitch, at, { ...shape, out: cabin }),
      hiss: (at, shape) => synth.hiss(at, { ...shape, out: cabin }),
      bed: (cutoff) => synth.noiseBed(hushed ? Math.min(cutoff, HUSHED_CUTOFF) : cutoff).gain,
      engine: (type, pitch, cutoff, throb) => {
        const motor = audio.createOscillator();
        motor.type = type;
        motor.frequency.value = pitch;
        const muffler = audio.createBiquadFilter();
        muffler.type = 'lowpass';
        muffler.frequency.value = cutoff;
        const beat = audio.createGain();
        beat.gain.value = throb ? 0.65 : 1;
        const level = audio.createGain();
        level.gain.value = 0;
        motor.connect(muffler).connect(beat).connect(level).connect(cabin);
        motor.start();
        if (throb) {
          const pulse = audio.createOscillator();
          pulse.frequency.value = throb;
          const depth = audio.createGain();
          depth.gain.value = 0.35;
          pulse.connect(depth).connect(beat.gain);
          pulse.start();
        }
        return { pitch: motor.frequency, level: level.gain };
      },
    },
    audio.currentTime + 0.02
  );

  let arrived = false;
  return {
    arrive: () => {
      if (arrived) return;
      arrived = true;
      arrive(audio.currentTime + 0.01);
    },
    stop: () => synth.close(FADE_SECONDS),
  };
}
