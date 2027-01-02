import './career-file.css';
import { useState } from 'react';
import { type CareerSide, pointsOn, RANK_POINTS, standingFor } from '../core/career';
import { type Achievement, achievements, personalRecords } from '../core/career-awards';
import { rankFor } from '../core/career-ranks';
import { THEME_NAMES, type ThemeName } from '../core/theme-registry';
import { outfitsIn, VEHICLE_STYLES } from '../core/wardrobe';
import { CareerProgress, WantedPoster, WarrantCard } from '../hud/career-card';
import { CareerPin, PinButton, pinLabel } from '../hud/career-pin';
import { Icon } from '../hud/icons';
import { wording } from '../i18n/wording';
import { useCareerStore } from '../stores/career-store';
import { useRunnerStore } from '../stores/runner-store';

const { file, newPlayer } = wording().setup;
const t = wording().career.honors;
const { world } = wording().wardrobe.room;
const filters = [undefined, ...THEME_NAMES];

export function CareerFile() {
  const games = useCareerStore((s) => s.games);
  const name = useRunnerStore((s) => s.lastUsername).trim() || newPlayer;
  const [theme, setTheme] = useState<ThemeName>();
  const [showPins, setShowPins] = useState(false);
  const awards = achievements(games);
  const standing = (side: CareerSide) => standingFor(pointsOn(side, games));
  const detective = standing('detective');
  const fugitive = standing('fugitive');
  const stats = personalRecords(games, theme);
  const rounds = (count: number | null) => (count === null ? file.notYet : file.rounds(count));
  const facts: readonly (readonly [string, string | number])[] = [
    [file.stats.games, stats.games],
    [file.stats.captures, stats.captures],
    [file.stats.escapes, stats.escapes],
    [t.highScore, stats.games ? stats.highScore : file.notYet],
    [t.streak, stats.streak],
    [file.stats.bestStreak, stats.bestStreak],
    [file.stats.quickestCapture, rounds(stats.quickestCapture)],
    [file.stats.longestRun, rounds(stats.longestRun)],
  ];
  return (
    <>
      <div className="career-switch">
        <button type="button" aria-pressed={!showPins} onClick={() => setShowPins(false)}>
          {t.overview}
        </button>
        <button type="button" aria-pressed={showPins} onClick={() => setShowPins(true)}>
          {t.awards}{' '}
          <b>
            {awards.filter((pin) => pin.earned).length}/{awards.length}
          </b>
        </button>
      </div>
      {showPins ? (
        <PinShelf awards={awards} />
      ) : (
        <>
          <div className="career-worlds">
            {filters.map((id) => (
              <button type="button" key={id ?? 'all'} aria-pressed={theme === id} onClick={() => setTheme(id)}>
                {id ? world(id) : t.allWorlds}
              </button>
            ))}
          </div>
          <p className="career-hint">{t.shared}</p>
          <div className="career-sides">
            <section aria-label={file.detective}>
              <WarrantCard rank={detective.rank} seat="detective1" name={name} theme={theme} />
              <CareerProgress side="detective" standing={detective} theme={theme} />
            </section>
            <section aria-label={file.fugitive}>
              <WantedPoster rank={fugitive.rank} theme={theme} />
              <CareerProgress side="fugitive" standing={fugitive} theme={theme} />
            </section>
          </div>
          <RankPath theme={theme ?? 'classic'} detective={detective.rank} fugitive={fugitive.rank} />
          <dl className="career-facts" aria-label={theme ? world(theme) : t.allWorlds}>
            {facts.map(([label, value]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
          {games.some((game) => !game.theme) && <p className="career-hint">{t.legacy}</p>}
        </>
      )}
    </>
  );
}

function RankPath({ theme, detective, fugitive }: { theme: ThemeName; detective: number; fugitive: number }) {
  const items = [...outfitsIn(theme), ...(theme === 'classic' ? VEHICLE_STYLES : [])];
  const ranks = { detective, fugitive };
  return (
    <details className="career-path">
      <summary>{t.path}</summary>
      <div>
        {(['detective', 'fugitive'] as const).map((side) => (
          <section key={side}>
            <h4>{file[side]}</h4>
            <ol>
              {RANK_POINTS.map((points, rank) => {
                const rewards = items.filter(
                  ({ unlock }) => unlock.kind === 'rank' && unlock.side === side && unlock.rank === rank
                );
                return (
                  <li
                    key={points}
                    data-earned={rank <= ranks[side]}
                    aria-current={ranks[side] === rank ? 'step' : undefined}
                  >
                    <span>
                      {rank <= ranks[side] && <Icon name="check" size={14} />}
                      {rank + 1}. {rankFor(side, rank, theme).title}
                    </span>
                    <small>{wording().endgame.career.points(points)}</small>
                    {rewards.map((item) => (
                      <em key={item.id}>{item.name}</em>
                    ))}
                  </li>
                );
              })}
            </ol>
          </section>
        ))}
      </div>
    </details>
  );
}

function PinShelf({ awards }: { awards: Achievement[] }) {
  return (
    <>
      <p className="career-hint">{t.pinHelp}</p>
      <ul className="pin-shelf">
        {awards.map(({ id, value, target, earned }) => {
          const { name, goal } = pinLabel(id);
          return (
            <li key={id} data-earned={earned}>
              <CareerPin id={id} />
              <div>
                <strong>{name}</strong>
                <p>{goal}</p>
              </div>
              {earned ? (
                <PinButton id={id} />
              ) : (
                <div className="pin-progress">
                  <progress aria-label={name} value={value} max={target} />
                  <span>
                    {value} / {target}
                  </span>
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </>
  );
}
