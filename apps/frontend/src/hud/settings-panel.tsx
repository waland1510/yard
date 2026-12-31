import './settings-panel.css';
import { type CSSProperties, type ReactNode, useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { type GraphicsQuality, resolveQualityTier } from '../core/device-surface';
import { sendLink } from '../core/invite';
import type { JourneyMode } from '../core/journey-timing';
import { isSeasonal, SEASON_LOOKS } from '../core/seasons';
import { getTheme, isInLondon } from '../core/theme-registry';
import { type Feel, SENSITIVITY, VIEW } from '../core/walking-feel';
import { wording } from '../i18n/wording';
import { createBroadcast } from '../net/rest-client';
import { selectCallAvailable, selectCallJoined, selectOthersInCall, useCallStore } from '../stores/call-store';
import { useGameStateStore } from '../stores/game-state-store';
import {
  type MapChoice,
  selectActiveSurface,
  selectNightMap,
  selectSeasonLook,
  useRunnerStore,
} from '../stores/runner-store';
import { Dropdown } from './dropdown';
import { Icon, type IconName } from './icons';
import { isShared, useInvite } from './invite-button';
import { KeyList, MAP_KEYS, STREET_KEYS } from './key-card';
import { LanguagePicker } from './language-picker';
import { PairPhone, useCanPair } from './pair-control';
import { SoundSettings, Switch } from './sound-settings';
import { useTouchPrimary } from './use-viewport';

interface SettingsPanelProps {
  onClose: () => void;
  onRules: () => void;
}

const t = wording().settings;

const JOURNEYS: readonly JourneyMode[] = ['cinematic', 'quick', 'instant'];
const PICTURES: readonly GraphicsQuality[] = ['auto', 'low', 'high'];
const MAPS: readonly Exclude<MapChoice, 'auto'>[] = ['night', 'google'];
const LOOKS = SEASON_LOOKS.map((value) => ({
  value,
  name: value === 'auto' || value === 'none' ? t.season[value] : wording().seasons.names[value],
}));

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
            <button type="button" className="settings-round" onClick={toMain} aria-label={t.back}>
              <Icon name="arrowLeft" size={16} />
            </button>
          )}
          <h2 id="settings-title">{view === 'pair' ? t.atTheTable.pair : t.title}</h2>
          <button type="button" className="settings-round" onClick={close} aria-label={t.close}>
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
            <WalkingSettings />
            <SeasonSettings />
            <TableSettings onPair={() => setView('pair')} onClose={close} />
            <LanguageSettings />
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
      <legend>{t.journeys.title}</legend>
      {JOURNEYS.map((value) => (
        <Choice
          key={value}
          group="journey"
          {...t.journeys[value]}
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
  const abroad = useGameStateStore((s) => !isInLondon(getTheme(s.theme).id));
  const automatic = resolveQualityTier('auto', deviceType) === 'high' ? 'high' : 'low';
  return (
    <>
      <fieldset>
        <legend>{t.pictures.title}</legend>
        {PICTURES.map((value) => (
          <Choice
            key={value}
            group="picture"
            name={t.pictures[value].name}
            says={value === 'auto' ? t.pictures.auto.says(automatic) : t.pictures[value].says}
            checked={quality === value}
            onPick={() => setQuality(value)}
          />
        ))}
      </fieldset>
      <fieldset>
        <legend>{t.maps.title}</legend>
        <div className="settings-pair">
          {MAPS.map((value) => {
            const missing = value === 'google' && (googleFailed || abroad);
            return (
              <Choice
                key={value}
                group="map"
                name={t.maps[value].name}
                says={missing ? (abroad ? t.maps.wrongCity : t.maps.googleFailed) : t.maps[value].says}
                disabled={missing}
                checked={(nightMap || googleFailed || abroad) === (value === 'night')}
                onPick={() => setMapChoice(value)}
              />
            );
          })}
        </div>
      </fieldset>
    </>
  );
}

function FeelSlider({
  part,
  least,
  most,
  step,
}: { part: 'sensitivity' | 'view' } & Record<'least' | 'most' | 'step', number>) {
  const value = useRunnerStore((s) => s.feel[part]);
  const setFeel = useRunnerStore((s) => s.setFeel);
  const { name, says } = t.walking[part];
  const spoken = part === 'view' ? t.walking.degrees(value) : t.sound.percent(Math.round(value * 100));
  return (
    <div className="settings-channel">
      <Icon name={part === 'view' ? 'eye' : 'sliders'} size={20} />
      <div className="settings-words">
        <strong>{name}</strong>
        <small>{says}</small>
      </div>
      <output className="settings-amount" aria-hidden="true">
        {part === 'view' ? `${value}°` : t.walking.factor(value)}
      </output>
      <input
        type="range"
        min={least}
        max={most}
        step={step}
        value={value}
        style={{ '--filled': `${((value - least) / (most - least)) * 100}%` } as CSSProperties}
        aria-label={name}
        aria-valuetext={spoken}
        onChange={(event) => setFeel({ [part]: Number(event.target.value) } as Partial<Feel>)}
      />
    </div>
  );
}

function WalkingSettings() {
  const { inverted, bobbing } = useRunnerStore((s) => s.feel);
  const setFeel = useRunnerStore((s) => s.setFeel);
  const words = t.walking;
  return (
    <section>
      <h3>{words.title}</h3>
      <FeelSlider part="sensitivity" {...SENSITIVITY} />
      <FeelSlider part="view" {...VIEW} />
      <div className="settings-line">
        <Icon name="arrowUpDown" size={20} />
        <div className="settings-words">
          <strong>{words.inverted.name}</strong>
          <small id="inverted-says">{words.inverted.says}</small>
        </div>
        <Switch
          on={inverted}
          label={words.inverted.name}
          describedBy="inverted-says"
          onToggle={() => setFeel({ inverted: !inverted })}
        />
      </div>
      <div className="settings-line">
        <Icon name="shoe" size={20} />
        <div className="settings-words">
          <strong>{words.bobbing.name}</strong>
          <small id="bobbing-says">{words.bobbing.says}</small>
        </div>
        <Switch
          on={bobbing}
          label={words.bobbing.name}
          describedBy="bobbing-says"
          onToggle={() => setFeel({ bobbing: !bobbing })}
        />
      </div>
    </section>
  );
}

function SeasonSettings() {
  const look = useRunnerStore(selectSeasonLook);
  const setLook = useRunnerStore((s) => s.setSeasonLook);
  const seasonal = useGameStateStore((s) => isSeasonal(getTheme(s.theme).id));
  if (!seasonal) return null;
  return (
    <section>
      <h3>{t.season.title}</h3>
      <Dropdown
        icon="leaf"
        label={t.season.title}
        value={look}
        options={LOOKS}
        describedBy="season-says"
        onPick={setLook}
      />
      <small id="season-says">{t.season.says}</small>
    </section>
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

function BroadcastLink({ channel }: { channel: string }) {
  const words = t.atTheTable.broadcast;
  const [url, setUrl] = useState('');
  const [state, setState] = useState<'idle' | 'creating' | 'failed' | 'copied' | 'manual'>('idle');
  // Let a fresh tap open the native share sheet, even if creating the link took seconds.
  async function share() {
    if (!url) {
      if (state === 'creating') return;
      setState('creating');
      const token = await createBroadcast(channel);
      if (token) setUrl(`${window.location.origin}/watch/${token}`);
      setState(token ? 'idle' : 'failed');
      return;
    }
    const result = await sendLink(url, words.watch);
    setState(result === 'failed' ? 'manual' : result === 'copied' ? 'copied' : 'idle');
  }
  return (
    <>
      <Row icon={state === 'copied' ? 'check' : 'eye'} onClick={share}>
        {state === 'copied' ? t.atTheTable.copied : url ? words.share : words.create}
        <small aria-live="polite">
          {state === 'creating' ? words.connecting : state === 'failed' ? words.failed : words.about}
        </small>
      </Row>
      {state === 'manual' && (
        <input aria-label={words.share} readOnly value={url} onFocus={(event) => event.target.select()} />
      )}
      {url && (
        <a href={url} className="settings-row" target="_blank" rel="noreferrer">
          <Icon name="play" size={20} />
          {words.watch}
        </a>
      )}
    </>
  );
}

function TableSettings({ onPair, onClose }: { onPair: () => void; onClose: () => void }) {
  const words = t.atTheTable;
  const { channel, copied, invite } = useInvite();
  const radioOn = useRunnerStore((s) => s.radioOn);
  const setRadioOn = useRunnerStore((s) => s.setRadioOn);
  const chatter = useGameStateStore((s) => words.commentaries[getTheme(s.theme).id] ?? words.chatter);
  const canPair = useCanPair();
  const canCall = useCallStore((s) => selectCallAvailable(s) && !selectCallJoined(s));
  const onPhone = useRunnerStore((s) => s.pairingRole === 'controller');
  const others = useCallStore(selectOthersInCall);
  const shared = isShared(channel);
  return (
    <section>
      <h3>{words.title}</h3>
      {shared && (
        <Row icon={copied ? 'check' : 'link'} onClick={invite}>
          {copied ? words.copied : words.invite}
          <small>{words.game(channel)}</small>
        </Row>
      )}
      {shared && <BroadcastLink key={channel} channel={channel} />}
      {canCall && !onPhone && (
        <Row
          icon="camera"
          onClick={() => {
            void useCallStore.getState().join();
            onClose();
          }}
        >
          {words.call}
          <small>{others > 0 ? words.talking(others) : words.callAbout}</small>
        </Row>
      )}
      {shared && canPair && (
        <Row icon="phone" onClick={onPair}>
          {words.pair}
          <small>{words.pairAbout}</small>
        </Row>
      )}
      <div className="settings-line">
        <Icon name="speech" size={20} />
        <div className="settings-words">
          <strong>{chatter.name}</strong>
          <small id="chatter-says">{chatter.says}</small>
        </div>
        <Switch on={radioOn} label={chatter.name} describedBy="chatter-says" onToggle={() => setRadioOn(!radioOn)} />
      </div>
    </section>
  );
}

function LanguageSettings() {
  const { language, languageAbout } = wording().site;
  return (
    <section>
      <h3>{language}</h3>
      <LanguagePicker />
      <small>{languageAbout}</small>
    </section>
  );
}

function Help({ onRules }: { onRules: () => void }) {
  const touch = useTouchPrimary();
  const onStreet = useRunnerStore(selectActiveSurface) === 'fpv';
  return (
    <section>
      <h3>{t.help.title}</h3>
      <Row icon="book" onClick={onRules}>
        {t.help.rules}
      </Row>
      <a className="settings-row" href="/tour" target="_blank" rel="noreferrer">
        <Icon name="play" size={20} />
        <span>
          {t.help.tour}
          <small>{t.help.tourAbout}</small>
        </span>
        <Icon name="chevronRight" size={13} />
      </a>
      {!touch && <KeyList keys={onStreet ? STREET_KEYS : MAP_KEYS} />}
    </section>
  );
}

function LeaveButton({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" className="settings-row settings-leave" onClick={onClick}>
      <Icon name="door" size={20} />
      <span>{t.leaving.open}</span>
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
      <h3 id="leaving-title">{t.leaving.title}</h3>
      <p>{shared ? t.leaving.about : t.leaving.aboutDemo}</p>
      <div className="settings-pair">
        <button ref={stayRef} type="button" onClick={onStay}>
          {t.leaving.stay}
        </button>
        <button type="button" data-danger onClick={() => navigate('/')}>
          {t.leaving.leave}
        </button>
      </div>
    </section>
  );
}
