import './daily-page.css';
import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { play } from '../core/audio-bus';
import { totalsOf } from '../core/casebook';
import { placeOf } from '../core/chase-story';
import {
  caseNumberOn,
  type DailyCase,
  dailyCase,
  dateOfCase,
  PRACTICE_CASES,
  PRACTICE_FROM,
  possibleHideouts,
  RAIDS,
  searchAreas,
  stopsBetween,
  type Ticket,
} from '../core/daily-case';
import { evidenceCopy, shareText } from '../core/daily-share';
import { verdictLine } from '../core/daily-verdict';
import { nodeDisplayName } from '../core/map-data';
import { routeEffects } from '../core/sound-levels';
import { isClosed, useDailyStore } from '../stores/daily-store';
import { useRunnerStore } from '../stores/runner-store';
import { CasebookPage } from './casebook-page';
import { EvidenceCard } from './evidence-card';
import { LampMap } from './lamp-map';

const loadFilm = () => import('../hud/sighting-film');
const SightingFilm = lazy(async () => ({ default: (await loadFilm()).SightingFilm }));

const TICKET_NAME: Record<Ticket, string> = { taxi: 'Taxi', bus: 'Bus', underground: 'Tube', secret: 'Secret' };
const COUNT = ['no', 'one', 'two', 'three', 'four', 'five'];
const randomCase = () => `/daily?practice=${Math.floor(Math.random() * PRACTICE_CASES)}`;
const casebookAt = (number: number) => `/daily?casebook${number < PRACTICE_FROM ? `=${number}` : ''}`;
const places = (count: number) => (count === 1 ? '1 place' : `${count} places`);
function narrowed(before: number, after: number): string {
  if (after === 1) return 'Only one lamp still burning. Go and get him.';
  return before === after
    ? `Nothing new there. Still ${after} left.`
    : `That rules out ${places(before - after)}. ${after} left.`;
}
const NO_UNITS: readonly never[] = [];

const where = (node: number) => {
  const place = placeOf(node);
  return place.exact ? place.name : `${nodeDisplayName(node)}, near ${place.name}`;
};
const away = (stops: number) => (stops === 1 ? 'one stop away' : `${stops} stops away`);

function useToday(): number {
  const [today, setToday] = useState(() => caseNumberOn(new Date()));
  useEffect(() => {
    const check = () => setToday(caseNumberOn(new Date()));
    const timer = window.setInterval(check, 30_000);
    document.addEventListener('visibilitychange', check);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', check);
    };
  }, []);
  return today;
}

export function DailyPage() {
  const today = useToday();
  const [params] = useSearchParams();
  const asked = Number(params.get('case'));
  const latest = import.meta.env.DEV ? Number.POSITIVE_INFINITY : today;
  const daily = Number.isInteger(asked) && asked >= 1 && asked <= latest ? asked : Math.max(1, today);
  const reading = params.has('casebook');
  const practice = params.get('practice');
  const number = practice && /^\d{1,5}$/.test(practice) ? PRACTICE_FROM + Number(practice) : daily;
  const muted = useRunnerStore((s) => s.muted);
  const setMuted = useRunnerStore((s) => s.setMuted);
  const [opened, setOpened] = useState<number | null>(null);
  const open = useDailyStore((s) => s.open);

  useEffect(routeEffects, []);
  useEffect(() => {
    open(number, number === today);
    setOpened(number);
  }, [open, number, today]);
  useEffect(() => {
    const before = document.title;
    if (reading) document.title = 'Your casebook: Daily Mr. X';
    else document.title = number >= PRACTICE_FROM ? 'Mr. X practice case' : `Daily Mr. X No. ${number}`;
    return () => {
      document.title = before;
    };
  }, [number, reading]);

  const file = useMemo(() => dailyCase(number), [number]);
  return (
    <div className="daily">
      <header className="daily-top">
        <Link to="/" className="daily-home">
          Scotland Yard
        </Link>
        <nav className="daily-nav">
          {reading ? <Link to="/daily">Today’s case</Link> : <Link to={casebookAt(number)}>Casebook</Link>}
          <button type="button" onClick={() => setMuted(!muted)} aria-pressed={!muted}>
            Sound {muted ? 'off' : 'on'}
          </button>
        </nav>
      </header>
      {opened === number &&
        (reading ? (
          <CasebookPage today={today} returnTo={Number(params.get('casebook'))} />
        ) : (
          <CaseFile key={number} file={file} />
        ))}
    </div>
  );
}

