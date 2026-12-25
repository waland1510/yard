// @vitest-environment jsdom

import { fireEvent, render, screen } from '@testing-library/react';
import { NameEditor } from './name-editor';

const HINT = 'Clear it to go back to Pearl';
const REFUSAL = 'Somebody already goes by that';

function open(refusal: string | null = null, live = false) {
  const calls = {
    onSave: vi.fn((name: string) => (name === 'Pearl' ? null : refusal)),
    onClose: vi.fn(),
    suggest: vi.fn((current: string) => `${current}!`),
  };
  render(<NameEditor label="A new name for Pearl" name="Pearl" hint={HINT} live={live} {...calls} />);
  return calls;
}
const field = () => screen.getByRole<HTMLInputElement>('textbox', { name: 'A new name for Pearl' });
const type = (value: string) => fireEvent.change(field(), { target: { value } });

describe('NameEditor', () => {
  it('nameEditor_onOpening_isReadyForAnotherNameToBeTypedOverTheOldOne', () => {
    open();
    expect(document.activeElement).toBe(field());
    expect([field().selectionStart, field().selectionEnd]).toEqual([0, 'Pearl'.length]);
    expect(field().getAttribute('aria-describedby')).toBe(screen.getByText(HINT).id);
  });

  it.each([
    ['Enter', () => fireEvent.submit(field())],
    ['theButton', () => fireEvent.click(screen.getByRole('button', { name: 'Save the name' }))],
  ])('nameEditor_savedWith%s_handsOverWhatWasTypedAndCloses', (_, save) => {
    const { onSave, onClose } = open();
    type('Biscuit');
    save();
    expect(onSave.mock.calls).toEqual([['Biscuit']]);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('nameEditor_onEscape_closesNothingButItself', () => {
    const elsewhere = vi.fn();
    window.addEventListener('keydown', elsewhere);
    const { onSave, onClose } = open();
    fireEvent.keyDown(field(), { key: 'm' });
    expect(onClose).not.toHaveBeenCalled();
    expect(elsewhere).toHaveBeenCalledTimes(1);
    fireEvent.keyDown(field(), { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(elsewhere).toHaveBeenCalledTimes(1);
    expect(onSave).not.toHaveBeenCalled();
    window.removeEventListener('keydown', elsewhere);
  });

  it('nameEditor_keepingTheOldName_closesWithoutSaving', () => {
    const { onSave, onClose } = open();
    type('Biscuit');
    fireEvent.click(screen.getByRole('button', { name: 'Keep the old name' }));
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onSave).not.toHaveBeenCalled();
  });

  it('nameEditor_live_savesWhatIsTypedAtOnceAndAsksAboutItOnlyWhenDone', () => {
    const { onSave, onClose } = open(null, true);
    type('Bis');
    fireEvent.click(screen.getByRole('button', { name: 'Suggest a name' }));
    expect(onSave.mock.calls).toEqual([['Bis'], ['Bis!']]);
    expect(onClose).not.toHaveBeenCalled();
  });

  it('nameEditor_liveWithANameThatWillNotDo_savesTheOldOneAndSaysWhyWithoutInterrupting', () => {
    const { onSave } = open(REFUSAL, true);
    type('Bailey');
    expect(onSave.mock.calls).toEqual([['Bailey'], ['Pearl']]);
    expect(screen.getByText(REFUSAL)).toBeTruthy();
    expect(screen.queryByRole('alert')).toBeNull();
    fireEvent.submit(field());
    expect(screen.getByRole('alert').textContent).toBe(REFUSAL);
  });

  it.each([
    ['Escape', () => fireEvent.keyDown(field(), { key: 'Escape' })],
    ['theButton', () => fireEvent.click(screen.getByRole('button', { name: 'Keep the old name' }))],
  ])('nameEditor_liveOnSecondThoughtsWith%s_savesTheOldName', (_, leave) => {
    const { onSave, onClose } = open(null, true);
    type('Biscuit');
    leave();
    expect(onSave.mock.calls).toEqual([['Biscuit'], ['Pearl']]);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('nameEditor_onAClickOnTheDie_leavesTheFocusInTheField', () => {
    open();
    expect(fireEvent.mouseDown(screen.getByRole('button', { name: 'Suggest a name' }))).toBe(false);
  });

  it('nameEditor_onTheEnterThatOpenedItStillHeld_doesNotSave', () => {
    open();
    expect(fireEvent.keyDown(field(), { key: 'Enter', repeat: true })).toBe(false);
    expect(fireEvent.keyDown(field(), { key: 'Enter' })).toBe(true);
  });

  it('nameEditor_onEachRollOfTheDie_replacesWhatTheFieldSaysAndSavesNothing', () => {
    const { onSave, suggest } = open();
    const die = screen.getByRole('button', { name: 'Suggest a name' });
    fireEvent.click(die);
    fireEvent.click(die);
    expect(suggest.mock.calls).toEqual([['Pearl'], ['Pearl!']]);
    expect(field().value).toBe('Pearl!!');
    expect(onSave).not.toHaveBeenCalled();
  });

  it('nameEditor_whenTheNameIsRefused_announcesWhyAndGoesBackToTheField', () => {
    const { onClose } = open(REFUSAL);
    type('Bailey');
    const save = screen.getByRole('button', { name: 'Save the name' });
    save.focus();
    fireEvent.click(save);
    expect(screen.getByRole('alert').textContent).toBe(REFUSAL);
    expect(document.activeElement).toBe(field());
    expect(field().value).toBe('Bailey');
    expect(field().getAttribute('aria-invalid')).toBe('true');
    expect(field().getAttribute('aria-describedby')).toBe(screen.getByRole('alert').id);
    expect(screen.queryByText(HINT)).toBeNull();
    expect(onClose).not.toHaveBeenCalled();

    const announced = screen.getByRole('alert');
    fireEvent.submit(field());
    expect(screen.getByRole('alert')).not.toBe(announced);

    type('Baile');
    expect(screen.queryByRole('alert')).toBeNull();
    expect(field().getAttribute('aria-invalid')).toBe('false');
    expect(screen.getByText(HINT)).toBeTruthy();
  });
});
