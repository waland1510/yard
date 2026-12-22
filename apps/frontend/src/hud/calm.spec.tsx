import { act, renderHook } from '@testing-library/react';
import { installMatchMedia } from '../test/match-media';
import { useCalmStreet } from './calm';

const calm = () => document.documentElement.dataset.calm;

function move(movementX: number) {
  const event = new Event('pointermove', { bubbles: true });
  Object.assign(event, { movementX, movementY: 0, clientX: 0, clientY: 0, pointerType: 'mouse' });
  act(() => void window.dispatchEvent(event));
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

  it('calmStreet_duringARide_stepsBackUntilItEnds', () => {
    const { rerender } = renderHook(({ riding }) => useCalmStreet(true, riding), { initialProps: { riding: true } });
    expect(calm()).toBe('riding');
    rerender({ riding: false });
    expect(calm()).toBeUndefined();
  });
});
