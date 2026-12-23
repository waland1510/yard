import './case-review.css';
import type { Player } from '@yard/shared-utils';
import {
  type KeyboardEvent,
  memo,
  type PointerEvent,
  type RefObject,
  type SyntheticEvent,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import type { MapView } from '../board/use-map-view';
import type { CaseReview } from '../core/case-review';
import { CHART, type CreditNote, type PointCopy, REVIEW, type ReviewCopy } from '../core/case-review-copy';
import { SEATS } from '../core/challenge';
import { castName } from '../core/front-page-copy';
import { characterFor, type Theme, transportLabel } from '../core/theme-registry';
import { useGameStateStore } from '../stores/game-state-store';
import { columnOfRound, columnsOf, framesFor, markFor, ridesIn, type StageSize, trailTo } from './case-review-layout';
import { CaseReviewMap } from './case-review-map';
import { CaseReviewTimeline } from './case-review-timeline';
import { Icon, ticketIcon } from './icons';
import { PLAYER_COLOR, TRANSPORT_CHIP } from './tokens';

const STEP_MS = 1400;
const STILL_STEP_MS = 2200;
const MOMENT_MS = 3600;
const DRAG_SLOP_PX = 8;

export interface CaseReviewDialogProps {
  review: CaseReview;
  copy: ReviewCopy;
  players: readonly Player[];
  theme: Theme;
  onClose: () => void;
}

/** Shows Mr. X's hidden stops, so it draws nothing until the game is over. */
export function CaseReviewDialog(props: CaseReviewDialogProps) {
  const finished = useGameStateStore((s) => s.status === 'finished');
  return finished ? <CaseFile {...props} /> : null;
}

function CaseFile({ review, copy, players, theme, onClose }: CaseReviewDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const sliderRef = useRef<HTMLInputElement>(null);
  const viewRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLElement>(null);
  const roundRef = useRef<HTMLElement>(null);
  const dragFrom = useRef<{ x: number; y: number } | null>(null);
  const heading = useId();
  const caption = useId();
  const [opener] = useState(() => document.activeElement);
  const [still] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  // Before every other effect here and in the children: they measure a dialog that must already be shown.
  useLayoutEffect(() => {
    if (!dialogRef.current?.open) dialogRef.current?.showModal();
    sliderRef.current?.focus({ preventScroll: true });
    return () => {
      if (opener instanceof HTMLElement && opener.isConnected) opener.focus({ preventScroll: true });
    };
  }, [opener]);
  const stage = useStageSize(viewRef);

  const names = useMemo(() => new Map(SEATS.map((role) => [role, castName(role, players, theme)])), [players, theme]);
  const columns = useMemo(() => columnsOf(review), [review]);
  const spots = useMemo(
    () => copy.points.map(({ step }) => columnOfRound(columns, review.steps[step].round)),
    [copy, review, columns]
  );
  const marks = useMemo(
    () =>
      columns.map((_, column) => {
        for (const [index, point] of copy.points.entries()) {
          const mark = spots[index] === column ? markFor(point, review.steps) : null;
          if (mark) return mark;
        }
        return null;
      }),
    [copy, review, columns, spots]
  );
  const frames = useMemo(
    () => (stage ? framesFor(review, columns, marks, stage) : null),
    [review, columns, marks, stage]
  );

  const [at, setAt] = useState(() => spots[copy.opening] ?? columns.length - 1);
  const [playing, setPlaying] = useState(false);
  const [said, setSaid] = useState('');
  const [recentred, setRecentred] = useState<{ of: MapView; view: MapView } | null>(null);
  const [movedOn, setMovedOn] = useState<{ frame: MapView; stage: StageSize } | null>(null);
  const step = review.steps[columns[at].step];
  const round = copy.rounds[at];
  const framed = frames?.[at];
  // The map glides only to a frame it has not been given, so going back to the same one takes a copy.
  const frame = recentred && recentred.of === framed ? recentred.view : framed;
  // A new frame or a new size puts the map back where it belongs, and the same frame can come round again.
  if (movedOn && (movedOn.frame !== frame || movedOn.stage !== stage)) setMovedOn(null);
  const trail = useMemo(() => trailTo(review, at), [review, at]);
  const rides = useMemo(() => ridesIn(review, at), [review, at]);

  useEffect(() => {
    if (!playing) return;
    const hold = spots.includes(at) ? MOMENT_MS : still ? STILL_STEP_MS : STEP_MS;
    const timer = window.setTimeout(() => {
      if (at + 1 < columns.length) setAt((was) => was + 1);
      else {
        setPlaying(false);
        setSaid(`${copy.rounds[at].name}. ${copy.rounds[at].text}`);
      }
    }, hold);
    return () => window.clearTimeout(timer);
  }, [playing, at, spots, still, columns.length, copy]);

  const show = useCallback(
    (column: number, by: 'slider' | 'button') => {
      const to = Math.max(0, Math.min(columns.length - 1, column));
      const told = copy.points.filter((_, index) => spots[index] === to).map(({ title, text }) => `${title}. ${text}`);
      setPlaying(false);
      setAt(to);
      setSaid(
        [by === 'button' ? `${copy.rounds[to].name}. ${copy.rounds[to].text}` : '', ...told].filter(Boolean).join(' ')
      );
    },
    [columns.length, spots, copy]
  );
  const seek = useCallback((column: number) => show(column, 'slider'), [show]);
  const pick = useCallback((point: number) => show(spots[point], 'button'), [show, spots]);

  const toggle = () => {
    if (playing) {
      setPlaying(false);
      setSaid(`${round.name}. ${round.text}`);
      return;
    }
    setSaid('');
    setAt(at === columns.length - 1 ? 0 : at + 1);
    setPlaying(true);
  };

  const press = (event: KeyboardEvent<HTMLDialogElement>) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const target = event.target as Element;
    const onSlider = target === sliderRef.current;
    const by = onSlider ? 'slider' : 'button';
    if (event.key === 'ArrowRight' || (onSlider && event.key === 'ArrowUp')) show(at + 1, by);
    else if (event.key === 'ArrowLeft' || (onSlider && event.key === 'ArrowDown')) show(at - 1, by);
    else if (onSlider && event.key === 'Home') show(0, by);
    else if (onSlider && event.key === 'End') show(columns.length - 1, by);
    else if (onSlider && event.key === 'PageUp')
      show(Math.min(...spots.filter((spot) => spot > at), columns.length - 1), by);
    else if (onSlider && event.key === 'PageDown') show(Math.max(...spots.filter((spot) => spot < at), 0), by);
    else if (event.key === ' ' && !target.closest('button, a')) toggle();
    else return;
    event.preventDefault();
  };
  // React bubbles a dialog's close to whatever is around it.
  const close = (event: SyntheticEvent) => {
    event.stopPropagation();
    onClose();
  };
  const grasp = (event: PointerEvent) => {
    dragFrom.current = { x: event.clientX, y: event.clientY };
  };
  // A press on the map takes focus off the slider, and the keys that only it answers with it.
  const release = (event: PointerEvent) => {
    dragFrom.current = null;
    if (!(event.target as Element).closest('button')) sliderRef.current?.focus({ preventScroll: true });
  };
  const moved = () => {
    if (frame && stage) setMovedOn({ frame, stage });
  };
  const recentre = () => {
    if (framed) setRecentred({ of: framed, view: { ...framed } });
    sliderRef.current?.focus({ preventScroll: true });
  };
  const dragged = (event: PointerEvent) => {
    const from = dragFrom.current;
    if (!from || Math.hypot(event.clientX - from.x, event.clientY - from.y) < DRAG_SLOP_PX) return;
    dragFrom.current = null;
    moved();
  };
  const { ticket, double } = columns[at];

  return (
    <dialog
      ref={dialogRef}
      className="case-review"
      aria-modal="true"
      aria-labelledby={heading}
      data-theme={theme.id}
      onKeyDown={press}
      onClose={close}
    >
      <button
        type="button"
        className="review-button review-back"
        aria-label={REVIEW.back}
        onClick={() => dialogRef.current?.close()}
      >
        <span className="review-back-wide">
          <Icon name="arrowLeft" size={18} />
          {REVIEW.page}
        </span>
        <span className="review-back-narrow">
          <Icon name="close" size={20} />
        </span>
      </button>
      <div className="review-stage">
        <div
          ref={viewRef}
          className="review-view"
          onWheel={moved}
          onPointerDown={grasp}
          onPointerMove={dragged}
          onPointerUp={release}
          onPointerCancel={release}
        >
          {/* The map jumps to the first frame it is given and glides to the rest, so it waits for the stage's size. */}
          {frame && (
            <CaseReviewMap
              theme={theme}
              names={names}
              step={step}
              trail={trail}
              rides={rides}
              mark={marks[at]}
              frame={frame}
              label={REVIEW.map}
              describedBy={caption}
            />
          )}
          {movedOn && (
            <button type="button" className="review-button review-recentre" onClick={recentre}>
              <Icon name="pin" size={16} />
              {REVIEW.recentre}
            </button>
          )}
        </div>
        <MapKey belief={copy.belief} truth={copy.truth} />
      </div>
      <CaseReviewTimeline
        columns={columns}
        at={at}
        spots={spots}
        theme={theme}
        copy={copy}
        playing={playing}
        sliderRef={sliderRef}
        onSeek={seek}
      />
      <div className="review-controls">
        <button
          type="button"
          className="review-button review-step"
          aria-label={REVIEW.previous}
          aria-disabled={at === 0}
          onClick={() => show(at - 1, 'button')}
        >
          <Icon name="chevronLeft" size={22} />
        </button>
        <button type="button" className="review-button review-play" onClick={toggle}>
          <Icon name={playing ? 'pause' : 'play'} size={18} />
          {playing ? REVIEW.pause : REVIEW.play}
        </button>
        <button
          type="button"
          className="review-button review-step"
          aria-label={REVIEW.next}
          aria-disabled={at === columns.length - 1}
          onClick={() => show(at + 1, 'button')}
        >
          <Icon name="chevronRight" size={22} />
        </button>
      </div>
      <article ref={fileRef} className="review-file">
        <header className="review-head">
          <p className="review-kicker">{copy.kicker}</p>
          <h2 id={heading}>{copy.heading}</h2>
          <p className="review-standfirst">{copy.standfirst}</p>
        </header>
        <section ref={roundRef} className="review-round">
          <h3>
            {round.name}
            {ticket && (
              <span className="review-chip" style={{ color: TRANSPORT_CHIP[ticket].color }}>
                <Icon name={ticketIcon(ticket, theme.id)} size={16} />
                {transportLabel(theme, ticket)}
                {double && `, ${transportLabel(theme, 'double')}`}
              </span>
            )}
          </h3>
          <p id={caption}>{round.text}</p>
        </section>
        <p className="visually-hidden" role="status">
          {said}
        </p>
        <PointList
          points={copy.points}
          rounds={copy.rounds}
          spots={spots}
          at={at}
          panelRef={fileRef}
          pinnedRef={roundRef}
          onPick={pick}
        />
        <CreditList credits={copy.record} theme={theme} />
      </article>
    </dialog>
  );
}

