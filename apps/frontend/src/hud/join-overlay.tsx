// Shown to players who arrive at an invite link without an explicit ?role= in the URL.
// Any seat without a person in it is free: the AI hands it over as soon as someone sits down.
// On confirm, navigates to /game/:channel?role=...&name=...&theme=... so the URL is
// shareable from that point on.

import { cleanName, NAME_MAX_LENGTH, type RoleType, rulesFor } from '@yard/shared-utils';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { lengthLine } from '../core/game-length';
import { getTheme, THEME_NAMES } from '../core/theme-registry';
import { wording } from '../i18n/wording';
import { recordVisit } from '../net/rest-client';
import { type Seats, watchSeats } from '../net/watch-seats';
import { useGameStateStore } from '../stores/game-state-store';
import { useRunnerStore } from '../stores/runner-store';
import { NameDie } from './name-die';
import { COLOR, PLAYER_COLOR } from './tokens';

const { names, table } = wording();
const t = table.join;
const ROLES: readonly RoleType[] = ['culprit', 'detective1', 'detective2', 'detective3', 'detective4', 'detective5'];

interface JoinOverlayProps {
  channel: string;
  onJoin: (role: RoleType, name: string) => void;
}

export function JoinOverlay({ channel, onJoin }: JoinOverlayProps) {
  const themeId = useGameStateStore((s) => s.theme);
  const lastUsername = useRunnerStore((s) => s.lastUsername);
  const [picked, setPicked] = useState<RoleType | null>(null);
  const [name, setName] = useState(lastUsername);
  const [seats, setSeats] = useState<Seats | null>(null);
  const navigate = useNavigate();
  const theme = getTheme(themeId);
  const { length } = rulesFor(channel);

  // Fetch presence from the backend so taken seats are visibly disabled.
  useEffect(() => {
    const { setTheme } = useGameStateStore.getState();
    return watchSeats(channel, (seen) => {
      setSeats(seen);
      const played = THEME_NAMES.find((known) => known === seen.theme);
      if (played) setTheme(played);
    });
  }, [channel]);

  const free = ROLES.filter((seat) => !seats?.people.has(seat));
  const role = picked && free.includes(picked) ? picked : (free.find((seat) => seat !== 'culprit') ?? free[0] ?? null);
  const me = cleanName(name);
  const canJoin = seats != null && role != null && me !== '';

  const handleJoin = () => {
    if (!canJoin || role == null) return;
    recordVisit(me);
    const params = new URLSearchParams({ role, name: me, theme: themeId });
    navigate(`/game/${encodeURIComponent(channel)}?${params.toString()}`, { replace: true });
    onJoin(role, me);
  };

  return (
    <div style={backdrop}>
      <div style={card}>
        <div style={kicker}>{t.invited}</div>
        <div style={channelTag}>{channel}</div>
        <div style={lengthStyle}>{lengthLine(length)}</div>

        <div style={{ marginTop: 20, marginBottom: 12, fontSize: 14, color: 'rgba(255,255,255,0.65)' }}>
          {seats && free.length === 0 ? t.full : t.pick}
        </div>
        <div style={roleGrid}>
          {ROLES.map((r) => {
            const isCulprit = r === 'culprit';
            const idx = isCulprit ? -1 : parseInt(r.replace('detective', ''), 10) - 1;
            const character = isCulprit ? theme.characters.culprit : theme.characters.detectives[idx];
            const color = PLAYER_COLOR[r] ?? COLOR.fg2;
            const isSel = role === r;
            const roleLabel = names.seat(r);
            const takenBy = seats?.people.get(r);
            const isTaken = !free.includes(r);
            return (
              <button
                type="button"
                key={r}
                style={roleCard(isSel, color, isTaken)}
                onClick={() => setPicked(r)}
                disabled={isTaken}
                title={isTaken ? t.takenBy(takenBy || null) : undefined}
              >
                <img
                  src={character.image}
                  alt={character.name}
                  style={{
                    ...avatar,
                    borderColor: isSel ? color : 'rgba(255,255,255,0.2)',
                    filter: isTaken ? 'grayscale(0.8)' : undefined,
                  }}
                  onError={(e) => {
                    (e.currentTarget as HTMLImageElement).style.visibility = 'hidden';
                  }}
                />
                <div style={roleName}>{character.name}</div>
                {roleLabel !== character.name && <div style={roleSub}>{roleLabel}</div>}
                {!isTaken && (seats?.keptByAI.has(r) || seats?.nicknames[r]) && (
                  <div style={roleSub}>
                    {[seats.keptByAI.has(r) && t.aiPlays, seats.nicknames[r]].filter(Boolean).join(' · ')}
                  </div>
                )}
                {isTaken && <div style={takenBadge}>{t.taken(takenBy || null)}</div>}
              </button>
            );
          })}
        </div>

        <div style={joinRow}>
          <div className="name-die-field" style={nameField}>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={t.name}
              maxLength={NAME_MAX_LENGTH}
              style={nameInput}
            />
            <NameDie
              seat={role}
              theme={theme}
              typed={seats ? { ...seats.nicknames, ...Object.fromEntries(seats.people) } : undefined}
              name={name}
              onRoll={setName}
            />
          </div>
          <button
            type="button"
            style={joinButton(theme.palette.accent, canJoin)}
            disabled={!canJoin}
            onClick={handleJoin}
          >
            {t.enter}
          </button>
        </div>
      </div>
    </div>
  );
}

