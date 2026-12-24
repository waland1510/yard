import type { en } from './en';
import { LANGUAGES, type Language } from './languages';

/** Every language says the same things, each in its own way. English decides what there is to say. */
export type Wording = typeof en;

const LOADERS: Record<Language, () => Promise<Wording>> = {
  en: async () => (await import('./en')).en,
  uk: async () => (await import('./uk')).uk,
  pl: async () => (await import('./pl')).pl,
  fr: async () => (await import('./fr')).fr,
  de: async () => (await import('./de')).de,
};

let current: { language: Language; wording: Wording } | null = null;

export function setWording(language: Language, wording: Wording): void {
  current = { language, wording };
}

/** Must have finished before any other part of the game is imported: modules read their wording as they load. */
export async function loadWording(language: Language): Promise<void> {
  setWording(language, await LOADERS[language]());
}

function loaded() {
  if (!current) throw new Error('loadWording() has to finish before the game is imported');
  return current;
}

export const wording = (): Wording => loaded().wording;
export const language = (): Language => loaded().language;
export const locale = (): string => LANGUAGES[loaded().language].locale;
