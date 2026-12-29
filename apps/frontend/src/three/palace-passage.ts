import { ARCHIVOLT, DISC, type Hole, reveal, spandrels } from './front-shapes';
import { DRESSED, PORTLAND } from './giant-order';
import { palaceLantern } from './palace-ironwork';
import { type StreetKit, tinted } from './street-kit';

const IRON = 0x17181c;
const DOOR = 0x1f3a31;
const BRASS = 0xd6a040;
const BAYS = 3;
const BAY = 1.7;

function vault(kit: StreetKit, hole: Hole) {
  const { x, y, w, h } = hole;
  const spring = y + h - w / 2;
  for (let i = 0; i < BAYS; i++) {
    const tone = 0.95 - i * 0.24;
    kit.at(0, 0, -i * BAY, 0, () => {
      reveal(kit, hole, BAY, tinted(DRESSED, tone), tinted(0x6f675b, tone), 'ware');
      if (!i) return;
      const across = w / 1.2;
      const rib = { x, y: y + 0.012, w: across, h: spring - y - 0.012 + across / 2, arched: true };
      kit.shape(ARCHIVOLT, 'ware', tinted(DRESSED, tone), [x, spring, 0], [across, across, 0.14]);
      for (const side of [-1, 1]) {
        const thick = (w - across) / 2;
        kit.box(
          'ware',
          tinted(DRESSED, tone * 0.7),
          [x + (side * (w - thick)) / 2, y, 0],
          [thick, spring - y, 0.28],
          tinted(DRESSED, tone)
        );
      }
      kit.at(0, 0, 0.14, 0, () => reveal(kit, rib, 0.28, tinted(DRESSED, tone), tinted(PORTLAND, tone), 'ware'));
    });
  }
}

function greatDoor(kit: StreetKit, { x, y, w, h }: Hole) {
  const [leaf, tall] = [0.92, 2.35];
  kit.sheet('ware', tinted(PORTLAND, 0.24), [x - w / 2, y, 0], [w, 0, 0], [0, h, 0], tinted(PORTLAND, 0.4));
  kit.shape(DISC, 'glow', tinted(0xffc67a, 0.92), [x, y + tall, 0.02], [leaf, leaf, 1]);
  kit.shape(ARCHIVOLT, 'ware', tinted(DRESSED, 0.6), [x, y + tall, 0], [leaf * 2, leaf * 2, 0.12]);
  for (const angle of [0.52, 1.05, 1.57, 2.09, 2.62])
    kit.slab(
      'iron',
      IRON,
      [x + (Math.cos(angle) * leaf) / 2, y + tall + (Math.sin(angle) * leaf) / 2, 0.04],
      [leaf, 0.035, 0.03],
      [0, 0, angle]
    );
  kit.box('ware', tinted(DRESSED, 0.6), [x, y + tall - 0.08, 0.06], [leaf * 2 + 0.3, 0.14, 0.14]);
  for (const side of [-1, 1]) {
    const middle = x + (side * leaf) / 2;
    kit.box('ware', tinted(DRESSED, 0.55), [x + side * (leaf + 0.09), y, 0.05], [0.18, tall, 0.12]);
    kit.box('ware', DOOR, [middle, y, 0.03], [leaf - 0.015, tall - 0.08, 0.05]);
    for (const [foot, high] of [
      [0.16, 0.5],
      [0.78, 0.62],
      [1.52, 0.6],
    ]) {
      kit.box('ware', tinted(DOOR, 1.7), [middle, y + foot, 0.055], [leaf * 0.7, high, 0.03]);
      kit.box('ware', tinted(DOOR, 1.1), [middle, y + foot + 0.06, 0.065], [leaf * 0.7 - 0.12, high - 0.12, 0.03]);
    }
    kit.ball('ware', BRASS, [x + side * 0.1, y + 1.08, 0.1], [0.045, 0.045, 0.045]);
  }
}

export function archway(kit: StreetKit, metal: StreetKit, opening: Hole, floor: number) {
  const { x, w, h } = opening;
  const spring = h - w / 2;
  const hole = { ...opening, y: floor, h: h - floor };
  spandrels(kit, opening, PORTLAND);
  vault(kit, hole);
  kit.at(0, 0, 0.02 - BAYS * BAY, 0, () => greatDoor(kit, hole));
  const lamp = h - 1.12;
  palaceLantern(metal, [x, lamp, -1.5 * BAY], 0.6);
  metal.rod('iron', IRON, [x, lamp + 0.74, -1.5 * BAY], [x, h, -1.5 * BAY], 0.014);
  kit.shape(ARCHIVOLT, 'solid', DRESSED, [x, spring, 0.01], [w, w, 0.16]);
  kit.box('solid', DRESSED, [x, h - 0.12, 0.1], [0.42, 0.72, 0.3]);
  for (let i = 0; i <= 10; i++) {
    const at = (i / 10 - 0.5) * (w - 0.1);
    const top = spring + Math.sqrt(Math.max(0, (w / 2) ** 2 - at ** 2));
    kit.slab('iron', IRON, [x + at, (floor + top) / 2, -0.5], [i % 5 ? 0.035 : 0.08, top - floor, 0.04]);
  }
  for (const y of [floor + 0.24, floor + 1.25, spring]) kit.slab('iron', IRON, [x, y, -0.5], [w, 0.09, 0.05]);
}
