import { BUCKINGHAM_PALACE, CHINATOWN, COVENT_GARDEN, LANDMARK_NAMES } from '../core/map-data';
import { at } from './geometry';
import type { Spot } from './pen';

/** Stops whose neighbour, or whoever stands there, would run into their name. */
const NAMED_ABOVE: ReadonlySet<number> = new Set([COVENT_GARDEN, BUCKINGHAM_PALACE]);
const TAG = { width: 42, height: 13 };

const halfWidth = (name: string) => name.length * (/\p{Script=Cyrillic}/u.test(name) ? 3.6 : 3.2);

const SPOT_OF = new Map(
  Object.keys(LANDMARK_NAMES).map((id): [number, [x: number, y: number]] => {
    const node = Number(id);
    const { x, y } = at(node);
    return [node, [x - (node === CHINATOWN ? 28 : 0), y + (NAMED_ABOVE.has(node) ? -20 : 29)]];
  })
);

/** Long names on one line make room for each other. */
for (const [left, leftSpot] of SPOT_OF) {
  for (const [right, rightSpot] of SPOT_OF) {
    if (leftSpot[1] !== rightSpot[1] || leftSpot[0] >= rightSpot[0]) continue;
    const overlap = halfWidth(LANDMARK_NAMES[left]) + halfWidth(LANDMARK_NAMES[right]) - (rightSpot[0] - leftSpot[0]);
    if (overlap <= 4) continue;
    leftSpot[0] -= overlap / 2;
    rightSpot[0] += overlap / 2;
  }
}

/** Where a stop's name is centred on the play map; the second number is its baseline. */
export function nameSpot(node: number): Spot {
  return SPOT_OF.get(node) ?? [at(node).x, at(node).y + 29];
}

const NAMES = Object.entries(LANDMARK_NAMES).map(([id, name]) => {
  const [x, y] = nameSpot(Number(id));
  return { x, y: y - 4, half: halfWidth(name) };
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
