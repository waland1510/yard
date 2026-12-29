import { beam, type Hole, within } from './front-shapes';
import type { UvRect } from './mesh-batch';
import { onApproach } from './near-front';
import { GOLD, METAL } from './panem-houses-parts';
import { type StreetKit, tinted } from './street-kit';

/** One for each painted door of the sheet, in the same order. */
const METALS = [0x73502a, 0x553719, 0x84602f];
const REACH = 14;
const [FRAME, STILE, KICK, LOCK] = [0.07, 0.075, 0.2, 0.92];
const TRANSOM = 2.26;

function lattice(kit: StreetKit, half: number, [low, high]: readonly [number, number]) {
  const middle = (low + high) / 2;
  for (const side of [-1, 1])
    for (const end of [low, high]) kit.rod(METAL, GOLD, [0, end, 0.02], [side * half, middle, 0.02], 0.009);
}

function pull(kit: StreetKit, x: number) {
  const [low, high] = [LOCK + 0.02, LOCK + 0.62];
  kit.rod(METAL, GOLD, [x, low, 0.115], [x, high, 0.115], 0.017);
  for (const y of [low + 0.07, high - 0.07]) kit.rod(METAL, GOLD, [x, y, 0.05], [x, y, 0.115], 0.012);
}

function leaf(kit: StreetKit, wide: number, high: number, metal: number, side: number) {
  const inner = wide - STILE * 2;
  for (const end of [-1, 1])
    kit.relief(METAL, metal, [(end * (wide - STILE)) / 2, 0, 0.03], [STILE - 0.004, high, 0.06]);
  for (const [y, tall] of [
    [0, KICK],
    [LOCK, 0.11],
    [high - 0.09, 0.09],
  ])
    kit.relief(METAL, metal, [0, y, 0.026], [inner, tall, 0.052]);
  kit.sheet(METAL, tinted(metal, 0.55), [-inner / 2, KICK, 0.014], [inner, 0, 0], [0, LOCK - KICK, 0]);
  kit.relief(METAL, tinted(metal, 1.15), [0, KICK + 0.08, 0.026], [inner - 0.14, LOCK - KICK - 0.16, 0.03]);
  kit.slab(METAL, GOLD, [0, (KICK + LOCK) / 2, 0.042], [0.12, 0.12, 0.018], [0, 0, Math.PI / 4]);
  kit.relief(METAL, GOLD, [0, 0.03, 0.055], [wide - 0.03, KICK - 0.05, 0.012]);
  lattice(kit, inner / 2, [LOCK + 0.11, high - 0.09]);
  pull(kit, (-side * (wide - STILE)) / 2);
}

function hung(kit: StreetKit, { y, w, h }: Hole, metal: number) {
  const luck = kit.extra();
  const half = w / 2;
  const head = h > TRANSOM + 0.3 ? TRANSOM : h - FRAME;
  const dark = tinted(metal, 0.8);
  for (const side of [-1, 1]) {
    const x = side * (half - FRAME / 2);
    beam(kit, METAL, dark, [x - FRAME / 2, y, x + FRAME / 2, y + h], 0, 0.1);
  }
  beam(kit, METAL, dark, [-half + FRAME, y + head, half - FRAME, y + head + FRAME], 0, 0.1);
  const foot = LOCK + 0.1;
  kit.room(
    {
      kind: 'home',
      room: [w + 1.6, Math.max(3.1, h + 0.5), 5, foot],
      panes: [1, 1],
      light: luck < 0.7 ? 1.15 : 0,
      warmth: 0.8,
      drapes: 0,
    },
    [0, y + foot, 0.01],
    [w - FRAME, h - foot],
    luck
  );
  const wide = half - FRAME;
  for (const side of [-1, 1])
    kit.at((side * wide) / 2, y, 0, 0, () => leaf(kit, wide - 0.004, head - 0.006, metal, side));
  if (head !== TRANSOM) return;
  const hub = y + head + FRAME;
  for (let i = 1; i < 6; i++) {
    const turn = (i * Math.PI) / 6;
    const long = Math.min(wide / Math.max(0.01, Math.abs(Math.cos(turn))), (y + h - hub) / Math.sin(turn));
    kit.rod(METAL, GOLD, [0, hub, 0.03], [Math.cos(turn) * long, hub + Math.sin(turn) * long, 0.03], 0.012);
  }
}

export function bronzeLeaves(kit: StreetKit, hole: Hole, z: number, doors: readonly UvRect[], pick: number): void {
  const at = { ...hole, x: 0 };
  const metal = METALS[pick % METALS.length];
  kit.at(hole.x, 0, z, 0, () => {
    if (within(kit, REACH)) hung(kit, at, metal);
    else
      onApproach(
        kit,
        (own, close) => {
          if (close) hung(own, at, metal);
          else own.pane(doors[pick], 0, hole.y, 0.03, hole.w, hole.h);
        },
        { rooms: true }
      );
  });
}