const lengthStyle: React.CSSProperties = { marginTop: 8, fontSize: 14 };

const backdrop: React.CSSProperties = {
  position: 'fixed',
  inset: 0,
  padding: '12px 0',
  background: 'rgba(5, 6, 10, 0.85)',
  display: 'flex',
  zIndex: 70,
  overflowY: 'auto',
  color: '#fff',
  fontFamily: 'var(--font-ui)',
  backdropFilter: 'blur(6px)',
};

const card: React.CSSProperties = {
  margin: 'auto',
  background: 'rgba(15, 18, 24, 0.94)',
  border: '1px solid rgba(255,255,255,0.12)',
  borderRadius: 16,
  padding: 'clamp(22px, 5vw, 32px) clamp(16px, 5vw, 40px)',
  textAlign: 'center',
  boxShadow: '0 20px 80px rgba(0,0,0,0.7)',
  maxWidth: 620,
  width: '90vw',
};

const kicker: React.CSSProperties = {
  fontSize: 12,
  letterSpacing: 3,
  color: 'rgba(255,255,255,0.5)',
  textTransform: 'uppercase',
};

const channelTag: React.CSSProperties = {
  marginTop: 8,
  fontFamily: 'ui-monospace, "SF Mono", monospace',
  fontSize: 24,
  fontWeight: 700,
  letterSpacing: 4,
  color: '#fff',
};

const roleGrid: React.CSSProperties = {
  display: 'grid',
  gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
  gap: 'clamp(8px, 2vw, 12px)',
};

function roleCard(selected: boolean, color: string, taken = false): React.CSSProperties {
  return {
    padding: '14px 6px',
    background: selected ? `${color}22` : 'rgba(255,255,255,0.04)',
    border: `2px solid ${selected ? color : 'rgba(255,255,255,0.1)'}`,
    borderRadius: 10,
    cursor: taken ? 'not-allowed' : 'pointer',
    color: '#fff',
    transition: 'all 160ms ease',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: 6,
    fontFamily: 'inherit',
    opacity: taken ? 0.6 : 1,
    position: 'relative',
  };
}

const takenBadge: React.CSSProperties = {
  fontSize: 12,
  color: '#f08a7c',
  fontWeight: 600,
  fontFamily: 'inherit',
  maxWidth: '100%',
  overflow: 'hidden',
  textOverflow: 'ellipsis',
};

const avatar: React.CSSProperties = {
  width: 56,
  height: 56,
  borderRadius: '50%',
  border: '2px solid',
  objectFit: 'cover',
  background: '#1a1a1a',
};

const roleName: React.CSSProperties = {
  fontSize: 13,
  fontWeight: 600,
};

const roleSub: React.CSSProperties = {
  fontSize: 12,
  color: 'rgba(255,255,255,0.6)',
};

const joinRow: React.CSSProperties = {
  display: 'flex',
  flexWrap: 'wrap',
  justifyContent: 'center',
  gap: 12,
  marginTop: 18,
};

const nameField: React.CSSProperties = {
  width: 280,
};

const nameInput: React.CSSProperties = {
  width: '100%',
  height: 48,
  paddingInline: 52,
  fontSize: 16,
  background: 'rgba(255,255,255,0.05)',
  border: '2px solid rgba(255,255,255,0.2)',
  borderRadius: 8,
  color: '#fff',
  fontFamily: 'inherit',
  textAlign: 'center',
  outline: 'none',
};

function joinButton(accent: string, enabled: boolean): React.CSSProperties {
  return {
    minHeight: 48,
    padding: '0 36px',
    background: enabled ? accent : 'rgba(255,255,255,0.1)',
    border: 'none',
    borderRadius: 8,
    color: enabled ? '#0a0a0a' : 'rgba(255,255,255,0.4)',
    fontSize: 14,
    fontWeight: 700,
    letterSpacing: 2,
    cursor: enabled ? 'pointer' : 'not-allowed',
    textTransform: 'uppercase',
    fontFamily: 'inherit',
  };
}
