import { fireEvent, render, screen } from '@testing-library/react';
import { wording } from '../i18n/wording';
import { useRunnerStore } from '../stores/runner-store';
import { KeyCard } from './key-card';

const { help } = wording().settings;
const { specials } = wording().table;
const card = () => screen.queryByRole('complementary', { name: help.keysTitle });
const press = (on: Element | Window = window) => fireEvent.keyDown(on, { code: 'KeyH' });

describe('KeyCard', () => {
  afterEach(() => useRunnerStore.setState({ myRole: null }));

  it('keyCard_pressedTwice_opensAndCloses', () => {
    render(<KeyCard />);
    expect(card()).toBeNull();
    press();
    expect(card()?.textContent).toContain(help.keys.walk[1]);
    press();
    expect(card()).toBeNull();
  });

  it('keyCard_whileTyping_staysShut', () => {
    render(
      <>
        <input aria-label="message" />
        <KeyCard />
      </>
    );
    press(screen.getByRole('textbox'));
    expect(card()).toBeNull();
  });

  it.each([
    ['culprit', true],
    ['detective1', false],
  ] as const)('keyCard_for_%s_namesTheSpecialMoves_%s', (myRole, named) => {
    useRunnerStore.setState({ myRole });
    render(<KeyCard />);
    press();
    expect(card()?.textContent?.includes(specials.secretHint)).toBe(named);
    expect(card()?.textContent?.includes(specials.doubleHint)).toBe(named);
  });
});
