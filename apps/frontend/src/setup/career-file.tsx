import './career-file.css';
import { type CareerSide, careerStats, pointsOn, standingFor } from '../core/career';
import { CareerProgress, WantedPoster, WarrantCard } from '../hud/career-card';
import { wording } from '../i18n/wording';
import { useCareerStore } from '../stores/career-store';
import { useRunnerStore } from '../stores/runner-store';

const { file, newPlayer } = wording().setup;

export function CareerFile() {
  const games = useCareerStore((s) => s.games);
  const name = useRunnerStore((s) => s.lastUsername).trim() || newPlayer;
  const standing = (side: CareerSide) => standingFor(pointsOn(side, games));
  const detective = standing('detective');
  const fugitive = standing('fugitive');
  const stats = careerStats(games);
  const rounds = (count: number | null) => (count === null ? file.notYet : file.rounds(count));
  const facts: readonly (readonly [string, string | number])[] = [
    [file.stats.games, stats.games],
    [file.stats.captures, stats.captures],
    [file.stats.escapes, stats.escapes],
    [file.stats.bestStreak, stats.bestStreak],
    [file.stats.quickestCapture, rounds(stats.quickestCapture)],
    [file.stats.longestRun, rounds(stats.longestRun)],
  ];
  return (
    <>
      <div className="career-sides">
        <section aria-label={file.detective}>
          <WarrantCard rank={detective.rank} seat="detective1" name={name} />
          <CareerProgress side="detective" standing={detective} />
        </section>
        <section aria-label={file.fugitive}>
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
