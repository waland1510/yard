import { type RefObject, useEffect, useRef } from 'react';

/** A window onto the board, in board units around a centre. */
export interface MapView {
  x: number;
  y: number;
  width: number;
  height: number;
}

const GLIDE_MS = 700;
const TAP_SLOP_PX = 8;
const MIN_WIDTH = 220;
const MAX_WIDTH = 2200;

/** Drag, pinch and wheel for an SVG board. A new `frame` glides the view to it. */
export function useMapView(
  svgRef: RefObject<SVGSVGElement | null>,
  frame: MapView,
  tapRef: RefObject<(x: number, y: number, unitsPerPixel: number) => void>,
  /** What to drag, when the picture reaches beyond the SVG's own box. */
  surfaceRef: RefObject<HTMLElement | SVGSVGElement | null> = svgRef
) {
  const frameToRef = useRef<((frame: MapView) => void) | null>(null);

  useEffect(() => {
    const svg = svgRef.current;
    const surface = surfaceRef.current as HTMLElement | null;
    if (!svg || !surface) return;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const view = { x: 600, y: 425, scale: 1 };
    let framed: MapView | null = null;
    let raf = 0;

    const show = () => {
      const [w, h] = [svg.clientWidth * view.scale, svg.clientHeight * view.scale];
      svg.setAttribute('viewBox', `${view.x - w / 2} ${view.y - h / 2} ${w} ${h}`);
    };
    const scaleToFit = (frame: MapView) =>
      Math.max(frame.width / Math.max(1, svg.clientWidth), frame.height / Math.max(1, svg.clientHeight));
    const clampScale = (scale: number) =>
      Math.min(MAX_WIDTH / svg.clientWidth, Math.max(MIN_WIDTH / svg.clientWidth, scale));

    frameToRef.current = (frame) => {
      cancelAnimationFrame(raf);
      const first = framed === null;
      framed = frame;
      const from = { ...view };
      const to = { x: frame.x, y: frame.y, scale: scaleToFit(frame) };
      const start = performance.now();
      const glide = (now: number) => {
        const t = first || still ? 1 : Math.min(1, Math.max(0, now - start) / GLIDE_MS);
        const ease = 1 - (1 - t) ** 3;
        view.x = from.x + (to.x - from.x) * ease;
        view.y = from.y + (to.y - from.y) * ease;
        view.scale = from.scale + (to.scale - from.scale) * ease;
        show();
        if (t < 1) raf = requestAnimationFrame(glide);
      };
      glide(start);
    };

    const locate = (px: number, py: number) => {
      const box = svg.getBoundingClientRect();
      return {
        x: view.x + (px - box.left - box.width / 2) * view.scale,
        y: view.y + (py - box.top - box.height / 2) * view.scale,
      };
    };
    const zoomAt = (px: number, py: number, factor: number) => {
      cancelAnimationFrame(raf);
      const before = locate(px, py);
      view.scale = clampScale(view.scale * factor);
      const after = locate(px, py);
      view.x += before.x - after.x;
      view.y += before.y - after.y;
      show();
    };

    const fingers = new Map<number, { x: number; y: number }>();
    let travelled = 0;
    const spread = () => {
      const [a, b] = [...fingers.values()];
      return { gap: Math.hypot(a.x - b.x, a.y - b.y), x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
    };
    const onDown = (event: PointerEvent) => {
      if (fingers.size === 0) travelled = 0;
      fingers.set(event.pointerId, { x: event.clientX, y: event.clientY });
      if (fingers.size > 1) travelled = Number.POSITIVE_INFINITY;
      surface.setPointerCapture(event.pointerId);
    };
    const onMove = (event: PointerEvent) => {
      const finger = fingers.get(event.pointerId);
      if (!finger) return;
      const before = fingers.size > 1 ? spread() : null;
      const [dx, dy] = [event.clientX - finger.x, event.clientY - finger.y];
      fingers.set(event.pointerId, { x: event.clientX, y: event.clientY });
      travelled += Math.hypot(dx, dy);
      if (travelled < TAP_SLOP_PX) return;
      cancelAnimationFrame(raf);
      const share = 1 / fingers.size;
      view.x -= dx * view.scale * share;
      view.y -= dy * view.scale * share;
      if (before) {
        const now = spread();
        if (now.gap > 0) zoomAt(now.x, now.y, before.gap / now.gap);
      }
      show();
    };
    const onUp = (event: PointerEvent) => {
      if (!fingers.delete(event.pointerId) || event.type !== 'pointerup' || travelled >= TAP_SLOP_PX) return;
      const { x, y } = locate(event.clientX, event.clientY);
      tapRef.current(x, y, view.scale);
    };
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      zoomAt(event.clientX, event.clientY, Math.exp(event.deltaY * 0.0016));
    };

    const resize = new ResizeObserver(() => {
      if (!framed) return;
      view.scale = scaleToFit(framed);
      [view.x, view.y] = [framed.x, framed.y];
      show();
    });
    resize.observe(svg);
    surface.addEventListener('pointerdown', onDown);
    surface.addEventListener('pointermove', onMove);
    surface.addEventListener('pointerup', onUp);
    surface.addEventListener('pointercancel', onUp);
    surface.addEventListener('wheel', onWheel, { passive: false });
    return () => {
      cancelAnimationFrame(raf);
      resize.disconnect();
      surface.removeEventListener('pointerdown', onDown);
      surface.removeEventListener('pointermove', onMove);
      surface.removeEventListener('pointerup', onUp);
      surface.removeEventListener('pointercancel', onUp);
      surface.removeEventListener('wheel', onWheel);
    };
  }, [svgRef, tapRef, surfaceRef]);

  useEffect(() => frameToRef.current?.(frame), [frame]);
}
