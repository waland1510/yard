import { type CSSProperties, useId } from 'react';
import { play } from '../core/audio-bus';
import type { SoundChannel } from '../core/sound-levels';
import { useRunnerStore } from '../stores/runner-store';
import { Icon, type IconName } from './icons';

const CHANNELS: readonly { channel: SoundChannel; icon: IconName; name: string; covers: string }[] = [
  { channel: 'music', icon: 'note', name: 'Music', covers: 'The jazz band behind the chase' },
  { channel: 'effects', icon: 'speaker', name: 'Sound effects', covers: 'Streets, landmarks, tickets and alarms' },
  { channel: 'voices', icon: 'speech', name: 'Voices', covers: 'The dispatcher and the squad' },
];

export function Switch({
  on,
  label,
  onToggle,
  describedBy,
}: {
  on: boolean;
  label: string;
  onToggle: () => void;
  describedBy?: string;
}) {
  return (
    <button
      type="button"
      className="settings-switch"
      role="switch"
      aria-checked={on}
      aria-label={label}
      aria-describedby={describedBy}
      onClick={onToggle}
    >
      <span />
    </button>
  );
}

function Channel({ channel, icon, name, covers }: (typeof CHANNELS)[number]) {
  const { on, volume } = useRunnerStore((s) => s.mix[channel]);
  const muted = useRunnerStore((s) => s.muted);
  const setChannel = useRunnerStore((s) => s.setChannel);
  const setMuted = useRunnerStore((s) => s.setMuted);
  const coversId = useId();
  const percent = Math.round(volume * 100);

  const turn = (next: { on: boolean; volume?: number }) => {
    if (next.on && muted) setMuted(false);
    setChannel(channel, next);
  };
  const sample = () => {
    if (channel === 'effects') play('ticket-spent');
  };

  return (
    <div className="settings-channel" data-silent={!on || muted}>
      <Icon name={icon} size={20} />
      <div className="settings-words">
        <strong>{name}</strong>
        <small id={coversId}>{covers}</small>
      </div>
      <Switch
        on={on}
        label={name}
        describedBy={coversId}
        onToggle={() => turn(on ? { on: false } : { on: true, volume: volume || 0.5 })}
      />
      <input
        type="range"
        min={0}
        max={100}
        step={5}
        value={on ? percent : 0}
        style={{ '--filled': `${on ? percent : 0}%` } as CSSProperties}
        aria-label={`${name} volume`}
        aria-valuetext={on ? `${percent} percent` : 'Off'}
        onChange={(event) => {
          const next = Number(event.target.value) / 100;
          turn({ on: next > 0, volume: next });
        }}
        onPointerUp={sample}
        onKeyUp={sample}
      />
    </div>
  );
}

export function SoundSettings() {
  const muted = useRunnerStore((s) => s.muted);
  const setMuted = useRunnerStore((s) => s.setMuted);
  return (
    <section>
      <h3>Sound</h3>
      {muted && (
        <p className="settings-muted">
          All sound is muted.
          <button type="button" onClick={() => setMuted(false)}>
            Unmute
          </button>
        </p>
      )}
      {CHANNELS.map((entry) => (
        <Channel key={entry.channel} {...entry} />
      ))}
    </section>
  );
}
