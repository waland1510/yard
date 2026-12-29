import { createSynth, midi, type Synth } from './synth';
import { createTitleScore } from './title-score';

vi.mock('./synth', async (original) => ({ ...(await original<typeof import('./synth')>()), createSynth: vi.fn() }));

const CHORUS_SECONDS = (32 * 60) / 84;

function listen(choruses: number) {
  const param = { setTargetAtTime: vi.fn(), cancelScheduledValues: vi.fn() };
  const gains = [0, 1].map(() => ({ gain: param, connect: vi.fn() }));
  const audio = {
    currentTime: 0,
    state: 'running',
    createGain: vi.fn(() => gains.shift()),
    addEventListener: vi.fn(),
    resume: vi.fn(async () => undefined),
  };
  const notes: { type: string; pitch: number; chorus: number; beat: number }[] = [];
  vi.mocked(createSynth).mockReturnValue({
    audio,
    master: {},
    track: () => ({}),
    tone: vi.fn((type, pitch, at) => {
      const since = at - 0.6 + 0.001;
      const chorus = Math.floor(since / CHORUS_SECONDS);
      notes.push({
        type,
        pitch: Math.round(pitch),
        chorus,
        beat: Number((since - chorus * CHORUS_SECONDS).toFixed(1)),
      });
    }),
    hiss: vi.fn(),
    noiseBed: () => ({ gain: param }),
    close: vi.fn(),
  } as unknown as Synth);
  const score = createTitleScore(vi.fn());
  while (audio.currentTime < choruses * CHORUS_SECONDS) {
    audio.currentTime += 0.06;
    vi.advanceTimersByTime(60);
  }
  score.stop();
  return Array.from({ length: choruses }, (_, chorus) => notes.filter((note) => note.chorus === chorus));
}

const horn = (notes: ReturnType<typeof listen>[number]) =>
  notes.filter(({ type }) => type === 'sawtooth').map(({ pitch, beat }) => `${beat}:${pitch}`);

describe('createTitleScore', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('titleScore_leftRunning_neverPlaysTheSameTuneTwiceAndLetsTheRainThrough', () => {
    const choruses = listen(16);
    const tunes = choruses.filter((_, i) => i % 2 === 0).map((notes) => horn(notes).join());
    expect(tunes.every((tune) => tune.length > 0)).toBe(true);
    expect(new Set(tunes).size).toBe(8);
    for (const [i, notes] of choruses.entries()) {
      if (i % 2 === 1) expect(horn(notes)).toEqual([]);
      if (i % 4 === 3) expect(notes.length).toBeLessThan(4);
    }
  });

  it('titleScore_atTheStart_isTheTuneOfTheHouse', () => {
    const [first] = listen(1);
    const [again] = listen(1);
    expect(horn(first)).toEqual(horn(again));
    expect(horn(first)[0]).toContain(String(Math.round(midi(69))));
  });
});
