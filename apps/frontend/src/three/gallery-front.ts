import { balustrade, urn } from './balustrade';
import { type Dressing, entablature, pediment, pilaster } from './classical-order';
import { type Hole, pierced, reveal, wallSkin } from './front-shapes';
import { block, course } from './masonry';
import { plainPane } from './set-fronts';
import { type StreetKit, shade } from './street-kit';

export const PORTLAND: Dressing = { stone: 0xc3b7a4, trim: 0xd2c7b5 };
const SASH = shade(0x2c2f33);

interface GalleryFront {
  width: number;
  bays: number;
  home: number;
  wall: number;
}

function casement(kit: StreetKit, hole: Hole, up: number, home: number, rng: () => number) {
  const { x, y, w, h } = hole;
  const [on, luck, drapes] = [rng() < home, rng(), rng()];
  if (!kit.fine) {
    plainPane(kit, hole, on, luck);
    return;
  }
  reveal(kit, hole, 0.34, 0x9d9080);
  const outlook = {
    kind: 'home',
    room: [3.4, h + 1.4, 5, 0.6],
    panes: [3, up],
    light: on ? 1 + luck * 0.5 : 0,
    warmth: 0.9,
    drapes: drapes > 0.55 ? drapes : 0,
    bars: { colour: SASH, width: 0.05 },
  } as const;
  kit.room(outlook, [x, y, -0.32], [w, h], luck);
}

export function galleryFront(kit: StreetKit, { width, bays, home, wall }: GalleryFront, rng: () => number) {
  const { stone, trim } = PORTLAND;
  const bay = width / bays;
  const middles = Array.from({ length: bays }, (_, i) => (i - (bays - 1) / 2) * bay);
  const piers = Array.from({ length: bays + 1 }, (_, i) => (i - bays / 2) * bay);
  const [ledge, head] = [2.2, 8.5];
  const [low, tall] = [
    middles.map((x): Hole => ({ x, y: 0.55, w: 1.2, h: 1.1 })),
    middles.map((x): Hole => ({ x, y: 1, w: 1.55, h: 3.3 })),
  ];
  const skin = wallSkin(kit, wall);
  const storey = (y: number, high: number, holes: Hole[], up: number) =>
    kit.at(0, y, 0, 0, () => {
      pierced(width, high, kit.fine ? holes : [], skin);
      for (const hole of holes) casement(kit, hole, up, home, rng);
    });
  storey(0, ledge, low, 2);
  storey(ledge, head - ledge, tall, 4);
  if (kit.fine)
    for (const y of [0.2, 0.75, 1.3, 1.85])
      for (const x of piers) kit.box('trim', stone, [x, y - 0.12, 0.05], [bay - 1.36, 0.44, 0.1]);
  course(kit, trim, [-width / 2, width / 2], ledge - 0.05, 0.36, 0.3);
  middles.forEach((x, i) => {
    const [foot, top] = [ledge + 1, ledge + 4.3];
    for (const side of [-1, 1]) kit.box('trim', trim, [x + side * 0.88, foot, 0.06], [0.2, 3.3, 0.12]);
    block(kit, 'trim', trim, [x, foot - 0.18, 0.15], [2.2, 0.18, 0.3]);
    block(kit, 'trim', trim, [x, top, 0.16], [2.3, 0.24, 0.32]);
    if (kit.fine) pediment(kit, i % 2 ? 'bow' : 'gable', PORTLAND, [x, top + 0.24, 0], [2.3, 0.5, 0.32]);
    if (kit.fine) kit.box('trim', stone, [x, top + 1.1, 0.04], [1.9, 0.6, 0.08]);
  });
  for (const x of piers) pilaster(kit, stone, x, ledge + 0.3, [0.62, head - ledge - 0.3]);
  entablature(kit, PORTLAND, [-width / 2, width / 2], head, 1.2);
  balustrade(kit, PORTLAND, [-width / 2, width / 2], head + 1.2, 0.95, piers, 0.1);
  piers.forEach((x, i) => {
    if (i % 3 === 0) urn(kit, trim, [x, head + 2.1, 0.1], 1);
  });
  kit.box('wall', wall, [0, 0, -4], [width, head + 1.2, 6.6]);
}
