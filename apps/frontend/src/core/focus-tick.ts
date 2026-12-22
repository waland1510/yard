import { getContext } from './audio-bus';
import { soundLevel } from './sound-levels';

const REST_SECONDS = 0.09;
let lastAt = Number.NEGATIVE_INFINITY;

/** A tiny click as a vehicle comes into focus. */
export function focusTick(): void {
  if (soundLevel('effects') === 0) return;
  const audio = getContext();
  if (audio?.state !== 'running') return;
  const now = audio.currentTime;
  if (now - lastAt < REST_SECONDS) return;
  lastAt = now;
  const gain = audio.createGain();
  gain.gain.setValueAtTime(0, now);
  gain.gain.linearRampToValueAtTime(0.055, now + 0.003);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.07);
  gain.connect(audio.destination);
  const click = audio.createOscillator();
  click.type = 'sine';
  click.frequency.setValueAtTime(1850, now);
  click.frequency.exponentialRampToValueAtTime(920, now + 0.06);
  click.onended = () => gain.disconnect();
  click.connect(gain);
  click.start(now);
  click.stop(now + 0.08);
}
