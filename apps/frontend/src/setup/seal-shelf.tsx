import './seal-shelf.css';
import { readSeasonRun, type SeasonRun, seasonOn } from '../core/seasons';
import { sealFor } from '../core/weekly-seals';
import { SeasonSeal } from '../hud/season-seal';
import { WaxSeal } from '../hud/wax-seal';
import { wording } from '../i18n/wording';
import { sealedRuns, useSeasonStore } from '../stores/season-store';
import { sealedWeeks, useWeeklyStore } from '../stores/weekly-store';
import { useThisWeek, useToday } from './use-this-week';

const { shelf } = wording().orders;
const { names, seals, shelf: seasonShelf } = wording().seasons;

export function SealShelf() {
  const { week: thisWeek } = useThisWeek();
  const weeks = useWeeklyStore((s) => s.weeks);
  const earned = sealedWeeks({ weeks });
  const waiting = !earned.includes(thisWeek);
  return (
    <section className="seal-shelf" aria-labelledby="seal-shelf-title">
      <h3 id="seal-shelf-title">{shelf.title(earned.length)}</h3>
      <ul>
        {waiting && (
          <li data-waiting="true">
            <WaxSeal week={thisWeek} />
            <span>
              <strong>{sealFor(thisWeek).name}</strong>
              <span>{shelf.waiting}</span>
            </span>
          </li>
        )}
        {[...earned].reverse().map((week) => (
          <li key={week}>
            <WaxSeal week={week} />
            <span>
              <strong>{sealFor(week).name}</strong>
              <span>{shelf.week(week)}</span>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Nothing at all until the first season comes round. */
export function SeasonShelf() {
  const runs = useSeasonStore((s) => s.runs);
  const run: SeasonRun | null = seasonOn(useToday());
  const earned = sealedRuns({ runs });
  const waiting = run && !earned.includes(run.id) ? run : null;
  if (!waiting && earned.length === 0) return null;
  return (
    <section className="seal-shelf" aria-labelledby="season-shelf-title">
      <h3 id="season-shelf-title">{seasonShelf.title(earned.length)}</h3>
      <ul>
        {waiting && (
          <li data-waiting="true">
            <SeasonSeal season={waiting.season} />
            <span>
              <strong>{seals[waiting.season]}</strong>
              <span>{seasonShelf.waiting}</span>
            </span>
          </li>
        )}
        {[...earned].reverse().map((id) => {
          const known = readSeasonRun(id);
          return (
            known && (
              <li key={id}>
                <SeasonSeal season={known.season} year={known.year} />
                <span>
                  <strong>{seals[known.season]}</strong>
                  <span>{`${names[known.season]} ${known.year}`}</span>
                </span>
              </li>
            )
          );
        })}
      </ul>
    </section>
  );
}
