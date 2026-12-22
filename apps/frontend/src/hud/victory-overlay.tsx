import './victory-overlay.css';
import type { RoleType } from '@yard/shared-utils';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { appraise, type CaseOutcome, closeCase } from '../core/career';
import type { ChaseScore } from '../core/chase-score';
import { buildChaseStory, type ChaseStory } from '../core/chase-story';
import { resolveQualityTier } from '../core/device-surface';
import { type FrontPageCopy, writeFrontPage } from '../core/front-page-copy';
import { type Medal, medalsForGame } from '../core/medals';
import { deriveWinner } from '../core/move-validator';
import { notifications } from '../core/notification-service';
import { characterFor, getTheme, type ThemeName } from '../core/theme-registry';
import { loadCareer, useCareerStore } from '../stores/career-store';
import { useGameStateStore } from '../stores/game-state-store';
import { useMedalStore } from '../stores/medal-store';
import { useRunnerStore } from '../stores/runner-store';
import { CareerNews } from './career-card';
import { paintFrontPage } from './front-page';
import { GetawayFilm } from './getaway-film';
import { MedalCard } from './medal-card';

const MIN_LEGS_FOR_FILM = 2;
const SCORE_TAIL_MS = 9000;

export function VictoryOverlay() {
  const finished = useGameStateStore((s) => s.status === 'finished');
  return finished ? <Endgame /> : null;
}

function Endgame() {
  // Hold the final board: a late reconnect sync must not restart the film.
  const [{ players, moves, currentTurn, theme: themeId, winner: storedWinner, channel }] = useState(() =>
    useGameStateStore.getState()
  );
  const myRole = useRunnerStore((s) => s.myRole);
  const graphicsQuality = useRunnerStore((s) => s.graphicsQuality);
  const deviceType = useRunnerStore((s) => s.deviceType);
  const theme = getTheme(themeId);
  const winner: RoleType = storedWinner ?? deriveWinner(undefined, players, moves) ?? currentTurn;

  const story = useMemo(() => buildChaseStory(moves, players, winner), [moves, players, winner]);
  const copy = useMemo(() => (story ? writeFrontPage(story, players, theme) : null), [story, players, theme]);
  const medals = useMemo(() => (story && myRole ? medalsForGame(story, myRole) : []), [story, myRole]);
  const [wonBefore] = useState(() => new Set(useMedalStore.getState().won));
  useEffect(() => {
    if (!channel.startsWith('mock')) useMedalStore.getState().award(medals.map(({ id }) => id));
  }, [channel, medals]);
  const closed = useMemo(() => (story && myRole ? closeCase(channel, story, myRole) : null), [channel, story, myRole]);
  const [careerBefore] = useState(loadCareer);
  const outcome = useMemo(() => (closed ? appraise(careerBefore, closed) : null), [careerBefore, closed]);
  useEffect(() => {
    if (closed) useCareerStore.getState().file(closed);
  }, [closed]);
  const filmable = !!story && story.legs.length >= MIN_LEGS_FOR_FILM;
  const [showing, setShowing] = useState<'film' | 'page'>(() =>
    filmable && !window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'film' : 'page'
  );
  const [photo, setPhoto] = useState<HTMLCanvasElement | null>(null);
  const scoreRef = useRef<ChaseScore | null>(null);

  useEffect(() => {
    if (document.pointerLockElement) document.exitPointerLock();
    notifications.clear();
    return () => scoreRef.current?.stop();
  }, []);

  const endFilm = useCallback((still: HTMLCanvasElement | null, score: ChaseScore | null) => {
    scoreRef.current?.stop();
    scoreRef.current = score;
    score?.setMood('finale');
    score?.slam();
    window.setTimeout(() => score?.stop(), SCORE_TAIL_MS);
    setPhoto((previous) => still ?? previous);
    setShowing('page');
  }, []);

  if (!story || !copy) return null;
  const youWon = (winner === 'culprit') === (myRole === 'culprit');

  return (
    <div className="endgame" role="dialog" aria-modal="true" aria-label={copy.headline}>
      {showing === 'film' ? (
        <GetawayFilm
          story={story}
          players={players}
          theme={theme}
          quality={resolveQualityTier(graphicsQuality, deviceType)}
          onEnd={endFilm}
        />
      ) : (
        <>
          {youWon && <Confetti colors={theme.palette.confetti} />}
          <FrontPage
            copy={copy}
            story={story}
            photo={photo}
            medals={medals}
            wonBefore={wonBefore}
            outcome={outcome}
            role={myRole}
            theme={themeId}
            verdict={youWon ? 'Victory' : `${characterFor(theme, winner).name} wins`}
            onReplay={
              filmable
                ? () => {
                    scoreRef.current?.stop();
                    setShowing('film');
                  }
                : undefined
            }
          />
        </>
      )}
    </div>
  );
}

