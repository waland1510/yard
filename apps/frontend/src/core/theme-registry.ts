// Pure data + helpers: maps theme name to palette, character images, transport labels,
// and capture/reveal SFX overrides. Single import surface for any theme-aware module.

import type { RoleType } from '@yard/shared-utils';
import { wording } from '../i18n/wording';

export type ThemeName = 'classic' | 'harry-potter' | 'barbie' | 'hunger-games' | 'toronto';

export interface ThemeCharacter {
  name: string;
  image: string;
}

export type ConfettiCut = 'paper' | 'star' | 'heart' | 'sequin' | 'flame';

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

const PORTRAITS: Record<ThemeName, readonly [string, string, string, string, string, string]> = {
  classic: [
    '/images/classic/mr-x.webp',
    '/images/classic/hunch.webp',
    '/images/classic/pearl.webp',
    '/images/classic/bailey.webp',
    '/images/classic/docket.webp',
    '/images/classic/trifle.webp',
  ],
  'harry-potter': [
    '/images/harry-potter/bellatrix.webp',
    '/images/harry-potter/harry.webp',
    '/images/harry-potter/hermione.webp',
    '/images/harry-potter/ron.webp',
    '/images/harry-potter/mad-eye.webp',
    '/images/harry-potter/tonks.webp',
  ],
  barbie: [
    '/images/barbie/dazzle.webp',
    '/images/barbie/marlo.webp',
    '/images/barbie/juno.webp',
    '/images/barbie/priya.webp',
    '/images/barbie/beau.webp',
    '/images/barbie/odette.webp',
  ],
  'hunger-games': [
    '/images/hunger-games/snow.webp',
    '/images/hunger-games/katniss.webp',
    '/images/hunger-games/peeta.webp',
    '/images/hunger-games/gale.webp',
    '/images/hunger-games/finnick.webp',
    '/images/hunger-games/johanna.webp',
  ],
  toronto: [
    '/images/toronto/rocco.webp',
    '/images/toronto/queenie.webp',
    '/images/toronto/duff.webp',
    '/images/toronto/dina.webp',
    '/images/toronto/winston.webp',
    '/images/toronto/roncy.webp',
  ],
};

function named(id: ThemeName): Pick<Theme, 'id' | 'name' | 'characters' | 'transportation' | 'transportationShort'> {
  const { name, culprit, detectives, transportation, transportationShort } = wording().themes[id];
  const [face, ...faces] = PORTRAITS[id];
  const detective = (seat: 0 | 1 | 2 | 3 | 4) => ({ name: detectives[seat], image: faces[seat] });
  return {
    id,
    name,
    characters: {
      culprit: { name: culprit, image: face },
      detectives: [detective(0), detective(1), detective(2), detective(3), detective(4)],
    },
    transportation,
    transportationShort,
  };
}

/** A world in another city has its own landmark names, and Google's map of London is no use there. */
export const isInLondon = (theme: ThemeName) => theme !== 'toronto';

export const THEMES: Record<ThemeName, Theme> = {
  classic: {
    ...named('classic'),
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
    ...named('harry-potter'),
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
    ...named('barbie'),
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
  'hunger-games': {
    ...named('hunger-games'),
    palette: {
      accent: '#e2483a',
      reveal: '#f2b84b',
      confetti: ['#e2483a', '#f2b84b', '#ff8a2a', '#f6f1e4', '#8c9aa6'],
      confettiCuts: ['flame', 'paper'],
      river: '#9fb7c4',
    },
    sfx: {
      capture: '/audio/capture-hg.wav',
      reveal: '/audio/reveal-hg.wav',
      ticketSpent: '/audio/ticket-hg.wav',
      lowTicketWarn: '/audio/low-warn-hg.wav',
    },
  },
  toronto: {
    ...named('toronto'),
    palette: {
      accent: '#e4572e',
      reveal: '#ffb81c',
      confetti: ['#d8322a', '#f7f1e3', '#ffb81c', '#3f8fc0', '#5b8f4e'],
      confettiCuts: ['paper'],
      river: '#6fb6d6',
    },
    sfx: {
      capture: '/audio/capture-toronto.wav',
      reveal: '/audio/reveal-toronto.wav',
      ticketSpent: '/audio/ticket-toronto.wav',
      lowTicketWarn: '/audio/low-warn-toronto.wav',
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
