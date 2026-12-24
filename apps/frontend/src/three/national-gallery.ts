import { balustrade, urn } from './balustrade';
import { type Dressing, entablature, pediment, pilaster, portico } from './classical-order';
import { CONE, DISC, type Hole, pierced, RING, reveal, wallSkin } from './front-shapes';
import { galleryFront, PORTLAND } from './gallery-front';
import { lathed } from './lathe';
import { block, course, OCTAGON, OCTAGON_SPIRE } from './masonry';
import { dome } from './rotunda';
import { lit, type StreetKit } from './street-kit';

type Rng = () => number;

const GALLERY = -9.73;
const TERRACE = 2.76;
const WINGS = -54.8;
const PORCH = -51.7;

const WALL = 0xb4a896;
const LEAD = 0x5d6b73;
const GILT = 0xcf9f4a;
const DARK = 0x141821;
const LAMPLIT = lit(0xffc27c, 1.1);
const LOUVRE = 0x2a2b2f;

function pepperPot(kit: StreetKit, x: number) {
  kit.at(x, TERRACE + 9.6, WINGS - 3, 0, () => {
    kit.box('trim', PORTLAND.stone, [0, 0, 0], [3.3, 1.7, 3.3]);
    block(kit, 'trim', PORTLAND.trim, [0, 1.7, 0], [3.7, 0.22, 3.7]);
    dome(kit, PORTLAND, 1.92, { r: 1.25, drum: 1.9, rise: 1.15, bays: 8, roof: LEAD, glass: () => LOUVRE });
  });
}

function porchWall(kit: StreetKit, rng: Rng) {
  const holes = [-2, -1, 0, 1, 2].map(
    (i): Hole => (i ? { x: i * 4.3, y: 1.3, w: 1.7, h: 4 } : { x: 0, y: 0, w: 2.6, h: 5.6 })
  );
  const skin = wallSkin(kit, WALL);
  pierced(23.4, 9.4, kit.fine ? holes : [], skin);
  for (const hole of holes) {
    const { x, y, w, h } = hole;
    if (kit.fine) {
      reveal(kit, hole, 0.5, PORTLAND.stone);
      const outlook = {
        kind: 'home',
        room: [4, h + 1, 7, 0.2],
        panes: [2, 4],
        light: 1.7,
        warmth: 0.9,
        drapes: 0,
      } as const;
      kit.room({ ...outlook, bars: { colour: lit(0x2a1d14, 1), width: 0.08 } }, [x, y, -0.45], [w, h], rng());
    } else kit.sheet('glow', LAMPLIT, [x - w / 2, y, 0.02], [w, 0, 0], [0, h, 0]);
    for (const side of [-1, 1]) kit.box('trim', PORTLAND.trim, [x + side * (w / 2 + 0.14), y, 0.08], [0.28, h, 0.16]);
    block(kit, 'trim', PORTLAND.trim, [x, y + h, 0.16], [w + 0.9, 0.34, 0.36]);
    if (kit.fine) pediment(kit, 'gable', PORTLAND, [x, y + h + 0.34, 0], [w + 0.9, 0.6, 0.4]);
  }
  for (const side of [-1, 1]) {
    for (const x of [2.15, 6.45]) {
      kit.rod('iron', DARK, [side * x, 9.4, 2.2], [side * x, 6.1, 2.2], 0.03);
      kit.shape(OCTAGON, 'glow', LAMPLIT, [side * x, 5.2, 2.2], [0.24, 0.7, 0.24]);
      kit.shape(CONE, 'iron', DARK, [side * x, 5.9, 2.2], [0.34, 0.3, 0.34]);
    }
    if (kit.fine)
      kit.light({ colour: 0xffbd76, intensity: 1.1, reach: 13, size: 1.2, key: side < 0 }, [side * 5, 5.4, 2.1]);
  }
}

