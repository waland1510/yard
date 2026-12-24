import type { UvRect } from '../mesh-batch';
import type { StreetKit } from '../street-kit';

interface Boards {
  books: UvRect;
  cafe: UvRect;
  bakery: UvRect;
  menu: UvRect;
}

/** Hangs new boards over London's, which are painted into a picture this set does not lend out. */
export function shopBoards(kit: StreetKit, { books, cafe, bakery, menu }: Boards) {
  if (kit.fine) {
    for (const [x, board] of [
      [-8.65, books],
      [-0.65, cafe],
      [11.35, bakery],
    ] as const)
      kit.pane(board, x, 2.735, -15.275, 7.2, 0.69);
  } else {
    kit.pane(cafe, -0.65, 3.55, -14.92, 7.7, 0.83);
    kit.pane(bakery, 11.35, 3.55, -14.7, 7.7, 0.83);
  }
  kit.pane(menu, -0.476, 0.276, -9.505, 0.81, 1.2);
}
