// Centralized SFX dispatcher. Uses Web Audio API to generate procedural tones — no asset
// files needed. Respects the mute flag from runner-store. Calls are no-ops if audio isn't
// available (server-side render, locked-down browser, etc).

import { batterseaScore, POWER_LOOP } from './battersea-score';
import { HORN_AT, LIFT_PERIOD } from './bridge-timing';
import { camdenSet, SET_LENGTH } from './camden-set';
import { shuffledLine } from './dialogue';
import { guardMarch, PARADE_LENGTH } from './guard-march';
import { DANCE_LENGTH, lionDrums } from './lion-drums';
import type { LandmarkScene } from './map-data';
import { hallScore, SCORE_LENGTH } from './museum-score';
import { piazzaWaltz, WALTZ_LENGTH } from './piazza-waltz';
import { MARKET_LOOP, portobelloWaltz } from './portobello-waltz';
import { premiereTiming } from './premiere-timing';
import { ARRIVAL_INTERVAL, BRAKE_SECONDS } from './rail-timing';
import { type Piece, whenRecorded } from './recording';
import { SKATE_LOOP, skatingWaltz } from './skating-waltz';
import { MIDNIGHT, TOLL_INTERVAL, TOLLS } from './westminster-time';

export type SfxName =
  | 'ticket-spent'
  | 'low-ticket-warning'
  | 'capture'
  | 'reveal'
  | 'ride-start'
  | 'invalid-move'
  | 'map-open'
  | 'map-close'
  | 'secret-armed'
  | 'double-armed'
  | 'turn-banner'
  | 'torch-on'
  | 'torch-off'
  | 'bicycle-bell';

interface SfxConfig {
  /** Type of oscillator. */
  type: OscillatorType;
  /** Frequency in Hz (or starting frequency for sweeps). */
  freq: number;
  /** End frequency for sweeps (optional — defaults to freq). */
  freqEnd?: number;
  /** Duration in seconds. */
  duration: number;
  /** Gain envelope: [attack, decay] in seconds; total = attack + sustain + decay = duration. */
  attack: number;
  decay: number;
  /** Peak amplitude (0..1). */
  amp: number;
  /** Optional secondary tone played in parallel for richness. */
  harmonic?: { freq: number; amp: number };
}

const SFX: Record<SfxName, SfxConfig> = {
  'ticket-spent': {
    type: 'triangle',
    freq: 880,
    duration: 0.12,
    attack: 0.005,
    decay: 0.1,
    amp: 0.18,
  },
  'low-ticket-warning': {
    type: 'square',
    freq: 660,
    duration: 0.18,
    attack: 0.005,
    decay: 0.15,
    amp: 0.18,
    harmonic: { freq: 990, amp: 0.06 },
  },
  capture: {
    type: 'sawtooth',
    freq: 220,
    freqEnd: 65,
    duration: 0.9,
    attack: 0.01,
    decay: 0.85,
    amp: 0.3,
    harmonic: { freq: 110, amp: 0.18 },
  },
  reveal: {
    type: 'sine',
    freq: 440,
    freqEnd: 1320,
    duration: 0.55,
    attack: 0.02,
    decay: 0.5,
    amp: 0.25,
    harmonic: { freq: 880, amp: 0.12 },
  },
  'ride-start': {
    type: 'sine',
    freq: 110,
    freqEnd: 220,
    duration: 0.35,
    attack: 0.02,
    decay: 0.3,
    amp: 0.18,
  },
  'invalid-move': {
    type: 'sawtooth',
    freq: 180,
    freqEnd: 130,
    duration: 0.18,
    attack: 0.005,
    decay: 0.15,
    amp: 0.22,
  },
  'map-open': {
    type: 'sine',
    freq: 660,
    freqEnd: 880,
    duration: 0.14,
    attack: 0.005,
    decay: 0.12,
    amp: 0.12,
  },
  'map-close': {
    type: 'sine',
    freq: 880,
    freqEnd: 660,
    duration: 0.14,
    attack: 0.005,
    decay: 0.12,
    amp: 0.12,
  },
  'secret-armed': {
    type: 'sine',
    freq: 520,
    freqEnd: 780,
    duration: 0.22,
    attack: 0.005,
    decay: 0.2,
    amp: 0.16,
  },
  'double-armed': {
    type: 'sine',
    freq: 360,
    freqEnd: 540,
    duration: 0.22,
    attack: 0.005,
    decay: 0.2,
    amp: 0.16,
  },
  'bicycle-bell': {
    type: 'sine',
    freq: 2480,
    duration: 0.45,
    attack: 0.002,
    decay: 0.42,
    amp: 0.07,
    harmonic: { freq: 3730, amp: 0.04 },
  },
  'torch-on': { type: 'square', freq: 2100, freqEnd: 1500, duration: 0.03, attack: 0.001, decay: 0.028, amp: 0.05 },
  'torch-off': { type: 'square', freq: 1500, freqEnd: 900, duration: 0.03, attack: 0.001, decay: 0.028, amp: 0.05 },
  'turn-banner': {
    type: 'triangle',
    freq: 660,
    freqEnd: 880,
    duration: 0.2,
    attack: 0.01,
    decay: 0.18,
    amp: 0.15,
  },
};

