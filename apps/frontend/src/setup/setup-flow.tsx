// Pre-game lobby: welcome → theme → name → role → AI toggle → start.
// Drives the rest-client + url-params-router. Hands off to the game route once started.

import { cleanName, type GameLength, NAME_MAX_LENGTH, type RoleType, RULES } from '@yard/shared-utils';
import { type CSSProperties, type ReactNode, type RefObject, useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { characterPerson, personNamed } from '../core/cast';
import { describeLength, LENGTH_NAMES } from '../core/game-length';
import { nicknamesBeside } from '../core/squad-names';
import { characterFor, THEME_NAMES, THEMES, type Theme, type ThemeName } from '../core/theme-registry';
import { LanguagePicker } from '../hud/language-picker';
import { NameDie } from '../hud/name-die';
import { RulesButton } from '../hud/rules-panel';
import { PLAYER_COLOR } from '../hud/tokens';
import { wording } from '../i18n/wording';
import { openGame } from '../net/open-game';
import { getGame, getGeo, recordVisit } from '../net/rest-client';
import { pause, waitForServer } from '../net/server-wait';
import { useRunnerStore } from '../stores/runner-store';
import { useWaitingRoom, WaitingRoom } from '../tour/waiting-room';
import { FirstCaseLink } from '../training/first-case-link';
import { MedalCabinet } from './medal-cabinet';
import { SealedOrders } from './sealed-orders';
import { SeasonCard } from './season-card';
import { SquadRoster } from './squad-roster';
import { TitleBackdrop } from './title-backdrop';
import { useTitleSound } from './use-title-sound';
import './setup-flow.css';
import './title.css';

type Step = 'welcome' | 'theme' | 'name' | 'role' | 'options' | 'launching';

const {
  setup: t,
  table: { lobby },
} = wording();

const ASK_AGAIN_MS = 5000;
const STEP_ORDER = ['welcome', 'theme', 'name', 'role', 'options'] as const satisfies readonly Step[];
const stepIndex = (step: Step) => (STEP_ORDER as readonly Step[]).indexOf(step);
const LENGTHS: readonly GameLength[] = ['quick', 'full'];
const ROLES: readonly RoleType[] = ['culprit', 'detective1', 'detective2', 'detective3', 'detective4', 'detective5'];

interface Session {
  role: RoleType;
  name: string;
  theme: ThemeName;
  withAI: boolean;
  length: GameLength;
}

interface SetupFlowProps {
  /** Called with the final session info once the user clicks "Start". */
  onStart: (session: { channel: string; role: RoleType; name: string; theme: ThemeName }) => void;
}

export function SetupFlow({ onStart }: SetupFlowProps) {
  const [step, setStep] = useState<Step>('welcome');
  const [theme, setTheme] = useState<ThemeName>('classic');
  const lastUsername = useRunnerStore((s) => s.lastUsername);
  const [name, setName] = useState(lastUsername);
  const [role, setRole] = useState<RoleType | null>(null);
  const [withAI, setWithAI] = useState(true);
  // The game just finished says how long the next one should be.
  const lastLength = (useLocation().state as { length?: GameLength } | null)?.length;
  const [length, setLength] = useState<GameLength>(lastLength ?? 'full');
  const [city, setCity] = useState<string | null>(null);

  useEffect(() => {
    getGeo().then((g) => {
      if (g?.city) setCity(g.city);
    });
  }, []);

  const navigate = useNavigate();
  const lastGamePath = useRunnerStore((s) => s.lastGamePath);
  const setLastGamePath = useRunnerStore((s) => s.setLastGamePath);
  const [resumePath, setResumePath] = useState<string | null>(null);
  useEffect(() => {
    const channel = lastGamePath.match(/^\/game\/([^/?]+)/)?.[1];
    if (!channel) return;
    const leaving = new AbortController();
    const look = async (): Promise<void> => {
      // A sleeping server knows nothing about the game, which doesn't mean the game is over.
      if (!(await waitForServer(leaving.signal))) return;
      const game = await getGame(decodeURIComponent(channel));
      if (game === undefined) {
        await pause(ASK_AGAIN_MS, leaving.signal);
        return look();
      }
      if (leaving.signal.aborted) return;
      if (game?.status === 'active') setResumePath(lastGamePath);
      else setLastGamePath('');
    };
    void look();
    return () => leaving.abort();
  }, [lastGamePath, setLastGamePath]);

  const themeDef = THEMES[theme];

  const goNext = () => {
    const i = stepIndex(step);
    if (i >= 0 && i < STEP_ORDER.length - 1) setStep(STEP_ORDER[i + 1]);
  };
  const goBack = () => {
    const i = stepIndex(step);
    if (i > 0) setStep(STEP_ORDER[i - 1]);
  };

  const launch = async (session: Session) => {
    const { role, name, theme, withAI, length } = session;
    setRole(role);
    setTheme(theme);
    setWithAI(withAI);
    setLength(length);
    setStep('launching');
    setRefused(false);
    launching.current?.abort();
    const attempt = new AbortController();
    launching.current = attempt;
    const nicknames = useRunnerStore.getState().squadNames[theme];
    const game = await openGame({ theme, withAI, length }, role, attempt.signal, nicknames);
    if (attempt.signal.aborted) return;
    if (!game) {
      setRefused(true);
      return;
    }
    recordVisit(name);
    room.admit(() => onStart({ channel: game.channel, role, name, theme }));
  };
  const launching = useRef<AbortController | null>(null);
  const [refused, setRefused] = useState(false);
  const room = useWaitingRoom(step === 'launching' && !refused);
  useEffect(() => () => launching.current?.abort(), []);
  const cancelLaunch = () => {
    launching.current?.abort();
    setStep('welcome');
  };

  const me = cleanName(name);
  const handleStart = () => {
    if (role && me) void launch({ role, name: me, theme, withAI, length });
  };
  const startLength = lastLength ?? 'quick';
  const playAs = (role: RoleType, theme: ThemeName = 'classic', length: GameLength = startLength) =>
    void launch({ role, name: lastUsername.trim() || t.newPlayer, theme, withAI: true, length });
  const playNow = (length: GameLength) => playAs(Math.random() < 0.5 ? 'culprit' : 'detective1', 'classic', length);

  const { audible, toggle: toggleSound, playSound } = useTitleSound(step !== 'welcome');

  const accent = themeDef.palette.accent;
  const pageRef = useRef<HTMLDivElement>(null);
  const mainRef = useRef<HTMLElement>(null);
  useEffect(() => {
    if (pageRef.current) pageRef.current.scrollTop = 0;
    const main = mainRef.current;
    const initialFocus = main?.querySelector<HTMLElement>('[data-setup-focus]:not(:disabled)');
    if (initialFocus) initialFocus.focus();
    else if (document.activeElement === document.body) main?.focus();
  }, [step]);

  return (
    <div
      className={`setup setup--${theme}`}
      ref={pageRef}
      data-step={step}
      style={{ '--setup-accent': accent } as CSSProperties}
    >
      <div className="setup-grid" aria-hidden="true" />
      <TitleBackdrop playing={step === 'welcome'} onSound={playSound} />

      <header className="setup-topBar">
        <div className="setup-brand">
          <span className="setup-brandTitle">{t.brand.name}</span>
          <span className="setup-brandSub">{t.brand.about}</span>
        </div>
        <div className="setup-headerRight">
          <div className="setup-headerButtons">
            <button type="button" className="setup-rulesLink" data-sound-toggle onClick={toggleSound}>
              {audible ? t.sound.turnOff : t.sound.turnOn}
            </button>
            <RulesButton
              themeId={theme}
              length={step === 'welcome' ? startLength : length}
              renderTrigger={(open) => (
                <button type="button" className="setup-rulesLink" onClick={open}>
                  {t.howToPlay}
                </button>
              )}
            />
            <LanguagePicker />
          </div>
          <ProgressDots step={step} />
        </div>
      </header>

      <main className="setup-main" ref={mainRef} tabIndex={-1} aria-label={t.page}>
        {step !== 'welcome' && <div className="setup-eyebrow">{t.eyebrow}</div>}
        {step === 'welcome' && (
          <Welcome
            name={lastUsername}
            city={city}
            length={startLength}
            onPlayNow={playNow}
            onPlayAs={playAs}
            onNewGame={goNext}
            onResume={resumePath ? () => navigate(resumePath) : undefined}
            onDaily={() => navigate('/daily')}
            onTraining={() => navigate('/training')}
            onTour={() => navigate('/tour')}
          />
        )}
        {step === 'theme' && <ThemePicker selected={theme} onSelect={setTheme} onNext={goNext} onBack={goBack} />}
        {step === 'name' && (
          <NameEntry role={role} theme={themeDef} name={name} onChange={setName} onNext={goNext} onBack={goBack} />
        )}
        {step === 'role' && (
          <RolePicker theme={themeDef} name={name} selected={role} onSelect={setRole} onNext={goNext} onBack={goBack} />
        )}
        {step === 'options' && (
          <OptionsScreen
            withAI={withAI}
            onToggleAI={setWithAI}
            length={length}
            onLength={setLength}
            onStart={handleStart}
            onBack={goBack}
            canStart={!!role && me !== ''}
            roster={role && <SquadRoster theme={themeDef} role={role} name={name} />}
          />
        )}
        {step === 'launching' && role && (
          <LaunchingScreen
            theme={themeDef}
            role={role}
            length={length}
            refused={refused}
            room={room}
            onRetry={() => void launch({ role, name: me || lastUsername.trim() || t.newPlayer, theme, withAI, length })}
            onCancel={cancelLaunch}
          />
        )}
      </main>

      <footer className="setup-footer">
        <span className="setup-footerText">{t.footer}</span>
      </footer>
    </div>
  );
}

// ───────── Steps ─────────

function Welcome({
  name,
  city,
  length,
  onPlayNow,
  onPlayAs,
  onNewGame,
  onResume,
  onDaily,
  onTraining,
  onTour,
}: {
  name: string;
  city: string | null;
  length: GameLength;
  onPlayNow: (length: GameLength) => void;
  onPlayAs: (role: RoleType, theme?: ThemeName, length?: GameLength) => void;
  onNewGame: () => void;
  onResume?: () => void;
  onDaily: () => void;
  onTraining: () => void;
  onTour: () => void;
}) {
  const other = length === 'quick' ? 'full' : 'quick';
  const { title } = t;
  return (
    <div className="title">
      <p className="title-welcome">{title.welcome(name || null, city)}</p>
      <div className="title-masthead">
        <h1 className="title-name">
          {title.name.first} <span>{title.name.second}</span>
        </h1>
        <SealedOrders onPlay={onPlayAs} />
      </div>
      <div className="title-tagline">
        <p className="title-line">{title.line}</p>
        <SeasonCard onPlay={onPlayAs} />
      </div>
      <div className="setup-welcomeActions">
        {onResume && (
          <button type="button" className="setup-primaryBtn" onClick={onResume}>
            {title.continue}
          </button>
        )}
        <button
          type="button"
          className={onResume ? 'setup-ghostBtn' : 'setup-primaryBtn'}
          aria-describedby="title-note"
          onClick={() => onPlayNow(length)}
        >
          {title.play[length]}
        </button>
        <button type="button" className="setup-ghostBtn" onClick={onNewGame}>
          {title.newGame}
        </button>
        <button type="button" className="setup-ghostBtn" onClick={onDaily}>
          {title.today}
        </button>
        <MedalCabinet />
      </div>
      <p className="title-note" id="title-note">
        {title.note(length, describeLength(length))}
      </p>
      <button type="button" className="title-firstCase title-length" onClick={() => onPlayNow(other)}>
        {title.otherLength(other, RULES[other].rounds)}
      </button>
      <div className="title-extras">
        <FirstCaseLink onOpen={onTraining} />
        <button type="button" className="title-firstCase" onClick={onTour}>
          {title.tour}
        </button>
      </div>
    </div>
  );
}

function ThemePicker({
  selected,
  onSelect,
  onNext,
  onBack,
}: {
  selected: ThemeName;
  onSelect: (t: ThemeName) => void;
  onNext: () => void;
  onBack: () => void;
}) {
  const nextRef = useRef<HTMLButtonElement>(null);
  return (
    <>
      <h2 className="setup-stepTitle">{t.world.title}</h2>
      <p className="setup-stepBlurb">{t.world.about}</p>
      {/* biome-ignore lint/a11y/useSemanticElements: a fieldset's default border and min-width would break this layout */}
      <div className="setup-cardRow" role="group" aria-label={t.world.title}>
        {THEME_NAMES.map((name) => {
          const world = THEMES[name];
          const isSel = selected === name;
          return (
            <button
              type="button"
              key={name}
              className="setup-themeCard"
              aria-pressed={isSel}
              style={{ '--choice-accent': world.palette.accent } as CSSProperties}
              onClick={() => {
                onSelect(name);
                nextRef.current?.focus();
              }}
            >
              <span className="setup-themeCast">
                {[world.characters.culprit, ...world.characters.detectives].map(({ name: who, image }) => (
                  <img key={who} src={image} alt="" />
                ))}
              </span>
              <div className="setup-themeCardTitle">{world.name}</div>
              <div className="setup-themeCardSub">
                {world.transportation.taxi} · {world.transportation.bus} · {world.transportation.underground}
              </div>
              <div className="setup-themeCardChars">{t.world.cast(name)}</div>
            </button>
          );
        })}
      </div>
      <NavRow onBack={onBack} onNext={onNext} canNext nextRef={nextRef} />
    </>
  );
}

function NameEntry({
  role,
  theme,
  name,
  onChange,
  onNext,
  onBack,
}: {
  role: RoleType | null;
  theme: Theme;
  name: string;
  onChange: (v: string) => void;
  onNext: () => void;
  onBack: () => void;
}) {
  const nicknames = useRunnerStore((s) => s.squadNames[theme.id]);
  const named = cleanName(name) !== '';
  return (
    <>
      <h2 className="setup-stepTitle">{t.name.title}</h2>
      <p className="setup-stepBlurb">{t.name.about}</p>
      <label className="setup-fieldLabel" htmlFor="setup-player-name">
        {t.name.label}
      </label>
      <div className="setup-nameField name-die-field">
        <input
          id="setup-player-name"
          autoComplete="nickname"
          data-setup-focus
          type="text"
          value={name}
          onChange={(e) => onChange(e.target.value)}
          placeholder={t.name.example}
          maxLength={NAME_MAX_LENGTH}
          className="setup-nameInput"
          onKeyDown={(e) => {
            if (e.key === 'Enter' && named) onNext();
          }}
        />
        <NameDie seat={role} theme={theme} typed={nicknames} name={name} onRoll={onChange} />
      </div>
      <NavRow onBack={onBack} onNext={onNext} canNext={named} hint={t.name.missing} />
    </>
  );
}

function RolePicker({
  theme,
  name,
  selected,
  onSelect,
  onNext,
  onBack,
}: {
  theme: (typeof THEMES)[ThemeName];
  name: string;
  selected: RoleType | null;
  onSelect: (r: RoleType) => void;
  onNext: () => void;
  onBack: () => void;
}) {
  const squadNames = useRunnerStore((s) => s.squadNames[theme.id]);
  const me = cleanName(name);
  const nicknames = nicknamesBeside([me], squadNames);
  const nextRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (selected) nextRef.current?.focus();
  }, [selected]);
  return (
    <>
      <h2 className="setup-stepTitle">{t.role.title}</h2>
      <p className="setup-stepBlurb">{t.role.about(characterPerson(theme, 'culprit'))}</p>
      {/* biome-ignore lint/a11y/useSemanticElements: a fieldset's default border and min-width would break this layout */}
      <div className="setup-roleGrid" role="group" aria-label={t.role.choices}>
        {ROLES.map((r) => {
          const part = characterPerson(theme, r);
          const color = PLAYER_COLOR[r];
          const isSel = selected === r;
          return (
            <button
              type="button"
              key={r}
              className="setup-roleCard"
              aria-pressed={isSel}
              style={
                {
                  '--choice-accent': color,
                } as CSSProperties
              }
              onClick={() => onSelect(r)}
            >
              <img className="setup-roleAvatar" src={characterFor(theme, r).image} alt="" />
              <div className="setup-roleName">{(isSel ? part : personNamed(r, nicknames, theme)).name}</div>
              <div className="setup-roleSub">{isSel ? `${lobby.you} · ${me}` : t.role.seat(part)}</div>
            </button>
          );
        })}
      </div>
      <NavRow onBack={onBack} onNext={onNext} canNext={selected != null} hint={t.role.missing} nextRef={nextRef} />
    </>
  );
}

