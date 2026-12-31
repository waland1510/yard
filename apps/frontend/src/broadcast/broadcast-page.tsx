import './broadcast.css';
import { type Broadcast, RULES } from '@yard/shared-utils';
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { Link, useParams } from 'react-router-dom';
import { nodeDisplayName } from '../core/map-data';
import { hasCommentator, speakOnRadio } from '../core/radio-voice';
import { characterFor, getTheme } from '../core/theme-registry';
import { Icon, ticketIcon } from '../hud/icons';
import { wording } from '../i18n/wording';
import { City } from './city';
import { coverage, highlightSince, openingPositions } from './coverage';
import { useBroadcast } from './use-broadcast';

const t = wording().settings.atTheTable.broadcast;
const REPLAY_MS = 6500;
type Cut = { feed: Broadcast; index: number };

export function BroadcastPage() {
  const { token = '' } = useParams();
  return <Watch key={token} token={token} />;
}

function Watch({ token }: { token: string }) {
  const { feed, retrying } = useBroadcast(token);
  if (!feed)
    return (
      <main className="broadcast standby">
        <strong>YARD TV</strong>
        <p role="status">{feed === null ? t.expired : retrying ? t.retry : t.connecting}</p>
        <Link to="/">{t.home}</Link>
      </main>
    );
  return <Studio feed={feed} retrying={retrying} />;
}

function Studio({ feed, retrying }: { feed: Broadcast; retrying: boolean }) {
  const [reduced] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [overhead, setOverhead] = useState(false);
  const [cut, setCut] = useState<Cut | null>(null);
  const [starts] = useState(() => openingPositions(feed));
  const live = useMemo(() => coverage(feed, null, starts), [feed, starts]);
  const recorded = useMemo(() => cut && coverage(cut.feed, cut.index, starts), [cut, starts]);
  const frame = recorded ?? live;
  const { shot, theme, move, commentary } = frame;
  const latest = feed.moves.length - 1;
  const index = cut?.index ?? latest;
  useReplays(feed, cut, setCut, reduced || overhead);

  return (
    <main className="broadcast" data-replay={!!cut}>
      <City shot={shot} theme={theme.id} reduced={reduced} overhead={overhead} />
      <header>
        <strong>YARD TV</strong>
        <AirStatus replay={!!cut} finished={feed.finished} retrying={retrying} />
        <span className="world-name">{theme.name}</span>
        <div className="tv-controls">
          <button
            type="button"
            aria-pressed={overhead}
            title={t.overhead}
            aria-label={t.overhead}
            onClick={() => setOverhead(!overhead)}
          >
            <Icon name={overhead ? 'map' : 'camera'} />
          </button>
          <Narrator commentary={commentary} />
          <Link to="/" aria-label={t.home} title={t.home}>
            <Icon name="close" />
          </Link>
        </div>
      </header>
      {(!feed.finished || cut) && <Clue frame={frame} />}
      <footer>
        <section aria-live="polite" aria-atomic="true">
          <Caption key={`${index}-${!!cut}`} frame={frame} rounds={RULES[feed.length].rounds} />
        </section>
        {move && <Timeline feed={feed} cut={cut} setCut={setCut} />}
      </footer>
    </main>
  );
}

function AirStatus({ replay, finished, retrying }: { replay: boolean; finished: boolean; retrying: boolean }) {
  return (
    <span className="air-status" data-live={!replay && !finished && !retrying}>
      {replay ? t.replay : retrying ? t.retry : finished ? t.final : t.live}
    </span>
  );
}

function Clue({ frame }: { frame: ReturnType<typeof coverage> }) {
  const { sighting, nextReveal, theme } = frame;
  const { briefing, dock } = wording().table;
  const suspect = theme.characters.culprit;
  return (
    <aside className="tv-clue">
      <img src={suspect.image} alt={suspect.name} width={34} height={34} />
      {sighting && (
        <div>
          <span>
            {briefing.lastSeen} · {dock.trailRound(sighting.round)}
          </span>
          <b>{nodeDisplayName(sighting.node, theme.id)}</b>
        </div>
      )}
      {nextReveal && (
        <div>
          <span>{briefing.nextReveal}</span>
          <b>
            {t.round} {nextReveal}
          </b>
        </div>
      )}
    </aside>
  );
}

