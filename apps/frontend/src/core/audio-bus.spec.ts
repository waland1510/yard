// @vitest-environment jsdom
import type { LandmarkScene } from './map-data';

type AudioBus = typeof import('./audio-bus');

const NOW = 10;
const FADE_END = 10.25;

class FakeParam {
  value = 0.4;
  setValueAtTime = vi.fn();
  linearRampToValueAtTime = vi.fn();
  exponentialRampToValueAtTime = vi.fn();
  cancelScheduledValues = vi.fn();
}

class FakeNode {
  gain = new FakeParam();
  frequency = new FakeParam();
  Q = new FakeParam();
  pan = new FakeParam();
  buffer: unknown = null;
  loop = false;
  type = '';
  onended: (() => void) | null = null;
  connect = vi.fn((target: unknown) => target);
  disconnect = vi.fn();
  start = vi.fn();
  stop = vi.fn();
}

class FakeContext {
  static last: FakeContext;
  currentTime = NOW;
  sampleRate = 800;
  state = 'running';
  destination = new FakeNode();
  nodes: FakeNode[] = [];
  createBuffer = vi.fn((_channels: number, length: number) => {
    const samples = new Float32Array(length);
    return { getChannelData: () => samples };
  });
  constructor() {
    FakeContext.last = this;
  }
  private node = () => {
    const node = new FakeNode();
    this.nodes.push(node);
    return node;
  };
  createGain = this.node;
  createBiquadFilter = this.node;
  createOscillator = this.node;
  createBufferSource = this.node;
  createStereoPanner = this.node;

  get mix() {
    return this.nodes.filter((node) => node.connect.mock.calls.some(([target]) => target === this.destination));
  }
}

async function loadBus(): Promise<AudioBus> {
  vi.resetModules();
  Object.defineProperty(window, 'AudioContext', { writable: true, value: FakeContext });
  return import('./audio-bus');
}

const isTune = ({ start }: FakeNode) => start.mock.calls.some(([, offset]) => offset !== undefined);

const tuneOf = (audio: FakeContext) =>
  vi.waitFor(() => {
    const tune = audio.nodes.find(isTune);
    if (!tune) throw new Error('No tune yet');
    return tune;
  });

afterEach(() => vi.useRealTimers());

it('audioBus_callStarts_cutsActiveAndFadingLandmarksButKeepsPublicEffects', async () => {
  const bus = await loadBus();
  bus.startLandmarkAmbience('westminster')?.();
  const stop = bus.startLandmarkAmbience('kings-cross');
  bus.play('ticket-spent');
  const [bells, station, ticket] = FakeContext.last.mix;
  bus.silenceLocationAudio();
  expect(bells.disconnect).toHaveBeenCalledOnce();
  expect(station.disconnect).toHaveBeenCalledOnce();
  expect(ticket.disconnect).not.toHaveBeenCalled();
  stop?.();
});

it.each<LandmarkScene>([
  'kings-cross',
  'somerset-house',
  'battersea',
  'notting-hill',
  'natural-history-museum',
  'chinatown',
  'hyde-park',
  'regents-park',
  'baker-street',
  'oxford-circus',
  'piccadilly-circus',
  'westminster',
  'mile-end',
  'buckingham-palace',
  'trafalgar-square',
  'covent-garden',
  'camden-market',
  'marylebone',
  'holborn',
  'bond-street',
  'waterloo',
  'liverpool-street',
  'bank',
  'st-pauls',
  'tower-bridge',
  'tower-hill',
  'leicester-square',
])('audioBus_%sAmbienceStopped_fadesOutBeforeReleasingTheGraph', async (landmark) => {
  vi.useFakeTimers();
  const bus = await loadBus();
  const stop = bus.startLandmarkAmbience(landmark);
  const audio = FakeContext.last;
  const [mix] = audio.mix;
  const started = audio.nodes.filter((node) => node.start.mock.calls.length > 0);

  stop?.();

  expect(audio.mix).toHaveLength(1);
  expect(mix.disconnect).not.toHaveBeenCalled();
  expect(mix.gain.linearRampToValueAtTime).toHaveBeenLastCalledWith(0, FADE_END);
  for (const source of started) expect(source.stop).toHaveBeenCalled();
  const beds = started.filter((source) => source.onended);
  expect(beds).toHaveLength(1);
  expect(beds[0].loop).toBe(true);
  expect(beds[0].stop).toHaveBeenLastCalledWith(FADE_END);
  beds[0].onended?.();
  expect(mix.disconnect).toHaveBeenCalledTimes(1);
});