function CaseFile({ file }: { file: DailyCase }) {
  const raids = useDailyStore((s) => s.raids);
  const raid = useDailyStore((s) => s.raid);
  const closed = isClosed(file, raids);
  const caught = raids.includes(file.hideout);
  const steps = file.tickets.length;
  const areas = useMemo(() => searchAreas(file.start, file.tickets), [file]);
  const practising = file.number >= PRACTICE_FROM;
  const trail = file.tickets.map((ticket, i) => ({ ticket, leg: i + 1 }));
  const [followed, setFollowed] = useState(raids.length > 0 ? steps : 0);
  const [heard, setHeard] = useState(raids.length);
  const [news, setNews] = useState('');
  const onTrail = !closed && followed < steps;
  const remaining = (misses: readonly number[], witnesses: number) => {
    const spoken = file.witnesses.slice(0, witnesses);
    return new Set([...possibleHideouts(file, misses)].filter((node) => spoken.every(({ fits }) => fits(node))));
  };
  const possible = remaining(raids, heard);
  const waiting = !closed && !onTrail && possible.size > 1 && heard < Math.min(raids.length + 1, file.witnesses.length);

  /** An earlier ticket being looked at again. */
  const [step, setStep] = useState<number | null>(null);
  const shownStep = onTrail ? followed : (step ?? (closed || raids.length > 0 || heard > 0 ? null : steps));

  const [selected, setSelected] = useState<number | null>(null);
  const [filming, setFilming] = useState(false);
  const endFilm = useCallback(() => setFilming(false), []);
  useEffect(() => {
    if (raids.length > 0) void loadFilm();
  }, [raids.length]);

  const pick = useCallback((node: number) => {
    setStep(null);
    setSelected(node);
  }, []);
  const follow = () => {
    play('ticket-spent');
    setFollowed(followed + 1);
    setNews(`He could be in ${places(areas[followed + 1].size)}.`);
  };
  const question = () => {
    const left = remaining(raids, heard + 1);
    play('secret-armed');
    setHeard(heard + 1);
    setStep(null);
    setNews(narrowed(possible.size, left.size));
    if (selected !== null && !left.has(selected)) setSelected(null);
  };
  const makeRaid = () => {
    if (selected === null) return;
    const last = selected === file.hideout || raids.length === RAIDS - 1;
    play(last ? 'ride-start' : 'invalid-move');
    raid(file, selected);
    setSelected(null);
    if (last) setFilming(true);
    else {
      const left = remaining([...raids, selected], heard);
      setNews(`Not there. ${narrowed(possible.size, left.size)}`);
    }
  };
  const lookBack = (to: number) => {
    if (onTrail) {
      if (to > followed) follow();
      return;
    }
    setSelected(null);
    setStep(step === to ? null : to);
  };

  const lit = shownStep === null ? possible : areas[shownStep];
  const leg = useMemo(
    () => (shownStep ? { from: areas[shownStep - 1], ticket: file.tickets[shownStep - 1] } : null),
    [shownStep, areas, file]
  );
  const revealed = closed && !filming;
  const fileRef = useRef<HTMLElement>(null);
  useEffect(() => {
    if (revealed && fileRef.current) fileRef.current.scrollTop = 0;
  }, [revealed]);
  return (
    <main className="daily-case">
      <div className="daily-map">
        <LampMap
          start={file.start}
          lit={lit}
          leg={leg}
          raids={raids}
          hideout={file.hideout}
          selected={selected}
          route={revealed && step === null ? file.route : null}
          onPick={closed || onTrail || step !== null ? null : pick}
        />
      </div>

      <section ref={fileRef} className="daily-file" aria-label="Case file">
        <p className="daily-number">
          {practising ? 'Practice case' : `Case No. ${file.number}`}
          <span>
            {practising
              ? 'Just for fun'
              : dateOfCase(file.number).toLocaleDateString('en-GB', {
                  weekday: 'long',
                  day: 'numeric',
                  month: 'long',
                  timeZone: 'UTC',
                })}
          </span>
        </p>
        {revealed ? <Verdict file={file} caught={caught} onFilm={() => setFilming(true)} /> : <h1>Where is Mr. X?</h1>}
        <p className="daily-brief">
          Last seen at <strong>{nodeDisplayName(file.start)}</strong>. Since then he has used {COUNT[steps]} tickets:
        </p>
        <ol className="daily-tickets">
          {trail.map(({ ticket, leg: number }) => (
            <li key={number}>
              <button
                type="button"
                className={`daily-ticket daily-ticket--${ticket}`}
                aria-pressed={shownStep === number}
                data-next={onTrail && number === followed + 1}
                data-played={number <= followed}
                aria-label={`Ticket ${number}, ${TICKET_NAME[ticket]}. Show where it could have taken him`}
                onClick={() => lookBack(number)}
              >
                {TICKET_NAME[ticket]}
              </button>
            </li>
          ))}
        </ol>

        {!closed && (
          <div className="daily-action">
            {onTrail && (
              <button type="button" className="daily-raid" onClick={follow}>
                Follow the {TICKET_NAME[file.tickets[followed]].toLowerCase()}
                {file.tickets[followed] === 'secret' && ' ticket'}
              </button>
            )}
            {!onTrail && (selected !== null || !waiting) && (
              <button type="button" className="daily-raid" disabled={selected === null} onClick={makeRaid}>
                {selected === null ? 'Tap a lit lamp to raid it' : `Raid ${nodeDisplayName(selected)}`}
              </button>
            )}
            {waiting && (
              <button type="button" className={selected === null ? 'daily-raid' : 'daily-plain'} onClick={question}>
                Question {heard === 0 ? 'a' : 'another'} witness
              </button>
            )}
            <p role="status">{news || 'Follow his tickets to light up everywhere he could be.'}</p>
            {!onTrail && (
              <p className="daily-left">
                {RAIDS - raids.length} {RAIDS - raids.length === 1 ? 'raid' : 'raids'} left. Lose them all and he’s
                gone.
              </p>
            )}
            {!onTrail && (
              <label className="daily-list">
                Choose a stop from a list
                <select value={selected ?? ''} onChange={(event) => pick(Number(event.target.value))}>
                  <option value="" disabled>
                    Lit lamps
                  </option>
                  {[...possible]
                    .sort((a, b) => a - b)
                    .map((node) => (
                      <option key={node} value={node}>
                        {where(node)}
                      </option>
                    ))}
                </select>
              </label>
            )}
          </div>
        )}
        <Evidence file={file} raids={raids} heard={closed ? raids.length : heard} />
        {!closed && raids.length === 0 && (
          <p className="daily-help">
            {practising ? (
              <>
                A random case that doesn’t count towards your streak. <Link to="/daily">Today’s case</Link>
              </>
            ) : (
              <>
                One case a day, the same for everyone, with a new one at midnight.{' '}
                <Link to={randomCase()}>Play a random case</Link>
              </>
            )}
          </p>
        )}
      </section>

      {filming && (
        <Suspense fallback={null}>
          <Arrest file={file} caught={caught} raids={raids.length} onDone={endFilm} />
        </Suspense>
      )}
    </main>
  );
}

