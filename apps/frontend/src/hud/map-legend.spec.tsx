// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { installMatchMedia } from '../test/match-media';
import { MapLegend } from './map-legend';

describe('MapLegend', () => {
  it.each([true, false])('mapLegend_onAnyScreen_startsFoldedAndOpensOnRequest', (narrow) => {
    installMatchMedia(narrow);
    render(<MapLegend note="Right-click any node" />);
    const key = screen.getByRole('group') as HTMLDetailsElement;
    expect(key.open).toBe(false);
    fireEvent.click(screen.getByText('Map key'));
    expect(key.open).toBe(true);
    expect(key.textContent).toContain('Underground');
    expect(key.textContent).toContain('Right-click any node');
  });
});
