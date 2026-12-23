import { trackLocationOutput } from './audio-bus';
import { type SoundChannel, soundLevel } from './sound-levels';

export interface ToneShape {
  peak: number;
  attack?: number;
  decay: number;
  cutoff?: number;
  slideTo?: number;
  out?: AudioNode;
}

export interface Synth {
  audio: AudioContext;
  master: GainNode;
  /** A second way out that follows another channel, for a score that mixes music with effects. */
  track: (channel: SoundChannel) => GainNode;
  tone: (type: OscillatorType, frequency: number, at: number, shape: ToneShape) => void;
  hiss: (at: number, shape: Omit<ToneShape, 'slideTo'>) => void;
  /** Endless filtered noise at zero volume; ride the returned gain. */
  noiseBed: (cutoff: number) => GainNode;
  close: (fadeSeconds: number) => void;
}

export const midi = (note: number) => 440 * 2 ** ((note - 69) / 12);

/** A private audio context following the player's volume for its channel. Null where audio is unavailable. */
export function createSynth(
  volume: number,
  channel: SoundChannel = 'effects',
  privacy: 'public' | 'location' = 'public'
): Synth | null {
  if (typeof AudioContext === 'undefined') return null;
  const audio = new AudioContext();
  void audio.resume().catch(() => undefined);

  const limiter = audio.createDynamicsCompressor();
  limiter.connect(audio.destination);
  const untrack = privacy === 'location' ? trackLocationOutput(limiter) : undefined;
  const tracks: { gain: GainNode; channel: SoundChannel }[] = [];
  const track = (channel: SoundChannel) => {
    const gain = audio.createGain();
    gain.gain.value = volume * soundLevel(channel);
    gain.connect(limiter);
    tracks.push({ gain, channel });
    return gain;
  };
  const master = track(channel);

  const noise = audio.createBuffer(1, audio.sampleRate, audio.sampleRate);
  const samples = noise.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;

  const levelWatch = window.setInterval(() => {
    for (const { gain, channel } of tracks) {
      gain.gain.setTargetAtTime(volume * soundLevel(channel), audio.currentTime, 0.05);
    }
  }, 50);
  let closed = false;

  function envelope(at: number, peak: number, attack: number, decay: number, out: AudioNode) {
    const gain = audio.createGain();
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.linearRampToValueAtTime(peak, at + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + attack + decay);
    gain.connect(out);
    return gain;
  }

  function bandpass(cutoff: number) {
    const filter = audio.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = cutoff;
    filter.Q.value = 0.8;
    return filter;
  }

  return {
    audio,
    master,
    track,
    tone: (type, frequency, at, { peak, attack = 0.005, decay, cutoff = 6000, slideTo, out = master }) => {
      const oscillator = audio.createOscillator();
      oscillator.type = type;
      oscillator.frequency.setValueAtTime(frequency, at);
      if (slideTo) oscillator.frequency.exponentialRampToValueAtTime(slideTo, at + attack + decay);
      const filter = audio.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = cutoff;
      oscillator.connect(filter).connect(envelope(at, peak, attack, decay, out));
      oscillator.start(at);
      oscillator.stop(at + attack + decay + 0.05);
    },
    hiss: (at, { peak, attack = 0.002, decay, cutoff = 7000, out = master }) => {
      const source = audio.createBufferSource();
      source.buffer = noise;
      source.loop = true;
      source.connect(bandpass(cutoff)).connect(envelope(at, peak, attack, decay, out));
      source.start(at, Math.random() * 0.4);
      source.stop(at + attack + decay + 0.05);
    },
    noiseBed: (cutoff) => {
      const source = audio.createBufferSource();
      source.buffer = noise;
      source.loop = true;
      const gain = audio.createGain();
      gain.gain.value = 0;
      source.connect(bandpass(cutoff)).connect(gain).connect(master);
      source.start();
      return gain;
    },
    close: (fadeSeconds) => {
      if (closed) return;
      closed = true;
      window.clearInterval(levelWatch);
      for (const { gain } of tracks) {
        gain.gain.cancelScheduledValues(audio.currentTime);
        gain.gain.setTargetAtTime(0, audio.currentTime, fadeSeconds / 4);
      }
      window.setTimeout(() => {
        untrack?.();
        void audio.close().catch(() => undefined);
      }, fadeSeconds * 1000);
    },
  };
}
