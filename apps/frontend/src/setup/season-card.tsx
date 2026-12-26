import './season-card.css';
import type { GameLength, RoleType } from '@yard/shared-utils';
import { useEffect, useRef, useState } from 'react';
import { missionsOf, type SeasonMission } from '../core/season-missions';
import { type Season, seasonOn } from '../core/seasons';
import type { ThemeName } from '../core/theme-registry';
import { outfitForSeason } from '../core/wardrobe';
import { SeasonSeal } from '../hud/season-seal';
import { wording } from '../i18n/wording';
import { useSeasonStore } from '../stores/season-store';
import { isNewcomer } from '../training/first-case-record';
import { useToday } from './use-this-week';

const { card, headings, intros } = wording().seasons;
const { daysLeft, close } = wording().orders.letter;
const { world: worldName } = wording().wardrobe.room;

type OnPlay = (role: RoleType, world?: ThemeName, length?: GameLength) => void;

/** On the title screen while a season lasts. */
export function SeasonCard({ onPlay }: { onPlay: OnPlay }) {
  const [newcomer] = useState(isNewcomer);
  const run = seasonOn(useToday());
  const [open, setOpen] = useState(false);
  if (newcomer || !run) return null;
  const { season, id, days } = run;
  return (
    <>
      <button
        type="button"
        className="season-button"
        data-season={season}
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
      >
        <SeasonSeal season={season} />
        <span>
          <strong>{headings[season]}</strong>
          <span>{daysLeft(days, false)}</span>
        </span>
      </button>
      {open && <SeasonDialog season={season} run={id} days={days} onPlay={onPlay} onClose={() => setOpen(false)} />}
    </>
  );
}

interface SeasonDialogProps {
  season: Season;
  run: string;
  days: number;
  onPlay: OnPlay;
  onClose: () => void;
}

function SeasonDialog({ season, run, days, onPlay, onClose }: SeasonDialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const done = useSeasonStore((s) => s.runs[run]);
  useEffect(() => ref.current?.showModal(), []);
  return (
    <dialog ref={ref} className="season" data-season={season} aria-labelledby="season-title" onClose={onClose}>
      <header>
        <SeasonSeal season={season} />
        <div>
          <h2 id="season-title">{headings[season]}</h2>
          <p>{intros[season]}</p>
        </div>
        <button type="button" className="season-close" aria-label={close} onClick={() => ref.current?.close()}>
          ✕
        </button>
      </header>
      <ul>
        {missionsOf(season).map((mission) => (
          <MissionLine
            key={mission.world}
            season={season}
            mission={mission}
            done={done?.[mission.world] !== undefined}
            onPlay={onPlay}
          />
        ))}
      </ul>
      <footer>
        <span>{card.both}</span>
        <span>{daysLeft(days, false)}</span>
      </footer>
    </dialog>
  );
}

interface MissionLineProps {
  season: Season;
  mission: SeasonMission;
  done: boolean;
  onPlay: OnPlay;
}

function MissionLine({ season, mission, done, onPlay }: MissionLineProps) {
  const { world, name, task, praise, length } = mission;
  const outfit = outfitForSeason(season, world);
  return (
    <li data-done={done}>
      <span className="season-disguise" aria-hidden="true">
        {outfit.icon}
      </span>
      <div>
        <span className="season-world">{worldName(world)}</span>
        <strong>{name}</strong>
        <p>{task}</p>
        {done && <q>{praise}</q>}
        <span className="season-gives">{card.gives(outfit.name)}</span>
      </div>
      {done ? (
        <b className="season-done">{card.done}</b>
      ) : (
        <button
          type="button"
          aria-label={card.playLabel(name)}
          onClick={() => onPlay(Math.random() < 0.5 ? 'culprit' : 'detective1', world, length)}
        >
          {card.play}
        </button>
      )}
    </li>
  );
}
