import './settings-panel.css';
import { type ReactNode, useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { type GraphicsQuality, resolveQualityTier } from '../core/device-surface';
import type { JourneyMode } from '../core/journey-timing';
import { selectCallAvailable, selectCallJoined, selectOthersInCall, useCallStore } from '../stores/call-store';
import { useGameStateStore } from '../stores/game-state-store';
import { type MapChoice, selectActiveSurface, selectNightMap, useRunnerStore } from '../stores/runner-store';
import { Icon, type IconName } from './icons';
import { isShared, useInvite } from './invite-button';
import { PairPhone, useCanPair } from './pair-control';
import { SoundSettings, Switch } from './sound-settings';
import { useTouchPrimary } from './use-viewport';

interface SettingsPanelProps {
  onClose: () => void;
  onRules: () => void;
}

const JOURNEYS: readonly { value: JourneyMode; name: string; says: string }[] = [
  { value: 'cinematic', name: 'Cinematic', says: 'Enjoy the full ride. Skip whenever you like.' },
  { value: 'quick', name: 'Quick', says: 'A brief fade between stops.' },
  { value: 'instant', name: 'Instant', says: 'Go straight to the next stop.' },
];

const PICTURES: readonly { value: GraphicsQuality; name: string; says: string }[] = [
  { value: 'auto', name: 'Automatic', says: 'Picks for you' },
  { value: 'low', name: 'Smooth', says: 'Simpler lighting. Helps if the street stutters or the battery is low.' },
  { value: 'high', name: 'Beautiful', says: 'Glowing lamps, soft shadows and rain. Asks more of your device.' },
];

const MAPS: readonly { value: Exclude<MapChoice, 'auto'>; name: string; says: string }[] = [
  { value: 'night', name: 'Night map', says: 'London after dark, drawn for the game' },
  { value: 'google', name: 'Google map', says: 'Real streets, with photos to walk around in' },
];

const KEYS: readonly [string, string][] = [
  ['Tab', 'Open the map from the street'],
  ['M', 'List your moves'],
  ['Space', 'Skip this ride'],
  ['S', 'Sound on or off'],
  ['O', 'These settings'],
  ['Esc', 'Let go of the mouse'],
];

/** Everything needed now and then. It sits at the side, so changes to picture and sound are seen and heard at once. */
export function SettingsPanel({ onClose, onRules }: SettingsPanelProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const sheetRef = useRef<HTMLDivElement>(null);
  const [view, setView] = useState<'main' | 'pair' | 'leave'>('main');
  const toMain = useCallback(() => setView('main'), []);

  useEffect(() => {
    if (!ref.current?.open) ref.current?.showModal();
  }, []);
  useEffect(() => {
    if (view !== 'leave') sheetRef.current?.focus({ preventScroll: true });
  }, [view]);
  const close = useCallback(() => ref.current?.close(), []);

  return (
    // biome-ignore lint/a11y/useKeyWithClickEvents: the click only closes from the backdrop; Escape does the same natively
    <dialog
      ref={ref}
      className="settings"
      aria-modal="true"
      aria-labelledby="settings-title"
      onClose={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) close();
      }}
    >
      <div ref={sheetRef} className="settings-sheet hud-scroll" tabIndex={-1}>
        <header>
          {view === 'pair' && (
            <button type="button" className="settings-round" onClick={toMain} aria-label="Back to settings">
              <Icon name="arrowLeft" size={16} />
            </button>
          )}
          <h2 id="settings-title">{view === 'pair' ? 'Pair your phone' : 'Settings'}</h2>
          <button type="button" className="settings-round" onClick={close} aria-label="Close settings">
            <Icon name="close" size={15} />
          </button>
        </header>
        {view === 'pair' ? (
          <PairPhone onPaired={close} />
        ) : (
          <>
            <SoundSettings />
            <JourneySettings />
            <PictureSettings />
            <TableSettings onPair={() => setView('pair')} onClose={close} />
            <Help onRules={onRules} />
            {view === 'leave' ? <Leaving onStay={toMain} /> : <LeaveButton onClick={() => setView('leave')} />}
          </>
        )}
      </div>
    </dialog>
  );
}

function Choice({
  group,
  name,
  says,
  checked,
  disabled = false,
  onPick,
}: {
  group: string;
  name: string;
  says: string;
  checked: boolean;
  disabled?: boolean;
  onPick: () => void;
}) {
  return (
    <label className="settings-choice">
      <input type="radio" name={group} checked={checked} disabled={disabled} onChange={onPick} />
      <strong>{name}</strong>
      <small>{says}</small>
    </label>
  );
}

function JourneySettings() {
  const mode = useRunnerStore((s) => s.journeyMode);
  const setMode = useRunnerStore((s) => s.setJourneyMode);
  return (
    <fieldset>
      <legend>Journeys</legend>
      {JOURNEYS.map(({ value, name, says }) => (
        <Choice
          key={value}
          group="journey"
          name={name}
          says={says}
          checked={mode === value}
          onPick={() => setMode(value)}
        />
      ))}
    </fieldset>
  );
}

