import './card-picker.css';
import { cleanTaunt, TAUNT_MAX_LENGTH, tauntsFor } from '@yard/shared-utils';
import { type FormEvent, type KeyboardEvent, useEffect, useRef, useState } from 'react';
import { useCallingCardStore } from '../stores/calling-card-store';
import { useGameStateStore } from '../stores/game-state-store';
import { Icon } from './icons';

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
        title={armed ? `Leaving: “${armed}” Click to take it back.` : 'Leave a taunt here for the detectives to find'}
        onClick={() => (armed ? arm(null) : setOpen(!open))}
      >
        <Icon name="card" size={20} />
        <span>{armed ? 'Card ready' : 'Card'}</span>
        <span className="card-picker-count">×{left}</span>
      </button>
      {showing && (
        <div ref={panelRef} className="card-picker" role="dialog" aria-label="Leave a card" onKeyDown={onKeyDown}>
          <p>
            <strong>Leave a card at this stop</strong>
            Whoever finds it also learns which round you were here.
          </p>
          <ul>
            {tauntsFor(themeId).map((line) => (
              <li key={line}>
                <button type="button" onClick={() => choose(line)}>
                  {line}
                </button>
              </li>
            ))}
          </ul>
          <form onSubmit={onSubmit}>
            <input
              value={draft}
              maxLength={TAUNT_MAX_LENGTH}
              placeholder="Write your own"
              aria-label="Write your own card"
              onChange={(event) => setDraft(event.target.value)}
            />
            <button type="submit" disabled={!cleanTaunt(draft)}>
              Use
            </button>
          </form>
        </div>
      )}
    </>
  );
}
