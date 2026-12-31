import './rematch.css';
import type { RoleType } from '@yard/shared-utils';
import { type CSSProperties, useId } from 'react';
import { useNavigate } from 'react-router-dom';
import { LENGTH_NAMES } from '../core/game-length';
import { type NextGame, nextGames } from '../core/rematch';
import { characterFor, type Theme } from '../core/theme-registry';
import { wording } from '../i18n/wording';
import { Icon } from './icons';
import { ignoreHeldEnter } from './typing-target';

const {
  endgame: { page: t },
  setup: {
    difficulty: { names },
  },
} = wording();

export function Rematch({ channel, theme, role }: { channel: string; theme: Theme; role: RoleType | null }) {
  const navigate = useNavigate();
  const { setup, again, swap, raise } = nextGames(channel, theme.id, role);
  const choose = (state: NextGame) => navigate('/', { state });
  const id = useId();
  const newGame = (
    <button type="button" className="endgame-button" onKeyDown={ignoreHeldEnter} onClick={() => choose(setup)}>
      <Icon name="sliders" />
      {t.again}
    </button>
  );
  if (!again || !swap) return newGame;
  const me = characterFor(theme, again.role);
  const other = characterFor(theme, swap.role);
  return (
    <section
      className="rematch"
      aria-label={t.next}
      style={{ '--rematch-accent': theme.palette.accent } as CSSProperties}
    >
      <p id={id}>
        {t.next} · {LENGTH_NAMES[again.length]} · {again.rookie ? t.rookie : names[again.difficulty]}
      </p>
      <div className="rematch-actions">
        <button
          type="button"
          className="endgame-button rematch-play"
          aria-label={t.play}
          aria-describedby={`${id} ${id}-me`}
          onKeyDown={ignoreHeldEnter}
          onClick={() => choose(again)}
        >
          <img src={me.image} alt="" />
          <span>
            {t.play}
            <small id={`${id}-me`}>{me.name}</small>
          </span>
        </button>
        <button
          type="button"
          className="endgame-button"
          aria-label={t.switchSides}
          aria-describedby={`${id}-swap`}
          onKeyDown={ignoreHeldEnter}
          onClick={() => choose(swap)}
        >
          <img src={other.image} alt="" />
          <span>
            {t.switchSides}
            <small id={`${id}-swap`}>{other.name}</small>
          </span>
        </button>
        <button
          type="button"
          className="endgame-button rematch-raise"
          aria-label={t.raise}
          aria-describedby={`${id}-level`}
          disabled={!raise}
          onKeyDown={ignoreHeldEnter}
          onClick={() => raise && choose(raise)}
        >
          <Icon name="sparkle" />
          <span>
            {t.raise}
            <small id={`${id}-level`}>{raise ? names[raise.difficulty] : t.highest}</small>
          </span>
        </button>
        {newGame}
      </div>
    </section>
  );
}
