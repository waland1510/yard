import './medals.css';
import { useState } from 'react';
import type { Medal } from '../core/medals';
import { wording } from '../i18n/wording';
import { MedalArt } from './medal-art';
import { MedalView } from './medal-view';
import { useLean } from './use-lean';

const t = wording().endgame.medal;

interface MedalCardProps {
  medal: Medal;
  won: boolean;
  isNew?: boolean;
}

export function MedalCard({ medal, won, isNew = false }: MedalCardProps) {
  const [open, setOpen] = useState(false);
  const lean = useLean();
  const { id, name, how } = medal;
  const card = (
    <>
      <span className="medal-face medal-lean">
        <MedalArt id={id} locked={!won} />
      </span>
      <span className="medal-text">
        <strong>
          {name}
          {isNew && <em className="medal-new">{t.fresh}</em>}
        </strong>
        <span>{how}</span>
      </span>
    </>
  );
  return (
    <li className="medal" data-won={won} data-new={isNew}>
      {won ? (
        <button
          type="button"
          className="medal-row"
          aria-haspopup="dialog"
          aria-label={t.label(name, how, isNew)}
          onClick={() => setOpen(true)}
          {...lean}
        >
          {card}
        </button>
      ) : (
        <div className="medal-row">
          <span className="medal-status">{t.locked}</span>
          {card}
        </div>
      )}
      {open && <MedalView medal={medal} onClose={() => setOpen(false)} />}
    </li>
  );
}
