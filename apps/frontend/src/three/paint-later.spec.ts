import * as THREE from 'three';
import { later, laterInTurns, paintedLater, paintNext, paintWaiting } from './paint-later';

afterEach(async () => {
  vi.useRealTimers();
  await paintWaiting();
});

it('later_askedForTwice_paintsOnceAndOnlyWhenAsked', () => {
  const paint = vi.fn(() => ({}));
  const get = later(paint);
  expect(paint).not.toHaveBeenCalled();
  expect(get()).toBe(get());
  expect(paint).toHaveBeenCalledOnce();
});

it('later_paintingFailedOnce_isTriedAgain', () => {
  const paint = vi
    .fn(() => 'picture')
    .mockImplementationOnce(() => {
      throw new Error('no canvas');
    });
  const get = later(paint);
  expect(get).toThrow('no canvas');
  expect(get()).toBe('picture');
});

it('laterInTurns_neededHalfway_isFinishedAtOnce', () => {
  const done: string[] = [];
  const get = laterInTurns(function* () {
    done.push('mortar');
    yield;
    done.push('bricks');
    yield;
    return done.join();
  });
  paintNext();
  expect(done).toEqual(['mortar']);
  expect(get()).toBe('mortar,bricks');
  expect(get()).toBe('mortar,bricks');
});

it('paintWaiting_pieceThatPauses_letsThePageAnswerInItsPauses', async () => {
  vi.useFakeTimers();
  const done: string[] = [];
  setTimeout(() => done.push('page'), 7);
  laterInTurns(function* () {
    for (const course of ['first', 'second', 'third']) {
      vi.advanceTimersByTime(6);
      done.push(course);
      yield;
    }
  });
  const all = paintWaiting(undefined, 5);
  await vi.runAllTimersAsync();
  await all;
  expect(done).toEqual(['first', 'page', 'second', 'third']);
});

it('paintedLater_copyOfATexture_showsTheSamePicture', async () => {
  const picture = { data: new Uint8Array(4), width: 1, height: 1 };
  const paint = vi.fn(() => picture);
  const copy = paintedLater(new THREE.DataTexture(), paint).clone();
  await paintWaiting();
  expect(copy.image).toBe(picture);
  expect(paint).toHaveBeenCalledOnce();
});

it('paintNext_severalPiecesWaiting_paintsOneAtATime', () => {
  const done: string[] = [];
  later(() => done.push('wall'));
  later(() => done.push('roof'));
  paintNext();
  expect(done).toEqual(['wall']);
  paintNext();
  paintNext();
  expect(done).toEqual(['wall', 'roof']);
});

it('paintWaiting_slowPieces_letsThePageAnswerBetweenThem', async () => {
  vi.useFakeTimers();
  const painted: string[] = [];
  const slow = (name: string) => () => {
    vi.advanceTimersByTime(30);
    painted.push(name);
  };
  setTimeout(() => painted.push('page'), 31);
  later(slow('first'));
  later(slow('second'));
  const done = paintWaiting();
  await vi.runAllTimersAsync();
  await done;
  expect(painted).toEqual(['first', 'page', 'second']);
});

it('paintWaiting_streetGivenUp_leavesTheRestForTheNextOne', async () => {
  const leaving = new AbortController();
  const second = vi.fn();
  later(() => leaving.abort());
  later(second);
  await paintWaiting(leaving.signal);
  expect(second).not.toHaveBeenCalled();
  await paintWaiting();
  expect(second).toHaveBeenCalledOnce();
});
