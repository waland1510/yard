import { getContext, isMuted } from './audio-bus';
import { type Deadline, SIGNALS, type Trail } from './chase-pressure';
import type { ThemeName } from './theme-registry';

/** Short radio squelch or a winding camera motor. Only public events reach the shared effects bus. */
export function playSignal(theme: ThemeName, cue: Deadline | Trail) {
  if (isMuted()) return;
  const audio = getContext();
  if (!audio || audio.state === 'suspended') return;
  const frequency = SIGNALS[theme].frequency;
  const at = audio.currentTime;
  const bus = audio.createGain();
  bus.connect(audio.destination);
  function sweep(offset: number, from: number, to: number, length: number, peak: number, attack: number) {
    if (!audio) return;
    const start = at + offset;
    const source = audio.createOscillator();
    const gain = audio.createGain();
    source.type = 'triangle';
    source.frequency.setValueAtTime(from, start);
    source.frequency.exponentialRampToValueAtTime(to, start + length);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(peak, start + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
    source.connect(gain).connect(bus);
    source.start(start);
    source.stop(start + length);
  }
  if (cue === 'watch' || cue === 'final') {
    sweep(0, 65, cue === 'final' ? 180 : 118, 1.55, 0.09, 0.86);
    sweep(0.2, frequency * 0.25, frequency, 1.22, 0.03, 0.64);
    sweep(1.08, 175, 39, 0.45, 0.15, 0.01);
  } else {
    const noise = audio.createBuffer(1, Math.ceil(audio.sampleRate * 0.18), audio.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = (Math.random() - 0.5) * 0.18 * (1 - i / data.length);
    const click = audio.createBufferSource();
    click.buffer = noise;
    const filter = audio.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = frequency * 1.8;
    click.connect(filter).connect(bus);
    click.start(at);
    sweep(0.04, frequency * 0.76, frequency, 0.19, 0.08, 0.014);
    if (cue !== 'closing') sweep(0.21, frequency, frequency * 1.22, 0.23, 0.09, 0.012);
    if (cue === 'near') sweep(0.22, 160, 42, 0.56, 0.17, 0.01);
  }
  return () => bus.disconnect();
}
