import './radio-banter.css';
import { type CSSProperties, useEffect, useMemo, useState } from 'react';
import { automatedSeats, type Remark } from '../core/radio-banter';
import { useCallingCardStore } from '../stores/calling-card-store';
import { useGameStateStore } from '../stores/game-state-store';
import { selectTravelling, useJourneyStore } from '../stores/journey-store';
import { useManhuntStore } from '../stores/manhunt-store';
import { useRadioStore } from '../stores/radio-store';
import { selectActiveSurface, useRunnerStore } from '../stores/runner-store';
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
  const choosing = useGameStateStore((s) => s.aiProposal !== null);
  const travelling = useJourneyStore(selectTravelling);
  const crowded = narrow && (choosing || (movesOpen && hunted && surface === 'map'));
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
      timer = window.setTimeout(() => finish(waiting.id), readingTime(waiting.text));
    }, LEAD_MS);
    return () => {
      window.clearTimeout(timer);
      setHeard(null);
    };
  }, [waiting]);

  return waiting && heard === waiting ? waiting : null;
}

/** The AI players' small talk, over the police radio. */
export function RadioBanter() {
  const active = useGameStateStore((s) => s.status === 'active');
  const players = useGameStateStore((s) => s.players);
  const channel = useGameStateStore((s) => s.channel);
  const humans = useGameStateStore((s) => s.occupiedRoles);
  const viewer = useRunnerStore((s) => s.myRole);
  const surface = useRunnerStore(selectActiveSurface);
  const company = useMemo(
    () => automatedSeats(players, { channel, viewer, humans }).size > 0,
    [players, channel, viewer, humans]
  );
  const remark = useOnAir();

  useEffect(() => useRadioStore.getState().follow(), []);

  if (!active || !company) return null;
  return (
    <div className="radio" data-surface={surface} data-hunted={viewer === 'culprit'}>
      <div className="radio-air" role="status">
        {remark && <Bubble key={remark.id} remark={remark} />}
      </div>
    </div>
  );
}

function Bubble({ remark: { role, name, temperament, portrait, text } }: { remark: Remark }) {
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
