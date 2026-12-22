import { useCallback, useEffect, useRef, useState } from 'react';
import { setMuted as setAudioMuted } from '../core/audio-bus';
import { createTitleScore, type TitleScore, type TitleSound } from '../core/title-score';
import { useRunnerStore } from '../stores/runner-store';

/** Music and street noise for the menu, starting at the first click or key press the browser accepts. */
export function useTitleSound(hushed: boolean) {
  const muted = useRunnerStore((s) => s.muted);
  const setMuted = useRunnerStore((s) => s.setMuted);
  const scoreRef = useRef<TitleScore | null>(null);
  const [running, setRunning] = useState(false);

  useEffect(() => setAudioMuted(muted), [muted]);

  useEffect(() => {
    const score = createTitleScore(setRunning);
    scoreRef.current = score;
    const wake = (event: Event) => {
      const onToggle = event.target instanceof Element && event.target.closest('[data-sound-toggle]');
      if (!onToggle) score.resume();
    };
    window.addEventListener('click', wake);
    window.addEventListener('keydown', wake);
    return () => {
      window.removeEventListener('click', wake);
      window.removeEventListener('keydown', wake);
      score.stop();
      scoreRef.current = null;
    };
  }, []);

  useEffect(() => scoreRef.current?.setHushed(hushed), [hushed]);

  const audible = running && !muted;
  const toggle = useCallback(() => {
    setMuted(audible);
    if (!audible) scoreRef.current?.resume();
  }, [audible, setMuted]);
  const playSound = useCallback((sound: TitleSound) => scoreRef.current?.play(sound), []);
  return { audible, toggle, playSound };
}
