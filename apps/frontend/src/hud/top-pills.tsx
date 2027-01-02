import './top-pills.css';
import { useEffect, useMemo } from 'react';
import { characterPerson, personOnBoard } from '../core/cast';
import { deadline, readTrail } from '../core/chase-pressure';
import { culpritMoveCount } from '../core/move-validator';
import { useReplay } from '../core/replay-singleton';
import { roundClock } from '../core/round-clock';
import { getTheme } from '../core/theme-registry';
import { wording } from '../i18n/wording';
import { selectRules, useGameStateStore } from '../stores/game-state-store';
import { useJourneyStore } from '../stores/journey-store';
import { selectActiveSurface, useRunnerStore } from '../stores/runner-store';
import { usePointerLocked } from './calm';
import { ChaseFrame, ChaseNotice } from './chase-frame';
import { Icon } from './icons';
import { MissionReminder } from './midnight-report';
import { PairStatus } from './pair-control';
import { COLOR, PLAYER_COLOR } from './tokens';

const { pills: t, turn } = wording().table;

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
      aria-label={t.skipRide}
      aria-keyshortcuts="Space"
      onClick={() => controller.abort()}
    >
      {t.skip} <Icon name="arrowRight" size={16} />
      <kbd>{t.spaceKey}</kbd>
    </button>
  );
}

/** The round, whose turn it is and the way to the other view, with the countdown to Mr. X's next sighting beneath. */
export function TopPills({ introOpen = false }: { introOpen?: boolean } = {}) {
  const currentTurn = useGameStateStore((s) => s.currentTurn);
  const status = useGameStateStore((s) => s.status);
  const moves = useGameStateStore((s) => s.moves);
  const rules = useGameStateStore(selectRules);
  const themeId = useGameStateStore((s) => s.theme);
  const players = useGameStateStore((s) => s.players);
  const demo = useGameStateStore((s) => s.channel.startsWith('mock'));
  const isArriving = useGameStateStore((s) => s.channel !== '' && s.players.length === 0);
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
  const whoseTurn = isMyTurn ? turn.yours : turn.of(personOnBoard(currentTurn, players, theme));
  const turnLabel = status === 'finished' ? t.over : whoseTurn;

  const radio = useRunnerStore((s) => s.radioOn);
  const revealing = useRunnerStore((s) => s.revealing);
  const quiet = introOpen || revealing || !!ride || status !== 'active' || !myRole || myRole !== viewer;
  const detective = myRole && myRole !== 'culprit';
  const trail = useMemo(
    () => (detective && status === 'active' ? readTrail(moves, players, rules) : null),
    [detective, status, moves, players, rules]
  );
  const dispatch = radio && !quiet ? trail : null;
  const count = culpritMoveCount(moves);
  const { round, nextSighting, soon, seenNow } = roundClock(
    { culpritMoves: count, currentTurn, finished: status === 'finished' },
    rules
  );
  const fugitive = characterPerson(theme, 'culprit');
  const sighting = seenNow ? t.seenNow(fugitive, round) : nextSighting && t.seenNext(fugitive, nextSighting);

  if (replayView.isActive || isArriving) return null;

  const onStreet = activeSurface === 'fpv';

  return (
    <>
      <ChaseFrame theme={theme.id} clock={deadline(count, rules)} trail={trail} quiet={quiet} />
      <div className="hud-top" data-surface={activeSurface}>
        <div className="hud-top-pill">
          <span className="hud-round" title={t.roundOf(round, rules.rounds)}>
            <span>{t.round}</span> {round}
            <span>/{rules.rounds}</span>
          </span>
          <span className="hud-turn" data-mine={isMyTurn} role="status">
            {!isMyTurn && status !== 'finished' && (
              <i style={{ background: PLAYER_COLOR[currentTurn] ?? COLOR.fg2 }} aria-hidden />
            )}
            <span className="hud-turn-label" title={turnLabel}>
              {turnLabel}
            </span>
          </span>
          {ride ? (
            <SkipRide controller={ride} />
          ) : (
            <button
              type="button"
              className={onStreet ? 'hud-switch hud-quiet' : 'hud-switch'}
              onClick={toggleSurface}
              aria-label={onStreet ? t.toMap : t.toStreet}
            >
              <Icon name={onStreet ? 'map' : 'streetLamp'} />
              {onStreet ? t.map : t.street}
              {onStreet && locked && <kbd>{t.tabKey}</kbd>}
            </button>
          )}
        </div>
        <div className={onStreet ? 'hud-top-notes hud-quiet' : 'hud-top-notes'}>
          <ChaseNotice key={dispatch ?? 'countdown'} theme={theme.id} trail={dispatch}>
            {sighting && status === 'active' && (
              <span className="hud-reveal" data-hot={seenNow || soon}>
                {sighting}
              </span>
            )}
          </ChaseNotice>
          {demo && (
            <span className="hud-demo" title={t.demoHint}>
              {t.demo}
            </span>
          )}
          <PairStatus />
        </div>
        {!quiet && <MissionReminder />}
      </div>
    </>
  );
}
