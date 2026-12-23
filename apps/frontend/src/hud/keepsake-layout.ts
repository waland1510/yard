import { at } from '../board/geometry';

export interface Point {
  x: number;
  y: number;
}

/** Closer than this a two-street chase would look like a map of one junction. */
const MOST_ZOOM = 2.4;

/** Puts a route in the middle of a circle, as large as it goes with every stop inside. */
export function fitInCircle(
  route: readonly number[],
  centre: Point,
  radius: number
): { spot: (node: number) => Point; scale: number } {
  const xs = route.map((node) => at(node).x);
  const ys = route.map((node) => at(node).y);
  const middle = { x: (Math.min(...xs) + Math.max(...xs)) / 2, y: (Math.min(...ys) + Math.max(...ys)) / 2 };
  const reach = Math.max(1, ...route.map((node) => Math.hypot(at(node).x - middle.x, at(node).y - middle.y)));
  const scale = Math.min(MOST_ZOOM, radius / reach);
  return {
    scale,
    spot: (node) => ({
      x: centre.x + (at(node).x - middle.x) * scale,
      y: centre.y + (at(node).y - middle.y) * scale,
    }),
  };
}

const LETTER = 7.6;
const LINE = 18;
const STAR_REACH = 13;
/** Below the star first, then wherever there is room. */
const PLACES: readonly ((half: number) => Point)[] = [
  () => ({ x: 0, y: 38 }),
  () => ({ x: 0, y: -27 }),
  (half) => ({ x: half + 26, y: 5 }),
  (half) => ({ x: -half - 26, y: 5 }),
  () => ({ x: 0, y: 58 }),
  () => ({ x: 0, y: -47 }),
];

interface Box {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

const overlap = (a: Box, b: Box) =>
  Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) *
  Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));

export interface Label extends Point {
  text: string;
}

/** Where each star's label goes, measured from its star, so that labels keep off each other and off the stars. */
export function placeLabels(labels: readonly Label[], stars: readonly Point[]): Point[] {
  const taken: Box[] = stars.map(({ x, y }) => ({
    left: x - STAR_REACH,
    right: x + STAR_REACH,
    top: y - STAR_REACH,
    bottom: y + STAR_REACH,
  }));
  return labels.map(({ x, y, text }) => {
    const half = (text.length * LETTER) / 2;
    const options = PLACES.map((place) => {
      const offset = place(half);
      const box = {
        left: x + offset.x - half,
        right: x + offset.x + half,
        top: y + offset.y - LINE,
        bottom: y + offset.y + LINE / 4,
      };
      return { offset, box, clash: taken.reduce((sum, other) => sum + overlap(box, other), 0) };
    });
    const best = options.reduce((a, b) => (b.clash < a.clash ? b : a));
    taken.push(best.box);
    return best.offset;
  });
}
