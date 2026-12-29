import type { KeyboardEvent as ReactKeyboardEvent } from 'react';

/** Letters typed into a field are never shortcuts, and neither are those meant for it but pressed on its buttons. */
export const isTypingTarget = (target: EventTarget | null): boolean =>
  target instanceof HTMLElement && target.closest('input, textarea, select, form, [contenteditable="true"]') !== null;

export function letterOf({ key, code }: Pick<KeyboardEvent, 'key' | 'code'>): string {
  if (/^[a-z]$/i.test(key)) return key.toLowerCase();
  const isOtherAlphabet = key.length === 1 && key > '\u024f';
  return isOtherAlphabet && /^Key[A-Z]$/.test(code) ? code.slice(3).toLowerCase() : '';
}

/** The Enter that saved a name may still be held down when the focus returns to whatever opened the field. */
export function ignoreHeldEnter(event: ReactKeyboardEvent): void {
  if (event.key === 'Enter' && event.repeat) event.preventDefault();
}

const MID_WORD_MS = 1000;
const LAST_KEYS = new Set(['Enter', 'Escape', 'Tab']);

/**
 * A field can go away in the middle of a word, when the game starts or a friend sits down. The rest of
 * the word must not play the player's turn.
 */
export function guardHalfTypedWords(): () => void {
  let typedAt = Number.NEGATIVE_INFINITY;
  const onKey = (event: KeyboardEvent) => {
    const inField = isTypingTarget(event.target);
    const isCommand = event.altKey || event.ctrlKey || event.metaKey;
    if (!inField && (isCommand || event.timeStamp - typedAt > MID_WORD_MS)) return;
    if (event.type === 'keydown' && (inField || !event.repeat)) {
      typedAt = LAST_KEYS.has(event.key) ? Number.NEGATIVE_INFINITY : event.timeStamp;
    }
    if (inField) return;
    event.preventDefault();
    event.stopImmediatePropagation();
  };
  const onPointer = () => {
    typedAt = Number.NEGATIVE_INFINITY;
  };
  window.addEventListener('keydown', onKey, true);
  window.addEventListener('keyup', onKey, true);
  window.addEventListener('pointerdown', onPointer, true);
  return () => {
    window.removeEventListener('keydown', onKey, true);
    window.removeEventListener('keyup', onKey, true);
    window.removeEventListener('pointerdown', onPointer, true);
  };
}
