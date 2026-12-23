import { fireEvent, render, screen } from '@testing-library/react';
import { medalLore } from '../core/medal-lore';
import { MEDALS } from '../core/medals';
import { MedalCard } from './medal-card';

const [medal] = MEDALS.filter(({ id }) => id === 'close-shave');
const story = medalLore(medal.id)?.story ?? '';

describe('MedalCard', () => {
  beforeEach(() => {
    HTMLDialogElement.prototype.showModal = function showModal() {
      this.open = true;
      this.querySelector('button')?.focus();
    };
    HTMLDialogElement.prototype.close = function close() {
      this.open = false;
      this.dispatchEvent(new Event('close'));
    };
  });

  it('medalCard_whenLocked_givesTheHintButNothingToOpen', () => {
    render(<MedalCard medal={medal} won={false} />);
    expect(screen.getByText('Not earned yet:')).toBeTruthy();
    expect(screen.getByText(medal.how)).toBeTruthy();
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('medalCard_whenEarned_opensLargeWithItsStory', () => {
    render(<MedalCard medal={medal} won />);
    fireEvent.click(
      screen.getByRole('button', { name: 'Close Shave, earned. Get away after a detective was one stop behind' })
    );
    expect(screen.getByRole('dialog', { name: 'Close Shave' })).toBeTruthy();
    expect(screen.getByRole('img', { name: medalLore(medal.id)?.drawing })).toBeTruthy();
    expect(screen.getByText(story)).toBeTruthy();
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Close medal' }));
  });

  it('medalCard_whenNew_saysSoInItsName', () => {
    render(<MedalCard medal={medal} won isNew />);
    expect(screen.getByRole('button', { name: /^Close Shave, new medal/ })).toBeTruthy();
  });

  it('medalCard_closingTheLargeView_leavesTheFileAroundItOpen', () => {
    const closeFile = vi.fn();
    render(
      <dialog open onClose={closeFile}>
        <MedalCard medal={medal} won />
      </dialog>
    );
    const open = () => fireEvent.click(screen.getByRole('button', { name: /^Close Shave/ }));
    open();
    fireEvent.click(screen.getByRole('button', { name: 'Close medal' }));
    expect(screen.queryByText(story)).toBeNull();
    open();
    // The browser answers Escape by closing the topmost dialog.
    fireEvent(screen.getByRole('dialog', { name: 'Close Shave' }), new Event('close'));
    expect(screen.queryByText(story)).toBeNull();
    expect(closeFile).not.toHaveBeenCalled();
  });

  it('medalCard_withAnUnknownMedal_stillOpens', () => {
    render(<MedalCard medal={{ ...medal, id: 'no-such-medal', name: 'Mystery' }} won />);
    fireEvent.click(screen.getByRole('button', { name: /^Mystery/ }));
    expect(screen.getByRole('dialog', { name: 'Mystery' })).toBeTruthy();
  });

  it('medalCard_underAPointer_leansAndSettlesAgain', () => {
    render(<MedalCard medal={medal} won />);
    const button = screen.getByRole('button');
    button.getBoundingClientRect = () => new DOMRect(0, 0, 100, 100);
    fireEvent(button, new MouseEvent('pointermove', { bubbles: true, clientX: 75, clientY: 0 }));
    expect(button.style.getPropertyValue('--lean-x')).toBe('0.500');
    expect(button.style.getPropertyValue('--lean-y')).toBe('-1.000');
    fireEvent(button, new MouseEvent('pointerout', { bubbles: true }));
    expect(button.dataset.leaning).toBeUndefined();
    expect(button.style.getPropertyValue('--lean-x')).toBe('');
  });
});