/** Heard every turn, so each time a little higher or lower. Warnings and switches keep their one voice. */
const VARIED: ReadonlySet<SfxName> = new Set<SfxName>([
  'ticket-spent',
  'turn-banner',
  'map-open',
  'map-close',
  'secret-armed',
  'double-armed',
  'ride-start',
]);
const TAKES = [1, 9 / 8, 8 / 9, 6 / 5, 5 / 6];
const taken = new Map<SfxName, number>();

function nextTake(name: SfxName) {
  if (!VARIED.has(name)) return 1;
  const turn = taken.get(name) ?? 0;
  taken.set(name, turn + 1);
  return shuffledLine(TAKES, turn, name);
}

let ctx: AudioContext | null = null;
let muted = false;

export function getContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!ctx) {
    const Ctor =
      window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    try {
      ctx = new Ctor();
    } catch {
      return null;
    }
  }
  if (ctx.state === 'suspended') {
    // Some browsers require a user gesture before allowing audio
    void ctx.resume().catch(() => {
      /* ignore */
    });
  }
  return ctx;
}

export function setMuted(v: boolean) {
  muted = v;
}

export function isMuted(): boolean {
  return muted;
}

export function play(name: SfxName) {
  if (muted) return;
  const context = getContext();
  if (!context) return;
  const cfg = SFX[name];
  const now = context.currentTime;
  const take = nextTake(name);

  const make = (written: number, writtenEnd: number | undefined, amp: number) => {
    const freq = written * take;
    const freqEnd = writtenEnd && writtenEnd * take;
    const osc = context.createOscillator();
    osc.type = cfg.type;
    osc.frequency.setValueAtTime(freq, now);
    if (freqEnd != null && freqEnd !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + cfg.duration);
    }
    const gain = context.createGain();
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(amp, now + cfg.attack);
    gain.gain.linearRampToValueAtTime(0, now + cfg.attack + cfg.decay);
    osc.connect(gain);
    gain.connect(context.destination);
    osc.start(now);
    osc.stop(now + cfg.duration + 0.05);
  };

  make(cfg.freq, cfg.freqEnd, cfg.amp);
  if (cfg.harmonic) {
    make(cfg.harmonic.freq, cfg.freqEnd && cfg.freqEnd * (cfg.harmonic.freq / cfg.freq), cfg.harmonic.amp);
  }
}

const FADE_OUT_SECONDS = 0.25;
const noiseBuffers = new Map<number, AudioBuffer>();
let clubLoop: AudioBuffer | null = null;

function loopingNoise(audio: AudioContext, seconds: number) {
  let buffer = noiseBuffers.get(seconds);
  if (!buffer) {
    buffer = audio.createBuffer(1, audio.sampleRate * seconds, audio.sampleRate);
    const samples = buffer.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
    noiseBuffers.set(seconds, buffer);
  }
  const source = audio.createBufferSource();
  source.buffer = buffer;
  source.loop = true;
  return source;
}

// Keep fading outputs reachable until they actually stop. A call can start during a crossfade.
const locationOutputs = new Set<AudioNode>();

export function trackLocationOutput(output: AudioNode) {
  locationOutputs.add(output);
  return () => locationOutputs.delete(output);
}

export function silenceLocationAudio() {
  for (const output of locationOutputs) output.disconnect();
  locationOutputs.clear();
}

function fadeIn(audio: AudioContext, seconds: number) {
  const mix = audio.createGain();
  mix.gain.setValueAtTime(0, audio.currentTime);
  mix.gain.linearRampToValueAtTime(1, audio.currentTime + seconds);
  mix.connect(audio.destination);
  trackLocationOutput(mix);
  return mix;
}

// `bed` must be a looping source: its `ended` event is what releases the graph.
function fadeOut(
  audio: AudioContext,
  mix: GainNode,
  bed: AudioScheduledSourceNode,
  others: readonly AudioScheduledSourceNode[] = []
) {
  const now = audio.currentTime;
  const end = now + FADE_OUT_SECONDS;
  mix.gain.cancelScheduledValues(now);
  mix.gain.setValueAtTime(mix.gain.value, now);
  mix.gain.linearRampToValueAtTime(0, end);
  bed.onended = () => {
    locationOutputs.delete(mix);
    mix.disconnect();
  };
  for (const source of [bed, ...others]) source.stop(end);
}

