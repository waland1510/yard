import './career-file.css';
import { type CareerSide, careerStats, pointsOn, standingFor } from '../core/career';
import { CareerProgress, WantedPoster, WarrantCard } from '../hud/career-card';
import { useCareerStore } from '../stores/career-store';
import { useRunnerStore } from '../stores/runner-store';

const UNNAMED = 'Rookie';
const NOTHING_YET = '–';

export function CareerFile() {
  const games = useCareerStore((s) => s.games);
  const name = useRunnerStore((s) => s.lastUsername).trim() || UNNAMED;
  const standing = (side: CareerSide) => standingFor(pointsOn(side, games));
  const detective = standing('detective');
  const fugitive = standing('fugitive');
  const stats = careerStats(games);
  const rounds = (count: number | null) =>
    count === null ? NOTHING_YET : `${count} ${count === 1 ? 'round' : 'rounds'}`;
  const facts: readonly (readonly [string, string | number])[] = [
    ['Games played', stats.games],
    ['Captures', stats.captures],
    ['Escapes', stats.escapes],
    ['Best winning streak', stats.bestStreak],
    ['Quickest capture', rounds(stats.quickestCapture)],
    ['Longest run', rounds(stats.longestRun)],
  ];
  return (
    <>
      <div className="career-sides">
        <section aria-label="As a detective">
          <WarrantCard rank={detective.rank} seat="detective1" name={name} />
          <CareerProgress side="detective" standing={detective} />
        </section>
        <section aria-label="As the fugitive">
          <WantedPoster rank={fugitive.rank} />
          <CareerProgress side="fugitive" standing={fugitive} />
        </section>
      </div>
      <dl className="career-facts">
        {facts.map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
    </>
  );
}
