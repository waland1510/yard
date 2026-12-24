import './card-picker.css';
import { cleanTaunt, TAUNT_MAX_LENGTH } from '@yard/shared-utils';
import { type FormEvent, type KeyboardEvent, useEffect, useRef, useState } from 'react';
import { presetTaunts, readTaunt } from '../core/taunts';
import { wording } from '../i18n/wording';
import { useCallingCardStore } from '../stores/calling-card-store';
import { useGameStateStore } from '../stores/game-state-store';
import { Icon } from './icons';

const t = wording().table.cards;

/** Mr. X chooses a line to leave at this stop when he moves away. */
export function CardPicker({ myTurn }: { myTurn: boolean }) {
  const left = useCallingCardStore((s) => s.left);
  const armed = useCallingCardStore((s) => s.armed);
  const arm = useCallingCardStore((s) => s.arm);
  const themeId = useGameStateStore((s) => s.theme);
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState('');
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const showing = open && myTurn;

  useEffect(() => {
    if (!showing) return;
    const onPointerDown = ({ target }: PointerEvent) => {
      if (!(target instanceof Node)) return;
      if (panelRef.current?.contains(target) || buttonRef.current?.contains(target)) return;
      setOpen(false);
    };
    window.addEventListener('pointerdown', onPointerDown, true);
    return () => window.removeEventListener('pointerdown', onPointerDown, true);
  }, [showing]);

  if (left === null) return null;

  const choose = (line: string) => {
    arm(line);
    setOpen(false);
    buttonRef.current?.focus();
  };
  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    const line = cleanTaunt(draft);
    if (line) choose(line);
  };
  // The game listens for single letters, which must not fire while he is typing.
  const onKeyDown = (event: KeyboardEvent) => {
    event.stopPropagation();
    if (event.key !== 'Escape') return;
    setOpen(false);
    buttonRef.current?.focus();
  };

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        className={`card-picker-toggle ${armed ? 'hud-pill-gold' : 'hud-pill-dark'}`}
        data-armed={armed !== null}
        disabled={!myTurn || (left === 0 && !armed)}
        aria-expanded={armed ? undefined : showing}
        title={armed ? t.leaving(readTaunt(armed)) : t.hint}
        onClick={() => (armed ? arm(null) : setOpen(!open))}
      >
        <Icon name="card" size={20} />
        <span>{armed ? t.ready : t.button}</span>
        <span className="card-picker-count">×{left}</span>
      </button>
      {showing && (
        <div ref={panelRef} className="card-picker" role="dialog" aria-label={t.label} onKeyDown={onKeyDown}>
          <p>
            <strong>{t.title}</strong>
            {t.about}
          </p>
          <ul>
            {presetTaunts(themeId).map(({ line, text }) => (
              <li key={line}>
                <button type="button" onClick={() => choose(line)}>
                  {text}
                </button>
              </li>
            ))}
          </ul>
          <form onSubmit={onSubmit}>
            <input
              value={draft}
              maxLength={TAUNT_MAX_LENGTH}
              placeholder={t.own}
              aria-label={t.ownLabel}
              onChange={(event) => setDraft(event.target.value)}
            />
            <button type="submit" disabled={!cleanTaunt(draft)}>
              {t.use}
            </button>
          </form>
        </div>
      )}
    </>
  );
}
