import './squad-pins.css';
import { type Player, placePin, type RoleType, type SquadPin } from '@yard/shared-utils';
import { type CSSProperties, useEffect } from 'react';
import { at } from '../board/geometry';
import { pinLine } from '../core/move-feed';
import { characterFor, getTheme } from '../core/theme-registry';
import { getWebSocketClient } from '../net/websocket-singleton';
import { useGameStateStore } from '../stores/game-state-store';
import { useRunnerStore } from '../stores/runner-store';
import { useSquadPinStore } from '../stores/squad-pin-store';
import { IconLabel } from './icons';
import { mapPill } from './map-switch';
import { PLAYER_COLOR } from './tokens';

/** Leaning away from the portrait that stands to the right of an occupied stop. */
const LEAN_DEG = [-24, -62, 12, -100, 48];

const NO_PINS: readonly SquadPin[] = [];

/** The squad's pins, for a detective still on the hunt; null for anyone who shouldn't see them. */
export function useSquadPins(viewerRole: RoleType | null, isReplay: boolean): readonly SquadPin[] | null {
  const pins = useSquadPinStore((s) => s.pins);
  const playing = useGameStateStore((s) => s.status === 'active');
  return playing && !isReplay && viewerRole !== null && viewerRole !== 'culprit' ? pins : null;
}

/** Pins a stop for the squad, or takes your pin down if it is already there. */
export function pinStop(node: number): void {
  const { pins, share, setPlacing } = useSquadPinStore.getState();
  const me = useRunnerStore.getState().myRole;
  setPlacing(false);
  if (!pins || !me || me === 'culprit') return;
  const mine = pins.find(({ role }) => role === me)?.node;
  const next = mine === node ? null : node;
  share(placePin(pins, me, next));
  getWebSocketClient().send('pinStop', next === null ? {} : { position: next });
}

export function PinButton() {
  const placing = useSquadPinStore((s) => s.placing);
  const setPlacing = useSquadPinStore((s) => s.setPlacing);
  useEffect(() => () => setPlacing(false), [setPlacing]);
  useEffect(() => {
    if (!placing) return;
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && setPlacing(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [placing, setPlacing]);
  return (
    <button
      type="button"
      style={placing ? pinOn : mapPill}
      aria-pressed={placing}
      title="Show your squad where you think he is. Tap your own pin to take it down."
      onClick={() => setPlacing(!placing)}
    >
      <IconLabel icon="pin">{placing ? 'Tap any stop' : 'Pin a stop'}</IconLabel>
    </button>
  );
}

export function NightPins({ pins, players }: { pins: readonly SquadPin[] | null; players: readonly Player[] }) {
  const theme = getTheme(useGameStateStore((s) => s.theme));
  const shown = pins ?? NO_PINS;
  return shown.map((pin, i) => {
    const { role, node } = pin;
    const lean = LEAN_DEG[shown.slice(0, i).filter((other) => other.node === node).length];
    return (
      <g key={`${role}-${node}`} transform={`translate(${at(node).x} ${at(node).y})`}>
        <title>{pinLine(pin, players, theme)}</title>
        <g className="squad-pin">
          <g transform={`rotate(${lean})`}>
            <path d="M0 -10 L-9 -34 L9 -34 Z" fill={PLAYER_COLOR[role]} />
            <g transform={`translate(0 -44) rotate(${-lean})`}>
              <circle r={17} fill={PLAYER_COLOR[role]} />
              <image
                href={characterFor(theme, role).image}
                x={-13}
                y={-13}
                width={26}
                height={26}
                clipPath="url(#night-face)"
                preserveAspectRatio="xMidYMid slice"
              />
            </g>
          </g>
        </g>
      </g>
    );
  });
}

const pinOn: CSSProperties = {
  ...mapPill,
  background: '#e8b64c',
  color: '#231d0e',
};
