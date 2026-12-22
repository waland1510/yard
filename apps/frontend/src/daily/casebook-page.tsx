import './casebook-page.css';
import { type CSSProperties, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { type CasePage, casebookMonths, type Stamp, totalsOf, unfiledCount } from '../core/casebook';
import { dateOfCase } from '../core/daily-case';
import { useDailyStore } from '../stores/daily-store';

const STAMP: Record<Stamp, string> = {
  caught: 'Caught',
  escaped: 'Escaped',
  unsolved: 'Unsolved',
  unfiled: 'No record',
  open: 'Open',
};
const RAID = ['First raid', 'Second raid', 'Third raid'];
const TILTS = [-2.2, 1.4, -0.8, 2.4, -1.6, 0.9, 1.9];
const inRaids = (raids: number) => (raids === 1 ? 'in 1 raid' : `in ${raids} raids`);

function summary(played: number, solved: number): string {
  if (played === 0) return 'Nothing solved yet. Pick a file, any file.';
  if (solved === 0) return 'He is winning. Do something about it.';
  return solved === played ? 'He has yet to get past you.' : 'One man, a great many hats.';
}

export function CasebookPage({ today, returnTo }: { today: number; returnTo: number }) {
  const store = useDailyStore();
  const totals = totalsOf(store);
  const months = casebookMonths(today, store);
  const unfiled = unfiledCount(store);
  const most = Math.max(1, ...totals.spread);

  useEffect(() => {
    const card = document.getElementById(`case-${returnTo}`);
    card?.scrollIntoView({ block: 'center' });
    card?.focus({ preventScroll: true });
  }, [returnTo]);

  return (
    <main className="casebook">
      <section className="casebook-notes" aria-label="Your record">
        <h1>Casebook</h1>
        <p className="daily-wit">{summary(totals.played, totals.solved)}</p>
        <dl className="daily-record">
          <div>
            <dt>Played</dt>
            <dd>{totals.played}</dd>
          </div>
          <div>
            <dt>Solved</dt>
            <dd>{totals.solved}</dd>
          </div>
          <div>
            <dt>Streak</dt>
            <dd>{totals.streak}</dd>
          </div>
          <div>
            <dt>Best</dt>
            <dd>{totals.bestStreak}</dd>
          </div>
        </dl>
        <dl className="casebook-spread">
          {RAID.map((name, i) => (
            <div key={name}>
              <dt>{name}</dt>
              <dd>
                <span data-none={totals.spread[i] === 0} style={{ width: `${(totals.spread[i] / most) * 100}%` }}>
                  {totals.spread[i]}
                </span>
              </dd>
            </div>
          ))}
        </dl>
        <p className="casebook-key">Red thread ties a streak together. An old case never adds to it.</p>
        {totals.late > 0 && (
          <p className="casebook-key">
            The totals include {totals.late === 1 ? '1 old case' : `${totals.late} old cases`} played after the day.
          </p>
        )}
        {unfiled > 0 && (
          <p className="casebook-key">
            {unfiled === 1
              ? '1 earlier result counts in the totals, but its day was never written down.'
              : `${unfiled} earlier results count in the totals, but their days were never written down.`}
          </p>
        )}
      </section>

      <div className="casebook-wall">
        <Mugshots />
        {months.length === 0 && <p>The first case opens on Monday 21 December.</p>}
        {months.map(({ month, pages }) => (
          <section key={month} aria-label={month}>
            <h2>{month}</h2>
            <ol>
              {pages.map((page) => (
                <CaseCard key={page.number} page={page} today={page.number === today} />
              ))}
            </ol>
          </section>
        ))}
      </div>
    </main>
  );
}

function CaseCard({
  page: { number, stamp, raids, tiedToOlder, tiedToNewer },
  today,
}: {
  page: CasePage;
  today: boolean;
}) {
  const date = dateOfCase(number);
  const format = (options: Intl.DateTimeFormatOptions) =>
    date.toLocaleDateString('en-GB', { ...options, timeZone: 'UTC' });
  const detail = raids === null ? '' : ` ${inRaids(raids)}`;
  const playable = stamp === 'unsolved' || stamp === 'unfiled' || stamp === 'open';
  return (
    <li className="casebook-pin" data-older={tiedToOlder} data-newer={tiedToNewer}>
      <Link
        id={`case-${number}`}
        to={today ? '/daily' : `/daily?case=${number}`}
        className="casebook-card"
        data-stamp={stamp}
        style={{ '--tilt': `${TILTS[number % TILTS.length]}deg` } as CSSProperties}
        aria-label={`Case ${number}, ${format({ weekday: 'long', day: 'numeric', month: 'long' })}: ${STAMP[stamp].toLowerCase()}${detail}.${playable ? ' Play it' : ''}`}
      >
        <span className="casebook-photo">
          <svg viewBox="0 0 100 70" aria-hidden="true">
            <use href={`#mugshot-${playable ? 'unsolved' : stamp}`} />
          </svg>
          <span className="casebook-stamp">
            {STAMP[stamp]}
            {raids !== null && <small>{inRaids(raids)}</small>}
          </span>
        </span>
        <span className="casebook-number">No. {number}</span>
        <span className="casebook-date">
          {today ? 'Today' : format({ weekday: 'short', day: 'numeric', month: 'short' })}
        </span>
      </Link>
    </li>
  );
}

const FIGURE =
  'M37 26C36 12 41 7 50 10C59 7 64 12 63 26L73 28Q74 32 50 32Q26 32 27 28ZM40 33Q41 44 50 47Q59 44 60 33ZM17 71C18 56 29 52 38 49L36 41L50 55L64 41L62 49C71 52 82 56 83 71Z';

function Mugshots() {
  const heights = <path d="M0 14H100M0 28H100M0 42H100M0 56H100" stroke="#a8987a" strokeWidth="0.8" />;
  return (
    <svg className="casebook-defs" aria-hidden="true">
      <defs>
        <radialGradient id="mugshot-lamp" cx="0.5" cy="0.42" r="0.5">
          <stop offset="0" stopColor="#ffd894" stopOpacity="0.95" />
          <stop offset="0.45" stopColor="#ffb85c" stopOpacity="0.45" />
          <stop offset="1" stopColor="#ff9d3c" stopOpacity="0" />
        </radialGradient>
      </defs>
      <symbol id="mugshot-caught" viewBox="0 0 100 70">
        <rect width="100" height="70" fill="#d3c4a1" />
        {heights}
        <path d={FIGURE} fill="#26222b" />
        <path d="M10 0V70M26 0V70M42 0V70M58 0V70M74 0V70M90 0V70" stroke="#5b5c6e" strokeWidth="3.4" />
      </symbol>
      <symbol id="mugshot-escaped" viewBox="0 0 100 70">
        <rect width="100" height="70" fill="#d3c4a1" />
        {heights}
        <path d={FIGURE} fill="#e4d8bb" stroke="#6b6063" strokeWidth="1.5" strokeDasharray="4 3" />
      </symbol>
      <symbol id="mugshot-unsolved" viewBox="0 0 100 70">
        <rect width="100" height="70" fill="#1d2148" />
        <rect width="100" height="70" fill="url(#mugshot-lamp)" />
        <path d={FIGURE} fill="#0b0d20" />
      </symbol>
    </svg>
  );
}
