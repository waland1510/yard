import './ending-card.css';
import type { Move, Player, RoleType } from '@yard/shared-utils';
import { type CSSProperties, type ReactNode, useEffect, useId, useRef } from 'react';
import { characterPerson, DETECTIVES } from '../core/cast';
import { endingOf } from '../core/chase-ending';
import type { ChaseStory } from '../core/chase-story';
import { characterFor, type Theme } from '../core/theme-registry';
import { wording } from '../i18n/wording';
import { PLAYER_COLOR } from './tokens';
import { ignoreHeldEnter } from './typing-target';

const { verdict: t, page, film } = wording().endgame;

interface EndingCardProps {
  story: ChaseStory;
  players: readonly Player[];
  moves: readonly Move[];
  theme: Theme;
  /** Null for whoever only watched. */
  won: boolean | null;
  /** Left out when the chase was too short to film. */
  onFilm?: () => void;
  onPage: () => void;
  rematch: ReactNode;
  highlights?: ReactNode;
}

/** Says how the game ended before anything else does, and leaves the film to whoever wants it. */
export function EndingCard({
  story,
  players,
  moves,
  theme,
  won,
  onFilm,
  onPage,
  rematch,
  highlights,
}: EndingCardProps) {
  const firstButton = useRef<HTMLButtonElement>(null);
  const storyId = useId();
  const filmId = useId();
  useEffect(() => firstButton.current?.focus({ preventScroll: true }), []);

  const { captor, cornered, finalNode, legs } = story;
  const ending = endingOf(story, players, theme);
  const fugitive = characterPerson(theme, 'culprit');
  const hunters: readonly RoleType[] = cornered ?? (captor ? [captor] : DETECTIVES);
  return (
    <section className="ending" data-ending={ending.kind} data-won={won ?? undefined}>
      {won !== null && <p className="ending-result">{won ? t.won : t.lost}</p>}
      <div className="ending-faces" aria-hidden="true">
        <span className="ending-hunters">
          {hunters.map((role) => (
            <Face key={role} of={role} theme={theme} />
          ))}
        </span>
        <Face of="culprit" theme={theme} />
      </div>
      <h2>{t.title(ending, fugitive)}</h2>
      <p className="ending-story" id={storyId}>
        {t.story({
          ending,
          fugitive,
          at: { node: finalNode, theme: theme.id },
          round: legs.length,
          by: (captor && moves.filter(({ role }) => role === captor).at(-1)?.type) || null,
        })}
      </p>
      {highlights}
      <div className="ending-buttons">
        {onFilm && (
          <div>
            <button
              ref={firstButton}
              type="button"
              className="endgame-button endgame-button--primary"
              aria-describedby={`${storyId} ${filmId}`}
              onKeyDown={ignoreHeldEnter}
              onClick={onFilm}
            >
              {page.watch}
            </button>
            <p id={filmId}>{t.film}</p>
          </div>
        )}
        <button
          ref={onFilm ? undefined : firstButton}
          type="button"
          className={onFilm ? 'endgame-button' : 'endgame-button endgame-button--primary'}
          aria-describedby={onFilm ? undefined : storyId}
          onKeyDown={ignoreHeldEnter}
          onClick={onPage}
        >
          {film.skip}
        </button>
      </div>
      {rematch}
    </section>
  );
}

function Face({ of: role, theme }: { of: RoleType; theme: Theme }) {
  return (
    <img
      className="ending-face"
      data-fugitive={role === 'culprit' || undefined}
      src={characterFor(theme, role).image}
      alt=""
      style={{ '--face': PLAYER_COLOR[role] } as CSSProperties}
    />
  );
}
