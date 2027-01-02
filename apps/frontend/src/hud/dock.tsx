// Unified left dock: one floating, collapsible panel that houses the player roster
// ("Squad") and Mr. X's trail of rounds ("Trail") behind tabs. Collapses to a 64px rail of
// avatars. Publishes `--hud-shift` / `--dock-w` on <html> so every centered overlay
// re-centers over the free map area (see tokens.ts).

import './dock.css';
import type { GameRules, Move, Player, RoleType } from '@yard/shared-utils';
import { useEffect, useMemo, useState } from 'react';
import { characterPerson, personOnBoard, typedNames } from '../core/cast';
import { stopLabel } from '../core/chase-story';
import { isRevealRound } from '../core/map-data';
import { culpritMoveCount } from '../core/move-validator';
import { TEMPERAMENT, voiceOf } from '../core/radio-lines';
import { type RoundClock, roundClock } from '../core/round-clock';
import { soundsLike } from '../core/squad-names';
import { characterFor, getTheme, type Theme } from '../core/theme-registry';
import { TOUR_CHANNEL } from '../core/tour-walk';
import type { Person } from '../i18n/facts';
import { wording } from '../i18n/wording';
import { useCareerStore } from '../stores/career-store';
import { selectRules, useGameStateStore } from '../stores/game-state-store';
import { selectTravelling, useJourneyStore } from '../stores/journey-store';
import { useRunnerStore } from '../stores/runner-store';
import { CareerPin } from './career-pin';
import { Icon, type TicketIconKind, ticketIcon } from './icons';
import { canRename } from './rename-seat';
import { RenameEditor, RenamePencil, useRenaming } from './renaming';
import { useWaitingRoom } from './squad-lobby';
import {
  COLOR,
  DOCK_RAIL_WIDTH,
  DOCK_WIDTH,
  FONT,
  MOTION,
  PLAYER_COLOR,
  RADIUS,
  SCREEN_MARGIN,
  SHADOW,
  TRANSPORT_CHIP,
} from './tokens';

type DockTab = 'squad' | 'trail';

const {
  names,
  table: t,
  tour: { walk },
} = wording();

const STORAGE_KEY = 'yard.dock';
const NARROW_VIEWPORT = 900;

interface DockPrefs {
  open: boolean;
  tab: DockTab;
}

function loadPrefs(): DockPrefs {
  const fallback: DockPrefs = {
    open: typeof window === 'undefined' ? true : window.innerWidth >= NARROW_VIEWPORT,
    tab: 'squad',
  };
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<DockPrefs>;
    return {
      open: typeof parsed.open === 'boolean' ? parsed.open : fallback.open,
      tab: parsed.tab === 'trail' ? 'trail' : 'squad',
    };
  } catch {
    return fallback;
  }
}

function savePrefs(prefs: DockPrefs) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // private mode / quota — the dock still works for this session
  }
}

function publishShift(open: boolean | null, travelling = false) {
  const root = document.documentElement.style;
  if (open === null) {
    root.setProperty('--hud-shift', '0px');
    root.setProperty('--dock-w', '0px');
    return;
  }
  const width = open ? DOCK_WIDTH : DOCK_RAIL_WIDTH;
  root.setProperty('--dock-w', `${width}px`);
  root.setProperty('--hud-shift', travelling ? '0px' : `${(width + SCREEN_MARGIN) / 2}px`);
}

