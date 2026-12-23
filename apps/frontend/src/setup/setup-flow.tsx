// Pre-game lobby: welcome → theme → name → role → AI toggle → start.
// Drives the rest-client + url-params-router. Hands off to the game route once started.

import { type GameLength, type RoleType, RULES } from '@yard/shared-utils';
import { type CSSProperties, type RefObject, useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { describeLength, LENGTH_NAMES } from '../core/game-length';
import { THEME_NAMES, THEMES, type ThemeName } from '../core/theme-registry';
import { RulesButton } from '../hud/rules-panel';
import { PLAYER_COLOR } from '../hud/tokens';
import { openGame } from '../net/open-game';
import { getGame, getGeo, recordVisit } from '../net/rest-client';
import { waitForServer } from '../net/server-wait';
import { useRunnerStore } from '../stores/runner-store';
import { useWaitingRoom, WaitingRoom } from '../tour/waiting-room';
import { FirstCaseLink } from '../training/first-case-link';
import { MedalCabinet } from './medal-cabinet';
import { SealedOrders } from './sealed-orders';
import { TitleBackdrop } from './title-backdrop';
import { useTitleSound } from './use-title-sound';
import './setup-flow.css';
import './title.css';

type Step = 'welcome' | 'theme' | 'name' | 'role' | 'options' | 'launching';

const STEP_ORDER: readonly Step[] = ['welcome', 'theme', 'name', 'role', 'options'];
/** Used by Quick play until the player has given a name. */
const NEW_PLAYER = 'Rookie';
const PLAY_NOW: Record<GameLength, string> = { quick: 'Quick play', full: 'Full game' };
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
  const [greeting, setGreeting] = useState<string | null>(null);

  // Geo greeting on mount
  useEffect(() => {
    getGeo().then((g) => {
      if (g?.city) setGreeting(`from ${g.city}`);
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
    const look = async () => {
      // A sleeping server knows nothing about the game, which doesn't mean the game is over.
      if (!(await waitForServer(leaving.signal))) return;
      const game = await getGame(decodeURIComponent(channel));
      if (leaving.signal.aborted) return;
      if (game?.status === 'active') setResumePath(lastGamePath);
      else setLastGamePath('');
    };
    void look();
    return () => leaving.abort();
  }, [lastGamePath, setLastGamePath]);

  const themeDef = THEMES[theme];

  const goNext = () => {
    const i = STEP_ORDER.indexOf(step);
    if (i >= 0 && i < STEP_ORDER.length - 1) setStep(STEP_ORDER[i + 1]);
  };
  const goBack = () => {
    const i = STEP_ORDER.indexOf(step);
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
    const game = await openGame({ theme, withAI, length }, role, attempt.signal);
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

  const handleStart = () => {
    if (role && name.trim()) void launch({ role, name: name.trim(), theme, withAI, length });
  };
  const startLength = lastLength ?? 'quick';
  const playAs = (role: RoleType, theme: ThemeName = 'classic', length: GameLength = startLength) =>
    void launch({ role, name: lastUsername.trim() || NEW_PLAYER, theme, withAI: true, length });
  const playNow = (length: GameLength) => playAs(Math.random() < 0.5 ? 'culprit' : 'detective1', 'classic', length);

  const { audible, toggle: toggleSound, playSound } = useTitleSound(step !== 'welcome');

  const accent = themeDef.palette.accent;
  const mainRef = useRef<HTMLElement>(null);
  useEffect(() => {
    const main = mainRef.current;
    const initialFocus = main?.querySelector<HTMLElement>('[data-setup-focus]:not(:disabled)');
    if (initialFocus) initialFocus.focus();
    else if (document.activeElement === document.body) main?.focus();
  }, [step]);

  return (
    <div className={`setup setup--${theme}`} data-step={step} style={{ '--setup-accent': accent } as CSSProperties}>
      <div className="setup-grid" aria-hidden="true" />
      <TitleBackdrop playing={step === 'welcome'} onSound={playSound} />

      <header className="setup-topBar">
        <div className="setup-brand">
          <span className="setup-brandTitle">SCOTLAND YARD</span>
          <span className="setup-brandSub">first-person</span>
        </div>
        <div className="setup-headerRight">
          <div className="setup-headerButtons">
            <button type="button" className="setup-rulesLink" data-sound-toggle onClick={toggleSound}>
              Turn sound {audible ? 'off' : 'on'}
            </button>
            <RulesButton
              themeId={theme}
              length={step === 'welcome' ? startLength : length}
              renderTrigger={(open) => (
                <button type="button" className="setup-rulesLink" onClick={open}>
                  How to play
                </button>
              )}
            />
          </div>
          <ProgressDots step={step} />
        </div>
      </header>

      <main className="setup-main" ref={mainRef} tabIndex={-1} aria-label="Game setup">
        {step !== 'welcome' && <div className="setup-eyebrow">Prepare for the pursuit</div>}
        {step === 'welcome' && (
          <Welcome
            name={lastUsername}
            greeting={greeting}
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
        {step === 'name' && <NameEntry name={name} onChange={setName} onNext={goNext} onBack={goBack} />}
        {step === 'role' && (
          <RolePicker theme={themeDef} selected={role} onSelect={setRole} onNext={goNext} onBack={goBack} />
        )}
        {step === 'options' && (
          <OptionsScreen
            withAI={withAI}
            onToggleAI={setWithAI}
            length={length}
            onLength={setLength}
            onStart={handleStart}
            onBack={goBack}
            canStart={!!role && name.trim().length > 0}
          />
        )}
        {step === 'launching' && role && (
          <LaunchingScreen
            theme={themeDef}
            role={role}
            length={length}
            refused={refused}
            room={room}
            onRetry={() =>
              void launch({ role, name: name.trim() || lastUsername.trim() || NEW_PLAYER, theme, withAI, length })
            }
            onCancel={cancelLaunch}
          />
        )}
      </main>

      <footer className="setup-footer">
        <span className="setup-footerText">Catch Mr. X · or be Mr. X</span>
      </footer>
    </div>
  );
}

// ───────── Steps ─────────

function Welcome({
  name,
  greeting,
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
  greeting: string | null;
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
  const welcome = name ? `Welcome back, ${name}` : 'Welcome, detective';
  return (
    <div className="title">
      <p className="title-welcome">
        {welcome}
        {greeting && ` ${greeting}`}
      </p>
      <div className="title-masthead">
        <h1 className="title-name">
          Scotland <span>Yard</span>
        </h1>
        <SealedOrders onPlay={onPlayAs} />
      </div>
      <p className="title-line">One fugitive. Five detectives. All of London.</p>
      <div className="setup-welcomeActions">
        {onResume && (
          <button type="button" className="setup-primaryBtn" onClick={onResume}>
            Continue game
          </button>
        )}
        <button
          type="button"
          className={onResume ? 'setup-ghostBtn' : 'setup-primaryBtn'}
          aria-describedby="title-note"
          onClick={() => onPlayNow(length)}
        >
          {PLAY_NOW[length]}
        </button>
        <button type="button" className="setup-ghostBtn" onClick={onNewGame}>
          New game
        </button>
        <button type="button" className="setup-ghostBtn" onClick={onDaily}>
          Today’s case
        </button>
        <MedalCabinet />
      </div>
      <p className="title-note" id="title-note">
        {PLAY_NOW[length]}: {describeLength(length)}, against the AI.
      </p>
      <button type="button" className="title-firstCase title-length" onClick={() => onPlayNow(other)}>
        {other === 'full' ? 'Got longer? Play the full' : 'In a hurry? Play a quick'} {RULES[other].rounds} rounds
      </button>
      <div className="title-extras">
        <FirstCaseLink onOpen={onTraining} />
        <button type="button" className="title-firstCase" onClick={onTour}>
          See what’s in the game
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
      <h2 className="setup-stepTitle">Choose your world</h2>
      <p className="setup-stepBlurb">The theme dresses the city, the characters, and the language of transport.</p>
      {/* biome-ignore lint/a11y/useSemanticElements: a fieldset's default border and min-width would break this layout */}
      <div className="setup-cardRow" role="group" aria-label="Choose your world">
        {THEME_NAMES.map((name) => {
          const t = THEMES[name];
          const isSel = selected === name;
          return (
            <button
              type="button"
              key={name}
              className="setup-themeCard"
              aria-pressed={isSel}
              style={{ '--choice-accent': t.palette.accent } as CSSProperties}
              onClick={() => {
                onSelect(name);
                nextRef.current?.focus();
              }}
            >
              <span className="setup-themeCast">
                {[t.characters.culprit, ...t.characters.detectives].map(({ name: who, image }) => (
                  <img key={who} src={image} alt="" />
                ))}
              </span>
              <div className="setup-themeCardTitle">{t.name}</div>
              <div className="setup-themeCardSub">
                {t.transportation.taxi} · {t.transportation.bus} · {t.transportation.underground}
              </div>
              <div className="setup-themeCardChars">
                {t.characters.culprit.name} vs{' '}
                {name === 'classic' ? '5 detectives' : t.characters.detectives.map((d) => d.name).join(', ')}
              </div>
            </button>
          );
        })}
      </div>
      <NavRow onBack={onBack} onNext={onNext} canNext nextRef={nextRef} />
    </>
  );
}

function NameEntry({
  name,
  onChange,
  onNext,
  onBack,
}: {
  name: string;
  onChange: (v: string) => void;
  onNext: () => void;
  onBack: () => void;
}) {
  return (
    <>
      <h2 className="setup-stepTitle">What's your name?</h2>
      <p className="setup-stepBlurb">How other players (and Mr. X) will see you.</p>
      <label className="setup-fieldLabel" htmlFor="setup-player-name">
        Player name
      </label>
      <input
        id="setup-player-name"
        autoComplete="nickname"
        data-setup-focus
        type="text"
        value={name}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Detective Alice"
        maxLength={32}
        className="setup-nameInput"
        onKeyDown={(e) => {
          if (e.key === 'Enter' && name.trim().length > 0) onNext();
        }}
      />
      <NavRow onBack={onBack} onNext={onNext} canNext={name.trim().length > 0} hint="Enter a name to continue" />
    </>
  );
}

function RolePicker({
  theme,
  selected,
  onSelect,
  onNext,
  onBack,
}: {
  theme: (typeof THEMES)[ThemeName];
  selected: RoleType | null;
  onSelect: (r: RoleType) => void;
  onNext: () => void;
  onBack: () => void;
}) {
  const nextRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (selected) nextRef.current?.focus();
  }, [selected]);
  const culpritName = theme.characters.culprit.name;
  return (
    <>
      <h2 className="setup-stepTitle">Pick your role</h2>
      <p className="setup-stepBlurb">
        {culpritName === 'Mr. X' ? culpritName : `${culpritName} (Mr. X)`} hides while the five detectives pursue.
      </p>
      {/* biome-ignore lint/a11y/useSemanticElements: a fieldset's default border and min-width would break this layout */}
      <div className="setup-roleGrid" role="group" aria-label="Choose your role">
        {ROLES.map((r) => {
          const isCulprit = r === 'culprit';
          const idx = isCulprit ? -1 : parseInt(r.replace('detective', ''), 10) - 1;
          const char = isCulprit ? theme.characters.culprit : theme.characters.detectives[idx];
          const color = PLAYER_COLOR[r];
          const roleLabel = isCulprit ? 'Mr. X' : `Detective ${idx + 1}`;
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
              <img className="setup-roleAvatar" src={char.image} alt="" />
              <div className="setup-roleName">{char.name}</div>
              <div className="setup-roleSub">
                {roleLabel !== char.name ? roleLabel : isCulprit ? 'Hides' : 'Pursues'}
              </div>
            </button>
          );
        })}
      </div>
      <NavRow
        onBack={onBack}
        onNext={onNext}
        canNext={selected != null}
        hint="Pick a role to continue"
        nextRef={nextRef}
      />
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
}: {
  withAI: boolean;
  onToggleAI: (v: boolean) => void;
  length: GameLength;
  onLength: (length: GameLength) => void;
  onStart: () => void;
  onBack: () => void;
  canStart: boolean;
}) {
  return (
    <>
      <h2 className="setup-stepTitle">Assemble your squad</h2>
      <p className="setup-stepBlurb">How do you want the other seats filled?</p>
      {/* biome-ignore lint/a11y/useSemanticElements: a fieldset's default border and min-width would break this layout */}
      <div className="setup-optionGroup" role="group" aria-label="Choose your squad">
        <button type="button" className="setup-optionRow" aria-pressed={withAI} onClick={() => onToggleAI(true)}>
          <span className="setup-optionMark" aria-hidden="true">
            {withAI ? '●' : '○'}
          </span>
          <span>
            <strong>Play now</strong>
            <div className="setup-optionDesc">
              AI plays the other seats. Friends can still join later and take one over.
            </div>
          </span>
        </button>
        <button type="button" className="setup-optionRow" aria-pressed={!withAI} onClick={() => onToggleAI(false)}>
          <span className="setup-optionMark" aria-hidden="true">
            {!withAI ? '●' : '○'}
          </span>
          <span>
            <strong>Gather friends first</strong>
            <div className="setup-optionDesc">
              Share a link and start when you’re ready. AI plays any seat nobody takes.
            </div>
          </span>
        </button>
      </div>
      <p className="setup-stepBlurb">How long have you got?</p>
      {/* biome-ignore lint/a11y/useSemanticElements: a fieldset's default border and min-width would break this layout */}
      <div className="setup-optionGroup setup-lengths" role="group" aria-label="Choose how long to play">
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
          Back
        </button>
        <button type="button" className="setup-primaryBtn" data-setup-focus onClick={onStart} disabled={!canStart}>
          Start Game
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
  const { culprit, detectives } = theme.characters;
  const { rounds } = RULES[length];
  const you = role === 'culprit' ? culprit : detectives[Number(role.replace('detective', '')) - 1];
  if (refused) {
    return (
      <div className="setup-launching" role="alert">
        <div className="setup-stepTitle">The Yard couldn’t open your case</div>
        <p className="setup-stepBlurb">The server answered, but it couldn’t start a game. Nothing was lost.</p>
        <div className="setup-navigation">
          <button type="button" className="setup-ghostBtn" onClick={onCancel}>
            Back to the menu
          </button>
          <button type="button" className="setup-primaryBtn" data-setup-focus onClick={onRetry}>
            Try again
          </button>
        </div>
      </div>
    );
  }
  return (
    <div className="setup-launching">
      <div className="setup-stepTitle">{you ? `You are ${you.name}` : 'Launching…'}</div>
      {you && (
        <p className="setup-stepBlurb">
          {role === 'culprit'
            ? `Five detectives are on their way. Stay free for ${rounds} rounds.`
            : `Find ${culprit.name} within ${rounds} rounds.`}
        </p>
      )}
      <div className="setup-spinner" />
      <WaitingRoom room={room} onLeave={onCancel} />
    </div>
  );
}

// ───────── Building blocks ─────────

function ProgressDots({ step }: { step: Step }) {
  const labels = ['Briefing', 'World', 'Identity', 'Role', 'Squad'];
  const currentIdx = step === 'launching' ? STEP_ORDER.length : STEP_ORDER.indexOf(step);
  return (
    <ol className="setup-progress" aria-label="Game setup progress">
      {STEP_ORDER.map((item, index) => (
        <li
          key={item}
          aria-label={index < currentIdx ? `${labels[index]}, done` : labels[index]}
          aria-current={step === item ? 'step' : undefined}
          data-complete={index < currentIdx}
        >
          <span aria-hidden="true">{index < currentIdx ? '✓' : index + 1}</span>
          <span>{labels[index]}</span>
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
          Back
        </button>
        <button
          ref={nextRef}
          type="button"
          className="setup-primaryBtn"
          onClick={onNext}
          disabled={!canNext}
          aria-describedby={!canNext && hint ? 'setup-nav-hint' : undefined}
        >
          Next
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