function joinIn(audio: AudioContext, mix: AudioNode, piece: Piece, length: number, elapsed = 0) {
  const asked = audio.currentTime;
  const playing: AudioBufferSourceNode[] = [];
  let left = false;
  whenRecorded(audio, piece, (recording) => {
    if (left) return;
    const now = audio.currentTime;
    const tune = audio.createBufferSource();
    tune.buffer = recording;
    tune.loop = true;
    const level = audio.createGain();
    level.gain.setValueAtTime(0, now);
    level.gain.linearRampToValueAtTime(1, now + 0.4);
    tune.connect(level).connect(mix);
    tune.start(0, (elapsed + now - asked) % length);
    playing.push(tune);
  });
  return () => {
    left = true;
    return playing;
  };
}

function clubLoopBuffer(audio: AudioContext) {
  if (clubLoop) return clubLoop;
  const rate = audio.sampleRate;
  clubLoop = audio.createBuffer(1, rate * 8, rate);
  const channel = clubLoop.getChannelData(0);
  const roots = [55, 65.406, 49, 43.654];
  const tau = Math.PI * 2;
  for (let i = 0; i < channel.length; i++) {
    const time = i / rate;
    const beat = time % 0.5;
    const note = (beat + 0.25) % 0.5;
    const phase = tau * roots[Math.floor(time / 2)] * note;
    const kick = Math.sin(tau * (53 * beat + 1.8 * (1 - Math.exp(-42 * beat))));
    const bass = Math.sin(phase) + 0.52 * Math.sin(2 * phase) + 0.16 * Math.sin(3 * phase);
    channel[i] =
      0.068 * kick * Math.exp(-23 * beat) +
      0.04 * bass * Math.exp(-9 * note) * Math.min(1, note * 55, (0.5 - note) * 55);
  }
  return clubLoop;
}

// Low rain hiss and the periodic rumble of a passing train, through the same
// context as the ticket and reveal cues. The street view owns the lifetime.
function startStationAmbience() {
  const audio = muted ? null : getContext();
  if (!audio) return;
  const now = audio.currentTime;
  const mix = fadeIn(audio, 1.2);
  const noise = loopingNoise(audio, 4);
  const rain = audio.createBiquadFilter();
  rain.type = 'bandpass';
  rain.frequency.value = 2900;
  rain.Q.value = 0.57;
  const hiss = audio.createGain();
  hiss.gain.value = 0.036;
  noise.connect(rain).connect(hiss).connect(mix);
  const rail = audio.createBiquadFilter();
  rail.type = 'lowpass';
  rail.frequency.value = 220;
  const rumble = audio.createGain();
  rumble.gain.value = 0.22;
  const pass = audio.createOscillator();
  pass.frequency.value = 0.054;
  const depth = audio.createGain();
  depth.gain.value = 0.19;
  pass.connect(depth).connect(rumble.gain);
  noise.connect(rail).connect(rumble).connect(mix);
  noise.start();
  pass.start();

  // Two notes of a platform announcement on entry.
  const chimes = [659, 494].map((frequency, i) => {
    const bell = audio.createOscillator();
    bell.frequency.value = frequency;
    const gain = audio.createGain();
    const at = now + 0.4 + i * 0.38;
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(0.06, at + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + 1.6);
    bell.connect(gain).connect(mix);
    bell.start(at);
    bell.stop(at + 1.65);
    return bell;
  });
  return () => fadeOut(audio, mix, noise, [pass, ...chimes]);
}

// A broad, soft wash of water and two distant birds calling across the garden.
// Only schedule a single phrase at a time so leaving the park stops it immediately.
function startParkAmbience(lake = false) {
  const audio = muted ? null : getContext();
  if (!audio) return;
  const output = fadeIn(audio, 1.5);
  const water = loopingNoise(audio, 3);
  const filter = audio.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 1350;
  const volume = audio.createGain();
  volume.gain.value = lake ? 0.064 : 0.085;
  const swell = lake ? audio.createOscillator() : null;
  if (swell) {
    const depth = audio.createGain();
    depth.gain.value = 0.033;
    swell.frequency.value = 0.31;
    swell.connect(depth);
    depth.connect(volume.gain);
    swell.start();
  }
  water.connect(filter).connect(volume).connect(output);
  water.start();

  let timer: number;
  let left = true;
  function call(context: AudioContext) {
    const voice = context.createOscillator();
    const envelope = context.createGain();
    const pan = context.createStereoPanner();
    pan.pan.value = left ? -0.6 : 0.55;
    const pitches = left ? [2400, 3150, 2800, 1900] : [1740, 2150, 1660];
    const start = context.currentTime + 0.35;
    envelope.gain.value = 0;
    pitches.forEach((pitch, i) => {
      const at = start + i * (left ? 0.125 : 0.18);
      voice.frequency.setValueAtTime(pitch * 0.92, at);
      voice.frequency.exponentialRampToValueAtTime(pitch * 1.18, at + 0.028);
      voice.frequency.exponentialRampToValueAtTime(pitch * 0.83, at + 0.102);
      envelope.gain.setValueAtTime(0, at);
      envelope.gain.linearRampToValueAtTime(left ? 0.012 : 0.009, at + 0.021);
      envelope.gain.exponentialRampToValueAtTime(0.00001, at + 0.1);
    });
    voice.connect(envelope).connect(pan).connect(output);
    voice.start(start);
    voice.stop(start + 0.6);
    left = !left;
    timer = window.setTimeout(() => call(context), (left ? 6600 : 2200) + Math.random() * 3000);
  }
  call(audio);
  return () => {
    window.clearTimeout(timer);
    fadeOut(audio, output, water, swell ? [swell] : []);
  };
}