export function Dock() {
  const [prefs, setPrefs] = useState<DockPrefs>(loadPrefs);
  const { open, tab } = prefs;

  const players = useGameStateStore((s) => s.players);
  const moves = useGameStateStore((s) => s.moves);
  const status = useGameStateStore((s) => s.status);
  const channel = useGameStateStore((s) => s.channel);
  const rules = useGameStateStore(selectRules);
  const currentTurn = useGameStateStore((s) => s.currentTurn);
  const themeId = useGameStateStore((s) => s.theme);
  const myRole = useRunnerStore((s) => s.myRole);
  const viewingAs = useRunnerStore((s) => s.viewingAs);
  const theme = getTheme(themeId);
  const travelling = useJourneyStore(selectTravelling);
  const viewerRole = viewingAs ?? myRole;
  const viewer = players.find((p) => p.role === viewerRole);

  const culpritMoves = useMemo(() => moves.filter((m) => m.role === 'culprit'), [moves]);
  const clock = roundClock({ culpritMoves: culpritMoves.length, currentTurn, finished: status === 'finished' }, rules);
  const { round, soon } = clock;

  useEffect(() => {
    publishShift(open, travelling);
    return () => publishShift(null);
  }, [open, travelling]);

  const update = (patch: Partial<DockPrefs>) => {
    setPrefs((prev) => {
      const next = { ...prev, ...patch };
      savePrefs(next);
      return next;
    });
  };

  const caseLabel =
    channel === TOUR_CHANNEL
      ? walk.kicker
      : channel === 'mock' || channel.startsWith('mock-')
        ? 'Mock game'
        : channel
          ? t.dock.caseName(channel.slice(channel.lastIndexOf('-') + 1).toUpperCase())
          : theme.name;

  return (
    <aside
      className="hud-quiet"
      style={{ ...dock, width: open ? `min(${DOCK_WIDTH}px, calc(100vw - ${SCREEN_MARGIN * 2}px))` : DOCK_RAIL_WIDTH }}
      aria-label={t.dock.label}
    >
      <div style={head}>
        <button
          type="button"
          className="hud-collapse"
          style={collapseBtn}
          onClick={() => update({ open: !open })}
          title={open ? t.dock.collapse : t.dock.expand}
          aria-label={open ? t.dock.collapse : t.dock.expand}
        >
          <Icon name={open ? 'chevronLeft' : 'chevronRight'} size={15} />
        </button>
        {open && <div style={title}>{t.dock.title(caseLabel, round, rules.rounds)}</div>}
      </div>

      {open ? (
        <>
          {status === 'active' && <Briefing culpritMoves={culpritMoves} clock={clock} viewer={viewer} />}
          <div style={tabs}>
            <button
              type="button"
              style={tabBtn(tab === 'squad')}
              aria-pressed={tab === 'squad'}
              onClick={() => update({ tab: 'squad' })}
            >
              {t.dock.squad}
            </button>
            <button
              type="button"
              style={tabBtn(tab === 'trail')}
              aria-pressed={tab === 'trail'}
              onClick={() => update({ tab: 'trail' })}
            >
              {t.dock.trail}
              <span style={trailBadge(soon)}>
                {t.dock.trailRound(round)}
                {soon && <i style={trailBadgeDot} />}
              </span>
            </button>
          </div>
          <div className="hud-scroll" style={body}>
            {tab === 'squad' ? (
              <Squad players={players} moves={moves} currentTurn={currentTurn} myRole={myRole} />
            ) : (
              <Trail culpritMoves={culpritMoves} round={round} gameOver={status === 'finished'} />
            )}
          </div>
        </>
      ) : (
        <Rail
          players={players}
          round={round}
          currentTurn={currentTurn}
          myRole={myRole}
          onExpand={() => update({ open: true })}
        />
      )}
    </aside>
  );
}

// ─── Briefing ────────────────────────────────────────────────────────────────

/** The three facts a turn is decided on: when Mr. X surfaces next, what he has done since
 *  he was last seen, and what the viewer can still spend. */
