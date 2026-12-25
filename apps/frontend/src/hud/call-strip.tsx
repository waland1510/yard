// Group call, side-strip layout: a column of face tiles down the free part of the right
// edge, collapsible to avatars. Remote audio plays through CallAudio regardless of layout,
// so every <video> here stays muted.

import { useEffect, useRef } from 'react';
import { SEATS } from '../core/cast';
import { characterFor, getTheme } from '../core/theme-registry';
import { wording } from '../i18n/wording';
import {
  LOCAL_TILE_ID,
  selectCallAvailable,
  selectCallCam,
  selectCallCollapsed,
  selectCallError,
  selectCallJoined,
  selectCallJoining,
  selectCallMic,
  selectCallPeers,
  selectLocalStream,
  selectOthersInCall,
  selectSpeaking,
  useCallStore,
} from '../stores/call-store';
import { useGameStateStore } from '../stores/game-state-store';
import { useRunnerStore } from '../stores/runner-store';
import { Icon } from './icons';
import { COLOR, FONT, iconSquare, PLAYER_COLOR, pillCompact, RADIUS, SCREEN_MARGIN, SHADOW, TAP } from './tokens';
import { useNarrowViewport } from './use-viewport';

const t = wording().table.call;

interface Tile {
  id: string;
  name: string;
  role: string;
  /** Whom they play, or nothing until the call knows their seat. */
  character: string;
  stream: MediaStream | null;
  mic: boolean;
  cam: boolean;
  isLocal: boolean;
  connecting: boolean;
}

const selectPairingRole = (s: ReturnType<typeof useRunnerStore.getState>) => s.pairingRole;
const selectMyRole = (s: ReturnType<typeof useRunnerStore.getState>) => s.myRole;
const selectMyName = (s: ReturnType<typeof useRunnerStore.getState>) => s.myName;

export function CallStrip() {
  const available = useCallStore(selectCallAvailable);
  const joined = useCallStore(selectCallJoined);
  const collapsed = useCallStore(selectCallCollapsed);
  const pairingRole = useRunnerStore(selectPairingRole);

  const calling = useCallStore((s) => selectCallJoining(s) || selectCallError(s) !== null || selectOthersInCall(s) > 0);

  if (!available || pairingRole === 'controller' || !(joined || calling)) return null;
  return (
    <>
      <CallAudio />
      {!joined ? <JoinButton /> : collapsed ? <CollapsedStrip /> : <ExpandedStrip />}
    </>
  );
}

function useTiles(): Tile[] {
  const peers = useCallStore(selectCallPeers);
  const localStream = useCallStore(selectLocalStream);
  const mic = useCallStore(selectCallMic);
  const cam = useCallStore(selectCallCam);
  const myRole = useRunnerStore(selectMyRole);
  const myName = useRunnerStore(selectMyName);
  const theme = getTheme(useGameStateStore((s) => s.theme));
  const characterOf = (role: string | null) => {
    const seat = SEATS.find((known) => known === role);
    return seat ? characterFor(theme, seat).name : '';
  };
  return [
    {
      id: LOCAL_TILE_ID,
      name: myName || t.you,
      role: myRole ?? '',
      character: characterOf(myRole),
      stream: localStream,
      mic,
      cam,
      isLocal: true,
      connecting: false,
    },
    ...peers.map((p) => ({
      id: p.clientId,
      name: p.username,
      role: p.role,
      character: characterOf(p.role),
      stream: p.stream,
      mic: p.mic,
      cam: p.cam,
      isLocal: false,
      connecting: p.connection !== 'connected',
    })),
  ];
}

function JoinButton() {
  const top = useStripTop();
  const joining = useCallStore(selectCallJoining);
  const othersInCall = useCallStore(selectOthersInCall);
  const error = useCallStore(selectCallError);
  const { join } = useCallStore.getState();
  return (
    <div style={{ ...joinWrap, top }}>
      <button type="button" style={joinPill} onClick={join} disabled={joining}>
        <Icon name="camera" size={16} />
        {joining ? t.joining : t.join}
        {othersInCall > 0 && <span style={countBadge}>{t.others(othersInCall)}</span>}
      </button>
      {error && <div style={errorText}>{error}</div>}
    </div>
  );
}

function ExpandedStrip() {
  const top = useStripTop();
  const tiles = useTiles();
  const speaking = useCallStore(selectSpeaking);
  const error = useCallStore(selectCallError);
  return (
    <section style={{ ...strip, top }} aria-label={t.label}>
      <div style={tileList}>
        {tiles.map((t) => (
          <VideoTile key={t.id} tile={t} speaking={!!speaking[t.id]} />
        ))}
      </div>
      {error && <div style={errorText}>{error}</div>}
      <CallControls />
    </section>
  );
}

