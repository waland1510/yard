import './renaming.css';
import { cleanName, type RoleType } from '@yard/shared-utils';
import { useRef, useState } from 'react';
import { characterPerson, personNamed } from '../core/cast';
import { problemLine, suggestName } from '../core/naming';
import { getTheme } from '../core/theme-registry';
import { wording } from '../i18n/wording';
import { useGameStateStore } from '../stores/game-state-store';
import { useRunnerStore } from '../stores/runner-store';
import { Icon } from './icons';
import { NameEditor } from './name-editor';
import { canRename, isOffline, renameSeat } from './rename-seat';
import { ignoreHeldEnter } from './typing-target';
import { useTypedNames } from './use-typed-names';

const t = wording().names;

interface Renaming {
  editing: RoleType | null;
  isAllowed: (role: RoleType) => boolean;
  toggle: (role: RoleType, pencil: HTMLButtonElement) => void;
  close: () => void;
}

export function useRenaming(): Renaming {
  const players = useGameStateStore((s) => s.players);
  const seated = useGameStateStore((s) => s.occupiedRoles);
  const active = useGameStateStore((s) => s.status === 'active');
  const myRole = useRunnerStore((s) => s.myRole);
  const [editing, setEditing] = useState<RoleType | null>(null);
  const opener = useRef<HTMLButtonElement>(null);

  const isAllowed = (role: RoleType) =>
    active && players.some((player) => player.role === role && canRename(player, myRole, seated));
  if (editing && !isAllowed(editing)) setEditing(null);

  const close = () => {
    setEditing(null);
    opener.current?.focus();
  };
  const toggle = (role: RoleType, pencil: HTMLButtonElement) => {
    opener.current = pencil;
    if (role === editing) close();
    else setEditing(role);
  };
  return { editing, isAllowed, toggle, close };
}

export function RenamePencil({ role, renaming }: { role: RoleType; renaming: Renaming }) {
  const theme = getTheme(useGameStateStore((s) => s.theme));
  const typed = useTypedNames();
  const mine = useRunnerStore((s) => s.myRole === role);
  if (!renaming.isAllowed(role)) return null;

  const label = mine ? t.renameYourself : t.rename(personNamed(role, typed, theme));
  return (
    <button
      type="button"
      className="rename-pencil"
      aria-label={label}
      aria-expanded={renaming.editing === role}
      title={label}
      onClick={(event) => renaming.toggle(role, event.currentTarget)}
      onKeyDown={ignoreHeldEnter}
    >
      <Icon name="pencil" size={16} />
    </button>
  );
}

export function RenameEditor({ renaming: { editing, close } }: { renaming: Renaming }) {
  const theme = getTheme(useGameStateStore((s) => s.theme));
  const typed = useTypedNames();
  const mine = useRunnerStore((s) => s.myRole === editing);
  const myName = useRunnerStore((s) => cleanName(s.myName));
  const offline = useGameStateStore(isOffline);
  if (!editing) return null;

  const person = personNamed(editing, typed, theme);
  return (
    <NameEditor
      key={editing}
      label={mine ? t.yourField : t.field(person)}
      // Somebody else may have the same name, and then the table calls neither by it.
      name={(mine && myName) || person.name}
      hint={mine ? undefined : t.leaveEmpty(characterPerson(theme, editing))}
      blocked={offline && !mine ? problemLine('offline', theme) : undefined}
      suggest={(current) => suggestName(editing, typed, theme, current)}
      onSave={(name) => {
        const problem = renameSeat(editing, name);
        return problem && problemLine(problem, theme);
      }}
      onClose={close}
    />
  );
}
