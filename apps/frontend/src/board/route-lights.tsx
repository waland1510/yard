import type { CSSProperties } from 'react';
import { at } from './geometry';
import { between, Vehicle } from './traffic';
import type { RideKind } from './traffic-routes';

interface Route {
  kind: RideKind;
  to: number;
}

interface RouteLightsProps {
  from: number;
  open: readonly Route[];
  pointed: Route | null;
}

const SPARK_GAP_S = 0.55;
const GLOW_WIDTH: Record<RideKind, number> = { taxi: 13, bus: 17, underground: 22, river: 18 };

/** The road a tap would take, glowing while the player points at its stop. Belongs under the roads' own lines. */
export function RouteGlow({ from, pointed }: Pick<RouteLightsProps, 'from' | 'pointed'>) {
  if (!pointed) return null;
  const { kind, to } = pointed;
  return (
    <line
      className={`route-glow route-glow--${kind}`}
      strokeWidth={GLOW_WIDTH[kind]}
      x1={at(from).x}
      y1={at(from).y}
      x2={at(to).x}
      y2={at(to).y}
    />
  );
}

export function RouteLights({ from, open, pointed }: RouteLightsProps) {
  return (
    <>
      {open.map(({ kind, to }, i) => (
        <i
          key={`${from}-${kind}-${to}`}
          className={`route-spark route-spark--${kind}`}
          style={{ ...between(from, to), animationDelay: `${i * SPARK_GAP_S}s` } as CSSProperties}
        />
      ))}
      {pointed && (
        <div key={`ride-${pointed.kind}-${pointed.to}`} className="route-ride" style={between(from, pointed.to)}>
          <Vehicle kind={pointed.kind} from={from} to={pointed.to} />
        </div>
      )}
    </>
  );
}
