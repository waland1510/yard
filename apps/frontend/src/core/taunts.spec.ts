import { tauntsFor } from '@yard/shared-utils';
import { en } from '../i18n/en';
import type { Wording } from '../i18n/wording';
import { setWording } from '../i18n/wording';
import { presetTaunts, readTaunt } from './taunts';
import { THEME_NAMES, type ThemeName } from './theme-registry';

const translated = (theme: ThemeName) => tauntsFor(theme).map((_, i) => `${theme} no. ${i}`);
const elsewhere: Wording = {
  ...en,
  taunts: {
    classic: translated('classic'),
    'harry-potter': translated('harry-potter'),
    barbie: translated('barbie'),
    'hunger-games': translated('hunger-games'),
    toronto: translated('toronto'),
  },
};

describe('taunts', () => {
  afterEach(() => setWording('en', en));

  it.each(THEME_NAMES)('presetTaunts_inAnotherLanguage_sendTheEnglishLineOf: %s', (theme) => {
    setWording('fr', elsewhere);
    expect(presetTaunts(theme).map(({ line }) => line)).toEqual(tauntsFor(theme));
    expect(presetTaunts(theme).map(({ text }) => text)).toEqual(translated(theme));
  });

  it.each(THEME_NAMES)('readTaunt_aPresetFromAnyWorld_isReadInThisLanguage: %s', (theme) => {
    setWording('fr', elsewhere);
    expect(tauntsFor(theme).map(readTaunt)).toEqual(translated(theme));
  });

  it('readTaunt_writtenByHand_staysAsWritten', () => {
    setWording('fr', elsewhere);
    expect(readTaunt('Mind the gap')).toBe('Mind the gap');
  });

  it('presetTaunts_missingFromALanguage_fallBackToTheLineItself', () => {
    setWording('fr', { ...elsewhere, taunts: { ...elsewhere.taunts, classic: [] } });
    expect(presetTaunts('classic').map(({ text }) => text)).toEqual(tauntsFor('classic'));
  });
});
