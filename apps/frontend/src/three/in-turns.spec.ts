import { atOnce, eachFrame, inTurns, LEFT } from './in-turns';

const never = new AbortController().signal;
let now = 0;
let pictures: ((at: number) => void)[] = [];

beforeEach(() => {
  now = 0;
  pictures = [];
  vi.stubGlobal('requestAnimationFrame', (draw: (at: number) => void) => pictures.push(draw));
  vi.spyOn(performance, 'now').mockImplementation(() => now);
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

async function picture() {
  for (const draw of pictures.splice(0)) draw(now);
  for (let i = 0; i < 5; i++) await Promise.resolve();
}

function* slow(done: number[], steps = 10, ms = 4) {
  for (let i = 0; i < steps; i++) {
    now += ms;
    done.push(i);
    yield;
  }
  return 'built';
}

it('atOnce_manySteps_returnsWhatTheyMade', () => {
  const done: number[] = [];
  expect(atOnce(slow(done))).toBe('built');
  expect(done).toHaveLength(10);
});

it('inTurns_longWork_leavesTimeForPicturesInBetween', async () => {
  const done: number[] = [];
  const work = inTurns(slow(done), never, 6);
  const perPicture: number[] = [];
  for (let i = 0; i < 6; i++) {
    const before = done.length;
    await picture();
    perPicture.push(done.length - before);
  }
  expect(perPicture).toEqual([2, 2, 2, 2, 2, 0]);
  expect(await work).toBe('built');
});

it.each(['before', 'after'] as const)('inTurns_pageLeft_%sTheFirstStep_dropsTheRest', async (when) => {
  const done: number[] = [];
  const page = new AbortController();
  if (when === 'before') page.abort(LEFT);
  const work = inTurns(slow(done), page.signal, 6);
  const dropped = expect(work).rejects.toBe(LEFT);
  if (when === 'after') {
    await picture();
    page.abort(LEFT);
    await picture();
  }
  const { length } = done;
  await dropped;
  expect(done).toHaveLength(length);
  expect(length).toBeLessThan(5);
});

it('inTurns_nobodyWatchesAnyMore_letsTheScreenGoDarkAndFinishesAtOnce', async () => {
  const done: number[] = [];
  const hurry = new AbortController();
  const work = inTurns(slow(done), hurry.signal, 6);
  await picture();
  hurry.abort();
  await picture();
  await picture();
  expect(done.length).toBeLessThan(5);
  await picture();
  expect(await work).toBe('built');
  expect(done).toHaveLength(10);
  expect(pictures).toHaveLength(0);
});

it('eachFrame_untilTheStepIsDone_tellsTheSecondsOfEachPicture', async () => {
  vi.stubGlobal('cancelAnimationFrame', vi.fn());
  const seconds: number[] = [];
  const over = vi.fn();
  void eachFrame(never, (dt) => seconds.push(dt) === 3).then(over);
  for (const ms of [16, 40, 900, 16]) {
    now += ms;
    await picture();
  }
  expect(seconds).toEqual([0.016, 0.04, 0.1]);
  expect(over).toHaveBeenCalledOnce();
});

it('eachFrame_skipped_endsWithoutAnotherPicture', async () => {
  const cancelled = vi.fn();
  vi.stubGlobal('cancelAnimationFrame', cancelled);
  const ride = new AbortController();
  const step = vi.fn(() => false);
  const over = eachFrame(ride.signal, step);
  await picture();
  ride.abort();
  await over;
  expect(step).toHaveBeenCalledOnce();
  expect(cancelled).toHaveBeenCalledOnce();
  await eachFrame(ride.signal, step);
  expect(step).toHaveBeenCalledOnce();
});

it('eachFrame_aStepThatFails_passesTheErrorOnAndStops', async () => {
  vi.stubGlobal('cancelAnimationFrame', vi.fn());
  const error = new Error('no such seat');
  const failed = expect(
    eachFrame(never, () => {
      throw error;
    })
  ).rejects.toBe(error);
  await picture();
  await failed;
  expect(pictures).toEqual([]);
});