function CollapsedStrip() {
  const top = useStripTop();
  const tiles = useTiles();
  const speaking = useCallStore(selectSpeaking);
  const mic = useCallStore(selectCallMic);
  const { toggleMic, setCollapsed } = useCallStore.getState();
  return (
    <section style={{ ...strip, top, width: 'auto', alignItems: 'center' }} aria-label={t.label}>
      {tiles.map((t) => (
        <Avatar key={t.id} tile={t} speaking={!!speaking[t.id]} size={40} />
      ))}
      <button type="button" style={controlButton} onClick={toggleMic} aria-label={mic ? t.mute : t.unmute}>
        <Icon name={mic ? 'mic' : 'micOff'} />
      </button>
      <button type="button" style={controlButton} onClick={() => setCollapsed(false)} aria-label={t.show}>
        <Icon name="chevronLeft" size={15} />
      </button>
    </section>
  );
}

function CallControls() {
  const mic = useCallStore(selectCallMic);
  const cam = useCallStore(selectCallCam);
  const { toggleMic, toggleCam, leave, setCollapsed } = useCallStore.getState();
  return (
    <div style={controls}>
      <button
        type="button"
        style={{ ...controlButton, background: mic ? COLOR.pill : COLOR.red }}
        onClick={toggleMic}
        aria-label={mic ? t.mute : t.unmute}
      >
        <Icon name={mic ? 'mic' : 'micOff'} />
      </button>
      <button
        type="button"
        style={{ ...controlButton, background: cam ? COLOR.pill : COLOR.red }}
        onClick={toggleCam}
        aria-label={cam ? t.cameraOff : t.cameraOn}
      >
        <Icon name={cam ? 'camera' : 'cameraOff'} />
      </button>
      <button type="button" style={controlButton} onClick={() => setCollapsed(true)} aria-label={t.collapse}>
        <Icon name="chevronRight" size={15} />
      </button>
      <button type="button" style={{ ...controlButton, background: COLOR.red }} onClick={leave} aria-label={t.leave}>
        <Icon name="close" size={15} />
      </button>
    </div>
  );
}

function VideoTile({ tile, speaking }: { tile: Tile; speaking: boolean }) {
  const { name, role, character, stream, mic, cam, isLocal, connecting } = tile;
  const who = isLocal ? t.you : name || character;
  const showVideo = cam && !!stream;
  return (
    <div
      style={{
        ...tileBox,
        boxShadow: speaking ? `0 0 0 2px ${COLOR.greenTint}` : `0 0 0 1px ${COLOR.hairline}`,
      }}
    >
      {showVideo ? (
        <StreamVideo stream={stream} mirrored={isLocal} />
      ) : (
        <div style={tileAvatar}>
          <Avatar tile={tile} speaking={false} size={44} />
        </div>
      )}
      <div style={nameBar}>
        <span style={{ ...roleDot, background: PLAYER_COLOR[role] ?? COLOR.fg2 }} />
        <span style={nameText}>
          {who}
          {character && who !== character && <span style={roleText}> · {character}</span>}
        </span>
        {!mic && (
          <span role="img" aria-label={t.muted}>
            <Icon name="micOff" size={13} />
          </span>
        )}
      </div>
      {connecting && <div style={connectingBadge}>{t.connecting}</div>}
    </div>
  );
}

function Avatar({ tile, speaking, size }: { tile: Tile; speaking: boolean; size: number }) {
  return (
    <div
      title={tile.isLocal ? t.you : tile.name}
      style={{
        width: size,
        height: size,
        borderRadius: RADIUS.pill,
        background: PLAYER_COLOR[tile.role] ?? COLOR.avatarBg,
        color: '#fff',
        font: `700 ${Math.round(size * 0.36)}px ${FONT.ui}`,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        flex: 'none',
        opacity: tile.connecting ? 0.5 : 1,
        boxShadow: speaking ? `0 0 0 3px ${COLOR.greenTint}` : 'none',
      }}
    >
      {initials(tile.name || tile.character)}
    </div>
  );
}

function StreamVideo({ stream, mirrored }: { stream: MediaStream; mirrored: boolean }) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    if (ref.current && ref.current.srcObject !== stream) ref.current.srcObject = stream;
  }, [stream]);
  return (
    <video
      ref={ref}
      autoPlay
      playsInline
      muted
      style={{ ...videoFill, transform: mirrored ? 'scaleX(-1)' : undefined }}
    />
  );
}