it('audioBus_oxfordAmbienceRestarted_reusesItsRenderedBuffers', async () => {
  const bus = await loadBus();
  bus.startLandmarkAmbience('oxford-circus')?.();
  const audio = FakeContext.last;
  expect(audio.createBuffer).toHaveBeenCalledTimes(2);

  bus.startLandmarkAmbience('oxford-circus')?.();

  expect(audio.createBuffer).toHaveBeenCalledTimes(2);
  const buffers = audio.nodes.filter((node) => node.buffer).map((node) => node.buffer);
  expect(buffers).toHaveLength(4);
  expect(buffers[2]).toBe(buffers[0]);
  expect(buffers[3]).toBe(buffers[1]);
});

it('audioBus_stationAndBakerAmbience_shareOneNoiseBuffer', async () => {
  const bus = await loadBus();
  bus.startLandmarkAmbience('kings-cross')?.();
  bus.startLandmarkAmbience('baker-street')?.();
  expect(FakeContext.last.createBuffer).toHaveBeenCalledTimes(1);
});

it('audioBus_ambienceWhileMuted_startsNothing', async () => {
  const bus = await loadBus();
  bus.setMuted(true);
  expect(bus.startLandmarkAmbience('westminster')).toBeUndefined();
  expect(bus.startLandmarkAmbience('mile-end')).toBeUndefined();
  expect(bus.startLandmarkAmbience('somerset-house')).toBeUndefined();
  expect(bus.startLandmarkAmbience('battersea')).toBeUndefined();
  expect(bus.startLandmarkAmbience('notting-hill')).toBeUndefined();
  expect(bus.startLandmarkAmbience('natural-history-museum')).toBeUndefined();
  expect(bus.startLandmarkAmbience('chinatown')).toBeUndefined();
  expect(bus.startLandmarkAmbience('hyde-park')).toBeUndefined();
  expect(bus.startLandmarkAmbience('buckingham-palace')).toBeUndefined();
  expect(bus.startLandmarkAmbience('trafalgar-square')).toBeUndefined();
  expect(bus.startLandmarkAmbience('covent-garden')).toBeUndefined();
  expect(bus.startLandmarkAmbience('camden-market')).toBeUndefined();
  expect(bus.startLandmarkAmbience('marylebone')).toBeUndefined();
  expect(bus.startLandmarkAmbience('holborn')).toBeUndefined();
  expect(bus.startLandmarkAmbience('bond-street')).toBeUndefined();
  expect(bus.startLandmarkAmbience('waterloo')).toBeUndefined();
  expect(bus.startLandmarkAmbience('liverpool-street')).toBeUndefined();
  expect(bus.startLandmarkAmbience('bank')).toBeUndefined();
  expect(bus.startLandmarkAmbience('st-pauls')).toBeUndefined();
  expect(bus.startLandmarkAmbience('tower-bridge')).toBeUndefined();
  expect(bus.startLandmarkAmbience('tower-hill')).toBeUndefined();
  expect(bus.startLandmarkAmbience('leicester-square')).toBeUndefined();
  expect(bus.startLandmarkAmbience('piccadilly-circus')).toBeUndefined();
  expect(bus.startLandmarkAmbience('oxford-circus')).toBeUndefined();
  expect(bus.startLandmarkAmbience('kings-cross')).toBeUndefined();
});

