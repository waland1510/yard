// The strategic map as a PRIMARY full-screen surface (the desktop default, #2). It owns the
// whole viewport. The surface button in TopPills switches back to street view.

import type { Player, RoleType } from '@yard/shared-utils';
import { useCallback, useState } from 'react';
import type { MoveTicketInventory } from '../core/move-validator';
import type { Connection } from '../game/connections';
import { selectNightMap, useRunnerStore } from '../stores/runner-store';
import { MapView } from './map-view';
import { NightMap } from './night-map';

/** Once Google has let us down, stay on the night map: retrying would flash an empty board every visit. */
let googleFailed = false;

interface MapSurfaceProps {
  currentNodeId: number;
  connections: readonly Connection[];
  isMyTurn: boolean;
  currentTurnRole: string;
  viewerRole: RoleType | null;
  players: readonly Player[];
  culpritMoveCount: number;
  tickets: MoveTicketInventory;
  secretArmed: boolean;
  /** Hide the map (keeping it mounted) so the FPV ride cinematic shows through. */
  hidden?: boolean;
  /** Post-game replay (#11). */
  isReplay?: boolean;
  onConnectionClick: (conn: Connection) => void;
}

export function MapSurface({
  currentNodeId,
  connections,
  isMyTurn,
  currentTurnRole,
  viewerRole,
  players,
  culpritMoveCount,
  tickets,
  secretArmed,
  hidden = false,
  isReplay = false,
  onConnectionClick,
}: MapSurfaceProps) {
  const [failed, setFailed] = useState(googleFailed);
  const nightMap = useRunnerStore(selectNightMap);
  const giveUpOnGoogle = useCallback(() => {
    googleFailed = true;
    setFailed(true);
  }, []);
  if (failed || nightMap) {
    return (
      <div style={hidden ? hostHidden : host}>
        <NightMap
          currentNodeId={currentNodeId}
          connections={connections}
          interactive={isMyTurn}
          viewerRole={viewerRole}
          players={players}
          culpritMoveCount={culpritMoveCount}
          tickets={tickets}
          secretArmed={secretArmed}
          isReplay={isReplay}
          hidden={hidden}
          googleFailed={failed}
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
        secretArmed={secretArmed}
        isReplay={isReplay}
        onConnectionClick={onConnectionClick}
        onUnavailable={giveUpOnGoogle}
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
