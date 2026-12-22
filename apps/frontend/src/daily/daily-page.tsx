import './daily-page.css';
import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { play, setMuted as setAudioMuted } from '../core/audio-bus';
import { placeOf } from '../core/chase-story';
import {
  caseNumberOn,
  type DailyCase,
  dailyCase,
  dateOfCase,
  possibleHideouts,
  RAIDS,
  searchAreas,
  stopsBetween,
  type Ticket,
} from '../core/daily-case';
import { shareText } from '../core/daily-share';
import { nodeDisplayName } from '../core/map-data';
import { isClosed, useDailyStore } from '../stores/daily-store';
import { useRunnerStore } from '../stores/runner-store';
import { LampMap } from './lamp-map';

const loadFilm = () => import('../hud/sighting-film');
const SightingFilm = lazy(async () => ({ default: (await loadFilm()).SightingFilm }));

const TICKET_NAME: Record<Ticket, string> = { taxi: 'Taxi', bus: 'Bus', underground: 'Tube', secret: 'Secret' };
const COUNT = ['no', 'one', 'two', 'three', 'four', 'five'];
const STEP_MS = 1100;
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
  const number = Number.isInteger(asked) && asked >= 1 && asked <= latest ? asked : Math.max(1, today);
  const muted = useRunnerStore((s) => s.muted);
  const setMuted = useRunnerStore((s) => s.setMuted);
  const ready = useDailyStore((s) => s.caseNumber === number);
  const open = useDailyStore((s) => s.open);

  useEffect(() => setAudioMuted(muted), [muted]);
  useEffect(() => open(number, number === today), [open, number, today]);
  useEffect(() => {
    const before = document.title;
    document.title = `Daily Mr. X No. ${number}`;
    return () => {
      document.title = before;
    };
  }, [number]);

  const file = useMemo(() => dailyCase(number), [number]);
  return (
    <div className="daily">
      <header className="daily-top">
        <Link to="/" className="daily-home">
          Scotland Yard
        </Link>
        <button type="button" onClick={() => setMuted(!muted)} aria-pressed={!muted}>
          Sound {muted ? 'off' : 'on'}
        </button>
      </header>
      {ready && <CaseFile key={number} file={file} />}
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
  const trail = file.tickets.map((ticket, i) => ({ ticket, leg: i + 1 }));
  const possible = useMemo(() => possibleHideouts(file, raids), [file, raids]);

  // Opening a fresh case plays the trail once, lamp by lamp. After that it shows where he could be now.
  const [step, setStep] = useState<number | null>(() =>
    raids.length > 0 || window.matchMedia('(prefers-reduced-motion: reduce)').matches ? null : 0
  );
  const [opening, setOpening] = useState(step !== null);
  useEffect(() => {
    if (!opening || step === null) return;
    const timer = window.setTimeout(() => {
      setStep((current) => (current !== null && current < steps ? current + 1 : null));
      if (step === steps) setOpening(false);
    }, STEP_MS);
    return () => window.clearTimeout(timer);
  }, [opening, step, steps]);

  const [selected, setSelected] = useState<number | null>(null);
  const [filming, setFilming] = useState(false);
  const endFilm = useCallback(() => setFilming(false), []);
  useEffect(() => {
    if (raids.length > 0) void loadFilm();
  }, [raids.length]);

  const pick = useCallback((node: number) => {
    setOpening(false);
    setStep(null);
    setSelected(node);
  }, []);
  const makeRaid = () => {
    if (selected === null) return;
    const last = selected === file.hideout || raids.length === RAIDS - 1;
    play(last ? 'ride-start' : 'invalid-move');
    raid(file, selected);
    setSelected(null);
    if (last) setFilming(true);
  };
  const lookBack = (to: number) => {
    setOpening(false);
    setSelected(null);
    setStep((current) => (current === to ? null : to));
  };

  const lit = step === null ? possible : areas[step];
  const leg = useMemo(
    () => (step ? { from: areas[step - 1], ticket: file.tickets[step - 1] } : null),
    [step, areas, file]
  );
  const revealed = closed && !filming;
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
          onPick={closed ? null : pick}
        />
      </div>

      <section className="daily-file" aria-label="Case file">
        <p className="daily-number">
          Case No. {file.number}
          <span>
            {dateOfCase(file.number).toLocaleDateString('en-GB', {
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
                aria-pressed={step === number}
                aria-label={`Ticket ${number}, ${TICKET_NAME[ticket]}. Show where he could have been then`}
                onClick={() => lookBack(number)}
              >
                {TICKET_NAME[ticket]}
              </button>
            </li>
          ))}
        </ol>

        {!closed && <Evidence file={file} raids={raids} show="latest" />}
        {!closed && (
          <div className="daily-action">
            <button type="button" className="daily-raid" disabled={selected === null} onClick={makeRaid}>
              {selected === null ? 'Pick a lit lamp' : `Raid ${nodeDisplayName(selected)}`}
            </button>
            <p role="status">
              {possible.size} lamps lit, {RAIDS - raids.length} {RAIDS - raids.length === 1 ? 'raid' : 'raids'} left
            </p>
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
          </div>
        )}
        {raids.length === 0 && (
          <p className="daily-help">
            Every lamp is somewhere he could be. Raid one. If he isn’t there, you’ll hear how many stops away he is, the
            impossible lamps go dark, and another witness comes forward.
          </p>
        )}
        <Evidence file={file} raids={raids} show={closed ? 'all' : 'earlier'} />
      </section>

      {filming && (
        <Suspense fallback={null}>
          <Arrest file={file} caught={caught} raids={raids.length} onDone={endFilm} />
        </Suspense>
      )}
    </main>
  );
}