// Rain on umbrellas and the low swish of traffic passing along Threadneedle Street.
function startBankAmbience() {
  const audio = muted ? null : getContext();
  if (!audio) return;
  const mix = fadeIn(audio, 1);
  const rain = loopingNoise(audio, 4);
  const hiss = audio.createBiquadFilter();
  hiss.type = 'bandpass';
  hiss.frequency.value = 2600;
  const rainLevel = audio.createGain();
  rainLevel.gain.value = 0.035;
  rain.connect(hiss).connect(rainLevel).connect(mix);
  const tyres = audio.createBiquadFilter();
  tyres.type = 'lowpass';
  tyres.frequency.value = 260;
  const volume = audio.createGain();
  volume.gain.value = 0.115;
  const pass = audio.createOscillator();
  pass.frequency.value = 0.155;
  const swell = audio.createGain();
  swell.gain.value = 0.074;
  pass.connect(swell).connect(volume.gain);
  rain.connect(tyres).connect(volume).connect(mix);
  rain.start();
  pass.start();
  return () => fadeOut(audio, mix, rain, [pass]);
}

const PEAL_LENGTH = 24;

// Render each bronze bell once. Its hum outlasts the brighter, slightly
// inharmonic upper partials. The second row changes the order of the strikes.
function* cathedralPeal(audio: AudioContext) {
  const rate = Math.min(audio.sampleRate, 16000);
  const buffer = audio.createBuffer(1, rate * PEAL_LENGTH, rate);
  const channel = buffer.getChannelData(0);
  const partials = [
    [0.5, 0.034, 1.66],
    [1, 0.061, 1.31],
    [1.194, 0.022, 1.03],
    [1.502, 0.016, 0.92],
    [2.006, 0.031, 0.63],
    [2.54, 0.012, 0.41],
    [3.015, 0.009, 0.32],
    [4.18, 0.006, 0.14],
  ];
  const bells = [
    [329.63, 0.6, 10.7],
    [293.66, 1.49, 9.75],
    [246.94, 2.39, 12.59],
    [196, 3.31, 11.64],
    [164.81, 4.42, 13.77],
  ];
  for (const [pitch, first, second] of bells) {
    const a = Math.round(first * rate);
    const b = Math.round(second * rate);
    for (let i = 0; i < rate * 6; i++) {
      if (i % rate === 0) yield;
      const t = i / rate;
      let tone = 0;
      for (const [ratio, level, decay] of partials) {
        tone += level * Math.sin(2 * Math.PI * pitch * ratio * t) * Math.exp(-t / decay);
      }
      tone *= Math.min(1, t * 155, (6 - t) * 2);
      channel[a + i] += tone;
      channel[b + i] += tone * 0.86;
    }
  }
  return buffer;
}

function startCathedralAmbience() {
  const audio = muted ? null : getContext();
  if (!audio) return;
  const mix = fadeIn(audio, 0.5);
  const bells = joinIn(audio, mix, cathedralPeal, PEAL_LENGTH);
  const breeze = loopingNoise(audio, 4);
  const air = audio.createBiquadFilter();
  air.type = 'bandpass';
  air.frequency.value = 460;
  const level = audio.createGain();
  level.gain.value = 0.036;
  breeze.connect(air).connect(level).connect(mix);
  breeze.start();
  return () => fadeOut(audio, mix, breeze, bells());
}

// Low wind through the battlements, with two slow, slightly detuned viol tones.
function startTowerAmbience() {
  const audio = muted ? null : getContext();
  if (!audio) return;
  const mix = fadeIn(audio, 1.7);
  const wind = loopingNoise(audio, 4);
  const gust = audio.createBiquadFilter();
  gust.type = 'bandpass';
  gust.frequency.value = 195;
  const level = audio.createGain();
  level.gain.value = 0.14;
  wind.connect(gust).connect(level).connect(mix);
  const swell = audio.createOscillator();
  swell.frequency.value = 0.085;
  const depth = audio.createGain();
  depth.gain.value = 81;
  swell.connect(depth).connect(gust.frequency);
  const strings = [73.42, 73.78, 110, 146.84].map((frequency, i) => {
    const voice = audio.createOscillator();
    voice.frequency.value = frequency;
    const gain = audio.createGain();
    gain.gain.value = 0.018 / (1 + i * 0.6);
    voice.connect(gain).connect(mix);
    voice.start();
    return voice;
  });
  swell.start();
  wind.start();
  return () => fadeOut(audio, mix, wind, [swell, ...strings]);
}

