// @vitest-environment jsdom
import { act, fireEvent, render, screen } from '@testing-library/react';
import { notifications } from '../core/notification-service';
import { useRunnerStore } from '../stores/runner-store';
import { installMatchMedia } from '../test/match-media';
import { Toasts } from './toasts';

const push = () => act(() => void notifications.push('info', 'Pearl takes the bus'));
const card = () => screen.getByText('Pearl takes the bus').closest('button') as HTMLButtonElement;

beforeEach(() => {
  installMatchMedia(false);
  useRunnerStore.setState({ deviceType: 'desktop', viewMode: 'map' });
});
afterEach(() => act(() => notifications.clear()));

it('toasts_inTheStreet_leaveTheMiddleToTheSignsAboveVehicles', () => {
  render(<Toasts />);
  push();
  const stack = screen.getByRole('status');
  expect(stack.style.left).toContain('50%');
  act(() => useRunnerStore.setState({ viewMode: 'fpv' }));
  expect(stack.style.left).toBe('auto');
  expect(stack.style.right).toBe('16px');
});

it('toasts_onAPhone_letATapThroughToWhatTheyCover', () => {
  render(<Toasts />);
  push();
  expect(card().style.pointerEvents).toBe('auto');
  act(() => useRunnerStore.setState({ deviceType: 'phone' }));
  expect(card().style.pointerEvents).toBe('none');
});

it('toasts_clickedOnADesktop_goAtOnce', () => {
  render(<Toasts />);
  push();
  fireEvent.click(card());
  expect(screen.queryByText('Pearl takes the bus')).toBeNull();
});
