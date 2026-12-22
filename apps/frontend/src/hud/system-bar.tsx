// Small bottom-right system controls: rules, mute toggle, debug toggle.

import { useGameStateStore } from '../stores/game-state-store';
import { useRunnerStore } from '../stores/runner-store';
import { Icon } from './icons';
import { RulesButton } from './rules-panel';
import { COLOR, iconSquare, SCREEN_MARGIN, TAP } from './tokens';

const BUTTON_COUNT = 3;
const GAP = 6;
/** Horizontal space the bar occupies (a CSS length), so neighbouring bottom-right controls can clear it. */
export const SYSTEM_BAR_WIDTH = `(${TAP} * ${BUTTON_COUNT} + ${GAP * (BUTTON_COUNT - 1)}px)`;

export function SystemBar() {
  const muted = useRunnerStore((s) => s.muted);
  const setMuted = useRunnerStore((s) => s.setMuted);
  const debugEnabled = useRunnerStore((s) => s.debugEnabled);
  const setDebugEnabled = useRunnerStore((s) => s.setDebugEnabled);
  const themeId = useGameStateStore((s) => s.theme);

  return (
    <div style={container}>
      <RulesButton
        themeId={themeId}
        renderTrigger={(open) => (
          <button type="button" style={iconButton} onClick={open} title="How to play" aria-label="Game rules">
            <Icon name="book" />
          </button>
        )}
      />
      <button
        type="button"
        style={iconButton}
        onClick={() => setMuted(!muted)}
        title={muted ? 'Unmute sound effects' : 'Mute sound effects'}
        aria-label="Mute sound effects"
        aria-pressed={muted}
      >
        <Icon name={muted ? 'speakerOff' : 'speaker'} />
      </button>
      <button
        type="button"
        style={{
          ...iconButton,
          boxShadow: debugEnabled ? `0 0 0 1.5px ${COLOR.blueTint} inset` : iconSquare.boxShadow,
        }}
        onClick={() => setDebugEnabled(!debugEnabled)}
        title="Toggle debug overlay (Ctrl+D)"
        aria-label="Debug overlay"
        aria-pressed={debugEnabled}
      >
        <Icon name="inspect" />
      </button>
    </div>
  );
}

const container: React.CSSProperties = {
  position: 'fixed',
  bottom: SCREEN_MARGIN,
  right: SCREEN_MARGIN,
  display: 'flex',
  gap: GAP,
  zIndex: 30,
};

const iconButton: React.CSSProperties = {
  ...iconSquare,
  background: COLOR.pill,
  border: 0,
  color: COLOR.fg,
};