function OptionsScreen({
  withAI,
  onToggleAI,
  length,
  onLength,
  onStart,
  onBack,
  canStart,
  roster,
}: {
  withAI: boolean;
  onToggleAI: (v: boolean) => void;
  length: GameLength;
  onLength: (length: GameLength) => void;
  onStart: () => void;
  onBack: () => void;
  canStart: boolean;
  roster: ReactNode;
}) {
  return (
    <>
      <h2 className="setup-stepTitle">{t.squad.title}</h2>
      <p className="setup-stepBlurb">{t.squad.about}</p>
      {/* biome-ignore lint/a11y/useSemanticElements: a fieldset's default border and min-width would break this layout */}
      <div className="setup-optionGroup setup-seating" role="group" aria-label={t.squad.choices}>
        <button type="button" className="setup-optionRow" aria-pressed={withAI} onClick={() => onToggleAI(true)}>
          <span className="setup-optionMark" aria-hidden="true">
            {withAI ? '●' : '○'}
          </span>
          <span>
            <strong>{t.squad.now.name}</strong>
            <div className="setup-optionDesc">{t.squad.now.about}</div>
          </span>
        </button>
        <button type="button" className="setup-optionRow" aria-pressed={!withAI} onClick={() => onToggleAI(false)}>
          <span className="setup-optionMark" aria-hidden="true">
            {!withAI ? '●' : '○'}
          </span>
          <span>
            <strong>{t.squad.friends.name}</strong>
            <div className="setup-optionDesc">{t.squad.friends.about}</div>
          </span>
        </button>
      </div>
      {roster}
      <p className="setup-stepBlurb">{t.squad.length}</p>
      {/* biome-ignore lint/a11y/useSemanticElements: a fieldset's default border and min-width would break this layout */}
      <div className="setup-optionGroup setup-lengths" role="group" aria-label={t.squad.lengths}>
        {LENGTHS.map((option) => (
          <button
            type="button"
            key={option}
            className="setup-optionRow"
            aria-pressed={length === option}
            onClick={() => onLength(option)}
          >
            <span className="setup-optionMark" aria-hidden="true">
              {length === option ? '●' : '○'}
            </span>
            <span>
              <strong>{LENGTH_NAMES[option]}</strong>
              <div className="setup-optionDesc">{describeLength(option)}</div>
            </span>
          </button>
        ))}
      </div>
      <div className="setup-navigation">
        <button type="button" className="setup-ghostBtn" onClick={onBack}>
          {t.back}
        </button>
        <button type="button" className="setup-primaryBtn" data-setup-focus onClick={onStart} disabled={!canStart}>
          {t.squad.start}
        </button>
      </div>
    </>
  );
}

