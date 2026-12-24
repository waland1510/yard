import './system-bar.css';
import { useCallback, useEffect, useRef, useState } from 'react';
import { wording } from '../i18n/wording';
import { selectRules, useGameStateStore } from '../stores/game-state-store';
import { selectActiveSurface, useRunnerStore } from '../stores/runner-store';
import { Icon } from './icons';
import { InviteButton, useInviteOpen } from './invite-button';
import { RulesModal } from './rules-panel';
import { SettingsPanel } from './settings-panel';
import { TAP } from './tokens';

const t = wording().table.system;

const GAP = 6;

/** Horizontal space the corner buttons occupy, as a CSS length, so neighbours can keep clear of them. */
export function useCornerWidth(): string {
  const count = useInviteOpen() ? 3 : 2;
  return `(${TAP} * ${count} + ${GAP * (count - 1)}px)`;
}

const isElsewhere = ({ target }: KeyboardEvent) =>
  (target instanceof HTMLElement && target.closest('input, textarea, select, [contenteditable="true"]') !== null) ||
  document.querySelector('[aria-modal="true"]') !== null;

export function SystemBar() {
  const muted = useRunnerStore((s) => s.muted);
  const setMuted = useRunnerStore((s) => s.setMuted);
  const surface = useRunnerStore(selectActiveSurface);
  const themeId = useGameStateStore((s) => s.theme);
  const { length } = useGameStateStore(selectRules);
  const [panel, setPanel] = useState<'settings' | 'rules' | null>(null);
  const settingsRef = useRef<HTMLButtonElement>(null);

  const openSettings = useCallback(() => {
    document.exitPointerLock?.();
    setPanel('settings');
  }, []);
  const close = useCallback(() => {
    setPanel(null);
    settingsRef.current?.focus();
  }, []);
  const openRules = useCallback(() => setPanel('rules'), []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.altKey || event.ctrlKey || event.metaKey || event.repeat || event.defaultPrevented) return;
      if (isElsewhere(event)) return;
      const key = event.key.toLowerCase();
      if (key === 's') setMuted(!useRunnerStore.getState().muted);
      else if (key === 'o') openSettings();
      else return;
      event.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [openSettings, setMuted]);

  return (
    <>
      <div className="hud-corner hud-quiet" data-surface={surface}>
        <InviteButton />
        <button
          type="button"
          onClick={() => setMuted(!muted)}
          title={muted ? t.soundOn : t.soundOff}
          aria-label={t.mute}
          aria-keyshortcuts="S"
          aria-pressed={muted}
        >
          <Icon name={muted ? 'speakerOff' : 'speaker'} />
        </button>
        <button
          ref={settingsRef}
          type="button"
          onClick={openSettings}
          title={t.settingsHint}
          aria-label={t.settings}
          aria-keyshortcuts="O"
          aria-haspopup="dialog"
        >
          <Icon name="sliders" />
        </button>
      </div>
      {panel === 'settings' && <SettingsPanel onClose={close} onRules={openRules} />}
      {panel === 'rules' && <RulesModal themeId={themeId} length={length} onClose={close} />}
    </>
  );
}