// Cache one strike, including a delayed return from the opposite bank. Overlap
// the tails without allocating a minute of audio or relying on JS timers.
let greatBell: AudioBuffer | null = null;
function bigBenStrike(audio: AudioContext) {
  if (greatBell) return greatBell;
  const rate = Math.min(audio.sampleRate, 16000);
  const buffer = audio.createBuffer(1, rate * 8, rate);
  const samples = buffer.getChannelData(0);
  const partials = [
    [82.4, 0.064, 2.04],
    [164.8, 0.105, 1.62],
    [165.45, 0.034, 1.53],
    [196, 0.041, 1.3],
    [247.2, 0.026, 1.05],
    [331, 0.048, 1.02],
    [441, 0.019, 0.84],
    [657, 0.018, 0.42],
    [937, 0.014, 0.14],
  ];
  const echo = Math.round(0.43 * rate);
  for (let i = 0; i < samples.length - echo; i++) {
    const t = i / rate;
    let amplitude = 0;
    for (const [hz, volume, decay] of partials) {
      amplitude += volume * Math.sin(2 * Math.PI * hz * t) * Math.exp(-t / decay);
    }
    const sample = amplitude * Math.min(1, t * 85) * Math.min(1, (samples.length - echo - i) / rate);
    samples[i] += sample;
    samples[i + echo] += 0.22 * sample;
  }
  greatBell = buffer;
  return buffer;
}

function startWestminster(elapsed: number) {
  const audio = muted ? null : getContext();
  if (!audio) return;
  const mix = fadeIn(audio, 0.7);
  const wind = loopingNoise(audio, 4);
  const breeze = audio.createBiquadFilter();
  breeze.type = 'bandpass';
  breeze.frequency.value = 355;
  const volume = audio.createGain();
  volume.gain.value = 0.06;
  wind.connect(breeze).connect(volume).connect(mix);
  wind.start();

  const bells: AudioScheduledSourceNode[] = [];
  const start = audio.currentTime - elapsed;
  // The closing phrase gives the eye time to follow the minute hand to XII.
  for (const [i, hz] of [415.3, 370, 329.63, 246.94].entries()) {
    const offset = 0.78 + i * 1.04;
    if (offset < elapsed) continue;
    const at = start + offset;
    const note = audio.createOscillator();
    note.frequency.value = hz;
    const level = audio.createGain();
    level.gain.setValueAtTime(0, at);
    level.gain.linearRampToValueAtTime(0.074, at + 0.018);
    level.gain.exponentialRampToValueAtTime(0.0001, at + 3.7);
    note.connect(level).connect(mix);
    note.start(at);
    note.stop(at + 3.72);
    bells.push(note);
  }
  for (let i = 0; i < TOLLS; i++) {
    const offset = MIDNIGHT + i * TOLL_INTERVAL;
    if (offset < elapsed) continue;
    const bell = audio.createBufferSource();
    bell.buffer = bigBenStrike(audio);
    bell.connect(mix);
    bell.start(start + offset);
    bells.push(bell);
  }
  return () => fadeOut(audio, mix, wind, bells);
}

// A low draught between the houses and the strikes of a distant clock.
// The partials decay independently, leaving a faint metallic tail.
function startClockAmbience(strikes: readonly [number, ...number[]], pitch: number) {
  const audio = muted ? null : getContext();
  if (!audio) return;
  const now = audio.currentTime;
  const mix = fadeIn(audio, 1.2);

  const wind = loopingNoise(audio, 4);
  const filter = audio.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = 295;
  const drift = audio.createOscillator();
  drift.frequency.value = 0.066;
  const depth = audio.createGain();
  depth.gain.value = 94;
  drift.connect(depth).connect(filter.frequency);
  const gain = audio.createGain();
  gain.gain.value = 0.095;
  wind.connect(filter).connect(gain).connect(mix);
  wind.start();
  drift.start();

  const bells = [147, 294, 351, 617, 801].map((frequency, i) => {
    const bell = audio.createOscillator();
    bell.frequency.value = frequency * pitch;
    const envelope = audio.createGain();
    envelope.gain.value = 0;
    for (const delay of strikes) {
      const at = now + delay;
      envelope.gain.setValueAtTime(0, at);
      envelope.gain.linearRampToValueAtTime(0.045 / (i + 1), at + 0.035);
      envelope.gain.exponentialRampToValueAtTime(0.00001, at + 3 - i * 0.36);
    }
    bell.connect(envelope).connect(mix);
    bell.start(now + strikes[0]);
    bell.stop(now + strikes[strikes.length - 1] + 3.05);
    return bell;
  });
  return () => fadeOut(audio, mix, wind, [drift, ...bells]);
}

