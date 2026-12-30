// Pre-game lobby: the title page, then one page with everything to choose.
// Drives the rest-client + url-params-router. Hands off to the game route once started.

import { cleanName, type Difficulty, type GameLength, type RoleType, RULES } from '@yard/shared-utils';
import { type CSSProperties, useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { characterPerson } from '../core/cast';
import { describeLength } from '../core/game-length';
import { THEMES, type ThemeName } from '../core/theme-registry';
import { Icon } from '../hud/icons';
import { LanguagePicker } from '../hud/language-picker';
import { RulesButton } from '../hud/rules-panel';
import { wording } from '../i18n/wording';
import { openGame } from '../net/open-game';
import { getGame, getGeo, recordVisit } from '../net/rest-client';
import { pause, waitForServer } from '../net/server-wait';
import { useRunnerStore } from '../stores/runner-store';
import { useWaitingRoom, WaitingRoom } from '../tour/waiting-room';
import { FirstCaseLink } from '../training/first-case-link';
import { isNewcomer } from '../training/first-case-record';
import { MedalCabinet } from './medal-cabinet';
import { type GameChoices, NewGame } from './new-game';
import { SealedOrders } from './sealed-orders';
import { SeasonCard } from './season-card';
import { TitleBackdrop } from './title-backdrop';
import { useTitleSound } from './use-title-sound';
import './setup-flow.css';
import './title.css';

type Step = 'welcome' | 'setup' | 'launching';

const { setup: t } = wording();

const ASK_AGAIN_MS = 5000;
const NOTICED_MS = 500;

interface SetupFlowProps {
  /** Called with the final session info once the user clicks "Start". */
  onStart: (session: { channel: string; role: RoleType; name: string; theme: ThemeName }) => void;
}

export function SetupFlow({ onStart }: SetupFlowProps) {
  const [step, setStep] = useState<Step>('welcome');
  const lastUsername = useRunnerStore((s) => s.lastUsername);
  // The game just finished says how long and how hard the next one should be.
  const last = useLocation().state as { length?: GameLength; difficulty?: Difficulty } | null;
  const lastLength = last?.length;
  const [choices, setChoices] = useState<GameChoices>({
    theme: 'classic',
    role: 'detective1',
    name: lastUsername,
    withAI: true,
    length: lastLength ?? 'full',
    difficulty: last?.difficulty ?? 'normal',
  });
  const { theme, role, length } = choices;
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

  const launch = async (chosen: GameChoices) => {
    const { role, theme, withAI, length, difficulty } = chosen;
    const name = cleanName(chosen.name) || t.newPlayer;
    setChoices(chosen);
    setStep('launching');
    setRefused(false);
    launching.current?.abort();
    const attempt = new AbortController();
    launching.current = attempt;
    const nicknames = useRunnerStore.getState().squadNames[theme];
    const game = await openGame({ theme, withAI, length, difficulty }, role, attempt.signal, nicknames);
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

  const startLength = lastLength ?? 'quick';
  const playAs = (role: RoleType, theme: ThemeName = 'classic', length: GameLength = startLength) =>
    void launch({ role, name: lastUsername, theme, withAI: true, length, difficulty: 'normal' });
  const playNow = () => playAs(Math.random() < 0.5 ? 'culprit' : 'detective1');

  const { audible, toggle: toggleSound, playSound } = useTitleSound(step !== 'welcome');

  const accent = themeDef.palette.accent;
  const pageRef = useRef<HTMLDivElement>(null);
  const mainRef = useRef<HTMLElement>(null);
  useEffect(() => {
    if (pageRef.current) pageRef.current.scrollTop = 0;
    const main = mainRef.current;
    const initialFocus = main?.querySelector<HTMLElement>('[data-setup-focus]:not(:disabled)');
    if (initialFocus) initialFocus.focus();
    else if (document.activeElement === document.body) main?.focus({ preventScroll: true });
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
            <button
              type="button"
              className="setup-rulesLink setup-soundBtn"
              data-sound-toggle
              aria-label={audible ? t.sound.turnOff : t.sound.turnOn}
              title={audible ? t.sound.turnOff : t.sound.turnOn}
              onClick={toggleSound}
            >
              <Icon name={audible ? 'speaker' : 'speakerOff'} />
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
        </div>
      </header>

      <main className="setup-main" ref={mainRef} tabIndex={-1} aria-label={t.page}>
        {step === 'welcome' && (
          <Welcome
            name={lastUsername}
            city={city}
            length={startLength}
            onPlayNow={playNow}
            onPlayAs={playAs}
            onNewGame={() => setStep('setup')}
            onResume={resumePath ? () => navigate(resumePath) : undefined}
            onDaily={() => navigate('/daily')}
            onTraining={() => navigate('/training')}
          />
        )}
        {step === 'setup' && (
          <NewGame
            choices={choices}
            onChange={(change) => setChoices((current) => ({ ...current, ...change }))}
            onStart={() => void launch(choices)}
            onBack={() => setStep('welcome')}
          />
        )}
        {step === 'launching' && (
          <LaunchingScreen
            theme={themeDef}
            role={role}
            length={length}
            refused={refused}
            room={room}
            onRetry={() => void launch(choices)}
            onCancel={cancelLaunch}
          />
        )}
      </main>

      {step === 'welcome' && (
        <footer className="setup-footer">
          <button type="button" className="title-link" onClick={() => navigate('/tour')}>
            {t.title.tour}
          </button>
        </footer>
      )}
    </div>
  );
}

interface WelcomeProps {
  name: string;
  city: string | null;
  length: GameLength;
  onPlayNow: () => void;
  onPlayAs: (role: RoleType, theme?: ThemeName, length?: GameLength) => void;
  onNewGame: () => void;
  onResume?: () => void;
  onDaily: () => void;
  onTraining: () => void;
}

function Welcome({ name, city, length, onPlayNow, onPlayAs, onNewGame, onResume, onDaily, onTraining }: WelcomeProps) {
  const { title } = t;
  const [newcomer] = useState(isNewcomer);
  const resumes = onResume !== undefined;
  const swappedAt = useRef(0);
  useEffect(() => {
    if (resumes) swappedAt.current = performance.now();
  }, [resumes]);
  const resume = () => {
    // It has just taken the place of the button for a new game, which is what the player was aiming at.
    if (performance.now() - swappedAt.current > NOTICED_MS) onResume?.();
  };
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
        {onResume ? (
          <button type="button" className="setup-primaryBtn" onClick={resume}>
            {title.continue}
          </button>
        ) : (
          <button type="button" className="setup-primaryBtn" aria-describedby="title-note" onClick={onPlayNow}>
            {title.play[length]}
          </button>
        )}
        <button type="button" className="setup-ghostBtn" onClick={onNewGame}>
          {title.newGame}
        </button>
      </div>
      {!onResume && (
        <p className="title-note" id="title-note">
          {title.note(length, describeLength(length))}
        </p>
      )}
      {newcomer ? (
        <FirstCaseLink onOpen={onTraining} />
      ) : (
        <div className="title-extras">
          <button type="button" className="title-link" onClick={onDaily}>
            {title.today}
          </button>
          <MedalCabinet />
        </div>
      )}
    </div>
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