/** What each miss told us and what each witness said, newest first. */
function Evidence({ file, raids, heard }: { file: DailyCase; raids: readonly number[]; heard: number }) {
  const misses = raids.filter((node) => node !== file.hideout);
  const entries = [null, ...misses]
    .map((missed, i) => ({ missed, witness: i < heard ? file.witnesses[i] : undefined, order: i }))
    .filter(({ missed, witness }) => missed !== null || witness)
    .reverse();
  if (entries.length === 0) return null;
  return (
    <ol className="daily-evidence" aria-live="polite">
      {entries.map(({ missed, witness, order }) => {
        const stops = missed === null ? 0 : stopsBetween(missed, file.hideout);
        return (
          <li key={order}>
            {missed !== null && (
              <p className="daily-miss">
                <span className="daily-heat" data-heat={Math.min(4, stops)}>
                  {stops}
                </span>
                {nodeDisplayName(missed)} was empty. He’s {away(stops)}.
              </p>
            )}
            {witness && <blockquote>“{witness.says}”</blockquote>}
          </li>
        );
      })}
    </ol>
  );
}

function Arrest({
  file,
  caught,
  raids,
  onDone,
}: {
  file: DailyCase;
  caught: boolean;
  raids: number;
  onDone: () => void;
}) {
  const place = placeOf(file.hideout);
  const name = place.exact ? `at ${place.name}` : `near ${place.name}`;
  const [dispatch] = useState(() =>
    caught
      ? ['All units, all units.', `We have him ${name}.`, 'Good work, detective.']
      : ['All units, stand down.', `He was ${name} all along.`, 'He’s in the wind.']
  );
  const last = file.tickets[file.tickets.length - 1];
  return (
    <SightingFilm
      node={file.hideout}
      themeId="classic"
      transport={last === 'secret' ? null : last}
      dispatch={dispatch}
      band="Police band"
      corner={`Case No. ${file.number}`}
      kicker={caught ? 'Gotcha, Mr. X' : 'He got away'}
      headline={place.exact ? place.name : `Near ${place.name}`}
      facts={[
        ...(place.exact ? [] : [nodeDisplayName(file.hideout)]),
        caught ? `Caught on raid ${raids} of ${RAIDS}` : `${RAIDS} raids, no arrest`,
      ]}
      units={NO_UNITS}
      onDone={onDone}
    />
  );
}

