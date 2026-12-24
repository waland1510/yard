import { TRIANGLE, within } from './front-shapes';
import type { UvRect } from './mesh-batch';
import { type Shade, type StreetKit, shade, tinted } from './street-kit';

export interface DistantFront {
  width: number;
  depth: number;
  groundHeight: number;
  floorHeight: number;
  floors: number;
  wall: Shade;
  skin?: { cell: UvRect; colour: Shade };
  windows: readonly UvRect[];
  door: UvRect;
  shop: UvRect;
  sign: UvRect;
  trim: Shade;
  top: 'gable' | 'slope' | 'flat';
  roof: { cell: UvRect; colour: Shade };
}

const NEARBY = 30;
const PER_FLOOR = 3;

export const isDistant = (kit: StreetKit) => !kit.fine && !within(kit, NEARBY);

export function distantFront(kit: StreetKit, front: DistantFront) {
  const { width: w, depth, groundHeight, floorHeight, floors, wall, skin, windows, trim, top, roof } = front;
  const height = groundHeight + floors * floorHeight;
  kit.box('wall', wall, [0, 0, -depth / 2], [w, height, depth], tinted(0xffffff, 0.8).multiply(shade(wall)));
  kit.pane(front.shop, -w * 0.1, 0.5, 0.06, w * 0.62, 1.9);
  kit.pane(front.door, w * 0.36, 0.05, 0.06, 1, 2.3);
  kit.pane(front.sign, 0, groundHeight - 0.75, 0.08, w * 0.7, 0.55);
  for (let i = 0; i < floors; i++) {
    const y = groundHeight + i * floorHeight;
    if (skin)
      kit.sheet('cutout', skin.colour, [-w / 2, y, 0.03], [w, 0, 0], [0, floorHeight, 0], skin.colour, skin.cell);
    kit.sheet('trim', trim, [-w / 2, y - 0.08, 0.07], [w, 0, 0], [0, 0.18, 0]);
    for (let k = 0; k < PER_FLOOR; k++)
      kit.pane(
        windows[(i + k) % windows.length],
        ((k + 0.5) / PER_FLOOR - 0.5) * w,
        y + floorHeight * 0.24,
        0.08,
        1.05,
        floorHeight * 0.6
      );
  }
  if (top === 'flat') {
    kit.box('trim', trim, [0, height - 0.2, -0.1], [w + 0.2, 0.9, 0.4]);
    return;
  }
  if (top === 'slope') {
    kit.sheet('cutout', roof.colour, [-w / 2, height - 0.45, 0.35], [w, 0, 0], [0, 3.45, -2.7], roof.colour, roof.cell);
    return;
  }
  const rise = w * 0.62;
  const { cell, colour } = skin ?? roof;
  kit.shape(TRIANGLE, 'cutout', colour, [0, height, skin ? 0.03 : 0], [w, rise, 1], [0, 0, 0], cell);
  for (const side of [-1, 1])
    kit.sheet(
      'cutout',
      roof.colour,
      side > 0 ? [w / 2 + 0.2, height - 0.2, 0.3] : [-w / 2 - 0.2, height - 0.2, -5],
      [0, 0, side > 0 ? -5.3 : 5.3],
      [-side * (w / 2 + 0.2), rise + 0.25, 0],
      roof.colour,
      roof.cell
    );
}
