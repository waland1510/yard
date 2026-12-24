import './calling-card.css';
import type { FoundCard } from '@yard/shared-utils';
import { useEffect, useMemo } from 'react';
import { writeCallingCard } from '../core/calling-card-copy';
import { playCallingCard } from '../core/calling-card-sound';
import { readTaunt } from '../core/taunts';
import { getTheme } from '../core/theme-registry';
import { wording } from '../i18n/wording';
import { useCallingCardStore } from '../stores/calling-card-store';
import { useGameStateStore } from '../stores/game-state-store';
import { useManhuntStore } from '../stores/manhunt-store';
import { useRunnerStore } from '../stores/runner-store';

const t = wording().table.cards;
const SHOWN_MS = 7000;

/** Everyone sees a card when a detective finds it. It waits for whatever else has the screen. */
export function CallingCard() {
  const card = useCallingCardStore((s) => s.found[0]);
  const active = useGameStateStore((s) => s.status === 'active');
  const busy = useRunnerStore((s) => s.revealing);
  const closeCall = useManhuntStore((s) => s.closeCall !== null);
  if (!card || !active || busy || closeCall) return null;
  return <Card key={`${card.node}-${card.round}-${card.text}`} card={card} />;
}

function Card({ card }: { card: FoundCard }) {
  const viewer = useRunnerStore((s) => s.myRole);
  // A paired phone lies beside the desktop, which already plays the sound.
  const audible = useRunnerStore((s) => s.pairingRole !== 'controller');
  const themeId = useGameStateStore((s) => s.theme);
  const players = useGameStateStore((s) => s.players);
  const copy = useMemo(
    () => writeCallingCard(card, players, getTheme(themeId), viewer),
    [card, players, themeId, viewer]
  );
  const { dismiss } = useCallingCardStore.getState();

  useEffect(() => {
    const timer = window.setTimeout(dismiss, SHOWN_MS);
    return () => window.clearTimeout(timer);
  }, [dismiss]);

  useEffect(() => (audible ? playCallingCard() : undefined), [audible]);

  return (
    <div className="calling-card" role="status">
      <p className="calling-card-kicker">{copy.kicker}</p>
      <button type="button" className="calling-card-paper" onClick={dismiss} title={t.putAway}>
        <span className="calling-card-postmark">
          <span>{card.round === 0 ? t.postmarkAtStart : t.postmark}</span>
          {card.round > 0 && <strong>{card.round}</strong>}
        </span>
        <span className="calling-card-place">{copy.place}</span>
        <span className="calling-card-text">{readTaunt(card.text)}</span>
        <span className="calling-card-signature">
          <img src={copy.portrait} alt="" />
          {copy.signature}
        </span>
      </button>
      <p className="calling-card-clue">{copy.clue}</p>
    </div>
  );
}
