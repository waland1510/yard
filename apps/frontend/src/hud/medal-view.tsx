import './medal-view.css';
import { type SyntheticEvent, useEffect, useId, useRef } from 'react';
import { medalLore } from '../core/medal-lore';
import type { Medal } from '../core/medals';
import { wording } from '../i18n/wording';
import { MedalArt } from './medal-art';
import { useLean } from './use-lean';

const t = wording().endgame.medal;

/** One medal, held up to the light. */
export function MedalView({ medal, onClose }: { medal: Medal; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const title = useId();
  const lean = useLean();
  const lore = medalLore(medal.id);
  useEffect(() => ref.current?.showModal(), []);
  // React bubbles a dialog's close to the dialog around it, which would shut the whole file.
  const close = (event: SyntheticEvent) => {
    event.stopPropagation();
    onClose();
  };
  return (
    <dialog ref={ref} className="medal-view" aria-labelledby={title} onClose={close}>
      <button type="button" className="medal-view-close" aria-label={t.close} onClick={() => ref.current?.close()}>
        ✕
      </button>
      <div className="medal-view-stage" {...lean}>
        <div className="medal-lean">
          <MedalArt id={medal.id} label={lore?.drawing ?? medal.name} />
        </div>
      </div>
      <h2 id={title}>{medal.name}</h2>
      {lore && <p className="medal-view-story">{lore.story}</p>}
      <p className="medal-view-how">
        <span>{t.how}</span>
        {medal.how}
      </p>
    </dialog>
  );
}
