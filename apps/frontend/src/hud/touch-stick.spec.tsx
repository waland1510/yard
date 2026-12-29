import { fireEvent, render, screen } from '@testing-library/react';
import { wording } from '../i18n/wording';
import { TouchStick } from './touch-stick';

const t = wording().table.street.thumb;

function pad() {
  HTMLElement.prototype.setPointerCapture = () => undefined;
  const legs = { steer: vi.fn(), jump: vi.fn(), crouch: vi.fn() };
  const getLegs = () => legs;
  const onTorch = vi.fn();
  const { rerender, unmount } = render(<TouchStick getLegs={getLegs} torchLit={false} onTorch={onTorch} />);
  const shine = () => rerender(<TouchStick getLegs={getLegs} torchLit onTorch={onTorch} />);
  return { legs, onTorch, shine, stick: screen.getByRole('img', { name: t.walk }), unmount };
}

const last = (steer: ReturnType<typeof vi.fn>) => steer.mock.lastCall?.map((share: number) => +share.toFixed(2) + 0);

describe('TouchStick', () => {
  it('touchStick_pushedHalfwayAhead_walksAhead', () => {
    const { legs, stick } = pad();
    fireEvent.pointerDown(stick, { pointerId: 1, clientX: 0, clientY: 0 });
    fireEvent.pointerMove(stick, { pointerId: 1, clientX: 0, clientY: -22 });
    expect(last(legs.steer)).toEqual([0.5, 0]);
    expect(stick.dataset.running).toBe('false');
  });

  it('touchStick_pushedBeyondItsRim_goesNoFurtherThanTheRimAndRuns', () => {
    const { legs, stick } = pad();
    fireEvent.pointerDown(stick, { pointerId: 1, clientX: 0, clientY: -400 });
    expect(last(legs.steer)).toEqual([1, 0]);
    expect(stick.dataset.running).toBe('true');
  });

  it('touchStick_pulledBackAllTheWay_doesNotRun', () => {
    const { legs, stick } = pad();
    fireEvent.pointerDown(stick, { pointerId: 1, clientX: 0, clientY: 400 });
    expect(last(legs.steer)).toEqual([-1, 0]);
    expect(stick.dataset.running).toBe('false');
  });

  it('touchStick_otherFinger_doesNotMoveIt', () => {
    const { legs, stick } = pad();
    fireEvent.pointerDown(stick, { pointerId: 1, clientX: 44, clientY: 0 });
    fireEvent.pointerMove(stick, { pointerId: 2, clientX: -44, clientY: 0 });
    fireEvent.pointerUp(stick, { pointerId: 2 });
    expect(last(legs.steer)).toEqual([0, 1]);
  });

  it.each(['pointerUp', 'pointerCancel'] as const)('touchStick_%s_standsStill', (end) => {
    const { legs, stick } = pad();
    fireEvent.pointerDown(stick, { pointerId: 1, clientX: 0, clientY: -44 });
    fireEvent[end](stick, { pointerId: 1 });
    expect(last(legs.steer)).toEqual([0, 0]);
  });

  it('touchStick_goneWhilePushed_standsStill', () => {
    const { legs, stick, unmount } = pad();
    fireEvent.pointerDown(stick, { pointerId: 1, clientX: 0, clientY: -44 });
    unmount();
    expect(last(legs.steer)).toEqual([0, 0]);
  });

  it('touchStick_goneWhileCrouching_standsUp', () => {
    const { legs, unmount } = pad();
    fireEvent.click(screen.getByRole('button', { name: t.crouch }));
    unmount();
    expect(legs.crouch).toHaveBeenLastCalledWith(false);
  });

  it('touchStick_secondFinger_doesNotTakeItOver', () => {
    const { legs, stick } = pad();
    fireEvent.pointerDown(stick, { pointerId: 1, clientX: 0, clientY: -44 });
    fireEvent.pointerDown(stick, { pointerId: 2, clientX: 0, clientY: 44 });
    fireEvent.pointerUp(stick, { pointerId: 2 });
    expect(last(legs.steer)).toEqual([1, 0]);
    fireEvent.lostPointerCapture(stick, { pointerId: 1 });
    expect(last(legs.steer)).toEqual([0, 0]);
    fireEvent.pointerDown(stick, { pointerId: 2, clientX: 0, clientY: 44 });
    expect(last(legs.steer)).toEqual([-1, 0]);
  });

  it('touchStick_jumpWithoutAFinger_jumpsOnce', () => {
    const { legs } = pad();
    const jump = screen.getByRole('button', { name: t.jump });
    fireEvent.click(jump, { detail: 0 });
    expect(legs.jump).toHaveBeenCalledTimes(1);
    fireEvent.pointerDown(jump);
    fireEvent.click(jump, { detail: 1 });
    expect(legs.jump).toHaveBeenCalledTimes(2);
  });

  it('touchStick_buttons_jumpCrouchAndLightTheTorch', () => {
    const { legs, onTorch, shine } = pad();
    fireEvent.pointerDown(screen.getByRole('button', { name: t.jump }));
    expect(legs.jump).toHaveBeenCalledOnce();

    const crouch = screen.getByRole('button', { name: t.crouch });
    fireEvent.click(crouch);
    expect(legs.crouch).toHaveBeenLastCalledWith(true);
    expect(crouch.getAttribute('aria-pressed')).toBe('true');
    fireEvent.click(crouch);
    expect(legs.crouch).toHaveBeenLastCalledWith(false);

    const torch = screen.getByRole('button', { name: t.torch });
    fireEvent.click(torch);
    expect(onTorch).toHaveBeenCalledOnce();
    expect(torch.getAttribute('aria-pressed')).toBe('false');
    shine();
    expect(torch.getAttribute('aria-pressed')).toBe('true');
  });
});
