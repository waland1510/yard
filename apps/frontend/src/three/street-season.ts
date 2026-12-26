import * as THREE from 'three';
import type { Season, SeasonalWorld } from '../core/seasons';
import { cord } from './cord';
import { seasonNow } from './foliage-season';
import type { UvRect } from './mesh-batch';
import type { Painter, StreetAtlas } from './street-atlas';
import { BULB, DOME, lit, type Point, type Shade, type StreetKit, tinted } from './street-kit';
import { FRONTAGE } from './street-plan';
import { festoon, leafPicture } from './street-props';
import { cone } from './toronto/pieces';

export interface SeasonDress {
  /** In a lamp's own frame: x runs along the kerb, z points at the road. */
  lamp: (kit: StreetKit, near: boolean) => void;
  /** In the arm's frame, hung over the road at `z`. */
  across: (kit: StreetKit, z: number) => void;
}

const [LINE, SAG] = [6.1, 0.75];
const PINE = [0x2c5a38, 0x356a41, 0x24492f] as const;
const LEAFY = [0x5d8f3f, 0x74a84e, 0x4c7d38] as const;
const TURNED = {
  classic: [0xd98a24, 0xb8571d, 0xe5b23a, 0x96421c],
  toronto: [0xc92f1a, 0xe0561c, 0xef8f26, 0xa81f1a],
} as const;
const WARM = lit(0xffd58e, 2.3);

/** Only the lamps beside the player, and only on a desktop, are seen closely enough for every leaf. */
const isFine = (kit: StreetKit, near: boolean) => kit.fine && near;
const threads = (kit: StreetKit) => (kit.fine ? 14 : 7);

const STRINGS = [12.4, 23.2, 34.6] as const;
export const stringsAlong = ({ fine }: StreetKit) => (fine ? STRINGS : STRINGS.slice(0, 2));
/** On a phone, a lamp further off than the second is too small to show what hangs on it. */
export const isDecorated = ({ fine }: StreetKit, spot: number) => fine || spot < 2;

const RING = new THREE.TorusGeometry(0.36, 0.12, 4, 9).rotateY(Math.PI / 2);

function wreath(kit: StreetKit, y: number, ribbon: Shade, near: boolean) {
  if (!isFine(kit, near)) {
    kit.shape(RING, 'trim', PINE[1], [0, y, 0], [1, 1, 1]);
    kit.slab('trim', ribbon, [0, y - 0.38, 0], [0.26, 0.26, 0.2]);
    if (near) for (const z of [-0.36, 0.36]) kit.shape(BULB, 'glow', WARM, [0, y + 0.1, z], [0.15, 0.05, 0.05]);
    return;
  }
  const radius = 0.36;
  for (let i = 0; i < 28; i++) {
    const angle = (i / 28) * Math.PI * 2;
    const [up, out] = [y + Math.sin(angle) * radius, Math.cos(angle) * radius];
    kit.bud('trim', PINE[i % 3], [0, up, out], 0.11, i * 1.7);
    if (i % 4 === 1) kit.bud('trim', 0xc8202a, [(i % 8 === 1 ? 1 : -1) * 0.1, up, out], 0.042, i);
    if (i % 4 === 3) kit.bud('glow', WARM, [(i % 8 === 3 ? 1 : -1) * 0.1, up, out], 0.034, i);
  }
  for (const face of [-0.11, 0.11]) {
    for (const side of [-1, 1]) {
      kit.slab('trim', ribbon, [face, y - 0.33, side * 0.1], [0.03, 0.12, 0.17], [side * 0.5, 0, 0]);
      kit.slab('trim', ribbon, [face, y - 0.5, side * 0.05], [0.02, 0.26, 0.07], [side * -0.24, 0, 0]);
    }
    kit.bud('trim', ribbon, [face * 1.2, y - 0.34, 0], 0.055, 1);
  }
}

/** Somebody's scarf, for the lamp post that looked cold. */
function scarf(kit: StreetKit) {
  const stripes = [0xd52b2b, 0xf7f3ea] as const;
  const [turns, tail] = kit.fine ? [4, 7] : [2, 3];
  const [thick, long] = [0.3 / turns, 0.525 / tail];
  for (let i = 0; i < turns; i++)
    kit.post('trim', stripes[i % 2], [0, 1.42 + i * thick, 0], 0.135 - (i % 2) * 0.008, thick);
  for (let i = 0; i < tail; i++)
    kit.slab('trim', stripes[(i + 1) % 2], [0.05, 1.4 - i * long, 0.13], [0.15, long, 0.035], [0.1, 0, 0.06]);
}

