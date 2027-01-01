// Mr. X-only Secret + Double toggles. Sits above the ticket bar. Each button arms its
// flag for the NEXT vehicle click. Auto-clear on commit. Disabled when no ticket or when
// it's not Mr. X's turn (or local viewer isn't Mr. X).

import './special-moves.css';
import { useEffect } from 'react';
import { play as playSfx } from '../core/audio-bus';
import { culpritMoveCount } from '../core/move-validator';
import { getTheme } from '../core/theme-registry';
import { wording } from '../i18n/wording';
import { selectRules, useGameStateStore } from '../stores/game-state-store';
import { selectTravelling, useJourneyStore } from '../stores/journey-store';
import { selectActiveSurface, useRunnerStore } from '../stores/runner-store';
import { usePointerLocked } from './calm';
import { CardPicker } from './card-picker';
import { HiddenGift } from './hidden-gift';
import { Icon, ticketIcon } from './icons';
import { useCornerWidth } from './system-bar';
import { COLOR, FONT, pillDark, SCREEN_MARGIN } from './tokens';
import { useNarrowViewport } from './use-viewport';

const t = wording().table.specials;

function useSpecialKeys(live: boolean, keys: Record<string, (() => void) | null>) {
  useEffect(() => {
    if (!live) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.repeat || event.altKey || event.ctrlKey || event.metaKey || event.defaultPrevented) return;
      const press = keys[event.code];
      if (!press) return;
      event.preventDefault();
      press();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });
}

const SECRET_COLOR = '#c9a0e8';
const DOUBLE_COLOR = '#8db8e8';

export function SpecialMoves() {
  const myRole = useRunnerStore((s) => s.myRole);
  const players = useGameStateStore((s) => s.players);
  const currentTurn = useGameStateStore((s) => s.currentTurn);
  const status = useGameStateStore((s) => s.status);
  const isDoubleMove = useGameStateStore((s) => s.isDoubleMove);
  const themeId = useGameStateStore((s) => s.theme);
  const pendingSecret = useRunnerStore((s) => s.pendingSecret);
  const pendingDouble = useRunnerStore((s) => s.pendingDouble);
  const setPendingSecret = useRunnerStore((s) => s.setPendingSecret);
  const setPendingDouble = useRunnerStore((s) => s.setPendingDouble);
  const onMap = useRunnerStore(selectActiveSurface) === 'map';
  const travelling = useJourneyStore(selectTravelling);
  const narrow = useNarrowViewport();
  const cornerWidth = useCornerWidth();
  const locked = usePointerLocked();
  const revealing = useRunnerStore((s) => s.revealing);

  const me = players.find((p) => p.role === 'culprit');
  const secretTickets = me?.secretTickets ?? 0;
  const doubleTickets = me?.doubleTickets ?? 0;
  const isMyTurn = currentTurn === 'culprit';
  const oneMoveLeft = useGameStateStore((s) => culpritMoveCount(s.moves) + 1 >= selectRules(s).rounds);

  const theme = getTheme(themeId);

  const secretDisabled = !isMyTurn || secretTickets <= 0;
  // Once you've already committed leg 1 of a double, the double button is locked in
  // (you can't toggle off mid-double). Visually we show it as still armed for leg 2.
  const doubleDisabled = !isMyTurn || isDoubleMove || oneMoveLeft || (doubleTickets <= 0 && !pendingDouble);

  const toggleSecret = () => {
    setPendingSecret(!pendingSecret);
    if (!pendingSecret) playSfx('secret-armed');
  };
  const toggleDouble = () => {
    setPendingDouble(!pendingDouble);
    if (!pendingDouble) playSfx('double-armed');
  };
  const shown = myRole === 'culprit' && status !== 'finished';
  useSpecialKeys(shown && locked && !travelling && !revealing, {
    Digit1: secretDisabled ? null : toggleSecret,
    Digit2: doubleDisabled ? null : toggleDouble,
  });
  if (!shown) return null;

  const sharesRow = onMap && !narrow;
  const bottom = narrow ? (onMap ? 68 : 104) : onMap ? SCREEN_MARGIN : 78;
  const corner = sharesRow ? `calc(${cornerWidth} + ${SCREEN_MARGIN * 2}px)` : '0px';
  const armed = pendingSecret || pendingDouble || isDoubleMove;

  return (
    <div
      className={(onMap || armed) && !travelling ? undefined : 'hud-quiet'}
      style={{
        ...row,
        bottom,
        gridTemplateColumns: `minmax(0, 1fr) auto minmax(${corner}, 1fr)`,
      }}
    >
      {pendingSecret && !travelling && <HiddenGift theme={theme.id} left={secretTickets} />}
      <div className="hud-specials" style={buttons}>
        <button
          type="button"
          className={pendingSecret ? 'hud-pill-gold' : 'hud-pill-dark'}
          style={toggleButton(pendingSecret, SECRET_COLOR, secretDisabled)}
          disabled={secretDisabled}
          onClick={toggleSecret}
          title={t.secretHint}
          aria-keyshortcuts={locked ? '1' : undefined}
        >
          {locked && <kbd className="special-key">1</kbd>}
          <Icon name={ticketIcon('secret', themeId)} size={20} />
          <span style={labelStyle}>{theme.transportation.secret}</span>
          <span style={countStyle}>×{secretTickets}</span>
          {pendingSecret && <span style={armedDot(SECRET_COLOR)} />}
        </button>
        <button
          type="button"
          className={pendingDouble || isDoubleMove ? 'hud-pill-gold' : 'hud-pill-dark'}
          style={toggleButton(pendingDouble || isDoubleMove, DOUBLE_COLOR, doubleDisabled)}
          disabled={doubleDisabled}
          onClick={toggleDouble}
          title={t.doubleHint}
          aria-keyshortcuts={locked ? '2' : undefined}
        >
          {locked && <kbd className="special-key">2</kbd>}
          <Icon name={ticketIcon('double', themeId)} size={20} />
          <span style={labelStyle}>{theme.transportation.double}</span>
          <span style={countStyle}>×{doubleTickets}</span>
          {(pendingDouble || isDoubleMove) && <span style={armedDot(DOUBLE_COLOR)} />}
        </button>
        <CardPicker myTurn={isMyTurn} />
        {isDoubleMove && <div style={midDoubleHint}>{t.secondMove}</div>}
      </div>
    </div>
  );
}