it('audioBus_leicesterSquareStops_cancelsUpcomingShutters', async () => {
  vi.useFakeTimers();
  const bus = await loadBus();
  const before = vi.getTimerCount();
  const stop = bus.startLandmarkAmbience('leicester-square');
  vi.advanceTimersByTime(5700);
  const panner = FakeContext.last.nodes.find((node) => node.pan.setValueAtTime.mock.calls.length > 0);
  expect(panner?.pan.setValueAtTime.mock.calls.length).toBeGreaterThanOrEqual(6);
  expect(vi.getTimerCount()).toBe(before + 1);
  stop?.();
  expect(vi.getTimerCount()).toBe(before);
});

it('audioBus_stPauls_reusesAQuietlyLoopingPealWithDistinctStrikes', async () => {
  const bus = await loadBus();
  const stop = bus.startLandmarkAmbience('st-pauls');
  const audio = FakeContext.last;
  const bells = await tuneOf(audio);
  const samples = (bells.buffer as AudioBuffer).getChannelData(0);
  const peak = (from: number, to: number) =>
    samples
      .slice(from * audio.sampleRate, to * audio.sampleRate)
      .reduce((max, value) => Math.max(max, Math.abs(value)), 0);
  expect(peak(0, 0.59)).toBe(0);
  for (const at of [0.6, 1.49, 2.39, 3.31, 4.42, 9.75, 10.7, 11.64, 12.59, 13.77]) {
    expect(peak(at, at + 0.1)).toBeGreaterThan(0.05);
  }
  expect(peak(0, 24)).toBeLessThan(1);
  expect(peak(20, 24)).toBe(0);
  stop?.();
  bus.startLandmarkAmbience('st-pauls')?.();
  expect(audio.createBuffer).toHaveBeenCalledTimes(2);
});

it('audioBus_liverpoolStreet_rejoinsTheCurrentTrainWhenUnmuted', async () => {
  const bus = await loadBus();
  const stop = bus.startLandmarkAmbience('liverpool-street', 12.6);
  const ctx = FakeContext.last;
  const first = ctx.nodes.find((node) => node.onended === null && node.loop);
  expect(first?.start.mock.calls[0][1]).toBeCloseTo(2.6);
  stop?.();
  const resume = bus.startLandmarkAmbience('liverpool-street', 21.3);
  const loops = ctx.nodes.filter((node) => node.buffer === first?.buffer);
  expect(loops).toHaveLength(2);
  expect(loops[1].start.mock.calls[0][1]).toBeCloseTo(1.3);
  resume?.();
});

it('audioBus_westminster_schedulesTwelveStrokesAndSkipsElapsedChimesOnUnmute', async () => {
  const bus = await loadBus();
  const stop = bus.startLandmarkAmbience('westminster');
  const audio = FakeContext.last;
  const strikes = () => audio.nodes.filter((node) => node.buffer && !node.loop);
  const scheduled = strikes();
  expect(scheduled).toHaveLength(12);
  scheduled.forEach((source, i) => {
    expect(source.start).toHaveBeenCalledWith(NOW + 6 + i * 3.6);
    expect(source.buffer).toBe(scheduled[0].buffer);
  });
  const samples = (scheduled[0].buffer as AudioBuffer).getChannelData(0);
  expect(samples.some((sample) => Math.abs(sample) > 0.05)).toBe(true);
  stop?.();
  for (const source of scheduled) expect(source.stop).toHaveBeenCalledWith(FADE_END);
  const resume = bus.startLandmarkAmbience('westminster', 10);
  const rest = strikes().slice(12);
  expect(rest).toHaveLength(10);
  expect(rest[0].start.mock.calls[0][0]).toBeCloseTo(NOW + 3.2);
  resume?.();
});

it('audioBus_towerBridge_resumesTheHornOnTheNextPass', async () => {
  const bus = await loadBus();
  const stop = bus.startLandmarkAmbience('tower-bridge', 42);
  const audio = FakeContext.last;
  const source = audio.nodes.find((node) => node.start.mock.calls.some((args) => args[1] === 4));
  if (!source) throw new Error('Missing bridge horn');
  expect(source.loop).toBe(true);
  const samples = (source.buffer as AudioBuffer).getChannelData(0);
  expect(samples).toHaveLength(audio.sampleRate * 38);
  expect(samples.slice(0, 8 * audio.sampleRate).every((value) => value === 0)).toBe(true);
  expect(samples.slice(8 * audio.sampleRate, 10 * audio.sampleRate).some((value) => value > 0.02)).toBe(true);
  stop?.();
  expect(source.stop).toHaveBeenCalledWith(FADE_END);
});

