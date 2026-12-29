import { useEffect, useRef, useState } from 'react';
import { type ChaseMusic as Band, createChaseMusic } from '../core/chase-music';
import { cueAfter } from '../core/chase-music-composer';
import { culpritMoveCount } from '../core/move-validator';
import { selectRules, useGameStateStore } from '../stores/game-state-store';
import { selectMusicLevel, useRunnerStore } from '../stores/runner-store';
import { useSetListStore } from '../stores/set-list-store';

const UNLOCKING_EVENTS = ['click', 'keydown', 'touchend'] as const;

/**
 * The score behind the hunt. It follows the public scoreboard and nothing else: other players
 * can hear it through this one's microphone, so even pauses for landmark tunes must
 * stay out of Mr. X's calls.
 */
export function ChaseMusic({ givingWay = false }: { givingWay?: boolean }) {
  const active = useGameStateStore((s) => s.status === 'active' && s.players.length > 0);
  // A paired phone lies beside the desktop, which already plays the music.
  const seated = useRunnerStore((s) => s.myRole !== null && s.pairingRole !== 'controller');
  return active && seated ? <Score givingWay={givingWay} /> : null;
}

function Score({ givingWay }: { givingWay: boolean }) {
  const bandRef = useRef<Band | null>(null);
  const rounds = useGameStateStore((s) => culpritMoveCount(s.moves));
  const rules = useGameStateStore(selectRules);
  const theme = useGameStateStore((s) => s.theme);
  const turn = useGameStateStore((s) => s.currentTurn);
  const quiet = useRunnerStore((s) => selectMusicLevel(s) === 0 || s.revealing);
  const hidden = useTabHidden();
  const playing = !quiet && !hidden && !givingWay;

  useEffect(() => {
    if (playing) {
      const { seed, next } = useSetListStore.getState();
      bandRef.current ??= createChaseMusic(cueAfter(rounds, rules), { theme, seed, next });
    }
    bandRef.current?.setCue(cueAfter(rounds, rules));
    bandRef.current?.setPlaying(playing);
  }, [playing, rounds, rules, theme]);

  const heardTurn = useRef(turn);
  useEffect(() => {
    if (heardTurn.current === turn) return;
    heardTurn.current = turn;
    const { viewingAs, myRole } = useRunnerStore.getState();
    if (turn === (viewingAs ?? myRole)) bandRef.current?.yourTurn();
  }, [turn]);

  useEffect(() => {
    const wake = () => bandRef.current?.wake();
    for (const event of UNLOCKING_EVENTS) window.addEventListener(event, wake);
    return () => {
      for (const event of UNLOCKING_EVENTS) window.removeEventListener(event, wake);
      bandRef.current?.stop();
      bandRef.current = null;
    };
  }, []);

  return null;
}

function useTabHidden(): boolean {
  const [hidden, setHidden] = useState(() => document.hidden);
  useEffect(() => {
    const follow = () => setHidden(document.hidden);
    document.addEventListener('visibilitychange', follow);
    return () => document.removeEventListener('visibilitychange', follow);
  }, []);
  return hidden;
}
