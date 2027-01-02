import './victory-overlay.css';
import './confetti-cuts.css';
import type { GameRules, Move, Player, RoleType } from '@yard/shared-utils';
import { type ReactNode, useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { appraise, type CaseOutcome, closeCase } from '../core/career';
import { careerHighlights } from '../core/career-awards';
import { buildCaseReview } from '../core/case-review';
import { REVIEW, writeReviewCopy } from '../core/case-review-copy';
import { CASE_REVIEW_DEMO, CASE_REVIEW_DEMO_CHANNEL } from '../core/case-review-demo';
import { personOnBoard } from '../core/cast';
import {
  type Challenge,
  challengeText,
  challengeUrl,
  type Duel,
  duelLine,
  readStarts,
  roundsSurvived,
  settleDuel,
} from '../core/challenge';
import type { ChaseScore } from '../core/chase-score';
import { buildChaseStory, type ChaseStory } from '../core/chase-story';
import { resolveQualityTier } from '../core/device-surface';
import { type FrontPageCopy, writeFrontPage } from '../core/front-page-copy';
import { GETAWAY_DEMO_CHANNEL, GETAWAY_DEMO_STARTS } from '../core/getaway-demo';
import { type KeepsakeKind, keepsakeFor } from '../core/keepsake';
import { type Medal, medalsForGame } from '../core/medals';
import { chaptersCleared, withinLimit } from '../core/midnight';
import { deriveWinner } from '../core/move-validator';
import { notifications } from '../core/notification-service';
import { SHOWS } from '../core/radio-lines';
import { type ConfettiCut, characterFor, getTheme, type Theme, type ThemeName } from '../core/theme-registry';
import { wording } from '../i18n/wording';
import { latestCareer, useCareerStore } from '../stores/career-store';
import { gameNote, noteGame } from '../stores/challenge-store';
import { selectRules, useGameStateStore } from '../stores/game-state-store';
import { useMedalStore } from '../stores/medal-store';
import { currentChapter } from '../stores/midnight-attempt';
import { selectActiveSurface, useRunnerStore } from '../stores/runner-store';
import { CareerNews } from './career-card';
import { CareerHighlights } from './career-highlights';
import { CaseReviewDialog } from './case-review';
import { EndingCard } from './ending-card';
import { paintFrontPage } from './front-page';
import { GetawayFilm } from './getaway-film';
import { KEEPSAKE_COPY, KeepsakeDialog } from './keepsake';
import { LiveEnding } from './live-ending';
import { MedalCard } from './medal-card';
import { MidnightReport } from './midnight-report';
import { OrderComplete, type OrderNews, useOrderNews, useOrderWatch } from './order-complete';
import { Rematch } from './rematch';
import { savePicture } from './save-picture';
import { SeasonDone, type SeasonNews, useSeasonNews, useSeasonWatch } from './season-mission';
import { WardrobeNews } from './wardrobe-news';

const t = wording().endgame.page;

const MIN_LEGS_FOR_FILM = 2;
const SCORE_TAIL_MS = 9000;
/** The last piece takes 1.4 s to glide to its stop, and the eye needs a moment more to see who it met. */
const LAST_MOVE_MS = 2400;
const DEMO_STARTS: ReadonlyMap<string, readonly number[]> = new Map([
  [GETAWAY_DEMO_CHANNEL, GETAWAY_DEMO_STARTS],
  [CASE_REVIEW_DEMO_CHANNEL, CASE_REVIEW_DEMO.starts],
]);

/** The reconstruction is an extra: a chase it cannot be made from goes without the button, and keeps its end screen. */
function caseFile(moves: readonly Move[], players: readonly Player[], rules: GameRules, channel: string, theme: Theme) {
  try {
    const review = buildCaseReview(moves, players, rules);
    return review && { review, copy: writeReviewCopy(review, { channel, players, theme }) };
  } catch {
    return null;
  }
}

export function VictoryOverlay() {
  const finished = useGameStateStore((s) => s.status === 'finished');
  const underWay = useGameStateStore((s) => s.status === 'active' && s.players.length > 0);
  const [watched, setWatched] = useState(false);
  if (underWay && !watched) setWatched(true);
  const channel = useGameStateStore((s) => s.channel);
  const starts = useGameStateStore((s) => readStarts(s.players, s.moves)?.join('-') ?? '');
  useEffect(() => {
    if (starts && !channel.startsWith('mock')) noteGame(channel, { starts: starts.split('-').map(Number) });
  }, [channel, starts]);
  useOrderWatch();
  useSeasonWatch();
  return finished ? <Endgame watched={watched} /> : null;
}

interface EndgameProps {
  /** This page saw the chase go on, so its last move may only just have been made. */
  watched: boolean;
}

function Endgame({ watched }: EndgameProps) {
  // Hold the final board: a late reconnect sync must not restart the film.
  const [{ players, moves, currentTurn, theme: themeId, winner: storedWinner, channel }] = useState(() =>
    useGameStateStore.getState()
  );
  const myRole = useRunnerStore((s) => s.myRole);
  const graphicsQuality = useRunnerStore((s) => s.graphicsQuality);
  const deviceType = useRunnerStore((s) => s.deviceType);
  const theme = getTheme(themeId);
  const show = SHOWS[theme.id];
  const rules = selectRules({ channel });
  const winner: RoleType = storedWinner ?? deriveWinner(undefined, players, moves, rules) ?? currentTurn;

  const story = useMemo(() => buildChaseStory(moves, players, winner, rules), [moves, players, winner, rules]);
  const [note] = useState(() => {
    const starts = DEMO_STARTS.get(channel);
    return starts ? { channel, starts } : gameNote(channel);
  });
  const rival = myRole === 'culprit' ? note.rival : undefined;
  const copy = useMemo(
    () => (story ? writeFrontPage(story, players, theme, rival) : null),
    [story, players, theme, rival]
  );
  const medals = useMemo(() => (story && myRole ? medalsForGame(story, myRole) : []), [story, myRole]);
  const [wonBefore] = useState(() => new Set(useMedalStore.getState().won));
  useEffect(() => {
    if (!channel.startsWith('mock')) useMedalStore.getState().award(medals.map(({ id }) => id));
  }, [channel, medals]);
  const [careerBefore] = useState(latestCareer);
  const chapter = useMemo(() => {
    const attempt = currentChapter(channel, myRole, themeId);
    return attempt && attempt.number <= chaptersCleared(careerBefore) + 1 ? attempt : undefined;
  }, [channel, myRole, themeId, careerBefore]);
  const closed = useMemo(() => {
    if (!story || !myRole) return null;
    const record = closeCase(channel, story, myRole);
    const cleared = chapter && record.won && withinLimit(chapter, moves);
    return { ...record, theme: themeId, ...(cleared && { midnight: chapter.number }) };
  }, [channel, story, myRole, themeId, chapter, moves]);
  const outcome = useMemo(() => (closed ? appraise(careerBefore, closed) : null), [careerBefore, closed]);
  useEffect(() => {
    if (closed) useCareerStore.getState().file(closed);
  }, [closed]);
  const highlights = useMemo(() => outcome && careerHighlights(careerBefore, outcome.record), [careerBefore, outcome]);
  const seenBefore = careerBefore.some((game) => game.channel === channel);
  const orders = useOrderNews({ channel, story, moves, role: myRole, theme: themeId, seenBefore });
  const seasonal = useSeasonNews({ channel, story, moves, role: myRole, theme: themeId, seenBefore });
  const filmable = !!story && story.legs.length >= MIN_LEGS_FOR_FILM;
  const [showing, setShowing] = useState<'board' | 'card' | 'film' | 'page'>(() =>
    watched && selectActiveSurface(useRunnerStore.getState()) === 'map' ? 'board' : 'card'
  );
  useEffect(() => {
    if (showing !== 'board') return;
    const timer = window.setTimeout(() => setShowing('card'), LAST_MOVE_MS);
    return () => window.clearTimeout(timer);
  }, [showing]);
  const [onPageYet, setOnPageYet] = useState(false);
  const [photo, setPhoto] = useState<HTMLCanvasElement | null>(null);
  const scoreRef = useRef<ChaseScore | null>(null);
  const scoreTailRef = useRef<number | undefined>(undefined);

  const stopScore = useCallback(() => {
    window.clearTimeout(scoreTailRef.current);
    scoreTailRef.current = undefined;
    scoreRef.current?.stop();
  }, []);

  useEffect(() => {
    if (document.pointerLockElement) document.exitPointerLock();
    notifications.clear();
    return stopScore;
  }, [stopScore]);

  const endFilm = useCallback(
    (still: HTMLCanvasElement | null, score: ChaseScore | null) => {
      stopScore();
      scoreRef.current = score;
      score?.setMood('finale');
      score?.slam();
      scoreTailRef.current = window.setTimeout(() => {
        scoreTailRef.current = undefined;
        score?.stop();
      }, SCORE_TAIL_MS);
      setPhoto((previous) => still ?? previous);
      setShowing('page');
      setOnPageYet(true);
    },
    [stopScore]
  );

  const openPage = useCallback(() => {
    setShowing('page');
    setOnPageYet(true);
  }, []);
  const openFilm = useCallback(() => setShowing('film'), []);

  const file = useMemo(
    () => (filmable && onPageYet ? caseFile(moves, players, rules, channel, theme) : null),
    [filmable, onPageYet, moves, players, rules, channel, theme]
  );
  const [reviewing, setReviewing] = useState(false);
  const openReview = useCallback(() => {
    stopScore();
    setReviewing(true);
  }, [stopScore]);
  const closeReview = useCallback(() => setReviewing(false), []);
  const keepsake = keepsakeFor(theme.id);
  const [admiring, setAdmiring] = useState(false);
  const closeKeepsake = useCallback(() => setAdmiring(false), []);

  if (!story || !copy || showing === 'board') return null;
  const youWon = (winner === 'culprit') === (myRole === 'culprit');
  const rematch =
    chapter && outcome ? (
      <MidnightReport chapter={chapter} moves={moves} cleared={outcome.record.midnight === chapter.number} />
    ) : (
      <Rematch channel={channel} theme={theme} role={myRole} />
    );
  const rounds = roundsSurvived(story.legs.length, story.captor !== null, rules);

  return (
    <div className="endgame" data-showing={showing} role="dialog" aria-modal="true" aria-label={copy.headline}>
      {showing === 'card' ? (
        <EndingCard
          story={story}
          players={players}
          moves={moves}
          theme={theme}
          won={myRole && youWon}
          highlights={highlights && outcome && <CareerHighlights news={highlights} summary={outcome} />}
          onFilm={filmable ? openFilm : undefined}
          onPage={openPage}
          rematch={rematch}
        />
      ) : showing === 'film' ? (
        <GetawayFilm
          story={story}
          players={players}
          theme={theme}
          quality={resolveQualityTier(graphicsQuality, deviceType)}
          onEnd={endFilm}
        />
      ) : (
        <>
          {youWon && <Confetti colors={theme.palette.confetti} cuts={theme.palette.confettiCuts} />}
          <FrontPage
            copy={copy}
            story={story}
            photo={photo}
            medals={medals}
            wonBefore={wonBefore}
            outcome={outcome}
            highlights={highlights && <CareerHighlights news={highlights} />}
            orders={orders}
            seasonal={seasonal}
            role={myRole}
            rematch={rematch}
            theme={themeId}
            broadcast={show && <LiveEnding story={story} theme={theme} show={show} />}
            duel={rival && { line: duelLine(rival, rounds, rules), outcome: settleDuel(rival, rounds) }}
            dare={myRole === 'culprit' && note.starts ? { rounds, starts: note.starts } : undefined}
            verdict={story.cornered ? t.cornered : youWon ? t.victory : t.wins(personOnBoard(winner, players, theme))}
            onReplay={
              filmable
                ? () => {
                    stopScore();
                    setShowing('film');
                  }
                : undefined
            }
            review={file ? { hook: file.copy.hook, open: openReview } : undefined}
            keepsake={keepsake && story.legs.length > 0 ? { kind: keepsake, open: () => setAdmiring(true) } : undefined}
          />
          {keepsake && admiring && (
            <KeepsakeDialog kind={keepsake} story={story} players={players} theme={theme} onClose={closeKeepsake} />
          )}
          {reviewing && file && (
            <CaseReviewDialog
              review={file.review}
              copy={file.copy}
              players={players}
              theme={theme}
              onClose={closeReview}
            />
          )}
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
  highlights: ReactNode;
  orders: OrderNews | null;
  seasonal: SeasonNews | null;
  role: RoleType | null;
  rematch: ReactNode;
  theme: ThemeName;
  verdict: string;
  /** The end of the show, in the world that is on television. */
  broadcast: ReactNode;
  duel?: { line: string; outcome: Duel };
  /** What a friend needs to try the same escape. Missing when this device never saw the start. */
  dare?: Pick<Challenge, 'rounds' | 'starts'>;
  onReplay?: () => void;
  /** Missing when the chase was too short to reconstruct, or cannot be reconstructed honestly. */
  review?: { hook: string; open: () => void };
  /** Only the worlds that make one. */
  keepsake?: { kind: KeepsakeKind; open: () => void };
}

function FrontPage({
  copy,
  story,
  photo,
  medals,
  wonBefore,
  outcome,
  highlights,
  orders,
  seasonal,
  role,
  rematch,
  theme,
  verdict,
  broadcast,
  duel,
  dare,
  onReplay,
  review,
  keepsake,
}: FrontPageProps) {
  const myName = useRunnerStore((s) => s.myName);
  const reviewLabel = useId();
  const reviewHook = useId();
  const pageRef = useRef<HTMLCanvasElement>(null);
  const shareRef = useRef<HTMLButtonElement>(null);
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
      setStatus(t.notPrinted);
      return;
    }
    const outcome = await savePicture(blob, 'the-getaway.png', { title: copy.masthead, text: copy.headline });
    if (outcome === 'saved') setStatus(t.saved);
  };

  const challenge = async ({ rounds, starts }: Pick<Challenge, 'rounds' | 'starts'>) => {
    const fugitive = characterFor(getTheme(theme), 'culprit').name;
    const text = challengeText(rounds, theme, story.rules);
    const url = challengeUrl(window.location.origin, {
      from: myName.trim() || fugitive,
      rounds,
      starts,
      theme,
      length: story.rules.length,
    });
    try {
      if (navigator.share) await navigator.share({ text, url });
      else {
        await navigator.clipboard.writeText(`${text} ${url}`);
        setStatus(t.challengeCopied);
      }
    } catch (error) {
      if (!(error instanceof DOMException && error.name === 'AbortError')) setStatus(t.challengeFailed);
    }
  };

  return (
    <div className="endgame-desk">
      <div className="endgame-sheet">
        <canvas
          ref={pageRef}
          className="endgame-page"
          role="img"
          aria-label={`${copy.masthead}. ${copy.headline}. ${copy.standfirst}. ${copy.article.join(' ')}`}
        />
        <WardrobeNews
          outcome={outcome}
          medals={medals}
          wonBefore={wonBefore}
          season={seasonal?.disguise}
          theme={theme}
        />
      </div>
      <div className="endgame-side" data-promoted={outcome?.promoted ?? false}>
        <p className="endgame-verdict">{verdict}</p>
        {broadcast}
        {duel && (
          <p className="endgame-duel" data-outcome={duel.outcome}>
            {duel.line}
          </p>
        )}
        {outcome && role && <CareerNews outcome={outcome} seat={role} name={myName} theme={theme} />}
        {highlights}
        {orders && <OrderComplete news={orders} />}
        {seasonal && <SeasonDone news={seasonal} quiet={orders !== null} />}
        {medals.length > 0 && (
          <ul className="medal-list endgame-medals" aria-label={t.medals}>
            {medals.map((medal) => (
              <MedalCard key={medal.id} medal={medal} won isNew={!wonBefore.has(medal.id)} />
            ))}
          </ul>
        )}
        <button ref={shareRef} type="button" className="endgame-button endgame-button--primary" onClick={share}>
          {t.share}
        </button>
        {dare && (
          <button type="button" className="endgame-button endgame-button--dare" onClick={() => void challenge(dare)}>
            {t.challenge}
          </button>
        )}
        {review && (
          <button
            type="button"
            className="endgame-button endgame-button--review"
            aria-labelledby={reviewLabel}
            aria-describedby={review.hook ? reviewHook : undefined}
            onClick={({ currentTarget }) => {
              currentTarget.focus({ preventScroll: true });
              review.open();
            }}
          >
            <span id={reviewLabel}>{REVIEW.open}</span>
            {review.hook && <small id={reviewHook}>{review.hook}</small>}
          </button>
        )}
        {keepsake && (
          <button
            type="button"
            className="endgame-button endgame-button--keepsake"
            onClick={({ currentTarget }) => {
              currentTarget.focus({ preventScroll: true });
              keepsake.open();
            }}
          >
            {KEEPSAKE_COPY[keepsake.kind].open}
          </button>
        )}
        {onReplay && (
          <button type="button" className="endgame-button" onClick={onReplay}>
            {t.watch}
          </button>
        )}
        {rematch}
        <p className="endgame-status" role="status">
          {status}
        </p>
      </div>
    </div>
  );
}

function Confetti({ colors, cuts }: { colors: readonly string[]; cuts: readonly ConfettiCut[] }) {
  const pieces = useMemo(
    () =>
      Array.from({ length: 80 }, (_, i) => ({
        id: i,
        cut: cuts[i % cuts.length],
        left: `${(i * 53 + 17) % 100}%`,
        width: 6 + ((i * 7) % 9),
        ...(cuts[i % cuts.length] === 'paper' && { height: (6 + ((i * 7) % 9)) * 1.6 }),
        background: colors[i % colors.length],
        animationDelay: `${((i * 31) % 900) / 1000}s`,
        animationDuration: `${2.4 + ((i * 19) % 200) / 100}s`,
      })),
    [colors, cuts]
  );
  return (
    <div className="endgame-confetti" aria-hidden="true">
      {pieces.map(({ id, cut, ...style }) => (
        <span key={id} data-cut={cut} style={style} />
      ))}
    </div>
  );
}