// Centred over the free map while there is room, then held clear of the corner buttons.
const row: React.CSSProperties = {
  position: 'fixed',
  left: `calc(var(--dock-w, 0px) + ${SCREEN_MARGIN}px)`,
  right: 0,
  display: 'grid',
  zIndex: 30,
  pointerEvents: 'none',
  transition: 'left .28s cubic-bezier(.5,0,.2,1), opacity .5s ease',
};

const buttons: React.CSSProperties = {
  gridColumn: 2,
  position: 'relative',
  display: 'flex',
  flexWrap: 'wrap',
  justifyContent: 'center',
  gap: 10,
  pointerEvents: 'auto',
};

function toggleButton(active: boolean, color: string, disabled: boolean): React.CSSProperties {
  return {
    ...pillDark,
    position: 'relative',
    background: active ? COLOR.gold : COLOR.pill,
    color: active ? COLOR.onGold : '#fff',
    cursor: disabled ? 'not-allowed' : 'pointer',
    opacity: disabled ? 0.7 : 1,
    boxShadow: active ? `0 3px 18px ${color}55` : pillDark.boxShadow,
  };
}

const labelStyle: React.CSSProperties = {};

const countStyle: React.CSSProperties = {
  font: `600 12px ${FONT.mono}`,
  opacity: 0.85,
};

function armedDot(color: string): React.CSSProperties {
  return {
    position: 'absolute',
    top: 0,
    right: 4,
    width: 9,
    height: 9,
    borderRadius: '50%',
    background: color,
    boxShadow: `0 0 8px ${color}`,
  };
}

const midDoubleHint: React.CSSProperties = {
  position: 'absolute',
  top: -26,
  left: '50%',
  transform: 'translateX(-50%)',
  whiteSpace: 'nowrap',
  fontSize: 11,
  letterSpacing: 1.4,
  color: DOUBLE_COLOR,
  textTransform: 'uppercase',
  fontWeight: 700,
  textShadow: '0 1px 3px rgba(0,0,0,0.9)',
};