interface LaunchingScreenProps {
  theme: (typeof THEMES)[ThemeName];
  role: RoleType;
  length: GameLength;
  refused: boolean;
  room: ReturnType<typeof useWaitingRoom>;
  onRetry: () => void;
  onCancel: () => void;
}

function LaunchingScreen({ theme, role, length, refused, room, onRetry, onCancel }: LaunchingScreenProps) {
  const { launch } = t;
  if (refused) {
    return (
      <div className="setup-launching" role="alert">
        <div className="setup-stepTitle">{launch.refused.title}</div>
        <p className="setup-stepBlurb">{launch.refused.about}</p>
        <div className="setup-navigation">
          <button type="button" className="setup-ghostBtn" onClick={onCancel}>
            {launch.toMenu}
          </button>
          <button type="button" className="setup-primaryBtn" data-setup-focus onClick={onRetry}>
            {launch.retry}
          </button>
        </div>
      </div>
    );
  }
  const you = characterPerson(theme, role);
  return (
    <div className="setup-launching">
      <div className="setup-stepTitle">{launch.you(you)}</div>
      <p className="setup-stepBlurb">{launch.goal(you, characterPerson(theme, 'culprit'), RULES[length].rounds)}</p>
      <div className="setup-spinner" />
      <WaitingRoom room={room} onLeave={onCancel} />
    </div>
  );
}

