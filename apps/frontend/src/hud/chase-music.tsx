import { useEffect, useRef, useState } from 'react';
import { type ChaseMusic as Band, createChaseMusic } from '../core/chase-music';
import { cueAfter } from '../core/chase-music-composer';
import { culpritMoveCount } from '../core/move-validator';
import { selectRules, useGameStateStore } from '../stores/game-state-store';
import { selectMusicLevel, useRunnerStore } from '../stores/runner-store';

const UNLOCKING_EVENTS = ['click', 'keydown', 'touchend'] as const;

/**
 * The score behind the hunt. It follows the public scoreboard and nothing else: other players
 * can hear it through this one's microphone, so it must never know where Mr. X is. Giving way to
 * a tune in the street is safe, because the microphone picks that tune up anyway.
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
  const turn = useGameStateStore((s) => s.currentTurn);
  const quiet = useRunnerStore((s) => selectMusicLevel(s) === 0 || s.revealing);
  const hidden = useTabHidden();
  const playing = !quiet && !hidden && !givingWay;

  useEffect(() => {
    if (playing) bandRef.current ??= createChaseMusic(cueAfter(rounds, rules));
    bandRef.current?.setCue(cueAfter(rounds, rules));
    bandRef.current?.setPlaying(playing);
  }, [playing, rounds, rules]);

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
