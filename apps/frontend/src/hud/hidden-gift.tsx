import './hidden-gift.css';
import type { ThemeName } from '../core/theme-registry';
import { wording } from '../i18n/wording';
import { GIFT_ART } from './hidden-gift-art';

const { gifts } = wording().table.specials;

/** Something comes for Mr. X when he takes out a hidden ticket, with a note. Nobody else's screen shows it. */
export function HiddenGift({ theme, left }: { theme: ThemeName; left: number }) {
  const notes = gifts[theme];
  const { note, from } = notes[left % notes.length];
  return (
    <div className="gift" data-theme={theme} role="status">
      <svg className="gift-art" viewBox="-60 -92 120 134" aria-hidden="true">
        {GIFT_ART[theme]}
      </svg>
      <p className="gift-note">
        {note} <span>{from}</span>
      </p>
    </div>
  );
}
