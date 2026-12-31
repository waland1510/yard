// The strategic map as a PRIMARY full-screen surface (the desktop default, #2). It owns the
// whole viewport. The surface button in TopPills switches back to street view.

import type { Player, RoleType } from '@yard/shared-utils';
import type { BlockedStops, MoveTicketInventory } from '../core/move-validator';
import { getTheme, isInLondon } from '../core/theme-registry';
import type { Connection } from '../game/connections';
import { useGameStateStore } from '../stores/game-state-store';
import { selectNightMap, useRunnerStore } from '../stores/runner-store';
import { MapView } from './map-view';
import { NightMap } from './night-map';

interface MapSurfaceProps {
  currentNodeId: number;
  touchTour?: boolean;
  connections: readonly Connection[];
  isMyTurn: boolean;
  currentTurnRole: string;
  viewerRole: RoleType | null;
  players: readonly Player[];
  culpritMoveCount: number;
  tickets: MoveTicketInventory;
  blocked: BlockedStops;
  secretArmed: boolean;
  /** Hide the map (keeping it mounted) so the FPV ride cinematic shows through. */
  hidden?: boolean;
  /** Post-game replay (#11). */
  isReplay?: boolean;
  onConnectionClick: (conn: Connection) => void;
}

export function MapSurface({
  currentNodeId,
  touchTour = false,
  connections,
  isMyTurn,
  currentTurnRole,
  viewerRole,
  players,
  culpritMoveCount,
  tickets,
  blocked,
  secretArmed,
  hidden = false,
  isReplay = false,
  onConnectionClick,
}: MapSurfaceProps) {
  // Once Google has let us down, stay on the night map: retrying would flash an empty board every visit.
  const failed = useRunnerStore((s) => s.googleFailed);
  const setGoogleFailed = useRunnerStore((s) => s.setGoogleFailed);
  const nightMap = useRunnerStore(selectNightMap);
  const abroad = useGameStateStore((s) => !isInLondon(getTheme(s.theme).id));
  if (touchTour || failed || nightMap || abroad) {
    return (
      <div style={hidden ? hostHidden : host}>
        <NightMap
          currentNodeId={currentNodeId}
          connections={connections}
          interactive={!touchTour && isMyTurn}
          touchTour={touchTour}
          viewerRole={viewerRole}
          players={players}
          culpritMoveCount={culpritMoveCount}
          tickets={tickets}
          blocked={blocked}
          secretArmed={secretArmed}
          isReplay={isReplay}
          hidden={hidden}
          googleFailed={failed && !abroad}
          onConnectionClick={onConnectionClick}
        />
      </div>
    );
  }
  return (
    <div style={hidden ? hostHidden : host}>
      <MapView
        currentNodeId={currentNodeId}
        connections={connections}
        interactive={isMyTurn}
        isMyTurn={isMyTurn}
        currentTurnRole={currentTurnRole}
        viewerRole={viewerRole}
        players={players}
        culpritMoveCount={culpritMoveCount}
        tickets={tickets}
        blocked={blocked}
        secretArmed={secretArmed}
        isReplay={isReplay}
        onConnectionClick={onConnectionClick}
        hidden={hidden}
        onUnavailable={setGoogleFailed}
      />
    </div>
  );
}

const host: React.CSSProperties = {
  position: 'fixed',
  inset: 0,
  zIndex: 5,
  background: '#0b0d12',
};

// During a ride the canvas (z 0) plays the cinematic; hide the map without unmounting
// so Google Maps stays initialized.
const hostHidden: React.CSSProperties = {
  ...host,
  visibility: 'hidden',
  pointerEvents: 'none',
};
