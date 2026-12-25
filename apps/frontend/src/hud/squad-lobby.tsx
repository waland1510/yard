import './squad-lobby.css';
import { isAIName, isNobodys } from '@yard/shared-utils';
import { useEffect, useRef, useState } from 'react';
import { personOf } from '../core/cast';
import { lengthLine } from '../core/game-length';
import { inviteUrl, sendInvite } from '../core/invite';
import { characterFor, getTheme } from '../core/theme-registry';
import { wording } from '../i18n/wording';
import { type GameStateStore, selectRules, useGameStateStore } from '../stores/game-state-store';
import { useRunnerStore } from '../stores/runner-store';
import { Icon } from './icons';
import { RenameEditor, RenamePencil, useRenaming } from './renaming';
import { PLAYER_COLOR } from './tokens';

const t = wording().table.lobby;

const ASK_AGAIN_MS = 5000;

const isGathering = ({ status, moves, players, connection, occupiedRoles }: GameStateStore) =>
  status === 'active' &&
  moves.length === 0 &&
  connection === 'connected' &&
  players.some(({ role, isAI }) => !isAI && !occupiedRoles.has(role));

/** Whether the waiting room covers the table. */
export function useWaitingRoom(): boolean {
  const myRole = useRunnerStore((s) => s.myRole);
  return useGameStateStore((s) => isGathering(s) && myRole !== null && s.occupiedRoles.has(myRole));
}

/** Holds the first move while friends arrive. Whoever is ready can start, and the AI takes the empty seats. */
export function SquadLobby({ onStart }: { onStart: () => boolean }) {
  const waiting = useWaitingRoom();
  const players = useGameStateStore((s) => s.players);
  const seated = useGameStateStore((s) => s.occupiedRoles);
  const channel = useGameStateStore((s) => s.channel);
  const { length } = useGameStateStore(selectRules);
  const theme = getTheme(useGameStateStore((s) => s.theme));
  const myRole = useRunnerStore((s) => s.myRole);
  const renaming = useRenaming();
  const room = useRef<HTMLDialogElement>(null);
  const [copied, setCopied] = useState(false);
  const [starting, setStarting] = useState(false);
  useEffect(() => {
    if (!starting) return;
    const timer = window.setTimeout(() => setStarting(false), ASK_AGAIN_MS);
    return () => window.clearTimeout(timer);
  }, [starting]);

  if (!waiting) return null;

  const empty = players.filter(({ role, isAI }) => !isAI && !seated.has(role)).length;
  const start = () => {
    room.current?.querySelector('form')?.requestSubmit();
    setStarting(onStart());
  };
  return (
    <div className="squad-lobby">
      <dialog ref={room} open aria-modal="true" aria-labelledby="squad-lobby-title">
        <h2 id="squad-lobby-title">{t.title}</h2>
        <p>{lengthLine(length)}</p>
        <p>{t.about}</p>
        <ul>
          {players.map((player) => {
            const { role, username, isAI } = player;
            const character = characterFor(theme, role);
            const here = seated.has(role);
            const name = here || !isNobodys(player) ? character.name : personOf(role, players, theme).name;
            const guest = (!isAIName(username) && username) || t.ready;
            const me = isAIName(username) || !username ? t.you : `${t.you} · ${username}`;
            const who = role === myRole ? me : here ? guest : isAI ? t.ai : t.empty;
            return (
              <li key={role} data-here={here} style={{ borderColor: here ? PLAYER_COLOR[role] : undefined }}>
                <img src={character.image} alt="" />
                <strong title={name} dir="auto">
                  {name}
                </strong>
                <span title={who} dir="auto">
                  {who}
                </span>
                <RenamePencil role={role} renaming={renaming} />
              </li>
            );
          })}
        </ul>
        <RenameEditor renaming={renaming} />
        <div className="squad-lobby-actions">
          <button type="button" onClick={async () => setCopied((await sendInvite(channel)) === 'copied')}>
            <Icon name={copied ? 'check' : 'link'} size={17} />
            {copied ? t.copied : t.invite}
          </button>
          <button type="button" data-primary disabled={starting} onClick={start}>
            {starting ? t.starting : t.start}
            <small>{t.aiPlays(empty)}</small>
          </button>
        </div>
        <p className="squad-lobby-link">{inviteUrl(channel).replace(/^https?:\/\//, '')}</p>
      </dialog>
    </div>
  );
}
