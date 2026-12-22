import { BUCKINGHAM_PALACE, CHINATOWN, COVENT_GARDEN, LANDMARK_NAMES } from '../core/map-data';
import { at } from './geometry';
import type { Spot } from './pen';

/** Stops whose neighbour, or whoever stands there, would run into their name. */
const NAMED_ABOVE: ReadonlySet<number> = new Set([COVENT_GARDEN, BUCKINGHAM_PALACE]);
const HALF_LETTER = 3.2;
const TAG = { width: 42, height: 13 };

/** Where a named stop's name is centred on the play map; the second number is its baseline. */
export function nameSpot(node: number): Spot {
  return [at(node).x - (node === CHINATOWN ? 28 : 0), at(node).y + (NAMED_ABOVE.has(node) ? -20 : 29)];
}

const NAMES = Object.entries(LANDMARK_NAMES).map(([id, name]) => {
  const [x, y] = nameSpot(Number(id));
  return { x, y: y - 4, half: name.length * HALF_LETTER };
});

export interface PinSpot {
  pin: Spot;
  /** The middle of the paper it holds, from the head; none where every corner is taken by a name. */
  tag: Spot | null;
}

/** Top right belongs to whoever is standing there. */
const SPOTS: readonly { pin: Spot; tag: Spot }[] = [
  { pin: [-13, -14], tag: [-14, -9] },
  { pin: [-13, 14], tag: [-11.5, 9] },
  { pin: [13, 14], tag: [14, 9] },
  { pin: [-13, -14], tag: [6, -11] },
  { pin: [13, 14], tag: [-6, 11] },
];

export function pinSpot(node: number): PinSpot {
  const { x, y } = at(node);
  const free = SPOTS.find(({ pin, tag }) =>
    NAMES.every(
      (name) =>
        Math.abs(name.x - (x + pin[0] + tag[0])) >= name.half + TAG.width / 2 ||
        Math.abs(name.y - (y + pin[1] + tag[1])) >= 6 + TAG.height / 2
    )
  );
  return free ?? { pin: SPOTS[0].pin, tag: null };
}
