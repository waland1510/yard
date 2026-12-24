import { makeRng } from './rng';
import { type StreetKit, tinted } from './street-kit';

const OAK = 0x8d7b66;
const LENGTH = 47;
const DEPTH = -6;

export function boardwalk(kit: StreetKit): void {
  const rng = makeRng(1864);
  const boards = Math.round(LENGTH / 0.19);
  for (let i = 0; i < boards; i++) {
    const x = ((i + 0.5) / boards - 0.5) * LENGTH;
    const age = 0.7 + rng() * 0.38;
    const tone = tinted(OAK, age);
    tone.r *= 1 + (rng() - 0.4) * 0.12;
    const [y, long] = [0.15 + rng() * 0.008, 1.06 + (rng() - 0.5) * 0.05];
    kit.slab(
      'solid',
      tone,
      [x, y, DEPTH + (rng() - 0.5) * 0.02],
      [LENGTH / boards - 0.014, 0.05, long],
      [0, (rng() - 0.5) * 0.008, 0]
    );
    if (Math.abs(x) > 14) continue;
    for (const z of [-0.36, 0.36])
      for (const side of [-0.045, 0.045])
        kit.slab('solid', 0x3a332c, [x + side, y + 0.026, DEPTH + z], [0.011, 0.004, 0.011]);
  }
  for (const z of [-0.5, 0.5]) kit.slab('solid', tinted(OAK, 0.52), [0, 0.07, DEPTH + z * 0.94], [LENGTH, 0.12, 0.07]);
  for (let i = 0; i <= 15; i++) {
    const x = (i / 15 - 0.5) * (LENGTH - 0.4);
    kit.box('solid', tinted(OAK, 0.6), [x, -0.3, DEPTH - 0.56], [0.15, 0.78, 0.15]);
    kit.box('solid', tinted(OAK, 0.9), [x, 0.48, DEPTH - 0.56], [0.18, 0.03, 0.18]);
  }
}