function CallAudio() {
  const peers = useCallStore(selectCallPeers);
  return <>{peers.map((p) => (p.stream ? <PeerAudio key={p.clientId} stream={p.stream} /> : null))}</>;
}

function PeerAudio({ stream }: { stream: MediaStream }) {
  const ref = useRef<HTMLAudioElement>(null);
  useEffect(() => {
    if (ref.current && ref.current.srcObject !== stream) ref.current.srcObject = stream;
  }, [stream]);
  // biome-ignore lint/a11y/useMediaCaption: live call audio has no caption track
  return <audio ref={ref} autoPlay />;
}

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  return parts
    .slice(0, 2)
    .map(([first]) => first.toUpperCase())
    .join('');
}

const STRIP_WIDTH = 188;
// Clears the map's top-right button column above and its transport legend below.
const STRIP_TOP = 156;
const STRIP_BOTTOM_CLEARANCE = 228;
// Phone: the button column sits below the centred top pills, so the strip follows it down.
const STRIP_TOP_NARROW = 250;

function useStripTop(): number {
  return useNarrowViewport() ? STRIP_TOP_NARROW : STRIP_TOP;
}

const anchor: React.CSSProperties = {
  position: 'fixed',
  right: SCREEN_MARGIN,
  top: STRIP_TOP,
  zIndex: 20,
  fontFamily: FONT.ui,
  color: COLOR.fg,
};

const joinWrap: React.CSSProperties = {
  ...anchor,
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'flex-end',
  gap: 6,
};

const joinPill: React.CSSProperties = {
  ...pillCompact,
};

const countBadge: React.CSSProperties = {
  font: `600 11px ${FONT.mono}`,
  color: COLOR.greenTint,
};

const strip: React.CSSProperties = {
  ...anchor,
  width: STRIP_WIDTH,
  maxHeight: `calc(100vh - ${STRIP_TOP + STRIP_BOTTOM_CLEARANCE}px)`,
  display: 'flex',
  flexDirection: 'column',
  gap: 8,
  padding: 8,
  boxSizing: 'border-box',
  background: 'rgba(23,25,30,.88)',
  border: `1px solid ${COLOR.hairline}`,
  borderRadius: RADIUS.card,
  boxShadow: SHADOW.dock,
};

const tileList: React.CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: 6,
  overflowY: 'auto',
  minHeight: 0,
};

const tileBox: React.CSSProperties = {
  position: 'relative',
  flex: 'none',
  aspectRatio: '4 / 3',
  borderRadius: RADIUS.cell,
  overflow: 'hidden',
  background: COLOR.avatarBg,
};

const videoFill: React.CSSProperties = {
  width: '100%',
  height: '100%',
  objectFit: 'cover',
  display: 'block',
};

const tileAvatar: React.CSSProperties = {
  position: 'absolute',
  inset: 0,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
};

const nameBar: React.CSSProperties = {
  position: 'absolute',
  left: 0,
  right: 0,
  bottom: 0,
  display: 'flex',
  alignItems: 'center',
  gap: 5,
  padding: '4px 6px',
  background: 'linear-gradient(transparent, rgba(0,0,0,.65))',
  font: `600 11px ${FONT.ui}`,
};

const roleDot: React.CSSProperties = {
  width: 7,
  height: 7,
  borderRadius: RADIUS.pill,
  flex: 'none',
};

const nameText: React.CSSProperties = {
  flex: 1,
  minWidth: 0,
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap',
};

const roleText: React.CSSProperties = {
  color: COLOR.fg2,
  fontWeight: 500,
};

const connectingBadge: React.CSSProperties = {
  position: 'absolute',
  top: 4,
  right: 4,
  padding: '2px 6px',
  borderRadius: RADIUS.tag,
  background: 'rgba(0,0,0,.6)',
  color: COLOR.fg2,
  font: `500 10px ${FONT.ui}`,
};

const controls: React.CSSProperties = {
  display: 'flex',
  justifyContent: 'space-between',
  gap: 4,
};

const controlButton: React.CSSProperties = {
  ...iconSquare,
  width: TAP,
  height: TAP,
  background: COLOR.pill,
  border: 0,
  color: '#fff',
  fontSize: 14,
};

const errorText: React.CSSProperties = {
  maxWidth: STRIP_WIDTH,
  color: COLOR.redTint,
  font: `500 11px ${FONT.ui}`,
  textAlign: 'right',
};
