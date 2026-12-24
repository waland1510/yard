import './language-picker.css';
import { chooseLanguage, LANGUAGE_CODES, LANGUAGES } from '../i18n/languages';
import { language, wording } from '../i18n/wording';
import { Icon } from './icons';

/** Each language is listed under its own name, for whoever can't read the one on screen. */
export function LanguagePicker() {
  return (
    <span className="language">
      <Icon name="globe" size={18} />
      <select
        aria-label={wording().site.language}
        value={language()}
        onChange={({ target }) => {
          const chosen = LANGUAGE_CODES.find((code) => code === target.value);
          if (chosen) chooseLanguage(chosen);
        }}
      >
        {LANGUAGE_CODES.map((code) => (
          <option key={code} value={code} lang={code}>
            {LANGUAGES[code].name}
          </option>
        ))}
      </select>
      <Icon name="chevronDown" size={12} />
    </span>
  );
}