function PictureSettings() {
  const quality = useRunnerStore((s) => s.graphicsQuality);
  const setQuality = useRunnerStore((s) => s.setGraphicsQuality);
  const deviceType = useRunnerStore((s) => s.deviceType);
  const nightMap = useRunnerStore(selectNightMap);
  const googleFailed = useRunnerStore((s) => s.googleFailed);
  const setMapChoice = useRunnerStore((s) => s.setMapChoice);
  const automatic = resolveQualityTier('auto', deviceType) === 'high' ? 'Beautiful' : 'Smooth';
  return (
    <>
      <fieldset>
        <legend>Street view</legend>
        {PICTURES.map(({ value, name, says }) => (
          <Choice
            key={value}
            group="picture"
            name={name}
            says={value === 'auto' ? `${says}. On this device: ${automatic}.` : says}
            checked={quality === value}
            onPick={() => setQuality(value)}
          />
        ))}
      </fieldset>
      <fieldset>
        <legend>Map</legend>
        <div className="settings-pair">
          {MAPS.map(({ value, name, says }) => {
            const missing = value === 'google' && googleFailed;
            return (
              <Choice
                key={value}
                group="map"
                name={name}
                says={missing ? 'Google Maps isn’t loading right now' : says}
                disabled={missing}
                checked={(nightMap || googleFailed) === (value === 'night')}
                onPick={() => setMapChoice(value)}
              />
            );
          })}
        </div>
      </fieldset>
    </>
  );
}

function Row({ icon, onClick, children }: { icon: IconName; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" className="settings-row" onClick={onClick}>
      <Icon name={icon} size={20} />
      <span>{children}</span>
      <Icon name="chevronRight" size={13} />
    </button>
  );
}

function TableSettings({ onPair, onClose }: { onPair: () => void; onClose: () => void }) {
  const { channel, copied, invite } = useInvite();
  const radioOn = useRunnerStore((s) => s.radioOn);
  const setRadioOn = useRunnerStore((s) => s.setRadioOn);
  const canPair = useCanPair();
  const canCall = useCallStore((s) => selectCallAvailable(s) && !selectCallJoined(s));
  const onPhone = useRunnerStore((s) => s.pairingRole === 'controller');
  const others = useCallStore(selectOthersInCall);
  const shared = isShared(channel);
  return (
    <section>
      <h3>At the table</h3>
      {shared && (
        <Row icon={copied ? 'check' : 'link'} onClick={invite}>
          {copied ? 'Link copied' : 'Invite a friend'}
          <small>Game {channel}</small>
        </Row>
      )}
      {canCall && !onPhone && (
        <Row
          icon="camera"
          onClick={() => {
            void useCallStore.getState().join();
            onClose();
          }}
        >
          Join the call
          <small>{others > 0 ? `${others} already talking` : 'Voice and video with your friends'}</small>
        </Row>
      )}
      {shared && canPair && (
        <Row icon="phone" onClick={onPair}>
          Pair your phone
          <small>Walk the street on your phone, keep the map here</small>
        </Row>
      )}
      <div className="settings-line">
        <Icon name="speech" size={20} />
        <div className="settings-words">
          <strong>Squad chatter</strong>
          <small id="chatter-says">Remarks from the AI players on the police radio</small>
        </div>
        <Switch on={radioOn} label="Squad chatter" describedBy="chatter-says" onToggle={() => setRadioOn(!radioOn)} />
      </div>
    </section>
  );
}

function Help({ onRules }: { onRules: () => void }) {
  const touch = useTouchPrimary();
  const onStreet = useRunnerStore(selectActiveSurface) === 'fpv';
  return (
    <section>
      <h3>Help</h3>
      <Row icon="book" onClick={onRules}>
        How to play
      </Row>
      <a className="settings-row" href="/tour" target="_blank" rel="noreferrer">
        <Icon name="play" size={20} />
        <span>
          Take the tour
          <small>A minute’s walk through the game, in a new tab</small>
        </span>
        <Icon name="chevronRight" size={13} />
      </a>
      {!touch && (
        <dl className="settings-keys">
          {KEYS.filter(([key]) => onStreet || !['Tab', 'Esc'].includes(key)).map(([key, does]) => (
            <div key={key}>
              <dt>
                <kbd>{key}</kbd>
              </dt>
              <dd>{does}</dd>
            </div>
          ))}
        </dl>
      )}
    </section>
  );
}

function LeaveButton({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" className="settings-row settings-leave" onClick={onClick}>
      <Icon name="door" size={20} />
      <span>Leave the game</span>
    </button>
  );
}

function Leaving({ onStay }: { onStay: () => void }) {
  const navigate = useNavigate();
  const stayRef = useRef<HTMLButtonElement>(null);
  const shared = useGameStateStore((s) => isShared(s.channel));
  useEffect(() => {
    stayRef.current?.focus();
    stayRef.current?.scrollIntoView?.({ block: 'end' });
  }, []);
  return (
    <section className="settings-leaving" aria-labelledby="leaving-title">
      <h3 id="leaving-title">Leave this game?</h3>
      <p>
        {shared
          ? 'The AI looks after your seat while you’re away. “Continue game” on the start page brings you back.'
          : 'This is a demo, so the game ends here.'}
      </p>
      <div className="settings-pair">
        <button ref={stayRef} type="button" onClick={onStay}>
          Keep playing
        </button>
        <button type="button" data-danger onClick={() => navigate('/')}>
          Leave
        </button>
      </div>
    </section>
  );
}