// A muffled four-bar bass line behind the venue doors and tyres on wet asphalt.
// Render one seamless loop so the beat never depends on main-thread timers.
function startOxfordAmbience() {
  const audio = muted ? null : getContext();
  if (!audio) return;
  const mix = fadeIn(audio, 1.2);

  const club = audio.createBufferSource();
  club.buffer = clubLoopBuffer(audio);
  club.loop = true;
  club.connect(mix);
  club.start();

  const traffic = loopingNoise(audio, 5);
  const filter = audio.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = 670;
  const volume = audio.createGain();
  volume.gain.value = 0.061;
  const pass = audio.createOscillator();
  pass.frequency.value = 0.135;
  const depth = audio.createGain();
  depth.gain.value = 0.032;
  pass.connect(depth).connect(volume.gain);
  traffic.connect(filter).connect(volume).connect(mix);
  traffic.start();
  pass.start();
  return () => fadeOut(audio, mix, club, [traffic, pass]);
}

// Pan each spray with its pool and let the pressure rise and fall independently.
function startTrafalgarAmbience() {
  const audio = muted ? null : getContext();
  if (!audio) return;
  const mix = fadeIn(audio, 1.7);
  const sources = crowdNoise(audio, mix);
  const sprays = [-1, 1].map((side) => {
    const water = loopingNoise(audio, side < 0 ? 3 : 4);
    const spray = audio.createBiquadFilter();
    spray.type = 'lowpass';
    spray.frequency.value = 2600;
    const level = audio.createGain();
    level.gain.value = 0.047;
    const pan = audio.createStereoPanner();
    pan.pan.value = side * 0.57;
    const pulse = audio.createOscillator();
    pulse.frequency.value = 0.124 + side * 0.018;
    const depth = audio.createGain();
    depth.gain.value = 0.011;
    pulse.connect(depth).connect(level.gain);
    water.connect(spray).connect(level).connect(pan).connect(mix);
    pulse.start();
    water.start();
    sources.push(pulse);
    return water;
  });
  return () => fadeOut(audio, mix, sprays[0], [sprays[1], ...sources]);
}

// The splash stays centred while two slightly detuned bands of crowd noise
// drift independently on either side of the memorial.
function startPiccadillyAmbience() {
  const audio = muted ? null : getContext();
  if (!audio) return;
  const mix = fadeIn(audio, 1);
  const water = loopingNoise(audio, 3);
  const spray = audio.createBiquadFilter();
  spray.type = 'lowpass';
  spray.frequency.value = 2200;
  const level = audio.createGain();
  level.gain.value = 0.058;
  water.connect(spray).connect(level).connect(mix);
  water.start();
  const crowd = crowdNoise(audio, mix);
  return () => fadeOut(audio, mix, water, crowd);
}

function crowdNoise(audio: AudioContext, mix: GainNode) {
  const voices: AudioScheduledSourceNode[] = [];
  for (const side of [-1, 1]) {
    const crowd = loopingNoise(audio, side === 1 ? 4 : 5);
    const band = audio.createBiquadFilter();
    band.type = 'bandpass';
    band.frequency.value = 490 + side * 104;
    band.Q.value = 2;
    const pan = audio.createStereoPanner();
    pan.pan.value = side * 0.68;
    const volume = audio.createGain();
    volume.gain.value = 0.085;
    const swell = audio.createOscillator();
    swell.frequency.value = 0.24 + side * 0.087;
    const depth = audio.createGain();
    depth.gain.value = 0.049;
    swell.connect(depth).connect(volume.gain);
    crowd.connect(band).connect(volume).connect(pan).connect(mix);
    crowd.start();
    swell.start();
    voices.push(crowd, swell);
  }
  return voices;
}

// Two short, filtered noise transients per shutter. The noise source loops
// continuously and its gain envelope falls silent between exposures.
function startPremiereAmbience() {
  const audio = muted ? null : getContext();
  if (!audio) return;
  const mix = fadeIn(audio, 1.1);
  const voices = crowdNoise(audio, mix);
  const shutter = loopingNoise(audio, 3);
  const band = audio.createBiquadFilter();
  band.type = 'bandpass';
  band.frequency.value = 2650;
  const level = audio.createGain();
  level.gain.value = 0;
  const pan = audio.createStereoPanner();
  shutter.connect(band).connect(level).connect(pan).connect(mix);
  shutter.start();
  let timer: number;
  function schedule(context: AudioContext) {
    const { shot, next } = premiereTiming(performance.now());
    const at = context.currentTime + next / 1000;
    pan.pan.setValueAtTime(shot % 2 === 0 ? 0.67 : -0.67, at);
    for (const delay of [0, 0.072]) {
      level.gain.setValueAtTime(delay ? 0.058 : 0.095, at + delay);
      level.gain.exponentialRampToValueAtTime(0.0001, at + delay + 0.045);
    }
    timer = window.setTimeout(() => schedule(context), next + 50);
  }
  schedule(audio);
  return () => {
    window.clearTimeout(timer);
    fadeOut(audio, mix, shutter, voices);
  };
}