function Briefing({
  culpritMoves,
  clock: { nextSighting, soon },
  viewer,
}: {
  culpritMoves: Move[];
  clock: RoundClock;
  viewer: Player | undefined;
}) {
  const rules = useGameStateStore(selectRules);
  const themeId = useGameStateStore((s) => s.theme);
  const theme = getTheme(themeId);

  let lastSeenIndex = -1;
  for (let i = culpritMoves.length - 1; i >= 0; i--) {
    if (isRevealRound(i + 1, rules) && culpritMoves[i].position != null) {
      lastSeenIndex = i;
      break;
    }
  }
  const lastSeen = lastSeenIndex >= 0 ? culpritMoves[lastSeenIndex] : null;
  const since = culpritMoves.slice(lastSeenIndex + 1);

  return (
    <dl style={briefing} aria-label={t.briefing.label}>
      <dt style={briefLabel}>{t.briefing.nextReveal}</dt>
      <dd style={{ ...briefValue, color: soon ? COLOR.redTint : COLOR.fg }}>
        {nextSighting ? t.briefing.wait(nextSighting) : t.briefing.noneLeft}
      </dd>

      <dt style={briefLabel}>{t.briefing.lastSeen}</dt>
      <dd style={{ ...briefValue, whiteSpace: 'normal' }}>
        {lastSeen ? (
          <>
            {stopLabel(lastSeen.position, theme.id)}{' '}
            <span style={{ ...briefDim, whiteSpace: 'nowrap' }}>· {t.briefing.round(lastSeenIndex + 1)}</span>
          </>
        ) : (
          <span style={briefDim}>{t.briefing.notYet}</span>
        )}
      </dd>

      <dt style={briefLabel}>{lastSeen ? t.briefing.since : t.briefing.soFar}</dt>
      <dd style={briefChips}>
        {since.length === 0 ? (
          <span style={briefDim}>{t.briefing.none}</span>
        ) : (
          since.map((move, i) => {
            const moveNumber = lastSeenIndex + 2 + i;
            const tone = TRANSPORT_CHIP[ticketKind(move)];
            const label = t.trail.paidIn(moveNumber, theme.id, ticketKind(move), !!move.double);
            return (
              <span
                key={moveNumber}
                role="img"
                aria-label={label}
                style={{ ...chip, color: tone.color, borderColor: tone.border }}
                title={label}
              >
                <TicketMark move={move} themeId={themeId} />
              </span>
            );
          })
        )}
      </dd>

      {viewer && (
        <>
          <dt style={briefLabel}>{t.briefing.tickets}</dt>
          <dd style={briefChips}>
            <TicketChip kind="taxi" count={viewer.taxiTickets} />
            <TicketChip kind="bus" count={viewer.busTickets} />
            <TicketChip kind="underground" count={viewer.undergroundTickets} />
          </dd>
        </>
      )}
    </dl>
  );
}

// ─── Squad ───────────────────────────────────────────────────────────────────

function Squad({
  players,
  moves,
  currentTurn,
  myRole,
}: {
  players: Player[];
  moves: Move[];
  currentTurn: RoleType;
  myRole: RoleType | null;
}) {
  const themeId = useGameStateStore((s) => s.theme);
  const viewingAs = useRunnerStore((s) => s.viewingAs);
  const setViewingAs = useRunnerStore((s) => s.setViewingAs);
  const seated = useGameStateStore((s) => s.occupiedRoles);
  const renaming = useRenaming();
  const theme = getTheme(themeId);
  const typed = typedNames(players);
  const waiting = useWaitingRoom();

  const rules = useGameStateStore(selectRules);
  const revealedAt = useMemo(() => lastRevealNode(moves, rules), [moves, rules]);
  const onRevealRound = isRevealRound(culpritMoveCount(moves), rules);

  if (players.length === 0) return <div style={emptyState}>{t.dock.waiting}</div>;

  return (
    <>
      {players.map((p) => {
        const isMe = myRole === p.role;
        const isCurrent = currentTurn === p.role;
        const isViewedAs = viewingAs === p.role && viewingAs !== myRole;
        const canImpersonate = myRole != null && myRole !== 'culprit' && p.role !== 'culprit' && p.role !== myRole;
        const isReturnTarget = isMe && viewingAs !== myRole;
        const canClick = canImpersonate || isReturnTarget;
        const isCulprit = p.role === 'culprit';
        const accent = PLAYER_COLOR[p.role] ?? COLOR.fg2;
        const person = personOnBoard(p.role, players, theme);
        const nobodyPlays = !isMe && canRename(p, myRole, seated);
        const aside = leftOutOfTheName(person, typed[p.role], nobodyPlays, theme);

        let position: string;
        if (!isCulprit || isMe) position = stopLabel(p.position, theme.id);
        else if (onRevealRound && revealedAt != null) position = stopLabel(revealedAt, theme.id);
        else position = '???';

        return (
          <div key={p.role} className="squad-card" data-mine={isMe} data-viewed={isViewedAs} data-turn={isCurrent}>
            <button
              type="button"
              className="hud-card"
              disabled={!canClick}
              onClick={() => {
                if (isReturnTarget && myRole) setViewingAs(myRole);
                else if (canImpersonate) setViewingAs(p.role);
              }}
              title={isReturnTarget ? t.seats.backToYours : canImpersonate ? t.seats.viewAs(person) : undefined}
            >
              <Avatar mine={isMe} src={characterFor(theme, p.role).image} alt="" size={42} ring={accent} />
              <div className="squad-name">
                <span title={person.name} dir="auto">
                  {person.name}
                </span>
                {p.isAI && <span style={tag(COLOR.blueTint, 'rgba(79,143,216,.18)')}>{t.seats.ai}</span>}
                {isMe && <span style={tag(COLOR.redTint, 'rgba(224,85,69,.2)')}>{t.seats.you}</span>}
                {isCurrent && <span style={tag(COLOR.gold, 'rgba(232,182,76,.16)')}>{t.seats.turn}</span>}
              </div>
              <div className="squad-place">
                <span style={place}>
                  <Icon name="place" size={13} />
                  {position}
                </span>
                {aside && <small title={aside}>{aside}</small>}
              </div>
              <div style={chips}>
                <TicketChip kind="taxi" count={p.taxiTickets} />
                <TicketChip kind="bus" count={p.busTickets} />
                <TicketChip kind="underground" count={p.undergroundTickets} />
                {isCulprit && (
                  <>
                    <TicketChip kind="secret" count={p.secretTickets ?? 0} />
                    <TicketChip kind="double" count={p.doubleTickets ?? 0} />
                  </>
                )}
              </div>
            </button>
            {!waiting && <RenamePencil role={p.role} renaming={renaming} />}
            {renaming.editing === p.role && <RenameEditor renaming={renaming} />}
          </div>
        );
      })}
      {import.meta.env.DEV && <DebugEndGame />}
    </>
  );
}

