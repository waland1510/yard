import { act, render, screen } from '@testing-library/react';
import { StreetWait } from './street-wait';

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

const said = () => screen.getByRole('status').textContent;
const wait = (ms: number) => act(() => vi.advanceTimersByTime(ms));

it('streetWait_streetReadyAtOnce_saysNothing', () => {
  const { rerender } = render(<StreetWait ready={false} />);
  wait(200);
  rerender(<StreetWait ready />);
  wait(10_000);
  expect(said()).toBe('');
});

it('streetWait_streetStillBeingBuilt_saysSoAndLaterWhy', () => {
  render(<StreetWait ready={false} />);
  wait(600);
  expect(said()).toBe('The fog is lifting…');
  wait(4000);
  expect(said()).toContain('The first visit takes a moment.');
});

it('streetWait_streetArrives_fallsSilent', () => {
  const { rerender } = render(<StreetWait ready={false} />);
  wait(5000);
  rerender(<StreetWait ready />);
  expect(said()).toBe('');
});
