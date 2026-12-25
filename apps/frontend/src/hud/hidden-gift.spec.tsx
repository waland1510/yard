// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { THEME_NAMES } from '../core/theme-registry';
import { wording } from '../i18n/wording';
import { HiddenGift } from './hidden-gift';

const { gifts } = wording().table.specials;

describe('HiddenGift', () => {
  afterEach(cleanup);

  it.each(THEME_NAMES)('hiddenGift_in %s_bringsANoteAndSaysWhoSentIt', (theme) => {
    const { container } = render(<HiddenGift theme={theme} left={3} />);
    const { note, from } = gifts[theme][3];
    expect(screen.getByRole('status').textContent).toBe(`${note} ${from}`);
    expect(container.querySelector('svg')?.getAttribute('aria-hidden')).toBe('true');
  });

  it('hiddenGift_everyWorld_hasADrawingOfItsOwn', () => {
    const drawings = THEME_NAMES.map((theme) => {
      const drawing = render(<HiddenGift theme={theme} left={0} />).container.querySelector('svg')?.innerHTML;
      cleanup();
      return drawing;
    });
    expect(new Set(drawings).size).toBe(THEME_NAMES.length);
    for (const drawing of drawings) expect(drawing?.length).toBeGreaterThan(200);
  });

  it.each(THEME_NAMES)('hiddenGift_in %s_withEachTicketLeft_bringsADifferentNote', (theme) => {
    const notes = [5, 4, 3, 2, 1].map((left) => {
      const text = render(<HiddenGift theme={theme} left={left} />).container.textContent;
      cleanup();
      return text;
    });
    expect(new Set(notes).size).toBe(5);
  });

  it('hiddenGift_withMoreTicketsThanNotes_startsAgain', () => {
    render(<HiddenGift theme="classic" left={gifts.classic.length} />);
    expect(screen.getByRole('status').textContent).toContain(gifts.classic[0].note);
  });
});
