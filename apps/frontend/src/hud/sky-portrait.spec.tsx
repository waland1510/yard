// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { getTheme, THEME_NAMES } from '../core/theme-registry';
import { SkyPortrait } from './sky-portrait';

const CAPTIONS = {
  classic: 'Wanted by the Yard',
  'harry-potter': 'Wanted by the Ministry',
  barbie: 'Spotted!',
  'hunger-games': 'President of Panem',
  toronto: 'Please do not feed',
} as const;

describe('SkyPortrait', () => {
  afterEach(cleanup);

  it.each(THEME_NAMES)('skyPortrait_in %s_showsThatWorldsFugitiveUnderItsOwnCaption', (theme) => {
    const { container } = render(<SkyPortrait themeId={theme} />);
    const { name, image } = getTheme(theme).characters.culprit;
    const portrait = screen.getByRole('figure');
    expect(portrait.textContent).toBe(`${name}${CAPTIONS[theme]}`);
    expect(container.querySelector('img')?.getAttribute('src')).toBe(image);
    expect(container.firstElementChild?.getAttribute('data-theme')).toBe(theme);
  });

  it.each(['classic', 'toronto'] as const)('skyPortrait_in %s_isABulletinWithNoConfetti', (theme) => {
    const { container } = render(<SkyPortrait themeId={theme} />);
    expect(container.querySelectorAll('[data-cut]')).toHaveLength(0);
  });

  it.each(['harry-potter', 'barbie', 'hunger-games'] as const)(
    'skyPortrait_in %s_throwsConfettiInThatWorldsCutsAndColours',
    (theme) => {
      const { container } = render(<SkyPortrait themeId={theme} />);
      const { confetti, confettiCuts } = getTheme(theme).palette;
      const scraps = [...container.querySelectorAll<HTMLElement>('[data-cut]')];
      expect(scraps.length).toBeGreaterThan(20);
      expect([...new Set(scraps.map(({ dataset }) => dataset.cut))].sort()).toEqual([...confettiCuts].sort());
      expect(new Set(scraps.map(({ style }) => style.background)).size).toBe(confetti.length);
      for (const scrap of scraps) expect(scrap.getAttribute('aria-hidden')).toBe('true');
    }
  );

  it('skyPortrait_theCannons_standOneOnEachSide', () => {
    const { container } = render(<SkyPortrait themeId="hunger-games" />);
    const sides = [...container.querySelectorAll<HTMLElement>('[data-cut]')].map(({ style }) =>
      style.getPropertyValue('--side')
    );
    expect(sides.filter((side) => side === '1')).toHaveLength(sides.length / 2);
    expect(sides.filter((side) => side === '-1')).toHaveLength(sides.length / 2);
  });
});
