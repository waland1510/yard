import { ARCHIVOLT, BENT_PANE, beam, DISC, DRUM, HALF_DRUM, type Hole, ledge, reveal } from './front-shapes';
import {
  BRONZE,
  balcony,
  CREAM,
  carcass,
  casement,
  down,
  entablature,
  frieze,
  GOLD,
  glazing,
  METAL,
  masonry,
  pilaster,
  pillar,
  type Site,
} from './panem-houses-parts';
import { wallUv } from './street-kit';

export interface Extent {
  w: number;
  h: number;
  storey: number;
  floors: number;
  depth: number;
}

export type Facade = (site: Site, extent: Extent) => void;

export const spots = (count: number, w: number) =>
  Array.from({ length: count }, (_, i) => ((i + 0.5) / count - 0.5) * w);

/** Windows one above another in a tall slot, with black glass between them. */
export function strip(site: Site, slot: Hole, { floors, storey }: Extent, z: number) {
  const { kit, art, near } = site;
  for (let i = 0; i < floors; i++) {
    const from = slot.y + (i * slot.h) / floors;
    const panel = i ? Math.min(0.85, storey * 0.27) : 0;
    const window = { x: slot.x, y: from + panel, w: slot.w, h: slot.h / floors - panel };
    glazing(site, window, z, [slot.w > 1.3 ? 4 : 2, 5]);
    if (!panel) continue;
    kit.pane(art.obsidian, slot.x, from, z + 0.05, slot.w, panel);
    if (!near) continue;
    for (const y of [from - 0.03, from + panel - 0.03])
      beam(kit, METAL, GOLD, [slot.x - slot.w / 2, y, slot.x + slot.w / 2, y + 0.06], z, 0.12);
  }
}

/** Fluted pilasters as tall as the house, and between them glass from floor to floor. */
export const colossus: Facade = (site, extent) => {
  const { kit, near, fine, wall } = site;
  const { w, h, depth } = extent;
  const bays = 3;
  const wide = 0.52;
  const pitch = (w - wide - 0.16) / bays;
  const tall = h - 0.98;
  const back = 0.42;
  carcass(site, w, h, depth, back);
  const slots = spots(bays, pitch * bays).map((x) => ({ x, y: 0.42, w: pitch - wide - 0.2, h: tall - 0.72 }));
  masonry(site, w, h, fine ? slots : []);
  for (const slot of slots) {
    strip(site, slot, extent, fine ? -back : 0.03);
    if (!fine) continue;
    reveal(kit, slot, back, down(wall, 0.86), CREAM);
    ledge(kit, CREAM, [slot.x, slot.y - 0.14, 0], [slot.w + 0.16, 0.14, 0.14]);
  }
  for (let i = 0; i <= bays; i++) pilaster(site, (i / bays - 0.5) * pitch * bays, 0.01, wide, tall - 0.01, 0.32);
  if (near) beam(kit, 'trim', CREAM, [-w / 2, 0, w / 2, 0.2], 0, 0.36);
  entablature(site, w, tall, 0.4);
};

/** Arches on the main floor behind a long balcony, square windows above. */
export const loggia: Facade = (site, extent) => {
  const { kit, near, fine, wall } = site;
  const { w, h, storey, floors, depth } = extent;
  const back = 0.55;
  carcass(site, w, h, depth, back);
  const arches: Hole[] = spots(3, w - 0.5).map((x) => ({
    x,
    y: 0.14,
    w: Math.min(1.5, w / 3 - 0.62),
    h: 2.45,
    arched: true,
  }));
  const upper: Hole[] = [];
  for (let i = 1; i < floors; i++)
    for (const { x, w: wide } of arches) upper.push({ x, y: i * storey + 0.5, w: wide, h: storey - 1.45 });
  masonry(site, w, h, fine ? [...arches, ...upper] : []);
  for (const hole of arches) {
    glazing(site, hole, fine ? -back : 0.03, [2, 5]);
    if (fine) {
      reveal(kit, hole, back, down(wall, 0.84), CREAM);
      kit.shape(ARCHIVOLT, 'trim', CREAM, [hole.x, hole.y + hole.h - hole.w / 2, 0], [hole.w, hole.w, 0.12]);
      kit.box(METAL, GOLD, [hole.x, hole.y + hole.h - 0.05, 0.09], [0.22, 0.4, 0.18]);
    }
  }
  for (let i = 0; i <= 3; i++) pillar(site, [(i / 3 - 0.5) * (w - 0.5), 0, 0.12], 0.16, 1.98);
  for (const hole of upper) casement(site, hole, 0.3, 'stepped');
  balcony(site, 0, 0, w - 0.3, 1);
  if (near) {
    ledge(kit, CREAM, [0, storey - 0.12, 0], [w, 0.2, 0.24]);
    beam(kit, METAL, GOLD, [-w / 2, storey + 0.08, w / 2, storey + 0.13], 0, 0.2);
  }
  if (fine)
    for (const [i, { x, y, w: wide }] of upper.entries()) {
      if (i % 3 !== 1) continue;
      balcony(site, x, y, wide + 0.7, 0.62);
    }
  if (near) frieze(site, 'meander', [-w / 2 + 0.05, w / 2 - 0.05], [h - 0.6, 0.36, 0.03]);
  ledge(kit, CREAM, [0, h - 0.18, 0], [w + 0.08, 0.2, 0.42]);
};

export const BOW = { half: 1.95, out: 1.25 };

