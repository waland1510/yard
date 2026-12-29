import { act, renderHook } from '@testing-library/react';
import { installMatchMedia } from '../test/match-media';
import { useCalmStreet } from './calm';

const calm = () => document.documentElement.dataset.calm;

function move(movementX: number) {
  const event = new Event('pointermove', { bubbles: true });
  Object.assign(event, { movementX, movementY: 0, clientX: 0, clientY: 0, pointerType: 'mouse' });
  act(() => void window.dispatchEvent(event));
}

function thumb(on: Element, type: 'pointerdown' | 'pointermove', clientX: number) {
  const event = new Event(type, { bubbles: true });
  Object.assign(event, { clientX, clientY: 0, pointerType: 'touch' });
  act(() => void on.dispatchEvent(event));
}

function onAPhone() {
  document.body.innerHTML = '<canvas></canvas><div class="thumb-pad"><i></i></div><button></button>';
  const [canvas, stick, button] = ['canvas', 'i', 'button'].map((tag) => document.querySelector(tag) as Element);
  return { canvas, stick, button };
}

function lockMouse(locked: boolean) {
  Object.defineProperty(document, 'pointerLockElement', { configurable: true, value: locked ? document.body : null });
}

describe('useCalmStreet', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    installMatchMedia();
    lockMouse(true);
  });
  afterEach(() => {
    lockMouse(false);
    vi.useRealTimers();
  });

  it('calmStreet_whileLookingAround_stepsBackAndReturnsOnceStill', () => {
    renderHook(() => useCalmStreet(true, false));
    move(4);
    expect(calm()).toBeUndefined();
    move(30);
    expect(calm()).toBe('looking');
    act(() => void vi.advanceTimersByTime(1000));
    expect(calm()).toBeUndefined();
  });

  it('calmStreet_withTheMouseFree_returnsAtTheFirstMove', () => {
    renderHook(() => useCalmStreet(true, false));
    move(60);
    lockMouse(false);
    move(1);
    expect(calm()).toBeUndefined();
  });

  it('calmStreet_onTheMap_neverStepsBack', () => {
    renderHook(() => useCalmStreet(false, false));
    move(60);
    expect(calm()).toBeUndefined();
  });

  it.each([
    [true, 'riding'],
    [false, undefined],
  ])('calmStreet_mouseMovedDuringARideWhileLockedIs_%s_leavesIt_%s', (locked, expected) => {
    lockMouse(locked);
    renderHook(() => useCalmStreet(true, true));
    move(60);
    expect(calm()).toBe(expected);
  });

  it.each(['canvas', 'stick'] as const)('calmStreet_thumbMovingOnThe_%s_stepsBack', (where) => {
    lockMouse(false);
    const { [where]: on, button } = onAPhone();
    renderHook(() => useCalmStreet(true, false));
    thumb(on, 'pointerdown', 0);
    thumb(on, 'pointermove', 40);
    expect(calm()).toBe('looking');
    thumb(on, 'pointerdown', 90);
    expect(calm()).toBe('looking');
    thumb(button, 'pointerdown', 90);
    expect(calm()).toBeUndefined();
  });

  it.each([
    [true, 'riding'],
    [false, undefined],
  ])('calmStreet_thumbOnTheViewDuringARideOnFoot_%s_leavesIt_%s', (onFoot, expected) => {
    lockMouse(false);
    const { canvas, button } = onAPhone();
    renderHook(() => useCalmStreet(true, true, onFoot));
    thumb(canvas, 'pointermove', 40);
    expect(calm()).toBe(expected);
    thumb(button, 'pointerdown', 40);
    expect(calm()).toBeUndefined();
  });

  it('calmStreet_duringARide_stepsBackUntilItEnds', () => {
    const { rerender } = renderHook(({ riding }) => useCalmStreet(true, riding), { initialProps: { riding: true } });
    expect(calm()).toBe('riding');
    rerender({ riding: false });
    expect(calm()).toBeUndefined();
  });
});