function gallery(kit: StreetKit, rng: Rng) {
  for (const [from, to] of [
    [-79.2, -21.5],
    [2.04, 59.7],
  ]) {
    const width = to - from;
    kit.at((from + to) / 2, TERRACE, WINGS, 0, () =>
      galleryFront(kit, { width, bays: Math.round(width / 3.76), home: 0.4, wall: WALL }, rng)
    );
  }
  pepperPot(kit, 13.3);
  pepperPot(kit, -32.8);
  kit.at(GALLERY, TERRACE, PORCH, 0, () => {
    porchWall(kit, rng);
    for (const side of [-1, 1]) {
      kit.sheet('trim', PORTLAND.stone, [side * 11.75, 0, side < 0 ? -3.1 : 0], [0, 0, -side * 3.1], [0, 10.6, 0]);
      pilaster(kit, PORTLAND.stone, side * 11.23, 0, [0.9, 9.41]);
    }
    portico(kit, PORTLAND, { columns: 8, spacing: 3.209, foot: 0, head: 9.41, out: 4.04, r: 0.5, rise: 2.8 });
    if (kit.fine) reclining(kit);
    kit.at(0, 0, -5.3, 0, () =>
      dome(kit, PORTLAND, 9.9, {
        r: 5.7,
        drum: 3.9,
        rise: 4.7,
        bays: 16,
        roof: LEAD,
        glass: (bay) => (bay % 3 === 1 ? LAMPLIT : DARK),
      })
    );
  });
}

function reclining(kit: StreetKit) {
  const { stone, trim } = PORTLAND;
  kit.shape(DISC, 'trim', trim, [0, 11.75, 3.55], [0.85, 0.85, 1]);
  kit.ball('trim', stone, [0, 11.75, 3.55], [0.6, 0.6, 0.2]);
  for (const side of [-1, 1]) {
    for (const [x, y, w, h] of [
      [1.6, 11.6, 0.42, 0.85],
      [2.5, 11.35, 0.66, 0.5],
      [3.7, 11.25, 0.75, 0.42],
      [4.9, 11.15, 0.8, 0.3],
    ])
      kit.ball('trim', trim, [side * x, y, 3.55], [w, h, 0.24]);
  }
}

function churchInTheFields(kit: StreetKit) {
  const { stone, trim } = PORTLAND;
  const roof = 9.3;
  const door: Hole[] = [-1, 0, 1].map((i) => ({ x: i * 4.4, y: 0, w: 1.9, h: i ? 4.6 : 5.6, arched: true }));
  const skin = wallSkin(kit, WALL);
  pierced(15.4, roof, kit.fine ? door : [], skin);
  for (const hole of door) {
    const { x, w, h } = hole;
    if (kit.fine) reveal(kit, hole, 0.5, stone);
    kit.sheet(
      'glow',
      lit(0xffb566, 0.75),
      [x - w / 2, 0, kit.fine ? -0.48 : 0.02],
      [w, 0, 0],
      [0, h, 0],
      lit(0xffca8a, 0.95)
    );
  }
  portico(kit, PORTLAND, { columns: 6, spacing: 2.86, foot: 0, head: roof, out: 3.9, r: 0.48, rise: 2.5 });
  kit.box('trim', stone, [0, 0, -8], [15.4, roof + 1, 15.9]);
  kit.at(0, roof + 0.6, -3.4, 0, () => {
    kit.box('wall', WALL, [0, 0, 0], [6.1, 6.4, 6.1]);
    course(kit, trim, [-3.05, 3.05], 3.9, 0.3, 0.26, 3.05);
    kit.shape(DISC, 'glow', lit(0xffe3b4, 0.95), [0, 5.2, 3.12], [0.95, 0.95, 1]);
    kit.shape(RING, 'solid', GILT, [0, 5.2, 3.13], [1, 1, 1]);
    kit.box('solid', DARK, [0, 5.2, 3.15], [0.09, 0.72, 0.02]);
    kit.box('solid', DARK, [0.22, 5.14, 3.15], [0.46, 0.09, 0.02]);
    block(kit, 'trim', trim, [0, 6.4, 0], [6.8, 0.4, 6.8]);
    for (const x of [-1, 1]) for (const z of [-1, 1]) urn(kit, trim, [x * 2.9, 6.8, z * 2.9], 1.3);
    belfry(kit, 6.8);
  });
}