function Caption({ frame, rounds }: { frame: ReturnType<typeof coverage>; rounds: number }) {
  const { move, theme, title, line, context, origin } = frame;
  const character = move && characterFor(theme, move.role);
  return (
    <div className="lower-third">
      {character && <img src={character.image} alt="" width={76} height={76} />}
      <div>
        <div className="round">
          {t.round} {move?.round ?? 1} / {rounds}
          {context && <b>{context}</b>}
        </div>
        <h1>
          {origin && <span>{origin} → </span>}
          {title}
        </h1>
        <p>{line}</p>
      </div>
    </div>
  );
}

function listenForVoices(onChange: () => void) {
  if (typeof speechSynthesis === 'undefined') return () => undefined;
  speechSynthesis.addEventListener('voiceschanged', onChange);
  return () => speechSynthesis.removeEventListener('voiceschanged', onChange);
}

function Narrator({ commentary }: { commentary: string }) {
  const available = useSyncExternalStore(listenForVoices, hasCommentator);
  const [voice, setVoice] = useState(false);
  useEffect(
    () => (voice && available ? speakOnRadio(commentary, 'commentator') : undefined),
    [voice, available, commentary]
  );
  if (!available) return null;
  return (
    <button type="button" aria-pressed={voice} title={t.voice} aria-label={t.voice} onClick={() => setVoice(!voice)}>
      <Icon name={voice ? 'speaker' : 'speakerOff'} />
    </button>
  );
}

type ReplayProps = { feed: Broadcast; cut: Cut | null; setCut: (next: Cut | null) => void };

function useReplays(feed: Broadcast, cut: Cut | null, setCut: ReplayProps['setCut'], manual: boolean) {
  const latest = feed.moves.length - 1;
  const seen = useRef(latest);
  // Wait for a lull before a highlight. The next update cancels a pending cut,
  // while an ongoing replay holds its own frame as live play continues.
  useEffect(() => {
    const previous = seen.current;
    seen.current = latest;
    if (previous >= latest || cut || manual || feed.finished) return;
    const index = highlightSince(feed, previous);
    if (index === null) return;
    const timer = window.setTimeout(() => setCut({ feed, index }), 4200);
    return () => window.clearTimeout(timer);
  }, [feed, latest, cut, manual, setCut]);
  useEffect(() => {
    if (!cut) return;
    const timer = window.setTimeout(() => setCut(null), REPLAY_MS);
    return () => window.clearTimeout(timer);
  }, [cut, setCut]);
}

function Timeline({ feed, cut, setCut }: ReplayProps) {
  const index = cut?.index ?? feed.moves.length - 1;
  const theme = getTheme(feed.theme);
  return (
    <nav aria-label={t.history}>
      <button type="button" className="replay-key" onClick={() => setCut(cut ? null : { feed, index })}>
        <Icon name={cut ? 'play' : 'arrowLeft'} />
        {cut ? (feed.finished ? t.result : t.back) : t.replay}
      </button>
      <div className="film-strip">
        {feed.moves
          .map((event, i) => {
            const actor = characterFor(theme, event.role);
            const label = `${t.replay} · ${t.round} ${event.round} · ${actor.name} · ${theme.transportation[event.ticket]}`;
            return (
              <button
                key={`${event.round}-${event.role}`}
                type="button"
                title={label}
                aria-label={label}
                aria-current={i === index}
                data-sighting={event.role === 'culprit' && event.node !== null}
                onClick={() => setCut({ feed, index: i })}
              >
                <img src={actor.image} alt="" width={26} height={26} />
                <Icon name={ticketIcon(event.ticket, theme.id)} size={16} />
                <span>{event.round}</span>
              </button>
            );
          })
          .reverse()}
      </div>
    </nav>
  );
}
