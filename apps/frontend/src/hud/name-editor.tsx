import './name-editor.css';
import { NAME_MAX_LENGTH } from '@yard/shared-utils';
import { type FormEvent, useEffect, useId, useRef, useState } from 'react';
import { wording } from '../i18n/wording';
import { Icon } from './icons';
import { ignoreHeldEnter } from './typing-target';

const t = wording().names;

interface NameEditorProps {
  /** What the field is for, read aloud. */
  label: string;
  name: string;
  /** Under the field, until something is wrong with the name. */
  hint?: string;
  /** Why no name can be saved for the moment. */
  blocked?: string;
  /** What the die lands on, given what the field says now. */
  suggest: (current: string) => string;
  /** Returns the line to show when the name won't do. */
  onSave: (name: string) => string | null;
  /** Saves the name while it is being typed. When it won't do, or on second thoughts, the old one is saved again. */
  live?: boolean;
  onClose: () => void;
}

export function NameEditor({ label, name, hint, blocked, suggest, onSave, live, onClose }: NameEditorProps) {
  const [before] = useState(name);
  const [typed, setTyped] = useState(name);
  const [problem, setProblem] = useState<string | null>(null);
  const [refusals, setRefusals] = useState(0);
  /** The same while the player is still typing, and may be halfway through a longer name. */
  const [objection, setObjection] = useState<string | null>(null);
  const [rolled, setRolled] = useState('');
  const field = useRef<HTMLInputElement>(null);
  const noteId = useId();

  useEffect(() => {
    field.current?.focus();
    field.current?.select();
    field.current?.form?.scrollIntoView?.({ block: 'nearest' });
  }, []);

  const write = (next: string) => {
    setTyped(next);
    setProblem(null);
    if (!live) return;
    const refusal = onSave(next);
    setObjection(refusal);
    if (refusal) onSave(before);
  };
  const roll = () => {
    const next = suggest(typed);
    setRolled(next);
    write(next);
  };
  const cancel = () => {
    if (live) onSave(before);
    onClose();
  };
  const save = (event: FormEvent) => {
    event.preventDefault();
    if (blocked) return;
    const refusal = onSave(typed);
    setProblem(refusal);
    if (!refusal) return onClose();
    setRefusals((count) => count + 1);
    field.current?.focus();
  };

  const wrong = problem ?? blocked ?? objection;
  return (
    <form
      className="name-editor"
      onSubmit={save}
      onKeyDown={(event) => {
        ignoreHeldEnter(event);
        if (event.key !== 'Escape' || event.nativeEvent.isComposing) return;
        event.preventDefault();
        event.stopPropagation();
        cancel();
      }}
    >
      <input
        ref={field}
        type="text"
        value={typed}
        maxLength={NAME_MAX_LENGTH}
        autoComplete="off"
        autoCapitalize="words"
        enterKeyHint="done"
        spellCheck={false}
        aria-label={label}
        aria-invalid={problem !== null}
        aria-describedby={noteId}
        onChange={(event) => write(event.target.value)}
      />
      <button
        type="button"
        aria-label={t.suggest}
        title={t.suggest}
        // Leaves the focus in the field, where the player may want to add something.
        onMouseDown={(event) => event.preventDefault()}
        onClick={roll}
      >
        <Icon name="die" />
      </button>
      <button type="submit" aria-label={t.save} title={t.save}>
        <Icon name="check" />
      </button>
      <button type="button" aria-label={t.cancel} title={t.cancel} onClick={cancel}>
        <Icon name="close" size={16} />
      </button>
      {/* A new element for each refusal, or some screen readers would miss it. */}
      <p key={blocked ?? refusals} id={noteId} role={problem || blocked ? 'alert' : undefined} data-wrong={!!wrong}>
        {wrong ?? hint}
      </p>
      <span className="visually-hidden" aria-live="polite">
        {rolled}
      </span>
    </form>
  );
}