/** A round bay with half columns, under a gilded half dome of its own. */
export const bow: Facade = (site, extent) => {
  const { kit, art, rng, near, fine, wall, marble } = site;
  const { w, h, storey, floors, depth } = extent;
  carcass(site, w, h, depth, 0.24);
  const { half, out } = BOW;
  const slim = Math.min(0.78, (w / 2 - half) * 0.62);
  const flanks: Hole[] = [-1, 1].flatMap((side) =>
    Array.from({ length: floors }, (_, i) => ({
      x: side * (w / 2 + half) * 0.5,
      y: i * storey + 0.6,
      w: slim,
      h: storey - 1.2,
      arched: true,
    }))
  );
  masonry(site, w, h, fine ? flanks : []);
  for (const hole of flanks) casement(site, hole, 0.24, 'arch', [2, 4]);
  kit.shape(HALF_DRUM, 'wall', wall, [0, 0, 0], [half, h, out], [0, 0, 0], wallUv(0, 0, 5, h));
  for (let i = 0; i < floors; i++) {
    const foot = i * storey + 0.62;
    const tall = storey - 1.05;
    for (const turn of [-0.98, 0, 0.98]) {
      const cells = rng() < 0.5 ? art.lit : art.sky;
      const cell = cells[Math.floor(rng() * cells.length)];
      const [sx, cx] = [Math.sin(turn), Math.cos(turn)];
      if (!turn && fine)
        kit.shape(BENT_PANE, 'pane', 0xffffff, [0, foot, 0], [half * 1.2, tall, out * 1.02], [0, 0, 0], cell);
      else
        kit.at(sx * half, foot, cx * out, Math.atan2(sx / half, cx / out), () => kit.pane(cell, 0, 0, 0.02, 1, tall));
    }
    if (!near) continue;
    for (const [y, grow, high, colour] of [
      [i * storey - 0.02, 0.14, 0.18, CREAM],
      [i * storey + 0.16, 0.08, 0.05, GOLD],
      [i * storey + 0.32, 0.05, 0.2, marble],
      [(i + 1) * storey - 0.4, 0.07, 0.12, CREAM],
    ]) {
      const layer = colour === GOLD ? METAL : 'trim';
      kit.shape(HALF_DRUM, layer, colour, [0, y, 0], [half + grow, high, out + grow]);
      if (!fine) continue;
      kit.shape(DISC, layer, colour, [0, y + high, 0], [half + grow, out + grow, 1], [-Math.PI / 2, 0, 0]);
      kit.shape(DISC, layer, down(colour, 0.55), [0, y, 0], [half + grow, out + grow, 1], [Math.PI / 2, 0, 0]);
    }
  }
  if (near)
    for (const turn of [-1.42, -0.5, 0.5, 1.42]) {
      const [x, z] = [Math.sin(turn) * half, Math.cos(turn) * out];
      if (fine) pillar(site, [x, 0.5, z], 0.13, h - 0.9);
      else kit.rod('trim', CREAM, [x, 0, z], [x, h, z], 0.13);
    }
  ledge(kit, CREAM, [0, h - 0.2, 0], [w + 0.06, 0.22, 0.34]);
  kit.shape(HALF_DRUM, 'trim', CREAM, [0, h - 0.24, 0], [half + 0.24, 0.28, out + 0.24]);
  kit.shape(DISC, 'trim', down(CREAM, 0.55), [0, h - 0.24, 0], [half + 0.24, out + 0.24, 1], [Math.PI / 2, 0, 0]);
  kit.shape(DISC, 'trim', CREAM, [0, h + 0.04, 0], [half + 0.24, out + 0.24, 1], [-Math.PI / 2, 0, 0]);
};

/** Four columns and a pediment, as if every address in the street were a temple. */
export const temple: Facade = (site, extent) => {
  const { kit, near, fine } = site;
  const { w, h, storey, floors, depth } = extent;
  carcass(site, w, h, depth, 0.3);
  const holes: Hole[] = [];
  const span = w - 0.8;
  for (let i = 0; i < floors; i++)
    for (const x of spots(3, span)) holes.push({ x, y: i * storey + 0.55, w: 1.02, h: storey - 1.35, arched: i === 0 });
  const tall = h - 0.96;
  const open = holes.filter(({ y, h: high }) => y + high < tall);
  masonry(site, w, h, fine ? open : []);
  for (const hole of open) {
    casement(site, hole, 0.3, hole.arched ? 'arch' : 'stepped');
    if (near && !hole.arched) kit.box('trim', site.marble, [hole.x, hole.y - 0.62, 0.03], [hole.w, 0.42, 0.06]);
  }
  if (near) {
    ledge(kit, CREAM, [0, -0.02, 0], [w, 0.24, 0.8]);
    beam(kit, METAL, GOLD, [-w / 2, 0.07, w / 2, 0.12], 0, 0.82);
  }
  for (let i = 0; i <= 3; i++) pillar(site, [(i / 3 - 0.5) * span, 0.2, 0.42], 0.27, tall - 0.2);
  entablature(site, w, tall, 0.74, 'meander');
};

export function drumRing(site: Site, y: number, r: number, high: number, colour: number, z = 0) {
  const layer = colour === GOLD || colour === BRONZE ? METAL : 'trim';
  const { kit, fine } = site;
  kit.shape(DRUM, layer, colour, [0, y, z], [r, high, r]);
  kit.shape(DISC, layer, colour, [0, y + high, z], [r, r, 1], [-Math.PI / 2, 0, 0]);
  if (fine) kit.shape(DISC, layer, down(colour, 0.55), [0, y, z], [r, r, 1], [Math.PI / 2, 0, 0]);
}