function leftOutOfTheName(
  who: Person,
  typed: string | undefined,
  nobodyPlays: boolean,
  theme: Theme
): string | undefined {
  if (who.typed) return characterPerson(theme, who.role).name;
  if (nobodyPlays) return TEMPERAMENT[voiceOf(who.role, theme.id)];
  return [typed, names.seat(who.role)].find((name) => name && !soundsLike(name, who.name));
}

function TicketChip({ kind, count }: { kind: TicketIconKind; count: number }) {
  const themeId = useGameStateStore((s) => s.theme);
  const tone = TRANSPORT_CHIP[kind];
  const label = t.seats.tickets(getTheme(themeId).id, kind, count);
  const empty = count <= 0;
  return (
    <span
      role="img"
      aria-label={label}
      style={{
        ...chip,
        color: empty ? 'rgba(255,255,255,.5)' : tone.color,
        borderColor: empty ? 'rgba(255,255,255,.1)' : tone.border,
      }}
      title={label}
    >
      <Icon name={ticketIcon(kind, themeId)} size={17} />
      {count}
    </span>
  );
}

function Avatar({
  mine,
  src,
  alt,
  size,
  ring,
  glow,
}: {
  mine: boolean;
  src: string;
  alt: string;
  size: number;
  ring: string;
  glow?: string;
}) {
  const pin = useCareerStore((s) => (mine ? s.pin : null));
  const portrait = (
    <img
      src={src}
      alt={alt}
      width={size}
      height={size}
      style={{
        width: size,
        height: size,
        borderRadius: '50%',
        border: `2px solid ${ring}`,
        objectFit: 'cover',
        background: COLOR.avatarBg,
        gridRow: '1 / 3',
        boxShadow: glow ? `0 0 0 2px ${glow}` : undefined,
        flexShrink: 0,
      }}
      onError={(e) => {
        (e.currentTarget as HTMLImageElement).style.visibility = 'hidden';
      }}
    />
  );
  return pin ? (
    <span className="pinned-portrait">
      {portrait}
      <CareerPin id={pin} size={19} />
    </span>
  ) : (
    portrait
  );
}

function lastRevealNode(moves: Move[], rules: GameRules): number | null {
  const culpritMoves = moves.filter((m) => m.role === 'culprit');
  for (let i = culpritMoves.length - 1; i >= 0; i--) {
    if (isRevealRound(i + 1, rules) && culpritMoves[i].position != null) {
      return culpritMoves[i].position as number;
    }
  }
  return null;
}

