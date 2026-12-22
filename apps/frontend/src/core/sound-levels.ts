import { getContext, setMuted } from './audio-bus';

export const SOUND_CHANNELS = ['effects', 'music', 'voices'] as const;
export type SoundChannel = (typeof SOUND_CHANNELS)[number];

export interface ChannelSetting {
  on: boolean;
  /** Slider position from 0 to 1; `loudness` turns it into a gain. */
  volume: number;
}

export type SoundMix = Record<SoundChannel, ChannelSetting>;
export type SoundLevels = Record<SoundChannel, number>;

export const DEFAULT_MIX: SoundMix = {
  effects: { on: true, volume: 1 },
  music: { on: true, volume: 1 },
  voices: { on: true, volume: 1 },
};

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null;

/** Whatever was saved, completed with full volume for anything missing or damaged. */
export function readMix(saved: unknown): SoundMix {
  const read = (channel: SoundChannel): ChannelSetting => {
    const setting = isRecord(saved) ? saved[channel] : undefined;
    if (!isRecord(setting)) return DEFAULT_MIX[channel];
    const { on, volume } = setting;
    return {
      on: typeof on === 'boolean' ? on : true,
      volume: typeof volume === 'number' && Number.isFinite(volume) ? Math.min(1, Math.max(0, volume)) : 1,
    };
  };
  return { effects: read('effects'), music: read('music'), voices: read('voices') };
}

/** Squared, because ears hear the middle of a straight slider as nearly full volume. */
export const loudness = ({ on, volume }: ChannelSetting): number => (on ? volume ** 2 : 0);

let levels: SoundLevels = { effects: 1, music: 1, voices: 1 };
let effectsGain: GainNode | null = null;

/** How loud a channel plays right now, 0 to 1. Zero while the whole game is muted. */
export const soundLevel = (channel: SoundChannel): number => levels[channel];

export function setSoundLevels(next: SoundLevels): void {
  levels = { ...next };
  setMuted(next.effects === 0);
  if (effectsGain) effectsGain.gain.setTargetAtTime(next.effects, effectsGain.context.currentTime, 0.03);
}

function routeBus(): void {
  const audio = effectsGain ? null : getContext();
  if (!audio) return;
  effectsGain = audio.createGain();
  effectsGain.gain.value = levels.effects;
  effectsGain.connect(audio.destination);
  // The bus connects every sound to `context.destination`, so this one property redirects them all.
  Object.defineProperty(audio, 'destination', { value: effectsGain });
}

/** Puts the audio bus behind the effects slider from the first click or key press, before which browsers play nothing. */
export function routeEffects(): () => void {
  window.addEventListener('pointerdown', routeBus, true);
  window.addEventListener('keydown', routeBus, true);
  return () => {
    window.removeEventListener('pointerdown', routeBus, true);
    window.removeEventListener('keydown', routeBus, true);
  };
}
