import './top-pills.css';
import { useEffect } from 'react';
import { culpritMoveCount } from '../core/move-validator';
import { useReplay } from '../core/replay-singleton';
import { roundClock } from '../core/round-clock';
import { characterFor, getTheme } from '../core/theme-registry';
import { selectRules, useGameStateStore } from '../stores/game-state-store';
import { useJourneyStore } from '../stores/journey-store';
import { selectActiveSurface, useRunnerStore } from '../stores/runner-store';
import { usePointerLocked } from './calm';
import { Icon } from './icons';
import { PairStatus } from './pair-control';
import { COLOR, PLAYER_COLOR } from './tokens';

function SkipRide({ controller }: { controller: AbortController }) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== ' ' || event.repeat || event.altKey || event.ctrlKey || event.metaKey || event.defaultPrevented)
        return;
      if (document.querySelector('[aria-modal="true"]')) return;
      if (
        event.target instanceof HTMLElement &&
        event.target.closest('button, input, textarea, select, [contenteditable="true"]')
      )
        return;
      event.preventDefault();
      controller.abort();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [controller]);

  return (
    <button
      type="button"
      className="hud-switch hud-skip"
      aria-label="Skip ride"
      aria-keyshortcuts="Space"
      onClick={() => controller.abort()}
    >
      Skip <Icon name="arrowRight" size={16} />
      <kbd>Space</kbd>
    </button>
  );
}

/** The round, whose turn it is and the way to the other view, with the countdown to Mr. X's next sighting beneath. */
export function TopPills() {
  const currentTurn = useGameStateStore((s) => s.currentTurn);
  const status = useGameStateStore((s) => s.status);
  const moves = useGameStateStore((s) => s.moves);
  const rules = useGameStateStore(selectRules);
  const themeId = useGameStateStore((s) => s.theme);
  const demo = useGameStateStore((s) => s.channel.startsWith('mock'));
  const myRole = useRunnerStore((s) => s.myRole);
  const viewingAs = useRunnerStore((s) => s.viewingAs);
  const activeSurface = useRunnerStore(selectActiveSurface);
  const toggleSurface = useRunnerStore((s) => s.toggleSurface);
  const ride = useJourneyStore((s) => s.journey?.controller);
  const locked = usePointerLocked();
  const replayView = useReplay();
  const theme = getTheme(themeId);

  const viewer = viewingAs ?? myRole;
  const isMyTurn = status === 'active' && viewer != null && currentTurn === viewer;
  const turnLabel = isMyTurn ? 'Your turn' : `${characterFor(theme, currentTurn).name}'s turn`;

  const { round, nextSighting, soon, seenNow } = roundClock(
    { culpritMoves: culpritMoveCount(moves), currentTurn, finished: status === 'finished' },
    rules
  );
  const sighting = seenNow ? `Mr. X revealed · round ${round}` : nextSighting && `Mr. X is revealed ${nextSighting}`;

  if (replayView.isActive) return null;

  const onStreet = activeSurface === 'fpv';

  return (
    <div className="hud-top" data-surface={activeSurface}>
      <div className="hud-top-pill">
        <span className="hud-round" title={`Round ${round} of ${rules.rounds}`}>
          <span>Round</span> {round}
          <span>/{rules.rounds}</span>
        </span>
        <span className="hud-turn" data-mine={isMyTurn} role="status">
          {!isMyTurn && status !== 'finished' && (
            <i style={{ background: PLAYER_COLOR[currentTurn] ?? COLOR.fg2 }} aria-hidden />
          )}
          <span className="hud-turn-label">{status === 'finished' ? 'Game over' : turnLabel}</span>
        </span>
        {ride ? (
          <SkipRide controller={ride} />
        ) : (
          <button
            type="button"
            className={onStreet ? 'hud-switch hud-quiet' : 'hud-switch'}
            onClick={toggleSurface}
            aria-label={onStreet ? 'Switch to strategic map' : 'Switch to street view'}
          >
            <Icon name={onStreet ? 'map' : 'streetLamp'} />
            {onStreet ? 'Map' : 'Street'}
            {onStreet && locked && <kbd>Tab</kbd>}
          </button>
        )}
      </div>
      <div className={onStreet ? 'hud-top-notes hud-quiet' : 'hud-top-notes'}>
        {sighting && status === 'active' && (
          <span className="hud-reveal" data-hot={seenNow || soon}>
            {sighting}
          </span>
        )}
        {demo && (
          <span className="hud-demo" title="No server and no AI players in this one">
            Demo
          </span>
        )}
        <PairStatus />
      </div>
    </div>
  );
}