function basket(kit: StreetKit, x: number, y: number, blooms: readonly number[], near: boolean) {
  kit.rod('trim', 0x1b1d20, [0, y + 0.52, 0], [x, y + 0.52, 0], 0.018);
  if (!isFine(kit, near)) {
    kit.bud('trim', 0x5b4330, [x, y - 0.1, 0], 0.22, 0);
    kit.bud('trim', LEAFY[0], [x, y + 0.05, 0], 0.24, 1);
    for (let i = 0; i < 3; i++) {
      const angle = i * 2.399;
      const at = [x + Math.cos(angle) * 0.16, y + 0.2, Math.sin(angle) * 0.16] as const;
      kit.shape(BULB, 'trim', blooms[i % blooms.length], at, [0.2, 0.17, 0.2], [0, i, 0]);
    }
    return;
  }
  for (const z of [-0.2, 0.2]) kit.rod('trim', 0x1b1d20, [x, y + 0.52, 0], [x, y, z], 0.008);
  kit.shape(DOME, 'trim', 0x5b4330, [x, y, 0], [0.23, 0.2, 0.23], [Math.PI, 0, 0]);
  for (let i = 0; i < 26; i++) {
    const angle = i * 2.399;
    const reach = 0.26 * Math.sqrt((i + 0.5) / 26);
    const rise = y + 0.16 - reach * reach * 2.6;
    const at = [x + Math.cos(angle) * reach, rise, Math.sin(angle) * reach] as const;
    if (i % 4 === 0) kit.bud('trim', LEAFY[(i / 4) % 3], at, 0.09, i);
    else kit.bud('trim', blooms[i % blooms.length], [at[0], at[1] + 0.04, at[2]], 0.07, i);
  }
  for (let i = 0; i < 9; i++) {
    const angle = i * 0.7;
    const [px, pz] = [x + Math.cos(angle) * 0.25, Math.sin(angle) * 0.25];
    kit.shape(BULB, 'trim', LEAFY[i % 3], [px, y - 0.08 - (i % 3) * 0.09, pz], [0.07, 0.14, 0.07], [0, i, 0]);
    if (i % 2) kit.bud('trim', blooms[i % blooms.length], [px * 1.02, y - 0.2 - (i % 3) * 0.07, pz * 1.1], 0.045, i);
  }
}

const baskets = (blooms: readonly number[]) => (kit: StreetKit, near: boolean) => {
  for (const x of [-0.42, 0.42]) basket(kit, x, 2.45, blooms, near);
};

const RIBS = [0, 1, 2, 3, 4, 5, 6, 7];

function pumpkin(kit: StreetKit, [x, y, z]: Point, size: number, face?: 1 | -1) {
  if (!kit.fine) kit.ball('trim', 0xdc7218, [x, y + size * 0.72, z], [size, size * 0.74, size]);
  for (const i of kit.fine ? RIBS : []) {
    const angle = (i / 8) * Math.PI * 2;
    const at = [x + Math.cos(angle) * size * 0.36, y + size * 0.72, z + Math.sin(angle) * size * 0.36] as const;
    kit.ball('trim', i % 4 ? 0xe07a1c : 0xd46a14, at, [size * 0.62, size * 0.74, size * 0.62]);
  }
  kit.rod('trim', 0x5d6b2c, [x, y + size * 1.3, z], [x + size * 0.12, y + size * 1.72, z], size * 0.1);
  if (!face) return;
  const front = x + face * size * 0.97;
  const candle = lit(0xffb13c, 2.2);
  for (const side of [-1, 1])
    kit.slab('glow', candle, [front, y + size * 0.9, z + side * size * 0.36], [0.03, size * 0.24, size * 0.26]);
  if (!kit.fine) {
    kit.slab('glow', candle, [front, y + size * 0.42, z], [0.03, size * 0.16, size * 0.85]);
    return;
  }
  for (let i = -2; i <= 2; i++) {
    const [back, up] = [Math.abs(i) * size * 0.05, Math.abs(i) * 0.06];
    const at = [front - face * back, y + size * (0.4 + up), z + i * size * 0.2] as const;
    kit.slab('glow', candle, at, [0.03, size * 0.16, size * 0.17]);
  }
}

