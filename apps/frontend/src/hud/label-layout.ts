export interface LabelBox {
  /** Where the label points, in pixels: the middle of its bottom edge. */
  x: number;
  y: number;
  width: number;
  height: number;
  /** Placed before the others, so it stays where its vehicle is. */
  first?: boolean;
  /** Placed after the others, and only where its vehicle is. */
  spare?: boolean;
}

export interface LabelRoom {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

const GAP = 5;

const within = (value: number, low: number, high: number) => Math.max(low, Math.min(high, value));

const touches = (a: LabelBox, x: number, y: number, b: LabelBox) =>
  Math.abs(b.x - x) < (b.width + a.width) / 2 + GAP - 0.5 &&
  y > b.y - b.height - GAP + 0.5 &&
  y - a.height < b.y + GAP - 0.5;

/**
 * Moves labels inside `room` and clear of each other: above whatever is in the way, or else beside it.
 * Returns the ones that found a place; the rest would only cover something.
 */
export function layOutLabels<T extends LabelBox>(
  labels: readonly T[],
  room: LabelRoom,
  taken: readonly LabelBox[] = []
): Set<T> {
  const placed = new Set<T>();
  const rank = ({ first, spare }: LabelBox) => (first ? 0 : spare ? 2 : 1);
  const order = [...labels].sort((a, b) => rank(a) - rank(b) || b.y - a.y);
  for (const label of order) {
    const x = within(label.x, room.left + label.width / 2, room.right - label.width / 2);
    const y = within(label.y, room.top + label.height, room.bottom);
    const others = [...taken, ...placed];
    const inTheWay = label.spare && !label.first ? [] : others;
    const above = inTheWay.map((other) => [x, other.y - other.height - GAP] as const).sort((a, b) => b[1] - a[1]);
    const beside = inTheWay
      .flatMap((other) => {
        const aside = (other.width + label.width) / 2 + GAP;
        return [other.x - aside, other.x + aside].flatMap((side) =>
          [y, other.y, other.y - other.height - GAP].map((height) => [side, height] as const)
        );
      })
      .sort((a, b) => Math.hypot(a[0] - x, a[1] - y) - Math.hypot(b[0] - x, b[1] - y));
    const spot = [[x, y] as const, ...above, ...beside].find(
      ([left, low]) =>
        left - label.width / 2 >= room.left - 0.5 &&
        left + label.width / 2 <= room.right + 0.5 &&
        low - label.height >= room.top - 0.5 &&
        low <= room.bottom &&
        !others.some((other) => touches(label, left, low, other))
    );
    if (!spot) continue;
    [label.x, label.y] = spot;
    placed.add(label);
  }
  return placed;
}
