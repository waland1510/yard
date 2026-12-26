import { chooseLanguage, LANGUAGE_CODES, LANGUAGES } from '../i18n/languages';
import { language, wording } from '../i18n/wording';
import { Dropdown } from './dropdown';

/** Each language is listed under its own name, for whoever can't read the one on screen. */
const OPTIONS = LANGUAGE_CODES.map((code) => ({ value: code, name: LANGUAGES[code].name, lang: code }));

export function LanguagePicker() {
  return (
    <Dropdown
      icon="globe"
      label={wording().site.language}
      value={language()}
      options={OPTIONS}
      onPick={chooseLanguage}
    />
  );
}
