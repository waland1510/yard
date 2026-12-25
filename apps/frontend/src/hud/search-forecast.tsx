import './search-forecast.css';
import type { Player } from '@yard/shared-utils';
import { isRevealRound } from '../core/map-data';
import {
  type BlockedStops,
  culpritMoveCount,
  type MoveTicketInventory,
  type MoveTicketKind,
} from '../core/move-validator';
import { getTheme } from '../core/theme-registry';
import { searchAfter } from '../core/whereabouts';
import type { Connection } from '../game/connections';
import { wording } from '../i18n/wording';
import { selectRules, useGameStateStore } from '../stores/game-state-store';
import { Icon, ticketIcon } from './icons';
import { TRANSPORT_CHIP } from './tokens';

const t = wording().table.map;
const PAYABLE: readonly MoveTicketKind[] = ['taxi', 'bus', 'underground', 'secret'];

interface SearchForecastProps {
  possible: ReadonlySet<number>;
  players: readonly Player[];
  connections: readonly Connection[];
  tickets: MoveTicketInventory;
  blocked: BlockedStops;
}

/** For Mr. X on his turn: how far each ticket would spread the search. Silent before a move that shows him anyway. */
export function SearchForecast({ possible, players, connections, tickets, blocked }: SearchForecastProps) {
  const theme = getTheme(useGameStateStore((s) => s.theme)).id;
  const moves = useGameStateStore((s) => s.moves);
  const rules = useGameStateStore(selectRules);
  const open = connections.filter(({ targetNodeId }) => !blocked.has(targetNodeId));
  const payable = PAYABLE.filter(
    (paying) => tickets[paying] > 0 && open.some(({ kind }) => paying === 'secret' || paying === kind)
  );
  if (payable.length === 0 || isRevealRound(culpritMoveCount(moves) + 1, rules)) return null;
  return (
    <div className="search-forecast" title={t.afterMoveHint}>
      {t.afterMove}
      <ul>
        {payable.map((paying) => {
          const count = searchAfter(possible, paying, players);
          const label = t.afterRide(theme, paying, count);
          return (
            <li key={paying}>
              <span role="img" aria-label={label} title={label} style={{ color: TRANSPORT_CHIP[paying].color }}>
                <Icon name={ticketIcon(paying, theme)} size={17} />
                {count}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