function useStageSize(viewRef: RefObject<HTMLElement | null>): StageSize | null {
  const [stage, setStage] = useState<StageSize | null>(null);
  useLayoutEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    const measure = () => {
      const { clientWidth: width, clientHeight: height } = view;
      if (width === 0 || height === 0) return;
      setStage((was) => (was?.width === width && was.height === height ? was : { width, height }));
    };
    measure();
    const watcher = new ResizeObserver(measure);
    watcher.observe(view);
    return () => watcher.disconnect();
  }, [viewRef]);
  return stage;
}

const MapKey = memo(function MapKey({ belief, truth }: { belief: string; truth: string }) {
  return (
    <ul className="review-key">
      <li>
        <span className="review-key-lamp" aria-hidden="true" />
        {belief}
      </li>
      <li>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M5 5l14 14M19 5L5 19" />
        </svg>
        {truth}
      </li>
      <li>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <circle className="review-key-ring" cx="12" cy="12" r="8" />
        </svg>
        {CHART.gap}
      </li>
      <li>
        <svg viewBox="0 0 30 24" aria-hidden="true">
          <path className="review-key-reach" d="M4 12h22" />
        </svg>
        {REVIEW.reach}
      </li>
    </ul>
  );
});

interface PointListProps {
  points: readonly PointCopy[];
  rounds: ReviewCopy['rounds'];
  spots: readonly number[];
  at: number;
  panelRef: RefObject<HTMLElement | null>;
  pinnedRef: RefObject<HTMLElement | null>;
  onPick: (point: number) => void;
}

