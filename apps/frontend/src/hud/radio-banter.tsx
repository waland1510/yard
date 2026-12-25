import './radio-banter.css';
import './live-show.css';
import type { RoleType } from '@yard/shared-utils';
import { type CSSProperties, useEffect, useMemo, useState } from 'react';
import { automatedSeats, isOnAir, type Remark } from '../core/radio-banter';
import { SHOWS } from '../core/radio-lines';
import { getTheme, type ThemeName } from '../core/theme-registry';
import { useCallingCardStore } from '../stores/calling-card-store';
import { useGameStateStore } from '../stores/game-state-store';
import { selectTravelling, useJourneyStore } from '../stores/journey-store';
import { useManhuntStore } from '../stores/manhunt-store';
import { useRadioStore } from '../stores/radio-store';
import { selectActiveSurface, useRunnerStore } from '../stores/runner-store';
import { PresenterFace } from './presenter-face';
import { PLAYER_COLOR } from './tokens';
import { useNarrowViewport } from './use-viewport';

/** Long enough for the turn banner to leave and for a calling card or a close call to go first. */
const LEAD_MS = 1800;
const STALE_MS = 22_000;

const readingTime = (text: string) => Math.min(8000, 3200 + text.length * 48);

/** True while something bigger has the screen, or a panel covers the spot where the words go. */
function useAirBusy(): boolean {
  const narrow = useNarrowViewport();
  const revealing = useRunnerStore((s) => s.revealing);
  const surface = useRunnerStore(selectActiveSurface);
  const movesOpen = useRunnerStore((s) => !!s.movesPanel[surface]);
  const hunted = useRunnerStore((s) => s.myRole === 'culprit');
  const closeCall = useManhuntStore((s) => s.closeCall !== null);
  const card = useCallingCardStore((s) => s.found.length > 0);
  const travelling = useJourneyStore(selectTravelling);
  const crowded = narrow && movesOpen && hunted && surface === 'map';
  return revealing || travelling || closeCall || card || crowded;
}

/** The remark to show, once the air has been clear for a moment. */
function useOnAir(): Remark | null {
  const remark = useRadioStore((s) => s.remark);
  const on = useRunnerStore((s) => s.radioOn);
  const busy = useAirBusy();
  const [heard, setHeard] = useState<Remark | null>(null);
  const waiting = on && !busy ? remark : null;

  useEffect(() => {
    if (!waiting) return;
    const { finish, heardAt } = useRadioStore.getState();
    if (Date.now() - heardAt > STALE_MS) return finish(waiting.id);
    let timer = window.setTimeout(() => {
      setHeard(waiting);
      timer = window.setTimeout(() => finish(waiting.id), readingTime(waiting.text + (waiting.reply?.text ?? '')));
    }, LEAD_MS);
    return () => {
      window.clearTimeout(timer);
      setHeard(null);
    };
  }, [waiting]);

  return waiting && heard === waiting ? waiting : null;
}

/** The AI players' small talk over the police radio, or the presenters' where the chase is on television. */
export function RadioBanter() {
  const active = useGameStateStore((s) => s.status === 'active');
  const players = useGameStateStore((s) => s.players);
  const channel = useGameStateStore((s) => s.channel);
  const theme = useGameStateStore((s) => getTheme(s.theme).id);
  const humans = useGameStateStore((s) => s.occupiedRoles);
  const viewer = useRunnerStore((s) => s.myRole);
  const surface = useRunnerStore(selectActiveSurface);
  const company = useMemo(
    () => isOnAir(theme, automatedSeats(players, { channel, viewer, humans })),
    [players, channel, viewer, humans, theme]
  );
  const remark = useOnAir();

  useEffect(() => useRadioStore.getState().follow(), []);

  if (!active || !company) return null;
  return (
    <div className="radio" data-surface={surface} data-hunted={viewer === 'culprit'}>
      <div className="radio-air" role="status">
        {remark &&
          (remark.role ? (
            <Bubble key={remark.id} {...remark} role={remark.role} />
          ) : (
            <LiveShow key={remark.id} {...remark} theme={theme} />
          ))}
      </div>
    </div>
  );
}

function Bubble({ role, name, temperament, portrait, text }: Remark & { role: RoleType }) {
  const [faceless, setFaceless] = useState(false);
  return (
    <div className="radio-bubble" style={{ '--speaker': PLAYER_COLOR[role] } as CSSProperties}>
      {faceless ? (
        <span className="radio-face" aria-hidden="true">
          {name.charAt(0)}
        </span>
      ) : (
        <img className="radio-face" src={portrait} alt="" onError={() => setFaceless(true)} />
      )}
      <p>
        <span className="radio-name">
          {name}
          <span className="radio-temper">, {temperament}</span>
        </span>{' '}
        <span className="radio-text">{text}</span>
      </p>
    </div>
  );
}

function LiveShow({ name, text, reply, theme }: Remark & { theme: ThemeName }) {
  return (
    <div className="radio-bubble live-show" data-show={theme}>
      <span className="live-badge">{SHOWS[theme]?.live}</span>
      <div className="presenter">
        <PresenterFace theme={theme} who="host" className="radio-face" />
        <p>
          <span className="radio-name">{name}</span> <span className="radio-text">{text}</span>
        </p>
      </div>
      {reply && (
        <div className="presenter presenter--answers">
          <PresenterFace theme={theme} who="foil" className="radio-face" />
          <p>
            <span className="radio-name">{reply.name}</span> <span className="radio-text">{reply.text}</span>
          </p>
        </div>
      )}
    </div>
  );
}
