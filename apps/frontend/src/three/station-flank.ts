import { bricksOver, DISC, type Hole, ledge, pierced, reveal, riseOf, spandrels, wallSkin } from './front-shapes';
import { INDOORS } from './set-kit';
import { lit, type StreetKit, shade } from './street-kit';

interface Flank {
  from: readonly [x: number, z: number];
  side: -1 | 1;
  length: number;
  height: number;
  brick: number;
  stone: number;
  iron: number;
}

const BAY = 3.6;
const DEPTH = 0.28;
const WINDOW = { w: 1.5, h: 2.9, sill: 3.3 };

function highWindow(kit: StreetKit, { stone, iron }: Flank, light: number) {
  const { w, h, sill } = WINDOW;
  const opening: Hole = { x: 0, y: sill, w, h, arched: true };
  const spring = sill + h - w / 2;
  const [low, high] = [lit(0xffb870, 0.5 * light), lit(0xffd09a, 0.85 * light)];
  kit.sheet(INDOORS, low, [-w / 2, sill, 0.02], [w, 0, 0], [0, spring - sill, 0], high);
  kit.shape(DISC, INDOORS, high, [0, spring, 0.015], [w / 2, w / 2, 1]);
  kit.shape(bricksOver(opening, 0.26), 'wall', shade(stone), [0, spring, 0.03], [1, 1, 1]);
  for (const x of [-w / 2, -w / 6, w / 6, w / 2])
    kit.box('iron', iron, [x, sill, 0.05], [0.05, spring - sill + Math.sqrt((w / 2) ** 2 - x ** 2), 0.05]);
  for (const y of [sill, sill + 0.72, sill + 1.44, spring]) kit.box('iron', iron, [0, y, 0.05], [w, 0.05, 0.05]);
  ledge(kit, stone, [0, sill - 0.14, 0], [w + 0.4, 0.14, 0.16]);
}

export function stationFlank(kit: StreetKit, flank: Flank) {
  const { side, length, height, brick, stone, iron } = flank;
  const [x, z] = flank.from;
  const bays = Math.round(length / BAY);
  const bay = length / bays;
  const shaded = shade(brick).clone().multiplyScalar(0.74);
  kit.at(x, 0, z - length / 2, (side * Math.PI) / 2, () => {
    const arches = Array.from({ length: bays }, (_, i): Hole => {
      return { x: (i - (bays - 1) / 2) * bay, y: 0, w: bay - 1.1, h: height - 1.4, arched: true };
    });
    pierced(length, height, arches, wallSkin(kit, shaded, brick, height));
    arches.forEach((arch, i) => {
      spandrels(kit, arch, brick);
      reveal(kit, arch, DEPTH, shaded);
      kit.at(arch.x, 0, -DEPTH, 0, () => {
        wallSkin(kit, shaded, brick, height)(-arch.w / 2, 0, arch.w / 2, arch.h);
        kit.shape(bricksOver(arch, 0.24), 'wall', brick, [0, arch.h - riseOf(arch), DEPTH + 0.02], [1, 1, 1]);
        highWindow(kit, flank, [1, 0.35, 0.8, 0.6][i % 4]);
      });
    });
    kit.box('trim', stone, [0, 0, 0.03], [length, 0.6, 0.1]);
    ledge(kit, stone, [0, height - 0.6, 0], [length, 0.16, 0.14]);
    ledge(kit, stone, [0, height - 0.12, 0], [length, 0.18, 0.26]);
    for (let i = 1; i < bays; i += 2) {
      const pipe = (i - bays / 2) * bay;
      kit.rod('iron', iron, [pipe, 0.6, 0.09], [pipe, height - 0.62, 0.09], 0.055);
      kit.box('iron', iron, [pipe, height - 0.9, 0.11], [0.26, 0.26, 0.2]);
    }
  });
}