function DebugEndGame() {
  const channel = useGameStateStore((s) => s.channel);
  const status = useGameStateStore((s) => s.status);
  const setFinished = useGameStateStore((s) => s.setFinished);
  const isMock = channel === 'mock' || channel.startsWith('mock-');
  if (!import.meta.env.DEV || !isMock || status !== 'active') return null;
  return (
    <button
      type="button"
      onClick={() => setFinished()}
      style={debugBtn}
      title="Debug: end the mock game so the replay scrubber can be tested"
    >
      End game (debug)
    </button>
  );
}

// ─── Trail ───────────────────────────────────────────────────────────────────

function Trail({ culpritMoves, round, gameOver }: { culpritMoves: Move[]; round: number; gameOver: boolean }) {
  const rules = useGameStateStore(selectRules);
  const themeId = useGameStateStore((s) => s.theme);
  const theme = getTheme(themeId);
  return (
    <>
      <div style={trailHead}>
        <span>{t.trail.title(characterPerson(theme, 'culprit'))}</span>
        <span>{t.trail.reveals(rules.reveals)}</span>
      </div>
      <div style={trailGrid}>
        {Array.from({ length: rules.rounds }, (_, i) => {
          const r = i + 1;
          const move = culpritMoves[i];
          const reveal = isRevealRound(r, rules);
          const current = r === round && !gameOver;
          const showPosition = move != null && (reveal || gameOver) && move.position != null;
          return (
            <div
              key={r}
              style={cell(move != null, reveal, current)}
              title={move && describeMove(move, theme, showPosition)}
            >
              <span style={cellNumber(reveal, current)}>{r}</span>
              {move ? (
                <span
                  role="img"
                  aria-label={describeMove(move, theme, false)}
                  style={{ ...cellMark, color: TRANSPORT_CHIP[ticketKind(move)].color }}
                >
                  <TicketMark move={move} themeId={themeId} size={24} />
                </span>
              ) : (
                <span style={cellMark}>{reveal ? <Icon name="eye" /> : '—'}</span>
              )}
              {showPosition && <span style={cellPosition}>{wording().places.number(move.position)}</span>}
            </div>
          );
        })}
      </div>
      <div style={legend}>
        <span style={legendItem}>
          <i style={{ ...swatch, background: COLOR.raised, border: '1px solid rgba(255,255,255,.15)' }} />
          {t.trail.played}
        </span>
        <span style={legendItem}>
          <i style={{ ...swatch, background: 'rgba(224,85,69,.35)' }} />
          {t.trail.reveal}
        </span>
        <span style={legendItem}>
          <i style={{ ...swatch, border: `1px solid ${COLOR.gold}` }} />
          {t.trail.current}
        </span>
      </div>
    </>
  );
}

function ticketKind(move: Move): TicketIconKind {
  return move.secret ? 'secret' : move.type;
}

function describeMove(move: Move, { id }: Theme, showPosition: boolean): string {
  const by = ticketKind(move);
  return showPosition
    ? t.trail.paidAt({ node: move.position, theme: id }, by, !!move.double)
    : t.trail.paid(id, by, !!move.double);
}

function TicketMark({ move, themeId, size }: { move: Move; themeId: string; size?: number }) {
  return (
    <>
      <Icon name={ticketIcon(ticketKind(move), themeId)} size={size} />
      {move.double && '×2'}
    </>
  );
}

// ─── Rail ────────────────────────────────────────────────────────────────────

