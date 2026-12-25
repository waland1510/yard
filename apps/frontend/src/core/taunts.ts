import { tauntsFor } from '@yard/shared-utils';
import { wording } from '../i18n/wording';
import type { ThemeName } from './theme-registry';

const THEMES: readonly ThemeName[] = ['classic', 'harry-potter', 'barbie', 'hunger-games'];

export interface Preset {
  /** What goes over the wire, the same in every language. */
  line: string;
  /** How it reads here. */
  text: string;
}

export const presetTaunts = (theme: ThemeName): Preset[] =>
  tauntsFor(theme).map((line, i) => ({ line, text: wording().taunts[theme][i] ?? line }));

/** A ready-made taunt in this player's language, whoever left it. One that was written by hand stays as it is. */
export function readTaunt(line: string): string {
  for (const theme of THEMES) {
    const preset = presetTaunts(theme).find((known) => known.line === line);
    if (preset) return preset.text;
  }
  return line;
}
