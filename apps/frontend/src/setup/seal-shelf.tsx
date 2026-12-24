import './seal-shelf.css';
import { sealFor } from '../core/weekly-seals';
import { WaxSeal } from '../hud/wax-seal';
import { wording } from '../i18n/wording';
import { sealedWeeks, useWeeklyStore } from '../stores/weekly-store';
import { useThisWeek } from './use-this-week';

const { shelf } = wording().orders;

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
