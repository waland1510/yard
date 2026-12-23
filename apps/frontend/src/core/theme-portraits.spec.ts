import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { themes } from '@yard/shared-utils';
import { THEME_NAMES, THEMES } from './theme-registry';

const PUBLIC = resolve(import.meta.dirname, '../../public');

describe('theme portraits', () => {
  it.each(THEME_NAMES)('themeRegistry_theCastOf %s_isTheOneTheServerDealsOut', (name) => {
    const { characters, transportation } = THEMES[name];
    expect(themes[name].characters).toEqual(characters);
    expect(themes[name].transportation).toEqual(transportation);
  });

  it.each(THEME_NAMES)('themeRegistry_everyoneIn %s_hasAPortraitOfTheirOwn', (name) => {
    const { culprit, detectives } = THEMES[name].characters;
    const files = [culprit, ...detectives].map(({ image }) => `${PUBLIC}${image}`);
    expect(files.filter((file) => !existsSync(file))).toEqual([]);
    expect(new Set(files.map((file) => readFileSync(file).toString('base64'))).size).toBe(6);
  });
});
