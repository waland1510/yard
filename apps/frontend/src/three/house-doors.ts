import { brassNumber } from './door-numbers';
import { ARCHIVOLT, beam, type Hole, reveal, riseOf, within } from './front-shapes';
import { JOINERY_REACH } from './house-windows';
import type { UvRect } from './mesh-batch';
import { onApproach } from './near-front';
import type { StreetAtlas } from './street-atlas';
import { type Shade, type StreetKit, shade, tinted } from './street-kit';
import { door } from './street-windows';

export interface Entrance {
  picture: UvRect;
  paint: Shade;
  number: string;
}

interface DoorPaint {
  paint: string;
  surround: string;
  number: string;
  light: string;
}

const BRASS = 0x9a7836;
const LEAF = 2.1;
const FRAME = 0.075;

export function entrance(
  atlas: StreetAtlas,
  name: string,
  { paint, surround, number, light }: DoorPaint,
  [w, h]: readonly [number, number] = [170, 380]
): Entrance {
  const picture = atlas.cell(name, w, h, door(paint, surround, number, light));
  return { picture, paint: Number.parseInt(paint.slice(1), 16), number };
}

function leaf(kit: StreetKit, width: number, paint: Shade) {
  const [half, z] = [width / 2, 0.02];
  const gloss = tinted(0xffffff, 0.84).multiply(shade(paint));
  const groove = gloss.clone().multiplyScalar(0.42);
  kit.sheet('iron', groove, [-half, 0, z], [width, 0, 0], [0, LEAF, 0]);
  const rail = (x0: number, y0: number, x1: number, y1: number) => beam(kit, 'iron', gloss, [x0, y0, x1, y1], z, 0.034);
  rail(-half, 0, -half + 0.11, LEAF);
  rail(half - 0.11, 0, half, LEAF);
  rail(-0.05, 0.2, 0.05, LEAF - 0.1);
  const rails = [
    [0, 0.21],
    [0.86, 1.04],
    [1.6, 1.74],
    [LEAF - 0.11, LEAF],
  ] as const;
  rails.forEach(([y0, y1], i) => {
    rail(-half, y0, half, y1);
    if (i === 0) return;
    const foot = rails[i - 1][1];
    for (const [x0, x1] of [
      [-half + 0.11, -0.05],
      [0.05, half - 0.11],
    ])
      beam(kit, 'iron', gloss, [x0 + 0.05, foot + 0.05, x1 - 0.05, y0 - 0.05], z, 0.018);
  });
  kit.slab('iron', BRASS, [0, 0.95, z + 0.035], [0.25, 0.062, 0.012]);
  kit.ball('iron', BRASS, [half - 0.06, 1.06, z + 0.07], [0.034, 0.034, 0.034]);
  kit.bud('iron', BRASS, [0, 1.56, z + 0.04], 0.034, 0.4);
  kit.rod('iron', BRASS, [0, 1.54, z + 0.06], [0, 1.42, z + 0.05], 0.011);
}

function delivered(kit: StreetKit, x: number, z: number) {
  for (const dx of [0, 0.1]) {
    kit.post('trim', 0xe9e6da, [x + dx, 0, z], 0.036, 0.17);
    kit.post('trim', 0xe9e6da, [x + dx, 0.17, z], 0.02, 0.05);
    kit.post('trim', dx ? 0xb0262c : 0xa9adb0, [x + dx, 0.215, z], 0.022, 0.012);
  }
}

interface Recess {
  trim: Shade;
  lit: boolean;
  back?: number;
}

/** Further out than the glass over the real door, which is there all the time. */
const PAINTED = 0.03;

export function panelledDoor(kit: StreetKit, hole: Hole, entry: Entrance, recess: Recess): void {
  const { trim, back = 0.24 } = recess;
  const { x, y, w, h } = hole;
  reveal(kit, hole, back, trim, 0xaaa294);
  if (within(kit, JOINERY_REACH)) hung(kit, hole, entry, recess);
  else
    kit.at(x, 0, 0, 0, () =>
      onApproach(
        kit,
        (own, close) => {
          if (close) hung(own, { ...hole, x: 0 }, entry, recess);
          else own.pane(entry.picture, 0, y, PAINTED - back, w, h);
        },
        { rooms: true }
      )
    );
}

function hung(kit: StreetKit, hole: Hole, { paint, number }: Entrance, { trim, lit, back = 0.24 }: Recess) {
  const { x, y, w, h } = hole;
  const luck = kit.extra();
  const rise = riseOf(hole);
  const over = LEAF + 0.07;
  kit.at(x, y, -back, 0, () => {
    const half = w / 2;
    for (const side of [-1, 1])
      beam(
        kit,
        'trim',
        trim,
        [side * (half - FRAME / 2) - FRAME / 2, 0, side * (half - FRAME / 2) + FRAME / 2, h - rise],
        0,
        0.1
      );
    beam(kit, 'trim', trim, [-half, LEAF, half, over], 0, 0.12);
    if (!rise) beam(kit, 'trim', trim, [-half, h - 0.06, half, h], 0, 0.1);
    leaf(kit, w - FRAME * 2, paint);
    brassNumber(kit, number, [0, 1.624, 0.054], 0.094);
    const glass = h - over;
    if (glass > 0.12) {
      const room = [w + 0.7, h + 0.5, 4, y + over] as const;
      kit.room(
        { kind: 'home', room, panes: [1, 1], light: lit ? 1.15 : 0, drapes: 0 },
        [0, over, 0.012],
        [w, glass],
        luck
      );
      const hub = over + 0.02;
      if (rise) {
        for (let i = 1; i < 6; i++) {
          const angle = (i * Math.PI) / 6;
          kit.rod('trim', trim, [0, hub, 0.03], [Math.cos(angle) * half, hub + Math.sin(angle) * rise, 0.03], 0.011);
        }
        kit.shape(ARCHIVOLT, 'trim', trim, [0, h - rise, 0.015], [w * 0.85, rise * 1.7, 0.03]);
        kit.shape(ARCHIVOLT, 'trim', trim, [0, hub, 0.015], [w * 0.28, rise * 0.56, 0.02]);
      } else
        for (const at of [-0.25, 0.25]) beam(kit, 'trim', trim, [at * w - 0.012, over, at * w + 0.012, h], 0.012, 0.02);
    }
    if (luck < 0.3) delivered(kit, -half + 0.16, 0.16);
  });
}