function leafSwag(kit: StreetKit, tones: readonly number[], near: boolean) {
  const count = isFine(kit, near) ? 52 : near ? 14 : 12;
  const wide = isFine(kit, near) ? 0.13 : 0.2;
  for (let i = 0; i < count; i++) {
    const t = i / count;
    const angle = t * Math.PI * 2 * 3;
    const at = [Math.cos(angle) * 0.15, 0.95 + t * 1.75, Math.sin(angle) * 0.15] as const;
    kit.shape(BULB, 'trim', tones[i % tones.length], at, [wide, wide * 0.4, wide * 0.8], [i * 1.3, i * 2.1, i * 0.7]);
  }
}

const roadWorks: Painter = (ctx, glow, w, h) => {
  ctx.fillStyle = '#f47b20';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#16181b';
  ctx.lineWidth = 9;
  ctx.strokeRect(11, 11, w - 22, h - 22);
  ctx.fillStyle = '#16181b';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '900 47px Helvetica, Arial, sans-serif';
  ctx.fillText('ROAD WORK', w / 2, h * 0.27, w - 44);
  ctx.font = '900 76px Helvetica, Arial, sans-serif';
  ctx.fillText('ENDS', w / 2, h * 0.52, w - 44);
  ctx.font = '900 47px Helvetica, Arial, sans-serif';
  ctx.fillText('EVENTUALLY', w / 2, h * 0.77, w - 44);
  glow.fillStyle = '#3a1c06';
  glow.fillRect(0, 0, w, h);
};

const pennant: Painter = (ctx, _, w, h) => {
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(4, 2);
  ctx.lineTo(w - 4, 2);
  ctx.lineTo(w / 2, h - 4);
  ctx.closePath();
  ctx.fill();
};

function roadSign(kit: StreetKit, board: UvRect) {
  for (const face of [-1, 1])
    kit.at(face * 0.13, 0, 0, (face * Math.PI) / 2, () => kit.pane(board, 0, 1.75, 0, 0.92, 0.92));
  kit.slab('trim', 0x8b9399, [0, 2.21, 0], [0.2, 0.94, 0.94]);
}

const thread = (kit: StreetKit, colour: number) => (a: Point, b: Point) => cord(kit, colour, a, b, 0.012);

function lights(kit: StreetKit, z: number) {
  festoon(
    FRONTAGE,
    LINE,
    SAG,
    kit.fine ? 38 : 16,
    (x, y, i) => {
      const light = i % 5 === 2 ? lit(0xbfe0ff, 2) : WARM;
      kit.shape(BULB, 'glow', light, [x, y - 0.07, z], [0.08, 0.08, 0.08]);
      if (kit.fine && i % 3 === 0) kit.shape(BULB, 'glow', WARM, [x, y - 0.34, z], [0.055, 0.055, 0.055]);
    },
    thread(kit, 0x1a2420),
    z,
    threads(kit)
  );
  const [y, reach] = [LINE - SAG - 0.75, 0.62];
  const ice = lit(0xdff0ff, 1.9);
  for (let i = 0; i < 6; i++) {
    const angle = (i / 6) * Math.PI * 2 + Math.PI / 6;
    const [dx, dy] = [Math.cos(angle), Math.sin(angle)];
    kit.rod('glow', ice, [0, y, z], [dx * reach, y + dy * reach, z], kit.fine ? 0.026 : 0.034);
    if (!kit.fine) continue;
    for (const [out, turn] of [
      [0.42, 0.7],
      [0.42, -0.7],
    ]) {
      const [bx, by] = [dx * out, y + dy * out];
      const barb = angle + turn;
      kit.rod('glow', ice, [bx, by, z], [bx + Math.cos(barb) * 0.17, by + Math.sin(barb) * 0.17, z], 0.02);
    }
  }
}

const facing = new THREE.Vector3(0, 0.3, 1);
const spin = new THREE.Quaternion();
const OUT = new THREE.Vector3(0, 0, 1);

function garland(kit: StreetKit, z: number, leaf: UvRect, tones: readonly number[], sparks: readonly Shade[]) {
  const layer = sparks.length > 0 && typeof sparks[0] !== 'number' ? 'glow' : 'trim';
  festoon(
    FRONTAGE,
    LINE,
    SAG,
    kit.fine ? 46 : 22,
    (x, y, i) => {
      spin.setFromAxisAngle(OUT, i * 2.4);
      const size = kit.fine ? 0.44 : 0.7;
      // Overhead at night there is hardly any light to see them by.
      kit.card(tinted(tones[i % tones.length], 1.7), new THREE.Vector3(x, y - 0.06, z), facing, spin, size, leaf);
      if (i % (kit.fine ? 4 : 7) === 1)
        kit.shape(BULB, layer, sparks[i % sparks.length], [x, y - 0.24, z + 0.05], [0.1, 0.1, 0.1]);
    },
    thread(kit, 0x3a3a2c),
    z,
    threads(kit)
  );
}