interface EvidenceProps {
  file: DailyCase;
  raids: readonly number[];
  show: 'latest' | 'earlier' | 'all';
}

/** What each miss told us and what the next witness said, newest first. */
function Evidence({ file, raids, show }: EvidenceProps) {
  const misses = raids.filter((node) => node !== file.hideout);
  const entries = [null, ...misses]
    .map((missed, i) => ({ missed, witness: file.witnesses[i], order: i }))
    .filter(({ missed, witness }) => missed !== null || witness)
    .reverse();
  const shown = show === 'all' ? entries : show === 'latest' ? entries.slice(0, 1) : entries.slice(1);
  if (shown.length === 0) return null;
  return (
    <ol className={`daily-evidence daily-evidence--${show}`} aria-live={show === 'latest' ? 'polite' : undefined}>
      {shown.map(({ missed, witness, order }) => {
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
  const { raids, ranked, played, caught: wins, streak, bestStreak, spread } = useDailyStore();
  const [shared, setShared] = useState('');
  const [next, setNext] = useState(untilMidnight);
  useEffect(() => {
    const timer = window.setInterval(() => setNext(untilMidnight()), 15_000);
    return () => window.clearInterval(timer);
  }, []);

  const share = async () => {
    const url = `${window.location.origin}/daily${ranked ? '' : `?case=${file.number}`}`;
    const text = shareText(file, raids, ranked ? streak : 0, url);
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
      <p>He was hiding at {where(file.hideout)}.</p>
      <div className="daily-buttons">
        <button type="button" className="daily-raid" onClick={share}>
          Share your result
        </button>
        <button type="button" className="daily-plain" onClick={onFilm}>
          {caught ? 'Watch the arrest' : 'Watch the tape'}
        </button>
      </div>
      <p className="daily-shared" role="status">
        {shared}
      </p>
      {ranked ? (
        <>
          <dl className="daily-record">
            <div>
              <dt>Played</dt>
              <dd>{played}</dd>
            </div>
            <div>
              <dt>Caught</dt>
              <dd>{played ? Math.round((wins / played) * 100) : 0}%</dd>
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
          An old case, so it doesn’t count towards your streak. <Link to="/daily">Today’s case</Link>
        </p>
      )}
      <p className="daily-more">
        <Link to="/">Chase him for real in the full game</Link>
        {file.number > 1 && <Link to={`/daily?case=${file.number - 1}`}>Open the case before this one</Link>}
      </p>
    </div>
  );
}
