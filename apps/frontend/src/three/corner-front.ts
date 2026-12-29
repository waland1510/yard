import { flanks, type Hole, ledge, pierced, spandrels, wallSkin } from './front-shapes';
import { type Entrance, panelledDoor } from './house-doors';
import type { House } from './house-plan';
import { fitWindow } from './house-windows';
import type { UvRect } from './mesh-batch';
import { type Shade, type StreetKit, tinted } from './street-kit';

export interface Corner {
  entrance: Entrance;
  name: UvRect;
  windows: readonly UvRect[];
  trim: Shade;
  from: number;
  storey: number;
  signHeight?: number;
  clear?: number;
}

export const CORNER_DEPTH = 0.3;

function* sills({ from, storey, clear = 0 }: Corner, height: number): Generator<number> {
  for (let y = from; y < height - clear - 1.6; y += storey) yield y;
}

function plainCorner(kit: StreetKit, corner: Corner, width: number, height: number) {
  const { entrance, name, windows, trim, signHeight = 3.1 } = corner;
  kit.pane(entrance.picture, 0, 0.08, 0.03, 1.36, signHeight - 0.2);
  kit.box('trim', trim, [0, signHeight - 0.06, 0.09], [width - 0.12, 0.66, 0.16]);
  kit.pane(name, 0, signHeight, 0.18, width - 0.3, 0.54);
  [...sills(corner, height)].forEach((y, i) => {
    kit.pane(windows[i % windows.length], 0, y, 0.03, 1.24, 2);
    ledge(kit, trim, [0, y - 0.14, 0], [1.54, 0.14, 0.18]);
    ledge(kit, trim, [0, y + 2, 0], [1.5, 0.2, 0.14]);
  });
}

export function cornerFront(kit: StreetKit, house: House, corner: Corner, width: number, height: number): void {
  const { wall, wallTop = wall, home, casement } = house;
  if (!kit.fine) {
    kit.box('wall', wall, [0, 0, -CORNER_DEPTH / 2], [width, height, CORNER_DEPTH], wallTop);
    plainCorner(kit, corner, width, height);
    return;
  }
  const { entrance, name, trim, storey, signHeight = 3.1 } = corner;
  const door: Hole = { x: 0, y: 0.12, w: 1.3, h: signHeight - 0.34, arched: true };
  const holes = [...sills(corner, height)].map((y) => ({ x: 0, y, w: 1.24, h: 2, rise: casement.rise }));
  flanks(kit, wall, wallTop, [0, 0, -CORNER_DEPTH / 2], [width, height, CORNER_DEPTH]);
  // Faces down: the sun shines through the roof above it and would leave by the corner's windows.
  kit.sheet('wall', wall, [-width / 2, height - 0.04, -width / 2], [width, 0, 0], [0, 0, width / 2 - 0.04]);
  const skin = wallSkin(kit, wall, wallTop, height);
  const waist = signHeight + 0.3;
  pierced(width, waist, [door], skin);
  const lowered = holes.map((hole) => ({ ...hole, y: hole.y - waist }));
  pierced(width, height - waist, lowered, (x0, y0, x1, y1) => skin(x0, y0 + waist, x1, y1 + waist));
  for (const hole of [door, ...holes]) spandrels(kit, hole, hole === door ? wall : wallTop);
  for (const hole of holes) {
    const [lit, luck] = [kit.extra() < home, kit.extra()];
    fitWindow(kit, hole, { casement, brick: wall, trim, lit, luck, room: [3, storey, 0.8] });
  }
  panelledDoor(kit, door, entrance, { trim, lit: home > 0.2 });
  for (const side of [-1, 1]) {
    kit.box('trim', trim, [side * 0.79, 0, 0.05], [0.24, signHeight - 0.16, 0.1]);
    kit.box('trim', trim, [side * 0.79, 0, 0.06], [0.3, 0.3, 0.14]);
  }
  kit.box('trim', 0xa9a294, [0, 0, 0.22], [1.7, 0.12, 0.44]);
  const shadow = tinted(0xffffff, 0.8).multiply(tinted(0x3a3632, 1));
  kit.box('trim', shadow, [0, signHeight - 0.05, 0.05], [width - 0.12, 0.64, 0.1]);
  kit.pane(name, 0, signHeight, 0.106, width - 0.3, 0.54);
  ledge(kit, trim, [0, signHeight - 0.13, 0], [width - 0.04, 0.08, 0.16]);
  ledge(kit, trim, [0, signHeight + 0.59, 0], [width - 0.04, 0.09, 0.26]);
}
