import { useEffect, useMemo, useRef, useState } from 'react';
import { MEDALS, type MedalSide, medalsForDaily } from '../core/medals';
import { WornPin } from '../hud/career-pin';
import { MedalCard } from '../hud/medal-card';
import { wording } from '../i18n/wording';
import { useDailyStore } from '../stores/daily-store';
import { useMedalStore } from '../stores/medal-store';
import { CareerFile } from './career-file';
import { SealShelf, SeasonShelf } from './seal-shelf';
import { Wardrobe } from './wardrobe';

const { file } = wording().setup;
const SHELVES: readonly MedalSide[] = ['fugitive', 'detective', 'daily'];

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
      <button type="button" className="title-link" onClick={() => setOpen(true)}>
        <WornPin />
        {file.title}
      </button>
      {open && <Cabinet won={won} onDress={() => setDressing(true)} onClose={() => setOpen(false)} />}
      {dressing && <Wardrobe onClose={() => setDressing(false)} />}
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
        <h2 id="cabinet-title">
          {file.title} <WornPin />
        </h2>
        <button type="button" className="cabinet-close" aria-label={file.close} onClick={() => ref.current?.close()}>
          ✕
        </button>
      </header>
      <button type="button" className="wardrobe-open" onClick={onDress}>
        <span>
          {file.wardrobe.open}
          <small>{file.wardrobe.about}</small>
        </span>
      </button>
      <CareerFile />
      <SealShelf />
      <SeasonShelf />
      <h3>{file.medals(won.size, MEDALS.length)}</h3>
      {SHELVES.map((side) => (
        <section key={side}>
          <h4>{file.shelves[side]}</h4>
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
