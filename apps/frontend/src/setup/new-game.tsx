import './new-game.css';
import {
  cleanName,
  DIFFICULTIES,
  type Difficulty,
  type GameLength,
  NAME_MAX_LENGTH,
  type RoleType,
} from '@yard/shared-utils';
import { type CSSProperties, type ReactNode, useId, useRef } from 'react';
import { characterPerson, personNamed } from '../core/cast';
import { describeLength, LENGTH_NAMES } from '../core/game-length';
import { nicknamesBeside } from '../core/squad-names';
import { characterFor, THEME_NAMES, THEMES, type ThemeName } from '../core/theme-registry';
import { NameDie } from '../hud/name-die';
import { PLAYER_COLOR } from '../hud/tokens';
import { wording } from '../i18n/wording';
import { useRunnerStore } from '../stores/runner-store';
import { SquadRoster } from './squad-roster';

const {
  setup: t,
  table: { lobby },
} = wording();

const LENGTHS: readonly GameLength[] = ['quick', 'full'];
const ROLES: readonly RoleType[] = ['culprit', 'detective1', 'detective2', 'detective3', 'detective4', 'detective5'];

export interface GameChoices {
  theme: ThemeName;
  role: RoleType;
  /** As typed. A game started without one goes ahead under the newcomer's name. */
  name: string;
  withAI: boolean;
  length: GameLength;
  difficulty: Difficulty;
}

interface NewGameProps {
  choices: GameChoices;
  onChange: (change: Partial<GameChoices>) => void;
  onStart: () => void;
  onBack: () => void;
}

/** Everything there is to choose, on one page and already chosen: a player in a hurry only presses Start. */
export function NewGame({ choices, onChange, onStart, onBack }: NewGameProps) {
  const { theme: themeId, role, name, withAI, length, difficulty } = choices;
  const theme = THEMES[themeId];
  const squadNames = useRunnerStore((s) => s.squadNames[themeId]);
  const me = cleanName(name) || t.newPlayer;
  const nicknames = nicknamesBeside([me], squadNames);
  const startRef = useRef<HTMLButtonElement>(null);
  const nameId = useId();
  return (
    <>
      <h2 className="setup-stepTitle">{t.title.newGame}</h2>
      <div className="newGame">
        <Choice title={t.world.title}>
          <div className="newGame-worlds">
            {THEME_NAMES.map((id) => {
              const world = THEMES[id];
              return (
                <button
                  type="button"
                  key={id}
                  className="newGame-pick"
                  aria-pressed={themeId === id}
                  style={{ '--choice-accent': world.palette.accent } as CSSProperties}
                  onClick={() => onChange({ theme: id })}
                >
                  <img src={world.characters.culprit.image} alt="" />
                  <strong>{world.name}</strong>
                </button>
              );
            })}
          </div>
        </Choice>

        <Choice title={t.role.title} about={t.role.about(characterPerson(theme, 'culprit'))}>
          <div className="newGame-roles">
            {ROLES.map((seat) => {
              const part = characterPerson(theme, seat);
              const mine = role === seat;
              return (
                <button
                  type="button"
                  key={seat}
                  className="newGame-pick"
                  aria-pressed={mine}
                  style={{ '--choice-accent': PLAYER_COLOR[seat] } as CSSProperties}
                  onClick={() => onChange({ role: seat })}
                >
                  <img src={characterFor(theme, seat).image} alt="" />
                  <strong>{(mine ? part : personNamed(seat, nicknames, theme)).name}</strong>
                  <span>{mine ? lobby.you : t.role.seat(part)}</span>
                </button>
              );
            })}
          </div>
        </Choice>

        <div className="newGame-details">
          <Choice title={t.squad.about} about={withAI ? t.squad.now.about : t.squad.friends.about}>
            <div className="newGame-either">
              <Either on={withAI} onPick={() => onChange({ withAI: true })}>
                {t.squad.now.name}
              </Either>
              <Either on={!withAI} onPick={() => onChange({ withAI: false })}>
                {t.squad.friends.name}
              </Either>
            </div>
          </Choice>
          <Choice title={t.squad.length} about={describeLength(length)}>
            <div className="newGame-either">
              {LENGTHS.map((option) => (
                <Either key={option} on={length === option} onPick={() => onChange({ length: option })}>
                  {LENGTH_NAMES[option]}
                </Either>
              ))}
            </div>
          </Choice>
          <Choice
            title={t.difficulty.title}
            about={
              role === 'culprit'
                ? t.difficulty.detectives[difficulty]
                : t.difficulty.fugitive(difficulty, characterPerson(theme, 'culprit'))
            }
          >
            <div className="newGame-either">
              {DIFFICULTIES.map((option) => (
                <Either key={option} on={difficulty === option} onPick={() => onChange({ difficulty: option })}>
                  {t.difficulty.names[option]}
                </Either>
              ))}
            </div>
          </Choice>
          <div className="newGame-choice">
            <label className="newGame-title" htmlFor={nameId}>
              {t.name.title}
            </label>
            <div className="setup-nameField name-die-field">
              <input
                id={nameId}
                autoComplete="nickname"
                enterKeyHint="done"
                type="text"
                value={name}
                onChange={(event) => onChange({ name: event.target.value })}
                onKeyDown={(event) => {
                  if (event.key !== 'Enter') return;
                  // Otherwise the same key press goes on to start the game.
                  event.preventDefault();
                  startRef.current?.focus();
                }}
                placeholder={t.newPlayer}
                maxLength={NAME_MAX_LENGTH}
                className="setup-nameInput"
              />
              <NameDie
                seat={role}
                theme={theme}
                typed={squadNames}
                name={name}
                onRoll={(rolled) => onChange({ name: rolled })}
              />
            </div>
          </div>
        </div>

        <details
          className="newGame-squad"
          onToggle={({ currentTarget }) => {
            if (currentTarget.open) currentTarget.scrollIntoView({ block: 'nearest' });
          }}
        >
          <summary>{t.squad.rename}</summary>
          <SquadRoster theme={theme} role={role} name={name} />
        </details>
      </div>
      <div className="setup-navigation newGame-start">
        <button type="button" className="setup-ghostBtn" onClick={onBack}>
          {t.back}
        </button>
        <button ref={startRef} type="button" className="setup-primaryBtn" data-setup-focus onClick={onStart}>
          {t.squad.start}
        </button>
      </div>
    </>
  );
}

function Choice({ title, about, children }: { title: string; about?: string; children: ReactNode }) {
  const titleId = useId();
  return (
    <section className="newGame-choice" aria-labelledby={titleId}>
      <h3 className="newGame-title" id={titleId}>
        {title}
      </h3>
      {children}
      {about && <p className="newGame-about">{about}</p>}
    </section>
  );
}

function Either({ on, onPick, children }: { on: boolean; onPick: () => void; children: ReactNode }) {
  return (
    <button type="button" className="newGame-option" aria-pressed={on} onClick={onPick}>
      {children}
    </button>
  );
}