// ───────── Building blocks ─────────

function ProgressDots({ step }: { step: Step }) {
  const { progress, names, done } = t.steps;
  const currentIdx = step === 'launching' ? STEP_ORDER.length : stepIndex(step);
  return (
    <ol className="setup-progress" aria-label={progress}>
      {STEP_ORDER.map((item, index) => (
        <li
          key={item}
          aria-label={index < currentIdx ? done(names[item]) : names[item]}
          aria-current={step === item ? 'step' : undefined}
          data-complete={index < currentIdx}
        >
          <span aria-hidden="true">{index < currentIdx ? '✓' : index + 1}</span>
          <span>{names[item]}</span>
        </li>
      ))}
    </ol>
  );
}

function NavRow({
  onBack,
  onNext,
  canNext,
  hint,
  nextRef,
}: {
  onBack: () => void;
  onNext: () => void;
  canNext: boolean;
  hint?: string;
  nextRef?: RefObject<HTMLButtonElement | null>;
}) {
  return (
    <>
      <div className="setup-navigation">
        <button type="button" className="setup-ghostBtn" onClick={onBack}>
          {t.back}
        </button>
        <button
          ref={nextRef}
          type="button"
          className="setup-primaryBtn"
          onClick={onNext}
          disabled={!canNext}
          aria-describedby={!canNext && hint ? 'setup-nav-hint' : undefined}
        >
          {t.next}
        </button>
      </div>
      {!canNext && hint && (
        <p className="setup-navHint" id="setup-nav-hint">
          {hint}
        </p>
      )}
    </>
  );
}