function untilMidnight(): string {
  const now = new Date();
  const minutes = Math.ceil(
    (new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1).getTime() - now.getTime()) / 60_000
  );
  return minutes >= 60 ? `${Math.floor(minutes / 60)}h ${minutes % 60}m` : `${minutes}m`;
}

function Verdict({ file, caught, onFilm }: { file: DailyCase; caught: boolean; onFilm: () => void }) {
  const store = useDailyStore();
  const { raids, ranked } = store;
  const { played, solved, streak, bestStreak, spread } = totalsOf(store);
  const onTheDay = !ranked && store.files[file.number]?.late === false;
  const [shared, setShared] = useState('');
  const [next, setNext] = useState(untilMidnight);
  useEffect(() => {
    const timer = window.setInterval(() => setNext(untilMidnight()), 15_000);
    return () => window.clearInterval(timer);
  }, []);

  const navigate = useNavigate();
  const practising = file.number >= PRACTICE_FROM;
  const link = practising ? `?practice=${file.number - PRACTICE_FROM}` : `?case=${file.number}`;
  const url = `${window.location.origin}/daily${ranked ? '' : link}`;
  const run = ranked ? streak : 0;
  const text = shareText(file, raids, run, url);
  const evidence = useMemo(() => evidenceCopy(file, raids, run, url), [file, raids, run, url]);
  const share = async () => {
    if (window.matchMedia('(pointer: coarse)').matches && navigator.share) {
      try {
        await navigator.share({ text });
        return;
      } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') return;
      }
    }
    try {
      await navigator.clipboard.writeText(text);
      setShared('Copied. Paste it anywhere.');
    } catch {
      setShared(text);
    }
  };

  const most = Math.max(1, ...spread);
  const arrests = spread.map((count, i) => ({ count, raid: i + 1 }));
  return (
    <div className="daily-verdict">
      <h1>{caught ? `Got him in ${raids.length}` : 'He got away'}</h1>
      <p className="daily-wit">{verdictLine(file.number, caught, raids.length)}</p>
      <p>He was hiding at {where(file.hideout)}.</p>
      <EvidenceCard
        copy={evidence}
        fileName={practising ? 'mr-x-practice-case.png' : `daily-mr-x-${file.number}.png`}
        text={text}
        onNews={setShared}
      >
        <button type="button" className="daily-raid" onClick={share}>
          Share your result
        </button>
      </EvidenceCard>
      <p className="daily-shared" role="status">
        {shared}
      </p>
      <div className="daily-buttons">
        <button type="button" className="daily-plain" onClick={() => navigate(randomCase())}>
          Play another case
        </button>
        <button type="button" className="daily-plain" onClick={onFilm}>
          {caught ? 'Watch the arrest' : 'Watch the tape'}
        </button>
      </div>
      {ranked ? (
        <>
          <dl className="daily-record">
            <div>
              <dt>Played</dt>
              <dd>{played}</dd>
            </div>
            <div>
              <dt>Caught</dt>
              <dd>{played ? Math.round((solved / played) * 100) : 0}%</dd>
            </div>
            <div>
              <dt>Streak</dt>
              <dd>{streak}</dd>
            </div>
            <div>
              <dt>Best</dt>
              <dd>{bestStreak}</dd>
            </div>
          </dl>
          <ol className="daily-spread" aria-label="Arrests by number of raids">
            {arrests.map(({ count, raid }) => (
              <li key={raid} data-now={caught && raid === raids.length}>
                <span style={{ width: `${(count / most) * 100}%` }}>{count}</span>
              </li>
            ))}
          </ol>
          <p className="daily-next">
            Next case in <strong>{next}</strong>
          </p>
        </>
      ) : (
        <p className="daily-next">
          {onTheDay
            ? 'Already in your casebook, exactly as you left it.'
            : `${practising ? 'A practice case' : 'An old case'}, so it doesn’t count towards your streak.`}{' '}
          <Link to="/daily">Today’s case</Link>
        </p>
      )}
      <p className="daily-more">
        <Link to={casebookAt(file.number)}>Open your casebook</Link>
        <Link to="/">Chase him for real in the full game</Link>
        {!practising && file.number > 1 && (
          <Link to={`/daily?case=${file.number - 1}`}>Open the case before this one</Link>
        )}
      </p>
    </div>
  );
}
