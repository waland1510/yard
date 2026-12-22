// @vitest-environment jsdom
import { render } from '@testing-library/react';
import { THEME_NAMES } from '../core/theme-registry';
import { ICON_NAMES, Icon, type TicketIconKind, ticketIcon } from './icons';

const KINDS: readonly TicketIconKind[] = ['taxi', 'bus', 'underground', 'river', 'secret', 'double'];

describe('icons', () => {
  it.each(ICON_NAMES)('icon_%s_drawsAShapeHiddenFromScreenReaders', (name) => {
    const { container } = render(<Icon name={name} />);
    const svg = container.firstElementChild;
    expect(svg?.getAttribute('aria-hidden')).toBe('true');
    expect(svg?.childElementCount).toBeGreaterThan(0);
  });

  it.each(THEME_NAMES)('ticketIcon_in_%s_givesEveryTicketItsOwnIcon', (theme) => {
    expect(new Set(KINDS.map((kind) => ticketIcon(kind, theme))).size).toBe(KINDS.length);
  });

  it('ticketIcon_withUnknownTheme_fallsBackToClassic', () => {
    expect(ticketIcon('taxi', 'nope')).toBe(ticketIcon('taxi', 'classic'));
  });
});
