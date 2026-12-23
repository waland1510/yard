import './setup-flow.css';
import './title.css';
import './challenge-page.css';
import { RULES, rulesFor } from '@yard/shared-utils';
import { type FormEvent, useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { gotAway, readChallenge, readStarts } from '../core/challenge';
import { describeLength, LENGTH_NAMES } from '../core/game-length';
import { characterFor, getTheme } from '../core/theme-registry';
import { openGame } from '../net/open-game';
import { isServerAwake, recordVisit } from '../net/rest-client';
import { noteGame } from '../stores/challenge-store';
import { useRunnerStore } from '../stores/runner-store';
import { useWaitingRoom, WaitingRoom } from '../tour/waiting-room';
import { TitleBackdrop } from './title-backdrop';

const UNNAMED = 'Rookie';
const quiet = () => undefined;

export function ChallengePage() {
  const navigate = useNavigate();
  const [query] = useSearchParams();
  const challenge = readChallenge(query);
  const lastUsername = useRunnerStore((s) => s.lastUsername);
  const [name, setName] = useState(lastUsername);
  const [status, setStatus] = useState<'ready' | 'opening' | 'failed'>('ready');
  const opening = useRef<AbortController | null>(null);
  const room = useWaitingRoom(status === 'opening');
  useEffect(() => {
    // Wakes the server while the visitor is still reading.
    void isServerAwake();
    return () => opening.current?.abort();
  }, []);

  const accept = async (event: FormEvent) => {
    event.preventDefault();
    const player = name.trim() || UNNAMED;
    if (!challenge || status === 'opening') return;
    setStatus('opening');
    const { from, rounds, starts, theme, length } = challenge;
    const attempt = new AbortController();
    opening.current = attempt;
    const game = await openGame({ theme, withAI: true, starts, length }, 'culprit', attempt.signal);
    if (attempt.signal.aborted) return;
    const dealt = game?.players && readStarts(game.players, []);
    if (!game || dealt?.join() !== starts.join() || rulesFor(game.channel).length !== length) {
      setStatus('failed');
      return;
    }
    recordVisit(player);
    noteGame(game.channel, { starts, rival: { from, rounds } });
    const params = new URLSearchParams({ role: 'culprit', name: player, theme });
    room.admit(() => navigate(`/game/${encodeURIComponent(game.channel)}?${params}`));
  };

  const rules = RULES[challenge?.length ?? 'full'];
  const fugitive = characterFor(getTheme(challenge?.theme ?? 'classic'), 'culprit');
  return (
    <div className="setup setup--classic" data-step="welcome">
      <div className="setup-grid" aria-hidden="true" />
      <TitleBackdrop playing onSound={quiet} />
      <main className="setup-main challenge">
        {challenge ? (
          <>
            <article className="challenge-poster">
              <p className="challenge-wanted">Wanted</p>
              <img src={fugitive.image} alt="" />
              <h1>{challenge.from}</h1>
              <p>
                {gotAway(challenge.rounds, rules) ? (
                  <>
                    Got clean away after <b>{rules.rounds} rounds</b>
                  </>
                ) : (
                  <>
                    On the run for{' '}
                    <b>
                      {challenge.rounds} {challenge.rounds === 1 ? 'round' : 'rounds'}
                    </b>
                  </>
                )}
              </p>
            </article>
            <form className="challenge-form" onSubmit={accept}>
              <h2>{gotAway(challenge.rounds, rules) ? 'Can you get away too?' : 'Can you last longer?'}</h2>
              <p>
                You are {fugitive.name}. Same starting stop, same five detectives on your tail. Survive {rules.rounds}{' '}
                rounds and London is yours.
              </p>
              <p>
                {LENGTH_NAMES[rules.length]}: {describeLength(rules.length)}.
              </p>
              <label className="setup-fieldLabel" htmlFor="challenge-name">
                Your name
              </label>
              <input
                id="challenge-name"
                className="setup-nameInput"
                autoComplete="nickname"
                maxLength={32}
                placeholder={UNNAMED}
                value={name}
                onChange={(event) => setName(event.target.value)}
              />
              <div className="challenge-actions">
                <button type="submit" className="setup-primaryBtn" disabled={status === 'opening'}>
                  {status === 'opening' ? 'Opening London…' : 'Start running'}
                </button>
                <button type="button" className="setup-ghostBtn" onClick={() => navigate('/')}>
                  Main menu
                </button>
              </div>
              <p className="challenge-status" role="status">
                {status === 'failed' && 'The Yard couldn’t open your case. Please try again.'}
              </p>
            </form>
            <WaitingRoom
              room={room}
              leaveLabel="Back"
              onLeave={() => {
                opening.current?.abort();
                setStatus('ready');
              }}
            />
          </>
        ) : (
          <div className="challenge-form">
            <h1>The trail has gone cold</h1>
            <p>This challenge link is incomplete. Ask your friend to send it again, or start a chase of your own.</p>
            <div className="challenge-actions">
              <button type="button" className="setup-primaryBtn" onClick={() => navigate('/')}>
                Main menu
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