it('camdenMarket_unmute_rejoinsTheBandOnTheCurrentBeat', async () => {
  const bus = await loadBus();
  const stop = bus.startLandmarkAmbience('camden-market', 18.25);
  const audio = FakeContext.last;
  const music = await tuneOf(audio);
  expect(music.start).toHaveBeenCalledWith(0, 2.25);
  const samples = (music.buffer as AudioBuffer).getChannelData(0);
  expect(samples).toHaveLength(audio.sampleRate * 16);
  expect(samples.some((sample) => Math.abs(sample) > 0.05)).toBe(true);
  expect(samples.every((sample) => Math.abs(sample) < 1)).toBe(true);
  stop?.();
});

it('coventGarden_unmute_resumesTheWaltzInTimeWithTheAct', async () => {
  const bus = await loadBus();
  const stop = bus.startLandmarkAmbience('covent-garden', 20.4);
  const ctx = FakeContext.last;
  const music = await tuneOf(ctx);
  expect(music.start.mock.calls[0][1]).toBeCloseTo(1.2);
  const samples = (music.buffer as AudioBuffer).getChannelData(0);
  expect(samples).toHaveLength(ctx.sampleRate * 19.2);
  expect(samples.some((sample) => Math.abs(sample) > 0.05)).toBe(true);
  expect(samples.every((sample) => Math.abs(sample) < 1)).toBe(true);
  stop?.();
});

it('audioBus_landmarkLeftBeforeItsTuneIsWritten_playsItOnTheNextVisitOnly', async () => {
  const bus = await loadBus();
  bus.startLandmarkAmbience('battersea')?.();
  const audio = FakeContext.last;
  await vi.waitFor(() => expect(audio.createBuffer).toHaveBeenCalledTimes(3));
  await new Promise((resolve) => setTimeout(resolve, 60));
  const tunes = () => audio.nodes.filter(isTune);
  expect(tunes()).toHaveLength(0);

  const stop = bus.startLandmarkAmbience('battersea', 7);

  expect(tunes()).toHaveLength(1);
  expect(tunes()[0].start).toHaveBeenCalledWith(0, 7);
  expect(audio.createBuffer).toHaveBeenCalledTimes(3);
  stop?.();
  expect(tunes()[0].stop).toHaveBeenCalledWith(FADE_END);
});

it('audioBus_tuneThatTookAWhile_joinsInWhereItWouldBeByThen', async () => {
  const bus = await loadBus();
  const stop = bus.startLandmarkAmbience('camden-market', 15.5);
  const audio = FakeContext.last;
  audio.currentTime = NOW + 0.75;
  const music = await tuneOf(audio);
  expect(music.start).toHaveBeenCalledWith(0, 0.25);
  stop?.();
});

it('audioBus_trafalgarFountains_panTheSpraysToOppositeSides', async () => {
  const bus = await loadBus();
  const stop = bus.startLandmarkAmbience('trafalgar-square');
  const sprays = FakeContext.last.nodes.filter((node) => node.type === 'lowpass');
  expect(sprays).toHaveLength(2);
  const sides = sprays.map((filter) => {
    const [gain] = filter.connect.mock.calls[0];
    if (!(gain instanceof FakeNode)) throw new Error('Missing fountain gain');
    const [panner] = gain.connect.mock.calls[0];
    if (!(panner instanceof FakeNode)) throw new Error('Missing fountain panner');
    return panner.pan.value;
  });
  expect(sides[0]).toBeLessThan(0);
  expect(sides[1]).toBe(-sides[0]);
  stop?.();
});

