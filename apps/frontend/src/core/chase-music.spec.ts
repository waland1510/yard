import { FULL_GAME } from '@yard/shared-utils';
import { type ChaseMusic, createChaseMusic } from './chase-music';
import { beatSeconds } from './chase-music-composer';

class FakeParam {
  value = 1;
  setValueAtTime = vi.fn();
  linearRampToValueAtTime = vi.fn();
  exponentialRampToValueAtTime = vi.fn();
  setTargetAtTime = vi.fn();
  cancelScheduledValues = vi.fn();
}

const starts: number[] = [];

class FakeNode {
  gain = new FakeParam();
  frequency = new FakeParam();
  delayTime = new FakeParam();
  Q = new FakeParam();
  connect = vi.fn((target: unknown) => target);
  start = vi.fn((at: number) => starts.push(at));
  stop = vi.fn();
}

class FakeContext {
  static all: FakeContext[] = [];
  static blocked = false;
  currentTime = 0;
  sampleRate = 8;
  state = 'suspended';
  destination = new FakeNode();
  createBuffer = () => ({ getChannelData: () => new Float32Array(8) });
  createGain = () => new FakeNode();
  createDelay = () => new FakeNode();
  createBiquadFilter = () => new FakeNode();
  createOscillator = () => new FakeNode();
  createBufferSource = () => new FakeNode();
  createDynamicsCompressor = () => new FakeNode();
  resume = vi.fn(async () => {
    if (!FakeContext.blocked) this.state = 'running';
  });
  suspend = vi.fn(async () => {
    this.state = 'suspended';
  });
  close = vi.fn(async () => {
    this.state = 'closed';
  });
  constructor() {
    FakeContext.all.push(this);
  }
}

const NIGHT = { round: 1, holding: false, rules: FULL_GAME };
const LAST = { round: 21, holding: false, rules: FULL_GAME };
let music: ChaseMusic | null = null;

/** Lets the clock and the audio run side by side. */
function run(seconds: number) {
  const audio = FakeContext.all[0];
  for (let elapsed = 0; elapsed < seconds; elapsed += 0.03) {
    if (audio.state === 'running') audio.currentTime += 0.03;
    vi.advanceTimersByTime(30);
  }
}

describe('chase music', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.stubGlobal('AudioContext', FakeContext);
    FakeContext.all = [];
    FakeContext.blocked = false;
    starts.length = 0;
    music = createChaseMusic(NIGHT);
  });
  afterEach(() => {
    music?.stop();
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('chaseMusic_untilTheBrowserAllowsSound_schedulesNothing', async () => {
    music?.stop();
    FakeContext.all = [];
    FakeContext.blocked = true;
    music = createChaseMusic(NIGHT);
    FakeContext.all[0].state = 'suspended';
    music?.setPlaying(true);
    run(3);
    music?.yourTurn();
    expect(starts).toHaveLength(0);

    FakeContext.blocked = false;
    music?.wake();
    run(3);
    expect(starts.length).toBeGreaterThan(0);
  });

  it('chaseMusic_newCueMidBar_waitsForTheBarLine', () => {
    music?.setPlaying(true);
    run(1);
    starts.length = 0;
    music?.setCue(LAST);
    const barLine = 0.1 + 4 * beatSeconds(NIGHT);
    run(barLine + 2 * beatSeconds(LAST) - 1);
    const perBeat = (from: number, beat: number) => starts.filter((at) => at >= from && at < from + beat).length;
    const before = perBeat(barLine - beatSeconds(NIGHT), beatSeconds(NIGHT) - 0.01);
    const after = perBeat(barLine - 0.01, beatSeconds(LAST));
    expect(after).toBeGreaterThan(before * 1.5);
    expect(starts.some((at) => Math.abs(at - barLine) < 0.001)).toBe(true);
  });

  it('chaseMusic_paused_sleepsAndWakesAgain', () => {
    const [audio] = FakeContext.all;
    music?.setPlaying(true);
    run(2);
    music?.setPlaying(false);
    run(1);
    expect(audio.state).toBe('suspended');
    starts.length = 0;
    run(5);
    expect(starts).toHaveLength(0);

    music?.setPlaying(true);
    run(2);
    expect(audio.state).toBe('running');
    expect(starts.length).toBeGreaterThan(0);
  });

  it('chaseMusic_wokenDuringTheFade_doesNotFallAsleep', () => {
    music?.setPlaying(true);
    run(1);
    music?.setPlaying(false);
    run(0.1);
    music?.setPlaying(true);
    run(2);
    expect(FakeContext.all[0].suspend).not.toHaveBeenCalled();
  });

  it('chaseMusic_yourTurn_answersOnTheBeat', () => {
    music?.setPlaying(true);
    run(1);
    starts.length = 0;
    music?.yourTurn();
    const beats = (starts[0] - 0.1) / beatSeconds(NIGHT);
    expect(starts[0]).toBeGreaterThan(1.25);
    expect(beats).toBeCloseTo(Math.round(beats), 5);
  });

  it('chaseMusic_afterAStall_doesNotPlayTheMissedNotesAtOnce', () => {
    music?.setPlaying(true);
    run(1);
    starts.length = 0;
    FakeContext.all[0].currentTime += 20;
    vi.advanceTimersByTime(60);
    expect(starts.length).toBeLessThan(8);
    expect(Math.min(...starts)).toBeGreaterThan(20);
  });

  it('chaseMusic_stopped_closesTheContextAndItsTimers', () => {
    music?.setPlaying(true);
    run(1);
    music?.stop();
    vi.advanceTimersByTime(1000);
    expect(FakeContext.all[0].close).toHaveBeenCalledTimes(1);
    expect(vi.getTimerCount()).toBe(0);
  });
});