let arrivalLoop: AudioBuffer | null = null;

// Wheel noise slows to a stop, then the brakes vent and a platform chime sounds.
function arrivalBuffer(audio: AudioContext) {
  if (arrivalLoop) return arrivalLoop;
  const rate = Math.min(16000, audio.sampleRate);
  const loop = audio.createBuffer(1, rate * ARRIVAL_INTERVAL, rate);
  const samples = loop.getChannelData(0);
  let rumble = 0;
  for (let i = 0; i < samples.length; i++) {
    const t = i / rate;
    const stop = t - BRAKE_SECONDS;
    const speed = Math.max(0, -stop / BRAKE_SECONDS);
    const noise = Math.random() * 2 - 1;
    rumble += 0.063 * (noise - rumble);
    const clack = Math.cos(2 * Math.PI * stop * speed * 2) ** 16;
    let sound = rumble * Math.sin(Math.PI * speed) * (0.2 + 0.37 * clack);
    if (stop >= 0) sound += noise * 0.073 * Math.min(1, stop * 9) * Math.exp(-stop * 3.2);
    for (const [note, delay] of [
      [784, 0.53],
      [587.33, 0.94],
    ]) {
      const age = stop - delay;
      if (age > 0) sound += 0.054 * Math.sin(2 * Math.PI * note * age) * Math.min(1, age * 90) * Math.exp(-age * 2.9);
    }
    samples[i] = sound;
  }
  arrivalLoop = loop;
  return loop;
}

function startRushHour(elapsed: number) {
  const audio = muted ? null : getContext();
  if (!audio) return;
  const mix = fadeIn(audio, 0.6);
  const arrivals = audio.createBufferSource();
  arrivals.buffer = arrivalBuffer(audio);
  arrivals.loop = true;
  const crowd = crowdNoise(audio, mix);
  arrivals.connect(mix);
  arrivals.start(0, elapsed % ARRIVAL_INTERVAL);
  return () => fadeOut(audio, mix, arrivals, crowd);
}

let hornLoop: AudioBuffer | null = null;
function bridgeHorn(audio: AudioContext) {
  if (hornLoop) return hornLoop;
  const rate = Math.min(audio.sampleRate, 8000);
  const buffer = audio.createBuffer(1, rate * LIFT_PERIOD, rate);
  const samples = buffer.getChannelData(0);
  for (let i = 0; i < rate * 4; i++) {
    const t = i / rate;
    const phase = t * Math.PI * 2;
    const gain = Math.min(1, t * 6) * Math.exp(-Math.max(0, t - 1.2) * 3.4);
    const tone =
      Math.sin(phase * 110) +
      0.61 * Math.sin(phase * 164.82) +
      0.26 * Math.sin(phase * 220.6) +
      0.17 * Math.sin(phase * 331);
    const start = Math.round(HORN_AT * rate) + i;
    samples[start] += 0.046 * gain * tone;
    samples[start + Math.round(0.62 * rate)] += 0.011 * gain * tone;
  }
  hornLoop = buffer;
  return buffer;
}

function startWaterAmbience(location: 'thames' | 'canal' | 'bridge', elapsed = 0) {
  const canal = location === 'canal';
  const audio = muted ? null : getContext();
  if (!audio) return;
  const mix = fadeIn(audio, 1.2);
  const water = loopingNoise(audio, 5);
  const lap = audio.createBiquadFilter();
  lap.type = 'bandpass';
  lap.frequency.value = canal ? 940 : 670;
  const volume = audio.createGain();
  volume.gain.value = canal ? 0.036 : 0.052;
  water.connect(lap);
  lap.connect(volume);
  volume.connect(mix);
  const swell = audio.createOscillator();
  swell.frequency.value = canal ? 0.16 : 0.24;
  const depth = audio.createGain();
  depth.gain.value = canal ? 0.018 : 0.029;
  swell.connect(depth);
  depth.connect(volume.gain);
  water.start();
  swell.start();
  const sources: AudioScheduledSourceNode[] = [swell];
  if (location === 'bridge') {
    const horn = audio.createBufferSource();
    horn.buffer = bridgeHorn(audio);
    horn.loop = true;
    horn.connect(mix);
    horn.start(0, elapsed % LIFT_PERIOD);
    sources.push(horn);
  }
  return () => fadeOut(audio, mix, water, sources);
}

