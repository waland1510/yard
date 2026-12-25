import './squad-roster.css';
import { cleanName, type RoleType } from '@yard/shared-utils';
import { type CSSProperties, useId, useRef, useState } from 'react';
import { characterPerson, DETECTIVES, personNamed, type TypedNames } from '../core/cast';
import { nameProblem, problemLine, suggestName, suggestSquad, typedNickname } from '../core/naming';
import { TEMPERAMENT, voiceOf } from '../core/radio-lines';
import { type Nicknames, nicknamesBeside } from '../core/squad-names';
import { characterFor, type Theme } from '../core/theme-registry';
import { Icon } from '../hud/icons';
import { NameEditor } from '../hud/name-editor';
import { PLAYER_COLOR } from '../hud/tokens';
import { ignoreHeldEnter } from '../hud/typing-target';
import type { Person } from '../i18n/facts';
import { wording } from '../i18n/wording';
import { useRunnerStore } from '../stores/runner-store';

const { names, setup } = wording();
const t = setup.squad;

interface SquadRosterProps {
  theme: Theme;
  /** The player's own seat and name. */
  role: RoleType;
  name: string;
}

/** The detectives the player isn't, who may be given nicknames before the game begins. */
export function SquadRoster({ theme, role, name }: SquadRosterProps) {
  const nicknames = useRunnerStore((s) => s.squadNames[theme.id]);
  const nameSquad = useRunnerStore((s) => s.nameSquad);
  /** Who is getting a new name, and all the nicknames as they were when the editor opened. */
  const [editing, setEditing] = useState<{ person: Person; before: Nicknames } | null>(null);
  const editedFace = useRef<HTMLButtonElement>(null);
  const titleId = useId();
  /** Whether the names on show came from a button, which read-aloud tools have to be told. */
  const [dealt, setDealt] = useState(false);

  const squad = DETECTIVES.filter((seat) => seat !== role);
  const me = cleanName(name);
  const typed: TypedNames = { ...nicknamesBeside([me], nicknames), [role]: me };
  /** Keeps the die from giving away the nickname that the player's own seat has when the AI plays it. */
  const spokenFor: TypedNames = { culprit: nicknames?.[role], ...typed };

  const rename = ({ role: seat, name: old }: Person, before: Nicknames, written: string) => {
    const undone = written === old;
    const nickname = undone ? (before[seat] ?? '') : typedNickname(written, seat, theme);
    const problem = undone ? null : nameProblem(nickname, seat, typed, theme);
    if (problem) return problemLine(problem, theme);
    // Half a name may take a nickname away from another seat. The whole one has to give it back.
    nameSquad(theme.id, { ...nicknamesBeside([nickname], before), [seat]: nickname });
    return null;
  };
  const deal = (dealtNames: TypedNames) => {
    nameSquad(theme.id, dealtNames);
    setDealt(true);
  };
  const close = () => {
    editedFace.current?.focus();
    setEditing(null);
  };

  return (
    <section className="roster" aria-labelledby={titleId}>
      <h3 id={titleId}>{role === 'culprit' ? t.roster.hunters : t.roster.allies}</h3>
      <ul>
        {squad.map((seat, turn) => {
          const person = personNamed(seat, typed, theme);
          const open = editing?.person.role === seat;
          return (
            <li key={seat} style={{ '--face': PLAYER_COLOR[seat], '--turn': turn } as CSSProperties}>
              <button
                type="button"
                ref={open ? editedFace : undefined}
                aria-label={names.rename(person)}
                aria-describedby={`${titleId}-${seat}`}
                aria-expanded={open}
                onClick={() => setEditing(open ? null : { person, before: nicknames ?? {} })}
                onKeyDown={ignoreHeldEnter}
              >
                <img src={characterFor(theme, seat).image} alt="" />
                <strong key={open ? seat : person.name} dir="auto">
                  {person.name}
                </strong>
                <span id={`${titleId}-${seat}`}>{TEMPERAMENT[voiceOf(seat, theme.id)]}</span>
              </button>
            </li>
          );
        })}
      </ul>
      {editing ? (
        <NameEditor
          key={editing.person.role}
          label={names.field(editing.person)}
          name={editing.person.name}
          hint={names.leaveEmpty(characterPerson(theme, editing.person.role))}
          suggest={(current) => suggestName(editing.person.role, spokenFor, theme, current)}
          onSave={(written) => rename(editing.person, editing.before, written)}
          live
          onClose={close}
        />
      ) : (
        <div className="roster-names">
          <p>{t.rosterHint}</p>
          <button type="button" onClick={() => deal(suggestSquad(squad, spokenFor, theme))}>
            <Icon name="die" />
            {t.shuffle}
          </button>
          <button
            type="button"
            // Going disabled under the player's finger would drop the focus.
            aria-disabled={!squad.some((seat) => nicknames?.[seat])}
            onClick={() => deal(Object.fromEntries(squad.map((seat) => [seat, ''])))}
          >
            {t.usual}
          </button>
        </div>
      )}
      <span className="visually-hidden" aria-live="polite">
        {dealt && !editing && squad.map((seat) => personNamed(seat, typed, theme).name).join(', ')}
      </span>
    </section>
  );
}
