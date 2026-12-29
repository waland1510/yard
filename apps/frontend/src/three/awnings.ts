import * as THREE from 'three';
import { within } from './front-shapes';
import { JOINERY_REACH } from './house-windows';
import { onApproach } from './near-front';
import { type Shade, type StreetKit, shade, tinted } from './street-kit';

const [DROP, REACH] = [0.72, 1.4];
const THIN = 0.004;
/** Flat enough to hang from the foot of a name board and still clear a tall hat. */
const TERRACE = { drop: 0.26, reach: 1.2, box: 0.14 } as const;

export const TONGUE = new THREE.BufferGeometry();
{
  const rim = Array.from({ length: 7 }, (_, i) => {
    const angle = (Math.PI * i) / 6;
    return [-Math.cos(angle) / 2, -Math.sin(angle), 0];
  });
  const front = [0, 1, 2, 3, 4].flatMap((i) => [0, i + 1, i + 2]);
  const back = rim.map(([px, py]) => [px, py, -THIN]);
  const points = [...rim, ...back].flat();
  TONGUE.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  TONGUE.setAttribute(
    'normal',
    new THREE.Float32BufferAttribute(
      [...rim, ...rim].flatMap((_, i) => [0, 0, i < 7 ? 1 : -1]),
      3
    )
  );
  TONGUE.setIndex([...front, ...[0, 1, 2, 3, 4].flatMap((i) => [7, i + 9, i + 8])]);
}

interface Blind {
  colours: readonly [number, number];
  x: number;
  y: number;
  width: number;
  box: Shade;
  drop: number;
  reach: number;
}

const CASSETTE = 0x2a2c2e;

/** `y` is the height of the front edge, and the blind rises from there to the wall. */
export function awning(
  kit: StreetKit,
  colours: readonly [number, number],
  x: number,
  y: number,
  width: number,
  box: Shade = CASSETTE
): void {
  hung(kit, { colours, x, y, width, box, drop: DROP, reach: REACH });
}

/** The foot of the name board on a `shopFloor` of this height, with the ledge under it. */
export const nameFoot = (height: number): number => height * 0.825 - 0.14;

/** Hangs under a shop's name board, whose foot is at `below`. */
export function awningBelow(
  kit: StreetKit,
  colours: readonly [number, number],
  below: number,
  width: number,
  box: Shade = CASSETTE
): void {
  const { drop, reach } = TERRACE;
  hung(kit, { colours, x: 0, y: below - TERRACE.box - drop, width, box, drop, reach });
}

function hung(kit: StreetKit, blind: Blind) {
  if (within(kit, JOINERY_REACH)) stretched(kit, blind, kit.fine);
  else onApproach(kit, (own, close) => stretched(own, blind, close));
}

function stretched(kit: StreetKit, blind: Blind, fine: boolean) {
  const { colours, x, y, width, drop, reach } = blind;
  const stripes = Math.max(4, Math.round(width / 0.42));
  const each = width / stripes;
  for (let i = 0; i < stripes; i++) {
    const colour = shade(colours[i % 2]);
    const left = x - width / 2 + i * each;
    const under = tinted(0xffffff, 0.6).multiply(colour);
    kit.sheet('solid', colour, [left, y, reach + 0.05], [each, 0, 0], [0, drop, -reach]);
    kit.sheet('solid', under, [left, y + drop, 0.04], [each, 0, 0], [0, -drop, reach]);
    if (!fine) {
      kit.sheet('solid', colour, [left, y - 0.24, reach + 0.06], [each, 0, 0], [0, 0.25, 0]);
      continue;
    }
    const front = reach + 0.075;
    kit.sheet('solid', colour, [left, y - 0.1, front], [each, 0, 0], [0, 0.13, 0]);
    kit.sheet('solid', under, [left + each, y - 0.1, front - THIN], [-each, 0, 0], [0, 0.13, 0]);
    kit.shape(TONGUE, 'solid', colour, [left + each / 2, y - 0.1, front], [each, 0.13, 1]);
  }
  if (fine) works(kit, blind);
}

function works(kit: StreetKit, { x, y, width, box, drop, reach }: Blind) {
  const steel: Shade = 0x6d7072;
  kit.box('trim', box, [x, y + drop - 0.02, 0.07], [width + 0.12, 0.16, 0.16]);
  kit.rod('iron', steel, [x - width / 2, y + 0.01, reach + 0.04], [x + width / 2, y + 0.01, reach + 0.04], 0.022);
  for (const side of [-1, 1]) {
    const at = x + side * (width / 2 - 0.25);
    const elbow = [at - side * 0.55, y + drop * 0.45, reach * 0.52] as const;
    kit.rod('iron', steel, [at, y + drop - 0.1, 0.12], elbow, 0.02);
    kit.rod('iron', steel, elbow, [at, y - 0.02, reach + 0.02], 0.02);
  }
}
