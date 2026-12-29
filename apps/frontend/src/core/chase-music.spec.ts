import { FULL_GAME } from '@yard/shared-utils';
import { type ChaseMusic, createChaseMusic, type SetList } from './chase-music';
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
const heard: string[] = [];
const SET_LIST: SetList = {
  theme: 'classic',
  seed: 'seed',
  next: (chapter) => heard.push(chapter) - 1,
};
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
    heard.length = 0;
    music = createChaseMusic(NIGHT, SET_LIST);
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
    music = createChaseMusic(NIGHT, SET_LIST);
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

  it('chaseMusic_betweenTunes_restsAndThenPlaysAnother', () => {
    music?.setPlaying(true);
    run(200);
    expect(heard).toEqual(['night', 'night']);
    const gaps = [...starts].sort((a, b) => a - b).map((at, i, all) => at - (all[i - 1] ?? at));
    expect(Math.max(...gaps)).toBeGreaterThan(40);
    expect(gaps.filter((gap) => gap > 8)).toHaveLength(1);
  });

  it('chaseMusic_pausedInTheMiddle_comesBackWithAnotherTune', () => {
    music?.setPlaying(true);
    run(10);
    music?.setPlaying(false);
    run(1);
    music?.setPlaying(true);
    expect(heard).toEqual(['night', 'night']);
  });

  it('chaseMusic_chapterTurnsDuringAPause_callsOneTuneOnly', () => {
    music?.setPlaying(true);
    run(10);
    music?.setPlaying(false);
    music?.setCue(LAST);
    music?.setPlaying(true);
    run(4);
    expect(heard).toEqual(['night', 'last-rounds']);
  });

  it('chaseMusic_beforeASighting_holdsItsBreathInTheSameKey', () => {
    music?.setPlaying(true);
    run(10);
    music?.setCue({ ...NIGHT, round: 2, holding: true });
    run(60);
    expect(heard).toEqual(['night']);
    music?.setCue({ ...NIGHT, round: 3 });
    run(10);
    expect(heard).toEqual(['night', 'footsteps']);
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