function Rail({
  players,
  round,
  currentTurn,
  myRole,
  onExpand,
}: {
  players: Player[];
  round: number;
  currentTurn: RoleType;
  myRole: RoleType | null;
  onExpand: () => void;
}) {
  const { rounds } = useGameStateStore(selectRules);
  const themeId = useGameStateStore((s) => s.theme);
  const theme = getTheme(themeId);
  const detectives = players.filter((p) => p.role !== 'culprit');
  const culprit = players.find((p) => p.role === 'culprit');
  const mini = (p: Player) => {
    const accent = PLAYER_COLOR[p.role] ?? COLOR.fg2;
    const isMe = p.role === myRole;
    const isCurrent = p.role === currentTurn;
    return (
      <Avatar
        mine={isMe}
        key={p.role}
        src={characterFor(theme, p.role).image}
        alt={personOnBoard(p.role, players, theme).name}
        size={36}
        ring={isCurrent ? COLOR.gold : accent}
        glow={isMe ? 'rgba(224,85,69,.4)' : undefined}
      />
    );
  };
  return (
    // biome-ignore lint/a11y/useSemanticElements: the rail holds block-level children, which a button element cannot contain
    <div
      style={rail}
      onClick={onExpand}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') onExpand();
      }}
      title={t.dock.expand}
    >
      <div style={roundChip}>{t.dock.rail(round, rounds)}</div>
      <div style={sep} />
      {detectives.map(mini)}
      {culprit && (
        <>
          <div style={sep} />
          {mini(culprit)}
        </>
      )}
    </div>
  );
}

// ─── Styles ──────────────────────────────────────────────────────────────────

const dock: React.CSSProperties = {
  position: 'fixed',
  top: SCREEN_MARGIN,
  left: SCREEN_MARGIN,
  bottom: SCREEN_MARGIN,
  background: COLOR.panel,
  borderRadius: RADIUS.dock,
  boxShadow: SHADOW.dock,
  display: 'flex',
  flexDirection: 'column',
  overflow: 'hidden',
  zIndex: 40,
  transition: `width ${MOTION}, opacity .5s ease`,
  color: COLOR.fg,
  fontFamily: FONT.ui,
};

const head: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 8,
  padding: '14px 14px 10px',
  minHeight: 58,
};

const collapseBtn: React.CSSProperties = {
  width: 34,
  height: 34,
  borderRadius: RADIUS.control,
  border: `1px solid ${COLOR.hairline}`,
  background: COLOR.raised,
  color: COLOR.fg2,
  cursor: 'pointer',
  fontSize: 15,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  flexShrink: 0,
  fontFamily: FONT.ui,
};

const title: React.CSSProperties = {
  font: `700 15px ${FONT.ui}`,
  letterSpacing: '.02em',
  flex: 1,
  whiteSpace: 'nowrap',
  overflow: 'hidden',
  textOverflow: 'ellipsis',
};

const briefing: React.CSSProperties = {
  display: 'grid',
  gridTemplateColumns: 'auto 1fr',
  gap: '7px 12px',
  alignItems: 'center',
  margin: '0 14px 12px',
  padding: '11px 12px',
  background: COLOR.raised,
  border: `1px solid ${COLOR.hairline}`,
  borderRadius: RADIUS.card,
};

const briefLabel: React.CSSProperties = {
  font: `600 10px ${FONT.mono}`,
  letterSpacing: '.08em',
  textTransform: 'uppercase',
  color: COLOR.fg2,
  whiteSpace: 'nowrap',
};

const briefValue: React.CSSProperties = {
  font: `600 13px ${FONT.ui}`,
  color: COLOR.fg,
  minWidth: 0,
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap',
};

const briefDim: React.CSSProperties = {
  font: `500 12px ${FONT.ui}`,
  color: COLOR.fg2,
};

const briefChips: React.CSSProperties = {
  display: 'flex',
  flexWrap: 'wrap',
  gap: 4,
  minWidth: 0,
};

const tabs: React.CSSProperties = {
  display: 'flex',
  gap: 4,
  padding: '0 14px 12px',
};

function tabBtn(active: boolean): React.CSSProperties {
  return {
    flex: 1,
    border: `1px solid ${active ? 'rgba(232,182,76,.45)' : COLOR.hairline}`,
    background: active ? COLOR.raised : 'transparent',
    color: active ? COLOR.fg : COLOR.fg2,
    padding: '8px 0',
    borderRadius: RADIUS.control,
    font: `600 12.5px ${FONT.ui}`,
    letterSpacing: '.06em',
    textTransform: 'uppercase',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  };
}

function trailBadge(hot: boolean): React.CSSProperties {
  return {
    font: `600 10px ${FONT.mono}`,
    background: hot ? 'rgba(224,85,69,.18)' : 'rgba(255,255,255,.06)',
    color: hot ? COLOR.redTint : COLOR.fg2,
    borderRadius: 99,
    padding: '1px 6px',
    textTransform: 'none',
    letterSpacing: 0,
  };
}

