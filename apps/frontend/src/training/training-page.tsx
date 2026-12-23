import './training.css';
import { FULL_GAME, type RoleType } from '@yard/shared-utils';
import { type CSSProperties, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { play } from '../core/audio-bus';
import { playStamp } from '../core/career-sound';
import { isRevealRound, KINGS_CROSS, neighborsOf, nodeDisplayName } from '../core/map-data';
import { speakOnRadio, warmUpRadioVoice } from '../core/radio-voice';
import { routeEffects } from '../core/sound-levels';
import { ALL_NODE_IDS } from '../game/london-coords';
import { Icon, type IconName } from '../hud/icons';
import { isServerAwake } from '../net/rest-client';
import { useRunnerStore } from '../stores/runner-store';
import { useWaitingRoom, WaitingRoom } from '../tour/waiting-room';
import { BRIEFING, CHIEF, nudgeFor, PATIENCE, PRAISE, TIP_OFFS, WELCOME } from './chief-lines';
import { ChiefPortrait } from './chief-portrait';
import {
  colleaguesMove,
  culpritMoves,
  type FirstCase,
  LESSONS,
  type Lesson,
  lamps,
  openCase,
  type Ride,
  ROOKIE,
  ROUNDS,
  ride,
  roundOf,
  standing,
  TIPS,
  type Tip,
  tipFits,
  waysTo,
} from './first-case';
import { closeFirstCase } from './first-case-record';
import { startGame } from './start-game';
import { TrainingMap } from './training-map';

type TicketKind = Ride | 'secret';

const TICKET: Record<TicketKind, { name: string; icon: IconName }> = {
  taxi: { name: 'Taxi', icon: 'cab' },
  bus: { name: 'Bus', icon: 'bus' },
  underground: { name: 'Tube', icon: 'tube' },
  secret: { name: 'Secret', icon: 'secret' },
};
const LESSON_RIDES: Partial<Record<Lesson, readonly Ride[]>> = Object.fromEntries(
  ROUNDS.map(({ lesson, answer }) => [lesson, answer.rides])
);
const LESSON_RIDE: Partial<Record<Lesson, Ride>> = { taxi: 'taxi', bus: 'bus', tube: 'underground' };

const COLLEAGUES_AFTER_MS = 1100;
const CULPRIT_AFTER_MS = 2300;
const BRIEF_AFTER_MS = 3000;
const SIGHTING_MS = 2400;
const LAMPS_MS = 2300;
const CUFFS_MS = 1600;
const NO_RIDES: readonly Ride[] = [];
const NONE: ReadonlySet<number> = new Set();
/** Room for the pins and the Palace's long name. */
const AROUND_THE_TIPS = [4, 115, 85];
const WHOLE_CITY = ALL_NODE_IDS;
const KINGS_CROSS_STREETS = (['taxi', 'bus', 'underground'] as const).flatMap((kind) => neighborsOf(KINGS_CROSS, kind));

export function TrainingPage() {
  const muted = useRunnerStore((s) => s.muted);
  const setMuted = useRunnerStore((s) => s.setMuted);
  const [attempt, setAttempt] = useState(0);
  useEffect(routeEffects, []);
  useEffect(() => {
    warmUpRadioVoice();
    const before = document.title;
    document.title = 'Your first case';
    return () => {
      document.title = before;
    };
  }, []);
  return (
    <div className="training">
      <header className="training-top">
        <Link to="/">Scotland Yard</Link>
        <button type="button" onClick={() => setMuted(!muted)} aria-pressed={!muted}>
          Sound {muted ? 'off' : 'on'}
        </button>
      </header>
      <Case key={attempt} onAgain={() => setAttempt(attempt + 1)} />
    </div>
  );
}

function useLater() {
  const timers = useRef(new Set<number>());
  useEffect(() => {
    const pending = timers.current;
    return () => {
      for (const timer of pending) window.clearTimeout(timer);
    };
  }, []);
  return useCallback((ms: number, then: () => void) => {
    timers.current.add(window.setTimeout(then, ms));
  }, []);
}

function Case({ onAgain }: { onAgain: () => void }) {
  const muted = useRunnerStore((s) => s.muted);
  const later = useLater();
  const mapRef = useRef<SVGSVGElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const firstTipRef = useRef<HTMLButtonElement>(null);
  const byKeyboard = useRef(false);
  const [started, setStarted] = useState(false);
  const [file, setFile] = useState<FirstCase>(openCase);
  const [lampsUp, setLampsUp] = useState(false);
  const [aside, setAside] = useState<string | null>(null);
  const [misses, setMisses] = useState(0);
  const [busy, setBusy] = useState(false);
  const [sighted, setSighted] = useState(false);
  const [cuffed, setCuffed] = useState(false);

  const { lesson } = file;
  const closed = lesson === 'closed';
  const ready = started && !busy && !closed;
  const briefing = closed ? null : BRIEFING[lesson];
  const line = started ? (aside ?? briefing?.says ?? PRAISE.arrest) : WELCOME;

  useEffect(() => (started && !muted ? speakOnRadio(line) : undefined), [started, muted, line]);
  useEffect(() => {
    if (cuffed) headingRef.current?.focus();
  }, [cuffed]);
  useEffect(() => {
    if (!ready || !byKeyboard.current) return;
    byKeyboard.current = false;
    if (lesson === 'tip') firstTipRef.current?.focus();
    else mapRef.current?.focus();
  }, [ready, lesson]);

  const brief = () => {
    setAside(null);
    setMisses(0);
    setBusy(false);
  };

  const start = (keyboard: boolean) => {
    byKeyboard.current = keyboard;
    play('map-open');
    setStarted(true);
  };

  const refuse = (says: string) => {
    play('invalid-move');
    setAside(says);
    setMisses(misses + 1);
  };

  const pickTip = (tip: Tip, keyboard: boolean) => {
    if (!tipFits(file, tip)) {
      refuse(TIP_OFFS[tip].nudge);
      return;
    }
    byKeyboard.current = keyboard;
    play('secret-armed');
    setBusy(true);
    setAside(PRAISE.tip);
    setLampsUp(true);
    setFile({ ...file, lesson: 'bus' });
    later(LAMPS_MS, brief);
  };

  const move = (node: number, keyboard: boolean) => {
    const round = roundOf(file);
    if (!round) return;
    const verdict = ride(file, node);
    if (!verdict.ok) {
      refuse(nudgeFor(round.lesson, node, verdict, misses + 1));
      return;
    }
    byKeyboard.current = keyboard;
    play('ride-start');
    setBusy(true);
    setAside(PRAISE[round.lesson]);
    setFile(verdict.file);
    if (verdict.file.lesson === 'closed') {
      closeFirstCase();
      play('capture');
      later(CUFFS_MS, () => {
        setCuffed(true);
        playStamp(500);
      });
      return;
    }
    const joined = colleaguesMove(verdict.file);
    const next = culpritMoves(joined);
    const surfaces = next.lesson === 'tube';
    later(COLLEAGUES_AFTER_MS, () => setFile(joined));
    later(CULPRIT_AFTER_MS, () => {
      setFile(next);
      setSighted(surfaces);
      play(surfaces ? 'reveal' : next.lesson === 'secret' ? 'secret-armed' : 'ticket-spent');
      if (surfaces) setAside(null);
    });
    later(surfaces ? CULPRIT_AFTER_MS + SIGHTING_MS : BRIEF_AFTER_MS, () => {
      setSighted(false);
      brief();
    });
  };

  const pick = (node: number, keyboard: boolean) => {
    if (lesson !== 'tip') {
      move(node, keyboard);
      return;
    }
    const tip = TIPS.find((other) => other === node);
    if (tip) pickTip(tip, keyboard);
  };

  const lit = useMemo(() => (lampsUp && !closed ? lamps(file) : NONE), [lampsUp, closed, file]);
  const destinations = useMemo(
    () =>
      ready && lesson !== 'tip'
        ? ALL_NODE_IDS.map((node) => ({ node, rides: waysTo(file, node) })).filter(({ rides }) => rides.length > 0)
        : [],
    [ready, lesson, file]
  );
  const me = standing(file);
  const focus = (() => {
    if (!started) return WHOLE_CITY;
    if (closed) return [KINGS_CROSS];
    if (sighted) return [KINGS_CROSS, ...KINGS_CROSS_STREETS];
    if (lesson === 'tip') return [me, ...TIPS, ...AROUND_THE_TIPS];
    if (lesson === 'bus' && busy) return [me, ...lit];
    if (lesson === 'secret') return [me, ...KINGS_CROSS_STREETS];
    if (lesson === 'arrest') return [me, KINGS_CROSS];
    const taught = LESSON_RIDES[lesson] ?? NO_RIDES;
    const reach = destinations.filter(({ rides }) => rides.some((way) => taught.includes(way))).map(({ node }) => node);
    return [me, ...reach, ...(lesson === 'tube' ? [KINGS_CROSS] : [])];
  })();
  const answer = roundOf(file)?.answer.to ?? null;
  const surfaced = lesson === 'tube' || closed;

  return (
    <main className="training-case" data-closed={cuffed}>
      <section className="training-radio" aria-label="Police radio">
        <div className="training-set">
          <div className="training-window">
            <ChiefPortrait key={line} line={line} />
          </div>
          <div className="training-grille">
            <strong>{CHIEF}</strong>
            {started && !closed && (
              <span className="training-progress">
                Step {LESSONS.indexOf(lesson) + 1} of {LESSONS.length - 1}
              </span>
            )}
          </div>
          <Dial step={started ? LESSONS.indexOf(lesson) + 1 : 0} />
        </div>

        {cuffed ? (
          <Ending headingRef={headingRef} onAgain={onAgain} />
        ) : (
          <>
            <div className="training-slip" data-nudge={misses > 0 && !busy}>
              {!started && <h1>Your first case</h1>}
              <p className="training-says" role="status">
                {line}
              </p>
              {ready && briefing && (
                <p className="training-task">
                  <TaskIcon lesson={lesson} />
                  {briefing.task}
                </p>
              )}
            </div>
            {!started && (
              <div className="training-actions">
                <button type="button" className="training-go" onClick={(event) => start(event.detail === 0)}>
                  Report for duty
                </button>
                <Link to="/">Skip training</Link>
              </div>
            )}
            {ready && lesson === 'tip' && (
              <ul className="training-tips">
                {TIPS.map((tip, i) => (
                  <li key={tip}>
                    <button
                      type="button"
                      ref={i === 0 ? firstTipRef : undefined}
                      data-hint={misses >= PATIENCE && tipFits(file, tip)}
                      onClick={(event) => pickTip(tip, event.detail === 0)}
                    >
                      <strong>{nodeDisplayName(tip, 'classic')}</strong>
                      {TIP_OFFS[tip].report}
                    </button>
                  </li>
                ))}
              </ul>
            )}
            {started && (
              <>
                <Trail file={file} />
                {lesson !== 'tip' && <Wallet file={file} spend={ready ? LESSON_RIDE[lesson] : undefined} />}
                <Link className="training-skip" to="/">
                  Skip training
                </Link>
              </>
            )}
          </>
        )}
      </section>

      <div className="training-board">
        <TrainingMap
          svgRef={mapRef}
          file={file}
          destinations={destinations}
          taught={LESSON_RIDES[lesson] ?? NO_RIDES}
          lit={lit}
          tips={ready && lesson === 'tip' ? TIPS : []}
          focus={focus}
          closest={closed ? 300 : 400}
          culpritShown={surfaced}
          hint={ready && misses >= PATIENCE && lesson !== 'tip' ? answer : null}
          onPick={ready ? pick : null}
        />
        {sighted && (
          <p className="training-sighted">
            <span>Mr. X sighted</span>
            King’s Cross
          </p>
        )}
        {closed && <Arrest cuffed={cuffed} />}
      </div>
    </main>
  );
}

function TaskIcon({ lesson }: { lesson: Lesson }) {
  const kind = LESSON_RIDE[lesson];
  const icon: IconName = kind ? TICKET[kind].icon : lesson === 'arrest' ? 'handcuffs' : 'torch';
  return (
    <span className="training-taskIcon" data-kind={kind ?? 'none'}>
      <Icon name={icon} size={20} />
    </span>
  );
}

function Dial({ step }: { step: number }) {
  const turn = -60 + (120 / (LESSONS.length - 1)) * Math.min(step, LESSONS.length - 1);
  return (
    <svg className="training-dial" viewBox="0 0 64 64" aria-hidden="true">
      <circle cx="32" cy="32" r="30" />
      <path d="M13 28a22 22 0 0 1 38 0" />
      <path className="training-needle" d="M32 42V13" style={{ '--turn': `${turn}deg` } as CSSProperties} />
      <circle className="training-hub" cx="32" cy="42" r="4" />
    </svg>
  );
}

/** The tickets Mr. X has left behind, one slot to a round. */
function Trail({ file }: { file: FirstCase }) {
  const his = file.moves.filter(({ role }) => role === 'culprit');
  return (
    <div className="training-trail">
      <h2>Mr. X’s tickets</h2>
      <ol>
        {ROUNDS.map(({ lesson }, i) => {
          const spent = his[i];
          const kind: TicketKind | null = spent ? (spent.secret ? 'secret' : (spent.type as Ride)) : null;
          const surfaces = isRevealRound(i + 1, FULL_GAME);
          return (
            <li key={lesson} className={kind ? `training-ticket training-ticket--${kind}` : 'training-ticket'}>
              {kind ? (
                <>
                  <Icon name={TICKET[kind].icon} size={20} />
                  {TICKET[kind].name}
                </>
              ) : (
                <>
                  {surfaces && <Icon name="eye" size={20} />}
                  {surfaces ? 'Shows up' : i + 1}
                </>
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}

function Wallet({ file, spend }: { file: FirstCase; spend?: Ride }) {
  const me = file.players.find(({ role }) => role === ROOKIE);
  if (!me) return null;
  const purse = [
    { kind: 'taxi', left: me.taxiTickets },
    { kind: 'bus', left: me.busTickets },
    { kind: 'underground', left: me.undergroundTickets },
  ] as const;
  return (
    <div className="training-wallet">
      <h2>Your tickets</h2>
      <ul>
        {purse.map(({ kind, left }) => (
          <li key={kind} data-kind={kind} data-spend={spend === kind}>
            <Icon name={TICKET[kind].icon} size={20} />
            {TICKET[kind].name}
            <b key={left}>{left}</b>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Arrest({ cuffed }: { cuffed: boolean }) {
  return (
    <div className="training-arrest" data-cuffed={cuffed} aria-hidden="true">
      {cuffed && (
        <div className="training-mugshot">
          <img src="/images/culprit.png" alt="" />
          <div className="training-bars" />
          <span className="training-stamp">Nicked</span>
        </div>
      )}
    </div>
  );
}

function Ending({
  headingRef,
  onAgain,
}: {
  headingRef: React.RefObject<HTMLHeadingElement | null>;
  onAgain: () => void;
}) {
  const navigate = useNavigate();
  const [seat, setSeat] = useState<RoleType | null>(null);
  const [refused, setRefused] = useState(false);
  const leaving = useRef<AbortController | null>(null);
  const room = useWaitingRoom(seat !== null);
  useEffect(() => {
    // Wakes the server before the player has chosen a side.
    void isServerAwake();
    return () => leaving.current?.abort();
  }, []);
  const begin = async (role: RoleType) => {
    const attempt = new AbortController();
    leaving.current = attempt;
    setSeat(role);
    setRefused(false);
    const address = await startGame(role, attempt.signal);
    if (attempt.signal.aborted) return;
    if (address) {
      room.admit(() => navigate(address));
      return;
    }
    setSeat(null);
    setRefused(true);
  };
  return (
    <div className="training-ending">
      <div className="training-slip">
        <h1 ref={headingRef} tabIndex={-1}>
          You nicked him!
        </h1>
        <p className="training-says">
          Arrested at King’s Cross, by bus. Not bad, Rookie. I’ve already told everyone I trained you.
        </p>
      </div>
      <div className="training-actions">
        <button type="button" className="training-go" disabled={seat !== null} onClick={() => begin(ROOKIE)}>
          {seat === ROOKIE ? 'Calling the squad…' : 'Play a real game'}
          <small>As a detective, against a craftier Mr. X</small>
        </button>
        <button type="button" className="training-plain" disabled={seat !== null} onClick={() => begin('culprit')}>
          {seat === 'culprit' ? 'Packing a disguise…' : 'Be Mr. X instead'}
          <small>Five detectives are after you</small>
        </button>
        {refused && <p role="alert">The Yard couldn’t open your case. Please try again.</p>}
        <p>
          <button type="button" className="training-again" onClick={onAgain}>
            Play it again
          </button>
          <Link to="/">Title screen</Link>
        </p>
      </div>
      <WaitingRoom
        room={room}
        leaveLabel="Back"
        onLeave={() => {
          leaving.current?.abort();
          setSeat(null);
        }}
      />
    </div>
  );
}
