import { BUCKINGHAM_PALACE, CHINATOWN, COVENT_GARDEN, landmarkNames } from '../core/map-data';
import type { ThemeName } from '../core/theme-registry';
import { at } from './geometry';
import type { Spot } from './pen';

/** Stops whose neighbour, or whoever stands there, would run into their name. */
const NAMED_ABOVE: ReadonlySet<number> = new Set([COVENT_GARDEN, BUCKINGHAM_PALACE]);
const TAG = { width: 42, height: 13 };
const SAME_LINE = 8;
const APART = 8;

const halfWidth = (name: string) => name.length * (/\p{Script=Cyrillic}/u.test(name) ? 3.6 : 3.2);

type Names = ReturnType<typeof landmarkNames>;

interface Lettering {
  spots: ReadonlyMap<number, Spot>;
  taken: readonly { x: number; y: number; half: number }[];
}

function letter(names: Names): Lettering {
  const spots = new Map(
    Object.keys(names).map((id): [number, [x: number, y: number]] => {
      const node = Number(id);
      const { x, y } = at(node);
      return [node, [x - (node === CHINATOWN ? 28 : 0), y + (NAMED_ABOVE.has(node) ? -20 : 29)]];
    })
  );
  // Long names on one line make room for each other.
  for (const [left, leftSpot] of spots) {
    for (const [right, rightSpot] of spots) {
      if (Math.abs(leftSpot[1] - rightSpot[1]) > SAME_LINE || leftSpot[0] >= rightSpot[0]) continue;
      const overlap = halfWidth(names[left]) + halfWidth(names[right]) - (rightSpot[0] - leftSpot[0]);
      if (overlap <= -APART) continue;
      const each = Math.max(0, overlap) / 2;
      leftSpot[0] -= each;
      rightSpot[0] += overlap - each + APART;
    }
  }
  const taken = [...spots].map(([node, [x, y]]) => ({ x, y: y - 4, half: halfWidth(names[node]) }));
  return { spots, taken };
}

const lettered = new Map<Names, Lettering>();

function letteringOf(theme: ThemeName): Lettering {
  const names = landmarkNames(theme);
  const known = lettered.get(names) ?? letter(names);
  lettered.set(names, known);
  return known;
}

/** Where a stop's name is centred on the play map; the second number is its baseline. */
export function nameSpot(node: number, theme: ThemeName): Spot {
  return letteringOf(theme).spots.get(node) ?? [at(node).x, at(node).y + 29];
}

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

export function pinSpot(node: number, theme: ThemeName): PinSpot {
  const { x, y } = at(node);
  const { taken } = letteringOf(theme);
  const free = SPOTS.find(({ pin, tag }) =>
    taken.every(
      (name) =>
        Math.abs(name.x - (x + pin[0] + tag[0])) >= name.half + TAG.width / 2 ||
        Math.abs(name.y - (y + pin[1] + tag[1])) >= 6 + TAG.height / 2
    )
  );
  return free ?? { pin: SPOTS[0].pin, tag: null };
}
