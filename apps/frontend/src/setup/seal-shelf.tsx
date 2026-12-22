import './seal-shelf.css';
import { sealFor } from '../core/weekly-seals';
import { WaxSeal } from '../hud/wax-seal';
import { sealedWeeks, useWeeklyStore } from '../stores/weekly-store';
import { useThisWeek } from './use-this-week';

export function SealShelf() {
  const { week: thisWeek } = useThisWeek();
  const weeks = useWeeklyStore((s) => s.weeks);
  const earned = sealedWeeks({ weeks });
  const waiting = !earned.includes(thisWeek);
  return (
    <section className="seal-shelf" aria-labelledby="seal-shelf-title">
      <h3 id="seal-shelf-title">Mudge’s seals: {earned.length}</h3>
      <ul>
        {waiting && (
          <li data-waiting="true">
            <WaxSeal week={thisWeek} />
            <span>
              <strong>{sealFor(thisWeek).name}</strong>
              <span>Finish this week’s three sealed orders to earn it.</span>
            </span>
          </li>
        )}
        {[...earned].reverse().map((week) => (
          <li key={week}>
            <WaxSeal week={week} />
            <span>
              <strong>{sealFor(week).name}</strong>
              <span>Week {week}</span>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
