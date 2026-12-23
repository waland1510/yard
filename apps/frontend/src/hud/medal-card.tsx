import './medals.css';
import { useState } from 'react';
import type { Medal } from '../core/medals';
import { MedalArt } from './medal-art';
import { MedalView } from './medal-view';
import { useLean } from './use-lean';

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
          {isNew && <em className="medal-new">New</em>}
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
          aria-label={`${name}${isNew ? ', new medal' : ', earned'}. ${how}`}
          onClick={() => setOpen(true)}
          {...lean}
        >
          {card}
        </button>
      ) : (
        <div className="medal-row">
          <span className="medal-status">Not earned yet:</span>
          {card}
        </div>
      )}
      {open && <MedalView medal={medal} onClose={() => setOpen(false)} />}
    </li>
  );
}