const PointList = memo(function PointList({ points, rounds, spots, at, panelRef, pinnedRef, onPick }: PointListProps) {
  const listRef = useRef<HTMLOListElement>(null);
  const current = spots.indexOf(at);
  useEffect(() => {
    const list = listRef.current;
    const panel = panelRef.current;
    const pinned = pinnedRef.current;
    if (!list || !panel || !pinned) return;
    const card = list.children[current];
    const stuck = getComputedStyle(pinned).position === 'sticky';
    if (!(card instanceof HTMLElement)) {
      if (!stuck) panel.scrollTop = 0;
      return;
    }
    list.scrollLeft = card.offsetLeft - (list.clientWidth - card.offsetWidth) / 2;
    const view = panel.getBoundingClientRect();
    const box = card.getBoundingClientRect();
    const top = view.top + (stuck ? pinned.offsetHeight : 0);
    if (box.top < top) panel.scrollTop -= top - box.top;
    else if (box.bottom > view.bottom) panel.scrollTop += Math.min(box.bottom - view.bottom, box.top - top);
  }, [current, panelRef, pinnedRef]);
  return (
    <section className="review-moments" aria-label={REVIEW.moments}>
      <h3>{REVIEW.moments}</h3>
      <ol ref={listRef}>
        {points.map(({ kind, step, title, text }, index) => (
          <li key={`${kind}-${step}`}>
            <button
              type="button"
              className="review-moment"
              aria-current={spots[index] === at ? 'true' : undefined}
              onClick={() => onPick(index)}
            >
              <span className="review-moment-no" aria-hidden="true">
                {index + 1}
              </span>
              <span className="review-moment-round">{rounds[spots[index]].name}</span>
              <strong>{title}</strong>
              <span className="review-moment-text">{text}</span>
            </button>
          </li>
        ))}
      </ol>
    </section>
  );
});

interface CreditListProps {
  credits: readonly CreditNote[];
  theme: Theme;
}

const CreditList = memo(function CreditList({ credits, theme }: CreditListProps) {
  return (
    <section className="review-credits" aria-label={REVIEW.credits}>
      <h3>{REVIEW.credits}</h3>
      <ul>
        {credits.map(({ role, name, title, text }) => (
          <li key={role} className="review-credit">
            <img
              src={characterFor(theme, role).image}
              alt=""
              width={36}
              height={36}
              style={{ borderColor: PLAYER_COLOR[role] }}
            />
            <p>
              <span className="review-credit-title">{title}</span>
              <strong>{name}</strong>
              <span>{text}</span>
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
});
