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
const HOLD_MS = 420;
const MIN_WIDTH = 220;
const MAX_WIDTH = 2200;
const SETTLE_MS = 160;
const STRETCH = 1.6;

export type Zoom = 'far' | 'mid' | 'near';
export function zoomOf(unitsPerPixel: number): Zoom {
  if (unitsPerPixel > 1.7) return 'far';
  return unitsPerPixel < 0.62 ? 'near' : 'mid';
}

/**
 * Drag, pinch and wheel for an SVG board. A new `frame` glides the view to it. While it moves, the drawn picture
 * is only slid and stretched. A stretched board is drawn afresh when it settles: `data-moving` marks the time between.
 */
export function useMapView(
  svgRef: RefObject<SVGSVGElement | null>,
  frame: MapView,
  tapRef: RefObject<(x: number, y: number, unitsPerPixel: number) => void>,
  /** What to drag, when the picture reaches beyond the SVG's own box. */
  surfaceRef: RefObject<HTMLElement | SVGSVGElement | null> = svgRef,
  /** What to move, when the picture is a stack: SVGs with an overlay of HTML between them, placed by `--u`. */
  stageRef: RefObject<HTMLElement | SVGSVGElement | null> = svgRef,
  /** A finger resting on the board. Answer true to keep its release from counting as a tap. */
  holdRef?: RefObject<(x: number, y: number, unitsPerPixel: number) => boolean>
) {
  const frameToRef = useRef<((frame: MapView) => void) | null>(null);

  useEffect(() => {
    const svg = svgRef.current;
    const surface = surfaceRef.current as HTMLElement | null;
    const stage = stageRef.current;
    if (!svg || !surface || !stage) return;
    const sheets = stage === svg ? [svg] : [...stage.querySelectorAll<SVGSVGElement>(':scope > svg')];
    const overlay = stage.querySelector<HTMLElement>(':scope > .map-overlay');
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const view = { x: 600, y: 425, scale: 1 };
    let drawn = { ...view };
    let framed: MapView | null = null;
    let raf = 0;
    let settling = 0;
    let slid = { x: 0, y: 0 };

    const draw = () => {
      window.clearTimeout(settling);
      drawn = { ...view };
      slid = { x: 0, y: 0 };
      const [w, h] = [svg.clientWidth * view.scale, svg.clientHeight * view.scale];
      const viewBox = `${view.x - w / 2} ${view.y - h / 2} ${w} ${h}`;
      for (const sheet of sheets) sheet.setAttribute('viewBox', viewBox);
      if (overlay) {
        overlay.style.setProperty('--u', String(1 / view.scale));
        overlay.style.transform = `translate(${-view.x / view.scale}px, ${-view.y / view.scale}px)`;
      }
      stage.style.transform = '';
      stage.dataset.zoom = zoomOf(view.scale);
      delete stage.dataset.moving;
    };
    const show = () => {
      const stretch = drawn.scale / view.scale;
      if (stretch > STRETCH || stretch < 1 / STRETCH) draw();
      stage.dataset.moving = 'true';
      slid = { x: (drawn.x - view.x) / view.scale, y: (drawn.y - view.y) / view.scale };
      stage.style.transform = `translate(${slid.x}px, ${slid.y}px) scale(${drawn.scale / view.scale})`;
      window.clearTimeout(settling);
      settling = window.setTimeout(settle, SETTLE_MS);
    };
    /** A picture that was only slid is still sharp, once it lies on whole pixels again. */
    const settle = () => {
      if (view.scale !== drawn.scale) return draw();
      slid = { x: Math.round(slid.x), y: Math.round(slid.y) };
      [view.x, view.y] = [drawn.x - slid.x * view.scale, drawn.y - slid.y * view.scale];
      stage.style.transform = `translate(${slid.x}px, ${slid.y}px)`;
      delete stage.dataset.moving;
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
        if (t < 1) {
          show();
          raf = requestAnimationFrame(glide);
        } else draw();
      };
      glide(start);
    };

    const fromMiddle = (px: number, py: number) => {
      const box = svg.getBoundingClientRect();
      return { x: px - box.left - box.width / 2 + slid.x, y: py - box.top - box.height / 2 + slid.y };
    };
    const zoomAt = (px: number, py: number, factor: number) => {
      cancelAnimationFrame(raf);
      const { x, y } = fromMiddle(px, py);
      const before = view.scale;
      view.scale = clampScale(view.scale * factor);
      view.x += x * (before - view.scale);
      view.y += y * (before - view.scale);
    };

    const fingers = new Map<number, { x: number; y: number }>();
    let travelled = 0;
    let holding = 0;
    const onBoard = (px: number, py: number) => {
      const { x, y } = fromMiddle(px, py);
      return [view.x + x * view.scale, view.y + y * view.scale, view.scale] as const;
    };
    const spread = () => {
      const [a, b] = [...fingers.values()];
      return { gap: Math.hypot(a.x - b.x, a.y - b.y), x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
    };
    const onDown = (event: PointerEvent) => {
      if (fingers.size === 0) travelled = 0;
      fingers.set(event.pointerId, { x: event.clientX, y: event.clientY });
      if (fingers.size > 1) travelled = Number.POSITIVE_INFINITY;
      surface.setPointerCapture(event.pointerId);
      window.clearTimeout(holding);
      if (event.pointerType !== 'touch' || fingers.size > 1) return;
      holding = window.setTimeout(() => {
        if (travelled >= TAP_SLOP_PX) return;
        if (holdRef?.current(...onBoard(event.clientX, event.clientY))) travelled = Number.POSITIVE_INFINITY;
      }, HOLD_MS);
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
      window.clearTimeout(holding);
      if (!fingers.delete(event.pointerId) || event.type !== 'pointerup' || travelled >= TAP_SLOP_PX) return;
      tapRef.current(...onBoard(event.clientX, event.clientY));
    };
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      zoomAt(event.clientX, event.clientY, Math.exp(event.deltaY * 0.0016));
      show();
    };

    const resize = new ResizeObserver(() => {
      if (!framed) return;
      view.scale = scaleToFit(framed);
      [view.x, view.y] = [framed.x, framed.y];
      draw();
    });
    resize.observe(svg);
    surface.addEventListener('pointerdown', onDown);
    surface.addEventListener('pointermove', onMove);
    surface.addEventListener('pointerup', onUp);
    surface.addEventListener('pointercancel', onUp);
    surface.addEventListener('wheel', onWheel, { passive: false });
    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(settling);
      window.clearTimeout(holding);
      resize.disconnect();
      surface.removeEventListener('pointerdown', onDown);
      surface.removeEventListener('pointermove', onMove);
      surface.removeEventListener('pointerup', onUp);
      surface.removeEventListener('pointercancel', onUp);
      surface.removeEventListener('wheel', onWheel);
    };
  }, [svgRef, tapRef, surfaceRef, stageRef, holdRef]);

  useEffect(() => frameToRef.current?.(frame), [frame]);
}
