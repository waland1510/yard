import { useEffect, useMemo, useRef, useState } from 'react';
import { MEDALS, type MedalSide, medalsForDaily } from '../core/medals';
import { MedalCard } from '../hud/medal-card';
import { useDailyStore } from '../stores/daily-store';
import { useMedalStore } from '../stores/medal-store';
import { CareerFile } from './career-file';
import { SealShelf } from './seal-shelf';
import { Wardrobe } from './wardrobe';

const SHELVES: readonly { side: MedalSide; title: string }[] = [
  { side: 'fugitive', title: 'On the run' },
  { side: 'detective', title: 'On the squad' },
  { side: 'daily', title: 'Daily case' },
];

export function MedalCabinet() {
  const [open, setOpen] = useState(false);
  const [dressing, setDressing] = useState(false);
  const games = useMedalStore((s) => s.won);
  const bestStreak = useDailyStore((s) => s.bestStreak);
  const spread = useDailyStore((s) => s.spread);
  const won = useMemo(() => {
    const ids = new Set([...games, ...medalsForDaily({ bestStreak, spread }).map(({ id }) => id)]);
    return new Set(MEDALS.map(({ id }) => id).filter((id) => ids.has(id)));
  }, [games, bestStreak, spread]);
  return (
    <>
      <button type="button" className="setup-ghostBtn" onClick={() => setOpen(true)}>
        Your file
      </button>
      {open && <Cabinet won={won} onDress={() => setDressing(true)} onClose={() => setOpen(false)} />}
      {dressing && <Wardrobe won={won} onClose={() => setDressing(false)} />}
    </>
  );
}

interface CabinetProps {
  won: ReadonlySet<string>;
  onDress: () => void;
  onClose: () => void;
}

function Cabinet({ won, onDress, onClose }: CabinetProps) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => ref.current?.showModal(), []);
  return (
    <dialog ref={ref} className="cabinet" aria-labelledby="cabinet-title" onClose={onClose}>
      <header>
        <h2 id="cabinet-title">Your file</h2>
        <button
          type="button"
          className="cabinet-close"
          aria-label="Close your file"
          onClick={() => ref.current?.close()}
        >
          ✕
        </button>
      </header>
      <button type="button" className="wardrobe-open" onClick={onDress}>
        <span>
          Open the wardrobe
          <small>Disguises for Mr. X, and paint for the taxis and buses</small>
        </span>
      </button>
      <CareerFile />
      <SealShelf />
      <h3>
        Medals: {won.size} of {MEDALS.length}
      </h3>
      {SHELVES.map(({ side, title }) => (
        <section key={side}>
          <h4>{title}</h4>
          <ul className="medal-list">
            {MEDALS.filter((medal) => medal.side === side).map((medal) => (
              <MedalCard key={medal.id} medal={medal} won={won.has(medal.id)} />
            ))}
          </ul>
        </section>
      ))}
    </dialog>
  );
}