function bunting(kit: StreetKit, z: number, flag: UvRect, colours: readonly number[]) {
  festoon(
    FRONTAGE,
    LINE,
    SAG,
    24,
    (x, y, i) =>
      kit.sheet(
        'cloth',
        colours[i % colours.length],
        [x - 0.24, y - 0.56, z],
        [0.48, 0, 0],
        [0, 0.56, 0],
        colours[i % colours.length],
        flag
      ),
    thread(kit, 0xf6f1e4),
    z,
    threads(kit)
  );
}

type Dresser = (atlas: StreetAtlas) => SeasonDress;

const DRESS: Record<Season, Record<SeasonalWorld, Dresser>> = {
  winter: {
    classic: () => ({ lamp: (kit, near) => wreath(kit, 2.62, 0xc8202a, near), across: lights }),
    toronto: () => ({
      lamp: (kit, near) => {
        wreath(kit, 2.9, 0xf7f3ea, near);
        if (near) scarf(kit);
      },
      across: lights,
    }),
  },
  spring: {
    classic: (atlas) => {
      const leaf = atlas.cell('season-leaf', 200, 200, leafPicture('leaf'));
      const petals = [0xffd447, 0xffffff, 0xf58fb4, 0xf26d8d];
      return { lamp: baskets(petals), across: (kit, z) => garland(kit, z, leaf, LEAFY, petals) };
    },
    toronto: (atlas) => {
      const leaf = atlas.cell('season-leaf', 200, 200, leafPicture('blossom'));
      const petals = [0xffffff, 0xf9b9cf, 0xffffff, 0xf58fb4];
      const pinks = [0xf7bcd0, 0xfff3f6, 0xf39bbb];
      return { lamp: baskets(petals), across: (kit, z) => garland(kit, z, leaf, pinks, LEAFY) };
    },
  },
  summer: {
    classic: (atlas) => {
      const flag = atlas.cell('season-flag', 96, 112, pennant);
      const colours = [0xd9363e, 0xf7f3ea, 0x2f62ad, 0xf2c230, 0x3f9d6a];
      return {
        lamp: baskets([0xe0312f, 0xff6a5a, 0xffffff, 0xd3207a]),
        across: (kit, z) => bunting(kit, z, flag, colours),
      };
    },
    toronto: (atlas) => {
      const flag = atlas.cell('season-flag', 96, 112, pennant);
      const board = atlas.cell('season-road-work', 256, 256, roadWorks);
      return {
        lamp: (kit, near) => {
          roadSign(kit, board);
          for (const x of near ? [-0.55, 0.55] : [0.5]) cone(kit, [x, 0, 0.05]);
        },
        across: (kit, z) => bunting(kit, z, flag, [0xf47b20, 0xfafafa]),
      };
    },
  },
  autumn: {
    classic: (atlas) => {
      const leaf = atlas.cell('season-leaf', 200, 200, leafPicture('leaf'));
      return {
        lamp: (kit, near) => {
          leafSwag(kit, TURNED.classic, near);
          if (!near) return;
          pumpkin(kit, [-0.5, 0, 0], 0.25);
          if (kit.fine) pumpkin(kit, [0.46, 0, 0.06], 0.2);
        },
        across: (kit, z) => garland(kit, z, leaf, TURNED.classic, [WARM]),
      };
    },
    toronto: (atlas) => {
      const leaf = atlas.cell('season-leaf', 200, 200, leafPicture('maple'));
      return {
        lamp: (kit, near) => {
          leafSwag(kit, TURNED.toronto, near);
          if (!near) return;
          for (const face of [-1, 1] as const) pumpkin(kit, [face * 0.5, 0, 0], 0.27, face);
        },
        across: (kit, z) => garland(kit, z, leaf, TURNED.toronto, [WARM]),
      };
    },
  },
};

export function seasonDress(atlas: StreetAtlas): SeasonDress | null {
  const time = seasonNow();
  return time && DRESS[time.season][time.world](atlas);
}
