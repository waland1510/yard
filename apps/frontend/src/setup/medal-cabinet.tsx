import { useEffect, useMemo, useRef, useState } from 'react';
import { MEDALS, type MedalSide, medalsForDaily } from '../core/medals';
import { MedalCard } from '../hud/medal-card';
import { useDailyStore } from '../stores/daily-store';
import { useMedalStore } from '../stores/medal-store';

const SHELVES: readonly { side: MedalSide; title: string }[] = [
  { side: 'fugitive', title: 'On the run' },
  { side: 'detective', title: 'On the squad' },
  { side: 'daily', title: 'Daily case' },
];

export function MedalCabinet() {
  const [open, setOpen] = useState(false);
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
        🏅 Medals {won.size}/{MEDALS.length}
      </button>
      {open && <Cabinet won={won} onClose={() => setOpen(false)} />}
    </>
  );
}

function Cabinet({ won, onClose }: { won: ReadonlySet<string>; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => ref.current?.showModal(), []);
  return (
    <dialog ref={ref} className="cabinet" aria-labelledby="cabinet-title" onClose={onClose}>
      <header>
        <h2 id="cabinet-title">
          Your medals: {won.size} of {MEDALS.length}
        </h2>
        <button type="button" className="cabinet-close" aria-label="Close medals" onClick={() => ref.current?.close()}>
          ✕
        </button>
      </header>
      {SHELVES.map(({ side, title }) => (
        <section key={side}>
          <h3>{title}</h3>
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
