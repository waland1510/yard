import './squad-lobby.css';
import { useEffect, useState } from 'react';
import { describeLength, LENGTH_NAMES } from '../core/game-length';
import { inviteUrl, sendInvite } from '../core/invite';
import { characterFor, getTheme } from '../core/theme-registry';
import { type GameStateStore, selectRules, useGameStateStore } from '../stores/game-state-store';
import { useRunnerStore } from '../stores/runner-store';
import { Icon } from './icons';
import { PLAYER_COLOR } from './tokens';

const ASK_AGAIN_MS = 5000;

const isGathering = ({ status, moves, players, connection, occupiedRoles }: GameStateStore) =>
  status === 'active' &&
  moves.length === 0 &&
  connection === 'connected' &&
  players.some(({ role, isAI }) => !isAI && !occupiedRoles.has(role));

/** Holds the first move while friends arrive. Whoever is ready can start, and the AI takes the empty seats. */
export function SquadLobby({ onStart }: { onStart: () => boolean }) {
  const gathering = useGameStateStore(isGathering);
  const players = useGameStateStore((s) => s.players);
  const seated = useGameStateStore((s) => s.occupiedRoles);
  const channel = useGameStateStore((s) => s.channel);
  const { length } = useGameStateStore(selectRules);
  const theme = getTheme(useGameStateStore((s) => s.theme));
  const myRole = useRunnerStore((s) => s.myRole);
  const [copied, setCopied] = useState(false);
  const [starting, setStarting] = useState(false);
  useEffect(() => {
    if (!starting) return;
    const timer = window.setTimeout(() => setStarting(false), ASK_AGAIN_MS);
    return () => window.clearTimeout(timer);
  }, [starting]);

  if (!gathering || !myRole || !seated.has(myRole)) return null;

  const empty = players.filter(({ role, isAI }) => !isAI && !seated.has(role)).length;
  return (
    <div className="squad-lobby">
      <section aria-labelledby="squad-lobby-title">
        <h2 id="squad-lobby-title">Who’s coming?</h2>
        <p>
          {LENGTH_NAMES[length]}: {describeLength(length)}.
        </p>
        <p>Send your friends the link. The AI plays any seat nobody takes, and hands it over if they turn up later.</p>
        <ul>
          {players.map(({ role, username, isAI }) => {
            const character = characterFor(theme, role);
            const here = seated.has(role);
            const who = role === myRole ? 'You' : here ? username || 'Ready' : isAI ? 'AI' : 'Empty seat';
            return (
              <li key={role} data-here={here} style={{ borderColor: here ? PLAYER_COLOR[role] : undefined }}>
                <img src={character.image} alt="" />
                <strong>{character.name}</strong>
                <span>{who}</span>
              </li>
            );
          })}
        </ul>
        <div className="squad-lobby-actions">
          <button type="button" onClick={async () => setCopied((await sendInvite(channel)) === 'copied')}>
            <Icon name={copied ? 'check' : 'link'} size={17} />
            {copied ? 'Link copied' : 'Invite friends'}
          </button>
          <button type="button" data-primary disabled={starting} onClick={() => setStarting(onStart())}>
            {starting ? 'Starting…' : 'Start now'}
            <small>{empty === 1 ? 'AI plays the empty seat' : `AI plays the ${empty} empty seats`}</small>
          </button>
        </div>
        <p className="squad-lobby-link">{inviteUrl(channel).replace(/^https?:\/\//, '')}</p>
      </section>
    </div>
  );
}
