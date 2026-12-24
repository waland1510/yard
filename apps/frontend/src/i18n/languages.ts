export const LANGUAGES = {
  en: { name: 'English', locale: 'en-GB' },
  uk: { name: 'Українська', locale: 'uk-UA' },
  pl: { name: 'Polski', locale: 'pl-PL' },
  fr: { name: 'Français', locale: 'fr-FR' },
  de: { name: 'Deutsch', locale: 'de-DE' },
} as const;

export type Language = keyof typeof LANGUAGES;

export const LANGUAGE_CODES = Object.keys(LANGUAGES) as Language[];

const STORAGE_KEY = 'yard-language';
const QUERY_KEY = 'lang';

function known(tag: string | null | undefined): Language | null {
  const code = tag?.toLowerCase().split(/[-_]/)[0];
  return LANGUAGE_CODES.find((language) => language === code) ?? null;
}

function saved(): Language | null {
  try {
    return known(localStorage.getItem(STORAGE_KEY));
  } catch {
    return null;
  }
}

function save(language: Language): boolean {
  try {
    localStorage.setItem(STORAGE_KEY, language);
    return true;
  } catch {
    return false;
  }
}

/** `?lang=` in the address, then the player's own choice, then the browser's list, then English. */
export function pickLanguage(): Language {
  const asked = known(new URLSearchParams(window.location.search).get(QUERY_KEY));
  const preferred = navigator.languages ?? [navigator.language];
  return asked ?? saved() ?? preferred.map(known).find((language) => language !== null) ?? 'en';
}

/** Modules read their wording as they load, so a change of language starts the page afresh. */
export function chooseLanguage(language: Language): void {
  const url = new URL(window.location.href);
  // Left in the address, it would follow an invitation to a friend who reads something else.
  if (save(language)) url.searchParams.delete(QUERY_KEY);
  else url.searchParams.set(QUERY_KEY, language);
  window.history.replaceState(window.history.state, '', url);
  window.location.reload();
}