// A quiet electric piano behind the footsteps and conversation on the pavement.
const SALON_LENGTH = 12;
function* salonMusic(audio: AudioContext) {
  const rate = audio.sampleRate;
  const chords = [
    [50, 57, 61, 66, 69, 73],
    [47, 54, 57, 62, 66, 69],
    [43, 50, 54, 59, 62, 66],
    [45, 52, 55, 59, 61, 64],
  ];
  const loop = audio.createBuffer(1, rate * SALON_LENGTH, rate);
  const out = loop.getChannelData(0);
  for (const [bar, notes] of chords.entries()) {
    for (const [i, note] of notes.entries()) {
      const start = Math.round(rate * (bar * 3 + [0, 1, 1.02, 1.04, 2, 2.5][i]));
      const pitch = 440 * 2 ** ((note - 69) / 12);
      for (let j = 0; j < 3 * rate; j++) {
        const t = j / rate;
        const phase = t * 2 * Math.PI * pitch;
        const envelope = 0.031 * Math.min(1, t * 75) * Math.exp(-t * 2.37);
        out[(start + j) % out.length] +=
          envelope * (Math.sin(phase) + 0.26 * Math.sin(2.002 * phase) + 0.09 * Math.sin(3 * phase));
      }
      yield;
    }
  }
  return loop;
}

function startMusicAmbience(piece: Piece, length: number, elapsed = 0) {
  const audio = muted ? null : getContext();
  if (!audio) return;
  const mix = fadeIn(audio, 1.4);
  const music = joinIn(audio, mix, piece, length, elapsed);
  const [crowd, ...voices] = crowdNoise(audio, mix);
  return () => fadeOut(audio, mix, crowd, [...voices, ...music()]);
}

// A fingerpicked café waltz. Notes crossing the loop boundary ring into the next bar.
const CAFE_LENGTH = 12;
function* cafeWaltz(audio: AudioContext) {
  const rate = audio.sampleRate;
  const loop = audio.createBuffer(1, rate * CAFE_LENGTH, rate);
  const data = loop.getChannelData(0);
  const bars = [
    [48, 64, 67, 71, 67, 64],
    [45, 60, 64, 69, 72, 71],
    [41, 60, 65, 69, 67, 65],
    [43, 59, 62, 67, 65, 62],
    [48, 64, 67, 72, 76, 74],
    [45, 64, 69, 72, 71, 69],
    [50, 62, 65, 69, 67, 65],
    [43, 59, 62, 65, 62, 59],
  ];
  for (const [i, bar] of bars.entries()) {
    for (const [j, note] of bar.entries()) {
      const start = Math.round((6 * i + j) * rate * 0.25);
      const f = (2 * Math.PI * 440 * 2 ** ((note - 69) / 12)) / rate;
      for (let k = 0; k < rate; k++) {
        const t = k / rate;
        const envelope = Math.min(1, t * 128) * Math.exp(-6 * t) * (j === 0 ? 0.044 : 0.025);
        data[(start + k) % data.length] +=
          envelope * (Math.sin(f * k) + 0.34 * Math.sin(2 * f * k) + 0.19 * Math.sin(3 * f * k));
      }
      yield;
    }
  }
  return loop;
}

const AMBIENCE: Record<LandmarkScene, (elapsed: number) => (() => void) | undefined> = {
  'somerset-house': (elapsed) => startMusicAmbience(skatingWaltz, SKATE_LOOP, elapsed),
  battersea: (elapsed) => startMusicAmbience(batterseaScore, POWER_LOOP, elapsed),
  'notting-hill': (elapsed) => startMusicAmbience(portobelloWaltz, MARKET_LOOP, elapsed),
  'natural-history-museum': (elapsed) => startMusicAmbience(hallScore, SCORE_LENGTH, elapsed),
  chinatown: (elapsed) => startMusicAmbience(lionDrums, DANCE_LENGTH, elapsed),
  'buckingham-palace': (elapsed) => startMusicAmbience(guardMarch, PARADE_LENGTH, elapsed),
  'trafalgar-square': startTrafalgarAmbience,
  'covent-garden': (elapsed) => startMusicAmbience(piazzaWaltz, WALTZ_LENGTH, elapsed),
  'camden-market': (elapsed) => startMusicAmbience(camdenSet, SET_LENGTH, elapsed),
  westminster: startWestminster,
  marylebone: () => startMusicAmbience(cafeWaltz, CAFE_LENGTH),
  'bond-street': () => startMusicAmbience(salonMusic, SALON_LENGTH),
  'tower-bridge': (elapsed) => startWaterAmbience('bridge', elapsed),
  waterloo: () => startWaterAmbience('thames'),
  'mile-end': () => startWaterAmbience('canal'),
  'liverpool-street': startRushHour,
  bank: startBankAmbience,
  'st-pauls': startCathedralAmbience,
  'tower-hill': startTowerAmbience,
  'leicester-square': startPremiereAmbience,
  'piccadilly-circus': startPiccadillyAmbience,
  'oxford-circus': startOxfordAmbience,
  holborn: () => startClockAmbience([0.85, 4.05, 7.25], 0.75),
  'baker-street': () => startClockAmbience([1.25, 4.45], 1),
  'hyde-park': () => startParkAmbience(true),
  'regents-park': () => startParkAmbience(),
  'kings-cross': startStationAmbience,
};

export function startLandmarkAmbience(landmark: LandmarkScene, elapsed = 0) {
  return AMBIENCE[landmark](elapsed);
}
