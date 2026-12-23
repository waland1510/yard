// Pure data + helpers: maps theme name to palette, character images, transport labels,
// and capture/reveal SFX overrides. Single import surface for any theme-aware module.

import type { RoleType } from '@yard/shared-utils';

export type ThemeName = 'classic' | 'harry-potter' | 'barbie';

export interface ThemeCharacter {
  name: string;
  image: string;
}

export type ConfettiCut = 'paper' | 'star' | 'heart' | 'sequin';

export interface ThemePalette {
  /** Primary UI accent (buttons, focus rings). */
  accent: string;
  /** Reveal spotlight color. */
  reveal: string;
  /** Victory-overlay confetti colors. */
  confetti: string[];
  /** What the confetti is cut into. */
  confettiCuts: readonly ConfettiCut[];
  /** River color in the paper map. */
  river: string;
}

export interface ThemeSfx {
  capture: string;
  reveal: string;
  ticketSpent: string;
  lowTicketWarn: string;
}

export interface ThemeTransportLabels {
  taxi: string;
  bus: string;
  underground: string;
  secret: string;
  double: string;
  river: string;
}

export interface Theme {
  id: ThemeName;
  name: string;
  characters: {
    culprit: ThemeCharacter;
    detectives: [ThemeCharacter, ThemeCharacter, ThemeCharacter, ThemeCharacter, ThemeCharacter];
  };
  transportation: ThemeTransportLabels;
  /** Chip-sized labels (≤ 8 chars) for dense HUD surfaces; must stay distinct per transport. */
  transportationShort: ThemeTransportLabels;
  palette: ThemePalette;
  sfx: ThemeSfx;
}

export const THEMES: Record<ThemeName, Theme> = {
  classic: {
    id: 'classic',
    name: 'Classic',
    characters: {
      culprit: { name: 'Mr. X', image: '/images/culprit.png' },
      detectives: [
        { name: 'Detective 1', image: '/images/detective1.png' },
        { name: 'Detective 2', image: '/images/detective2.png' },
        { name: 'Detective 3', image: '/images/detective3.png' },
        { name: 'Detective 4', image: '/images/detective4.png' },
        { name: 'Detective 5', image: '/images/detective5.png' },
      ],
    },
    transportation: {
      taxi: 'Taxi',
      bus: 'Bus',
      underground: 'Underground',
      secret: 'Secret',
      double: 'Double',
      river: 'River',
    },
    transportationShort: {
      taxi: 'Taxi',
      bus: 'Bus',
      underground: 'Tube',
      secret: 'Secret',
      double: 'Double',
      river: 'Ferry',
    },
    palette: {
      accent: '#ff6b35',
      reveal: '#ff6b35',
      confetti: ['#ff6b35', '#f7c948', '#e25555', '#5a8dde', '#10b981'],
      confettiCuts: ['paper'],
      river: '#6cb8d6',
    },
    sfx: {
      capture: '/audio/capture-classic.wav',
      reveal: '/audio/reveal-classic.wav',
      ticketSpent: '/audio/ticket-classic.wav',
      lowTicketWarn: '/audio/low-warn-classic.wav',
    },
  },
  'harry-potter': {
    id: 'harry-potter',
    name: 'Harry Potter',
    characters: {
      culprit: { name: 'Bellatrix', image: '/images/harry-potter/bellatrix.webp' },
      detectives: [
        { name: 'Harry', image: '/images/harry-potter/harry.webp' },
        { name: 'Hermione', image: '/images/harry-potter/hermione.webp' },
        { name: 'Ron', image: '/images/harry-potter/ron.webp' },
        { name: 'Mad-Eye', image: '/images/harry-potter/mad-eye.webp' },
        { name: 'Tonks', image: '/images/harry-potter/tonks.webp' },
      ],
    },
    transportation: {
      taxi: 'Apparition',
      bus: 'Knight Bus',
      underground: 'Floo Network',
      secret: 'Invisibility Cloak',
      double: 'Time-Turner',
      river: 'Portkey',
    },
    transportationShort: {
      taxi: 'Apparate',
      bus: 'Knight',
      underground: 'Floo',
      secret: 'Cloak',
      double: 'Turner',
      river: 'Portkey',
    },
    palette: {
      accent: '#ffd700',
      reveal: '#ffd700',
      confetti: ['#7c5cf3', '#ffd700', '#b81f25', '#3a8a52', '#dcd5b8'],
      confettiCuts: ['star'],
      river: '#ffb733',
    },
    sfx: {
      capture: '/audio/capture-hp.wav',
      reveal: '/audio/reveal-hp.wav',
      ticketSpent: '/audio/ticket-hp.wav',
      lowTicketWarn: '/audio/low-warn-hp.wav',
    },
  },
  barbie: {
    id: 'barbie',
    name: 'Barbie World',
    characters: {
      culprit: { name: 'Dazzle', image: '/images/barbie/dazzle.svg' },
      detectives: [
        { name: 'Marlo', image: '/images/barbie/marlo.svg' },
        { name: 'Juno', image: '/images/barbie/juno.svg' },
        { name: 'Priya', image: '/images/barbie/priya.svg' },
        { name: 'Beau', image: '/images/barbie/beau.svg' },
        { name: 'Odette', image: '/images/barbie/odette.svg' },
      ],
    },
    transportation: {
      taxi: 'Pink Convertible',
      bus: 'Dream Camper',
      underground: 'Dream Slide',
      secret: 'Disguise',
      double: 'Glam Dash',
      river: 'Pink Yacht',
    },
    transportationShort: {
      taxi: 'Car',
      bus: 'Camper',
      underground: 'Slide',
      secret: 'Disguise',
      double: 'Dash',
      river: 'Yacht',
    },
    palette: {
      accent: '#ff3fa4',
      reveal: '#ff3fa4',
      confetti: ['#ff3fa4', '#ffd1e8', '#5ec8f2', '#ffe066', '#b388ff'],
      confettiCuts: ['heart', 'sequin'],
      river: '#5ec8f2',
    },
    sfx: {
      capture: '/audio/capture-barbie.wav',
      reveal: '/audio/reveal-barbie.wav',
      ticketSpent: '/audio/ticket-barbie.wav',
      lowTicketWarn: '/audio/low-warn-barbie.wav',
    },
  },
};

export const THEME_NAMES = Object.keys(THEMES) as ThemeName[];

export const DEFAULT_THEME: ThemeName = 'classic';

export function getTheme(id: ThemeName | string | undefined): Theme {
  if (id && id in THEMES) return THEMES[id as ThemeName];
  return THEMES[DEFAULT_THEME];
}

export function characterFor(theme: Theme, role: RoleType): ThemeCharacter {
  if (role === 'culprit') return theme.characters.culprit;
  const index = parseInt(role.replace('detective', ''), 10) - 1;
  return theme.characters.detectives[index] ?? theme.characters.detectives[0];
}

export function transportLabel(theme: Theme, kind: keyof ThemeTransportLabels): string {
  return theme.transportation[kind];
}
