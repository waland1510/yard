import './setup-flow.css';
import './title.css';
import './challenge-page.css';
import { cleanName, NAME_MAX_LENGTH, RULES, rulesFor } from '@yard/shared-utils';
import { type FormEvent, useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { characterPerson } from '../core/cast';
import { gotAway, readChallenge, readStarts } from '../core/challenge';
import { describeLength, LENGTH_NAMES } from '../core/game-length';
import { characterFor, getTheme } from '../core/theme-registry';
import { NameDie } from '../hud/name-die';
import { wording } from '../i18n/wording';
import { openGame } from '../net/open-game';
import { isServerAwake, recordVisit } from '../net/rest-client';
import { noteGame } from '../stores/challenge-store';
import { useRunnerStore } from '../stores/runner-store';
import { useWaitingRoom, WaitingRoom } from '../tour/waiting-room';
import { TitleBackdrop } from './title-backdrop';

const { challenge: t, newPlayer } = wording().setup;
const quiet = () => undefined;

export function ChallengePage() {
  const navigate = useNavigate();
  const [query] = useSearchParams();
  const challenge = readChallenge(query);
  const theme = getTheme(challenge?.theme);
  const lastUsername = useRunnerStore((s) => s.lastUsername);
  const nicknames = useRunnerStore((s) => s.squadNames[theme.id]);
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
    const player = cleanName(name) || newPlayer;
    if (!challenge || status === 'opening') return;
    setStatus('opening');
    const { from, rounds, starts, theme, length } = challenge;
    const attempt = new AbortController();
    opening.current = attempt;
    const game = await openGame({ theme, withAI: true, starts, length }, 'culprit', attempt.signal, nicknames);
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
  const away = !!challenge && gotAway(challenge.rounds, rules);
  const ran = t.ran(away ? rules.rounds : (challenge?.rounds ?? 0), away);
  return (
    <div className="setup setup--classic" data-step="welcome">
      <div className="setup-grid" aria-hidden="true" />
      <TitleBackdrop playing onSound={quiet} />
      <main className="setup-main challenge">
        {challenge ? (
          <>
            <article className="challenge-poster">
              <p className="challenge-wanted">{t.wanted}</p>
              <img src={characterFor(theme, 'culprit').image} alt="" />
              <h1>{challenge.from}</h1>
              <p>
                {ran.before}
                <b>{ran.strong}</b>
                {ran.after}
              </p>
            </article>
            <form className="challenge-form" onSubmit={accept}>
              <h2>{away ? t.dare.gotAway : t.dare.caught}</h2>
              <p>{t.terms(characterPerson(theme, 'culprit'), rules.rounds)}</p>
              <p>{t.length(LENGTH_NAMES[rules.length], describeLength(rules.length))}</p>
              <label className="setup-fieldLabel" htmlFor="challenge-name">
                {t.name}
              </label>
              <div className="setup-nameField name-die-field">
                <input
                  id="challenge-name"
                  className="setup-nameInput"
                  autoComplete="nickname"
                  maxLength={NAME_MAX_LENGTH}
                  placeholder={newPlayer}
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                />
                <NameDie seat="culprit" theme={theme} typed={nicknames} name={name} onRoll={setName} />
              </div>
              <div className="challenge-actions">
                <button type="submit" className="setup-primaryBtn" disabled={status === 'opening'}>
                  {status === 'opening' ? t.opening : t.start}
                </button>
                <button type="button" className="setup-ghostBtn" onClick={() => navigate('/')}>
                  {t.menu}
                </button>
              </div>
              <p className="challenge-status" role="status">
                {status === 'failed' && t.refused}
              </p>
            </form>
            <WaitingRoom
              room={room}
              leaveLabel={t.back}
              onLeave={() => {
                opening.current?.abort();
                setStatus('ready');
              }}
            />
          </>
        ) : (
          <div className="challenge-form">
            <h1>{t.broken.title}</h1>
            <p>{t.broken.about}</p>
            <div className="challenge-actions">
              <button type="button" className="setup-primaryBtn" onClick={() => navigate('/')}>
                {t.menu}
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
