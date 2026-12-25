import type { ThemeName } from '../../core/theme-registry';
import type { Words } from '../facts';

const HE: Words = { er: 'er', ihn: 'ihn', ihm: 'ihm', sein: 'sein' };
const SHE: Words = { er: 'sie', ihn: 'sie', ihm: 'ihr', sein: 'ihr' };

/** The fugitive as a pronoun. Endings go outside the braces: `{sein}e` is "seine" or "ihre". */
export const pronouns = (theme: ThemeName): Words => (theme === 'classic' || theme === 'hunger-games' ? HE : SHE);