function belfry(kit: StreetKit, y: number) {
  const { stone, trim } = PORTLAND;
  kit.box('trim', stone, [0, y, 0], [4.3, 4.9, 4.3]);
  for (const face of [0, 1, 3]) {
    kit.at(0, 0, 0, (face * Math.PI) / 2, () => {
      kit.sheet('glow', LOUVRE, [-0.62, y + 0.9, 2.16], [1.24, 0, 0], [0, 2.6, 0]);
      kit.shape(DISC, 'glow', LOUVRE, [0, y + 3.5, 2.158], [0.62, 0.62, 1]);
      for (const x of [-1.72, -1.08, 1.08, 1.72]) pilaster(kit, trim, x, y + 0.1, [0.36, 4.7], 2.15);
      if (kit.fine) for (let i = 0; i < 7; i++) kit.box('solid', 0x4a4a4c, [0, y + 1 + i * 0.36, 2.2], [1.2, 0.1, 0.1]);
      entablature(kit, PORTLAND, [-2.2, 2.2], y + 4.8, 0.6, 2.15);
    });
  }
  for (const x of [-1, 1]) for (const z of [-1, 1]) urn(kit, trim, [x * 2, y + 5.4, z * 2], 1.1);
  const lantern = y + 5.3;
  kit.shape(OCTAGON, 'glow', DARK, [0, lantern, 0], [1.25, 2.9, 1.25]);
  kit.shape(OCTAGON, 'trim', stone, [0, lantern, 0], [1.95, 0.5, 1.95]);
  for (let i = 0; i < 8; i++) {
    const angle = (i * Math.PI) / 4;
    kit.post('trim', trim, [Math.sin(angle) * 1.66, lantern + 0.5, Math.cos(angle) * 1.66], 0.2, 2.3);
  }
  kit.shape(OCTAGON, 'trim', trim, [0, lantern + 2.8, 0], [2.05, 0.4, 2.05]);
  kit.shape(OCTAGON_SPIRE, 'trim', stone, [0, lantern + 3.2, 0], [1.5, 7.2, 1.5]);
  for (let i = 0; i < 8 && kit.fine; i++) {
    kit.at(0, 0, 0, (i * Math.PI) / 4, () => {
      kit.shape(DISC, 'glow', DARK, [0, lantern + 4.4, 1.17], [0.24, 0.3, 1], [-0.19, 0, 0]);
      kit.shape(DISC, 'glow', DARK, [0, lantern + 6.2, 0.83], [0.16, 0.22, 1], [-0.19, 0, 0]);
    });
  }
  const top = lantern + 10.3;
  kit.ball('solid', GILT, [0, top + 0.2, 0], [0.26, 0.26, 0.26]);
  kit.rod('solid', GILT, [0, top, 0], [0, top + 1.7, 0], 0.05);
  kit.box('solid', GILT, [0.1, top + 1.05, 0], [0.8, 0.14, 0.05]);
}

export function northSide(kit: StreetKit, rng: Rng): void {
  gallery(kit, rng);
  kit.at(30.6, TERRACE, -51.4, 0, () => churchInTheFields(kit));
  for (const side of [-1, 1])
    kit.at(side * 45, 0.1, -31, (-side * Math.PI) / 2, () =>
      galleryFront(kit, { width: 22.6, bays: 6, home: 0.36, wall: 0xa89c8a }, rng)
    );
}

const GRANITE = 0xa1978d;
const KERB: Dressing = { stone: GRANITE, trim: 0xb0a69b };
const NEWEL = lathed(
  [
    [1, 0],
    [1, 0.12],
    [0.86, 0.16],
    [0.86, 0.84],
    [1, 0.88],
    [1, 1],
    [0.01, 1.08],
  ],
  8
);

export function terrace(kit: StreetKit): void {
  const [from, to] = [GALLERY - 11.5, GALLERY + 11.5];
  const [top, wall] = [TERRACE - 0.06, -43.4];
  for (let i = 0; i < 9; i++) {
    const [y, z] = [0.06 + i * 0.3, wall + 1.9 - i * 0.42];
    kit.sheet('trim', 0x857c74, [from, y, z], [to - from, 0, 0], [0, 0.3, 0]);
    kit.sheet('trim', 0xa39a8f, [from, y + 0.3, z], [to - from, 0, 0], [0, 0, i === 8 ? -8 : -0.42]);
  }
  for (const [a, b] of [
    [-84, from],
    [to, 64],
  ]) {
    kit.box('wall', GRANITE, [(a + b) / 2, 0, wall - 5.6], [b - a, top, 11.2]);
    course(kit, KERB.trim, [a, b], top - 0.24, 0.24, 0.16, wall);
    const count = Math.round((b - a) / 5.2);
    const posts = Array.from({ length: count + 1 }, (_, i) => a + ((b - a) * i) / count);
    balustrade(kit, KERB, [a, b], top, 0.95, posts, wall - 0.24);
  }
  for (const x of [from, to]) {
    kit.box('trim', GRANITE, [x, 0, wall + 0.7], [1.1, top + 0.5, 3]);
    kit.shape(NEWEL, 'trim', KERB.trim, [x, top + 0.5, wall + 1.4], [0.42, 0.9, 0.42]);
    kit.ball('trim', KERB.trim, [x, top + 1.75, wall + 1.4], [0.42, 0.42, 0.42]);
  }
}
