import type { RoleType } from '@yard/shared-utils';
import { ALL_EDGES, coordsForNode } from '../game/london-coords';

export interface TrackingMapOptions {
  canvas: HTMLCanvasElement;
  suspect: number;
  color: string;
  units: readonly { role: RoleType; node: number; color: string }[];
  /** Skip the zoom and hold still. */
  steady: boolean;
}

const LONGITUDE_SQUEEZE = Math.cos((51.51 * Math.PI) / 180);
const ZOOM_MS = 1500;
const CITY_SPAN = 0.075;
const MIN_LOCAL_SPAN = 0.021;

const project = (node: number) => {
  const { lat, lng } = coordsForNode(node);
  return { x: lng * LONGITUDE_SQUEEZE, y: -lat };
};

/** The whole city pulling in to the block where he was seen. Returns a stop function. */
export function runTrackingMap({ canvas, suspect, color, units, steady }: TrackingMapOptions): () => void {
  const context = canvas.getContext('2d');
  if (!context) return () => undefined;
  const ratio = Math.min(2, window.devicePixelRatio);
  const size = canvas.clientWidth || 220;
  canvas.width = size * ratio;
  canvas.height = size * ratio;
  const roads = ALL_EDGES.filter((edge) => edge.kind !== 'river').map((edge) => ({
    a: project(edge.a),
    b: project(edge.b),
    tube: edge.kind === 'underground',
  }));
  const target = project(suspect);
  const reach = Math.min(
    ...units.map(({ node }) => Math.hypot(project(node).x - target.x, project(node).y - target.y))
  );
  const localSpan = Math.min(CITY_SPAN, Math.max(MIN_LOCAL_SPAN, units.length > 0 ? reach * 2.5 : 0));
  const start = performance.now();
  let raf = 0;

  function draw(now: number) {
    if (!context) return;
    const t = steady ? 1 : Math.min(1, (now - start) / ZOOM_MS);
    const span = CITY_SPAN * (localSpan / CITY_SPAN) ** (1 - (1 - t) ** 3);
    const at = (p: { x: number; y: number }) =>
      [((p.x - target.x) / span + 0.5) * size, ((p.y - target.y) / span + 0.5) * size] as const;
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    context.clearRect(0, 0, size, size);

    for (const tube of [true, false]) {
      context.beginPath();
      for (const road of roads) {
        if (road.tube !== tube) continue;
        context.moveTo(...at(road.a));
        context.lineTo(...at(road.b));
      }
      context.strokeStyle = tube ? 'rgba(170,190,215,.14)' : 'rgba(190,210,235,.42)';
      context.lineWidth = 1.2;
      context.stroke();
    }
    for (const unit of units) {
      context.beginPath();
      context.arc(...at(project(unit.node)), 5, 0, Math.PI * 2);
      context.fillStyle = unit.color;
      context.fill();
      context.strokeStyle = '#0b0d10';
      context.lineWidth = 1.5;
      context.stroke();
    }
    const beat = steady ? 0.35 : ((now - start) / 900) % 1;
    const centre = size / 2;
    context.strokeStyle = color;
    context.globalAlpha = 1 - beat;
    context.lineWidth = 2;
    context.beginPath();
    context.arc(centre, centre, 6 + beat * 34, 0, Math.PI * 2);
    context.stroke();
    context.globalAlpha = 1;
    context.fillStyle = color;
    context.beginPath();
    context.arc(centre, centre, 6, 0, Math.PI * 2);
    context.fill();
    if (!steady) raf = requestAnimationFrame(draw);
  }
  draw(start);
  return () => cancelAnimationFrame(raf);
}