interface FrontPageProps {
  copy: FrontPageCopy;
  story: ChaseStory;
  photo: HTMLCanvasElement | null;
  medals: readonly Medal[];
  wonBefore: ReadonlySet<string>;
  outcome: CaseOutcome | null;
  role: RoleType | null;
  theme: ThemeName;
  verdict: string;
  onReplay?: () => void;
}

function FrontPage({ copy, story, photo, medals, wonBefore, outcome, role, theme, verdict, onReplay }: FrontPageProps) {
  const myName = useRunnerStore((s) => s.myName);
  const pageRef = useRef<HTMLCanvasElement>(null);
  const shareRef = useRef<HTMLButtonElement>(null);
  const navigate = useNavigate();
  const [status, setStatus] = useState('');

  useEffect(() => {
    if (pageRef.current) paintFrontPage(pageRef.current, copy, story, photo, new Date());
  }, [copy, story, photo]);
  useEffect(() => shareRef.current?.focus({ preventScroll: true }), []);

  const share = async () => {
    const blob = await new Promise<Blob | null>((resolve) => {
      if (pageRef.current) pageRef.current.toBlob(resolve, 'image/png');
      else resolve(null);
    });
    if (!blob) {
      setStatus('Could not print the front page');
      return;
    }
    const file = new File([blob], 'the-getaway.png', { type: 'image/png' });
    if (navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title: copy.masthead, text: copy.headline });
        return;
      } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') return;
      }
    }
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = file.name;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(link.href), 10_000);
    setStatus('Front page saved');
  };

  return (
    <div className="endgame-desk">
      <canvas
        ref={pageRef}
        className="endgame-page"
        role="img"
        aria-label={`${copy.masthead}. ${copy.headline}. ${copy.standfirst}. ${copy.article.join(' ')}`}
      />
      <div className="endgame-side" data-promoted={outcome?.promoted ?? false}>
        <p className="endgame-verdict">{verdict}</p>
        {outcome && role && <CareerNews outcome={outcome} seat={role} name={myName} theme={theme} />}
        {medals.length > 0 && (
          <ul className="medal-list endgame-medals" aria-label="Medals earned">
            {medals.map((medal) => (
              <MedalCard key={medal.id} medal={medal} won isNew={!wonBefore.has(medal.id)} />
            ))}
          </ul>
        )}
        <button ref={shareRef} type="button" className="endgame-button endgame-button--primary" onClick={share}>
          Share the front page
        </button>
        {onReplay && (
          <button type="button" className="endgame-button" onClick={onReplay}>
            Watch the getaway
          </button>
        )}
        <button type="button" className="endgame-button" onClick={() => navigate('/')}>
          New game
        </button>
        <p className="endgame-status" role="status">
          {status}
        </p>
      </div>
    </div>
  );
}

function Confetti({ colors }: { colors: readonly string[] }) {
  const pieces = useMemo(
    () =>
      Array.from({ length: 80 }, (_, i) => ({
        id: i,
        left: `${(i * 53 + 17) % 100}%`,
        width: 6 + ((i * 7) % 9),
        height: (6 + ((i * 7) % 9)) * 1.6,
        background: colors[i % colors.length],
        animationDelay: `${((i * 31) % 900) / 1000}s`,
        animationDuration: `${2.4 + ((i * 19) % 200) / 100}s`,
      })),
    [colors]
  );
  return (
    <div className="endgame-confetti" aria-hidden="true">
      {pieces.map(({ id, ...style }) => (
        <span key={id} style={style} />
      ))}
    </div>
  );
}