const trailBadgeDot: React.CSSProperties = {
  display: 'inline-block',
  width: 6,
  height: 6,
  marginLeft: 5,
  borderRadius: '50%',
  background: 'currentColor',
};

const body: React.CSSProperties = {
  flex: 1,
  overflowY: 'auto',
  padding: '4px 12px 12px',
};

function tag(color: string, background: string): React.CSSProperties {
  return {
    font: `600 10px ${FONT.mono}`,
    letterSpacing: '.08em',
    padding: '1.5px 6px',
    borderRadius: RADIUS.tag,
    background,
    color,
  };
}

const place: React.CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: 4,
};

const chips: React.CSSProperties = {
  gridColumn: 2,
  display: 'flex',
  gap: 5,
  marginTop: 3,
  flexWrap: 'wrap',
};

const chip: React.CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: 3,
  font: `600 11.5px ${FONT.mono}`,
  padding: '2px 5px',
  borderRadius: RADIUS.chip,
  border: '1px solid',
  whiteSpace: 'nowrap',
};

const emptyState: React.CSSProperties = {
  padding: 16,
  color: COLOR.fg2,
  fontSize: 12,
  fontStyle: 'italic',
  textAlign: 'center',
};

const debugBtn: React.CSSProperties = {
  marginTop: 8,
  padding: '6px 10px',
  background: 'transparent',
  border: `1px dashed ${COLOR.hairline}`,
  borderRadius: RADIUS.control,
  color: COLOR.fg2,
  font: `600 10px ${FONT.mono}`,
  letterSpacing: '.08em',
  cursor: 'pointer',
  textTransform: 'uppercase',
  width: '100%',
};

const trailHead: React.CSSProperties = {
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'baseline',
  padding: '6px 6px 12px',
  font: `600 12px ${FONT.ui}`,
  color: COLOR.fg2,
};

const trailGrid: React.CSSProperties = {
  display: 'grid',
  gridTemplateColumns: 'repeat(4, 1fr)',
  gap: 7,
  padding: '0 2px',
};

function cell(played: boolean, reveal: boolean, current: boolean): React.CSSProperties {
  return {
    aspectRatio: '1',
    borderRadius: RADIUS.cell,
    border: `1px solid ${current ? COLOR.gold : reveal ? 'rgba(224,85,69,.6)' : COLOR.hairline}`,
    boxShadow: current ? `0 0 0 1px ${COLOR.gold} inset` : undefined,
    background: reveal ? 'rgba(224,85,69,.12)' : played ? COLOR.raised : 'rgba(255,255,255,.02)',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    minWidth: 0,
  };
}

function cellNumber(reveal: boolean, current: boolean): React.CSSProperties {
  return {
    font: `600 12px ${FONT.mono}`,
    color: current ? COLOR.gold : reveal ? COLOR.redTint : COLOR.fg2,
  };
}

const cellMark: React.CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: 2,
  font: `600 10px ${FONT.mono}`,
  color: COLOR.fg2,
};

const cellPosition: React.CSSProperties = {
  font: `500 10px ${FONT.mono}`,
  color: COLOR.redTint,
};

const legend: React.CSSProperties = {
  display: 'flex',
  gap: 14,
  padding: '14px 6px 4px',
  font: `500 10.5px ${FONT.ui}`,
  color: COLOR.fg2,
};

const legendItem: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 5,
};

const swatch: React.CSSProperties = {
  width: 10,
  height: 10,
  borderRadius: 3,
  display: 'inline-block',
};

const rail: React.CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  gap: 8,
  padding: '6px 0',
  flex: 1,
  cursor: 'pointer',
};

const roundChip: React.CSSProperties = {
  writingMode: 'vertical-rl',
  font: `600 11px ${FONT.mono}`,
  letterSpacing: '.15em',
  color: COLOR.gold,
  padding: '10px 0',
  whiteSpace: 'nowrap',
};

const sep: React.CSSProperties = {
  width: 28,
  height: 1,
  background: COLOR.hairline,
  margin: '4px 0',
};
