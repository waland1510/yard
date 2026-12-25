import type { UvRect } from '../mesh-batch';
import { lit, type StreetKit, tinted } from '../street-kit';
import { CONCRETE, crane, DARK, SAFETY, STEEL } from './pieces';

const [WIDE, DEEP, FACE] = [12, 9, -19.6];
const [FOOT, GLAZED, TOP] = [8.3, 13.4, 17.2];
const STOREY = 1.26;

function storeys(kit: StreetKit) {
  const z = FACE - DEEP / 2;
  for (let y = GLAZED; y < TOP; y += STOREY) {
    kit.box('trim', CONCRETE, [0, y, z], [WIDE, 0.2, DEEP]);
    for (let i = 0; i <= 5; i++)
      kit.box('trim', tinted(CONCRETE, 0.82), [(i / 5 - 0.5) * (WIDE - 0.5), y, FACE - 0.4], [0.32, STOREY, 0.32]);
    for (const x of [-3.4, 1.2, 4.3])
      kit.ball('glow', lit(0xffd08a, 2.4), [x, y + 1.02, FACE - 1.2], [0.11, 0.11, 0.11]);
  }
  const inside = lit(0xf0a050, 0.5);
  kit.sheet(
    'glow',
    inside,
    [-WIDE / 2 + 0.2, GLAZED, FACE - 2.2],
    [WIDE - 0.4, 0, 0],
    [0, TOP - GLAZED, 0],
    lit(0xf0a050, 0.12)
  );
  for (const [x, w, y] of [
    [-3.9, 3.8, GLAZED + STOREY],
    [2.4, 2.9, GLAZED + 3 * STOREY],
  ])
    kit.box('trim', SAFETY, [x, y, FACE + 0.04], [w, STOREY, 0.05]);
}

/** Steel crosses the whole height, so that everybody can see which tower ran out of money. */
function braces(kit: StreetKit) {
  const [z, half] = [FACE + 0.18, WIDE / 2];
  const middle = (FOOT + GLAZED) / 2;
  for (const side of [-1, 1]) {
    kit.rod('trim', 0xb98a5a, [side * half, FOOT, z], [0, middle, z], 0.24);
    kit.rod('trim', 0xb98a5a, [0, middle, z], [side * half, GLAZED, z], 0.24);
    kit.box('trim', 0xb98a5a, [side * half, FOOT, z - 0.2], [0.44, GLAZED - FOOT + 0.3, 0.44]);
    kit.rod('trim', STEEL, [side * (half + 0.5), FOOT, z], [side * (half + 0.5), TOP + 0.6, z], 0.05);
  }
  kit.box('trim', 0xb98a5a, [0, GLAZED, z - 0.1], [WIDE + 0.3, 0.36, 0.4]);
}

export function stalledTower(kit: StreetKit, glass: UvRect, banner: UvRect) {
  const [half, wide] = [WIDE / 2, WIDE / 3];
  for (let i = 0; i < 3; i++)
    kit.sheet('pane', 0xffffff, [-half + i * wide, FOOT, FACE], [wide, 0, 0], [0, GLAZED - FOOT, 0], 0xffffff, glass);
  for (const side of [-1, 1])
    kit.sheet(
      'pane',
      0xffffff,
      [side * half, FOOT, side < 0 ? FACE - DEEP : FACE],
      [0, 0, side < 0 ? DEEP : -DEEP],
      [0, GLAZED - FOOT, 0],
      0xffffff,
      glass
    );
  storeys(kit);
  braces(kit);
  kit.box('trim', DARK, [0, FOOT + 1.55, FACE + 0.36], [10.2, 1.6, 0.1]);
  kit.pane(banner, 0, FOOT + 1.62, FACE + 0.43, 10, 1.46);
  crane(kit, [half + 1.5, FOOT - 1, FACE - 3], TOP - FOOT + 2.3, -0.3);
}