it('buckinghamPalace_unmute_resumesTheMarchOnTheParadeClock', async () => {
  const bus = await loadBus();
  const stop = bus.startLandmarkAmbience('buckingham-palace', 36.5);
  const audio = FakeContext.last;
  const music = await tuneOf(audio);
  expect(music.start).toHaveBeenCalledWith(0, 12.5);
  const samples = (music.buffer as AudioBuffer).getChannelData(0);
  expect(samples).toHaveLength(audio.sampleRate * 24);
  expect(samples.every((sample) => Math.abs(sample) < 1)).toBe(true);
  expect(samples.some((sample) => Math.abs(sample) > 0.05)).toBe(true);
  stop?.();
});

it('chinatown_unmute_rejoinsTheDrumsAtTheDanceOffset', async () => {
  const bus = await loadBus();
  const stop = bus.startLandmarkAmbience('chinatown', 20.25);
  const audio = FakeContext.last;
  const music = await tuneOf(audio);
  expect(music.start).toHaveBeenCalledWith(0, 4.25);
  const data = (music.buffer as AudioBuffer).getChannelData(0);
  expect(data).toHaveLength(audio.sampleRate * 16);
  expect(data.every((sample) => Math.abs(sample) < 1)).toBe(true);
  expect(data.some((sample) => Math.abs(sample) > 0.05)).toBe(true);
  stop?.();
});

it('museum_unmute_resumesTheHallScoreAtTheVisitOffset', async () => {
  const bus = await loadBus();
  const stop = bus.startLandmarkAmbience('natural-history-museum', 23.5);
  const audio = FakeContext.last;
  const music = await tuneOf(audio);
  expect(music.start).toHaveBeenCalledWith(0, 3.5);
  const data = (music.buffer as AudioBuffer).getChannelData(0);
  expect(data).toHaveLength(audio.sampleRate * 20);
  expect(data.every((sample) => Math.abs(sample) < 1)).toBe(true);
  expect(data.some((sample) => Math.abs(sample) > 0.03)).toBe(true);
  stop?.();
});

it('nottingHill_unmute_resumesTheWaltzAndCycleBellAtTheVisitOffset', async () => {
  const bus = await loadBus();
  const stop = bus.startLandmarkAmbience('notting-hill', 20.25);
  const audio = FakeContext.last;
  const music = await tuneOf(audio);
  expect(music.start).toHaveBeenCalledWith(0, 2.25);
  const data = (music.buffer as AudioBuffer).getChannelData(0);
  expect(data).toHaveLength(audio.sampleRate * 18);
  expect(data.every((sample) => Math.abs(sample) < 1)).toBe(true);
  expect(data.some((sample) => Math.abs(sample) > 0.04)).toBe(true);
  stop?.();
});

it('battersea_unmute_resumesTheScoreInTimeWithTheStacks', async () => {
  const bus = await loadBus();
  const stop = bus.startLandmarkAmbience('battersea', 42.5);
  const audio = FakeContext.last;
  const music = await tuneOf(audio);
  expect(music.start).toHaveBeenCalledWith(0, 2.5);
  const samples = (music.buffer as AudioBuffer).getChannelData(0);
  expect(samples).toHaveLength(audio.sampleRate * 20);
  expect(samples.every((value) => Math.abs(value) < 1)).toBe(true);
  expect(samples.some((value) => Math.abs(value) > 0.06)).toBe(true);
  stop?.();
});

it('somersetHouse_unmute_resumesTheWaltzAtTheSkatersVisitTime', async () => {
  const bus = await loadBus();
  const stop = bus.startLandmarkAmbience('somerset-house', 21);
  const audio = FakeContext.last;
  const music = await tuneOf(audio);
  expect(music.start).toHaveBeenCalledWith(0, 3);
  const samples = (music.buffer as AudioBuffer).getChannelData(0);
  expect(samples).toHaveLength(audio.sampleRate * 18);
  expect(samples.every((value) => Math.abs(value) < 1)).toBe(true);
  expect(samples.some((value) => Math.abs(value) > 0.04)).toBe(true);
  stop?.();
});
