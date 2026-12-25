import './name-die.css';
import type { RoleType } from '@yard/shared-utils';
import { useState } from 'react';
import type { TypedNames } from '../core/cast';
import { suggestName } from '../core/naming';
import type { Theme } from '../core/theme-registry';
import { wording } from '../i18n/wording';
import { Icon } from './icons';

const { suggest } = wording().names;

interface NameDieProps {
  /** Null until the player has one. */
  seat: RoleType | null;
  theme: Theme;
  /** What the others are called, as far as anybody knows yet. */
  typed?: TypedNames;
  name: string;
  onRoll: (name: string) => void;
}

/** Sits in the end of a player's own name field. Both go in a `name-die-field`. */
export function NameDie({ seat, theme, typed = {}, name, onRoll }: NameDieProps) {
  const [rolled, setRolled] = useState('');
  const roll = () => {
    const next = suggestName(seat, typed, theme, name);
    setRolled(next);
    onRoll(next);
  };
  return (
    <>
      <button
        type="button"
        className="name-die"
        aria-label={suggest}
        title={suggest}
        // Leaves the focus in the field, where the player may want to add something.
        onMouseDown={(event) => event.preventDefault()}
        onClick={roll}
      >
        <Icon name="die" size={22} />
      </button>
      <span className="visually-hidden" aria-live="polite">
        {rolled}
      </span>
    </>
  );
}
