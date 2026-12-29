import { beam, DISC, HALF_DRUM, type Hole, ledge, reveal } from './front-shapes';
import { type Facade, spots, strip } from './panem-houses-classic';
import {
  BRONZE,
  CREAM,
  carcass,
  casement,
  down,
  eagle,
  entablature,
  frieze,
  GOLD,
  GRANITE,
  glazing,
  METAL,
  masonry,
  whiteRoses,
} from './panem-houses-parts';

/** Thin stone piers racing one another past the roof, the tallest in the middle. */
export const piers: Facade = (site, extent) => {
  const { kit, near, fine, wall, art } = site;
  const { w, h, depth } = extent;
  const bays = 5;
  const back = 0.36;
  const pitch = (w - 0.4) / bays;
  carcass(site, w, h, depth, back);
  const slots = spots(bays, pitch * bays).map((x) => ({ x, y: 0.5, w: pitch - 0.5, h: h - 1.15 }));
  masonry(site, w, h, fine ? slots : []);
  for (const slot of slots) {
    strip(site, slot, extent, fine ? -back : 0.03);
    if (fine) reveal(kit, slot, back, down(wall, 0.84), CREAM);
    if (near)
      kit.sheet('cutout', 0xffffff, [slot.x - 0.36, h - 0.6, 0.03], [0.72, 0, 0], [0, 0.4, 0], 0xffffff, art.sunburst);
  }
  for (let i = 0; i <= bays; i++) {
    const x = (i / bays - 0.5) * pitch * bays;
    const middling = 1 - Math.abs(i - bays / 2) / (bays / 2);
    const top = h + 0.5 + middling * 2.1;
    kit.relief('trim', CREAM, [x, 0, 0.13], [0.42, top - 0.5, 0.26]);
    if (!near) continue;
    kit.relief('trim', CREAM, [x, 0, 0.22], [0.24, top, 0.36]);
    kit.relief(METAL, GOLD, [x, top - 0.5, 0.13], [0.46, 0.07, 0.31]);
    kit.relief(METAL, GOLD, [x, top, 0.22], [0.28, 0.14, 0.4]);
    if (fine) kit.relief(METAL, GOLD, [x, 0.4, 0.41], [0.06, top - 1.4, 0.03]);
  }
  if (near) {
    ledge(kit, CREAM, [0, -0.05, 0], [w, 0.3, 0.46]);
    beam(kit, METAL, GOLD, [-w / 2, 0.08, w / 2, 0.13], 0, 0.48);
  }
};

/** A wall of black glass in a stone frame, with a net of gold hexagons over it. */
export const glassbox: Facade = (site, extent) => {
  const { kit, art, near, fine, wall, rng } = site;
  const { w, h, floors, depth } = extent;
  const back = 0.34;
  carcass(site, w, h, depth, back);
  const hole = { x: 0, y: 0.45, w: w - 1.3, h: h - 1.35 };
  masonry(site, w, h, fine ? [hole] : []);
  const z = fine ? -back : 0.03;
  const lights = 6;
  const each = hole.w / lights;
  const high = hole.h / floors;
  for (let i = 0; i < floors; i++) {
    for (let k = 0; k < lights; k++) {
      const x = hole.x + ((k + 0.5) / lights - 0.5) * hole.w;
      kit.pane(art.obsidian, x, hole.y + i * high, z, each, high * 0.3);
      const home = rng() < 0.45;
      if (home) glazing(site, { x, y: hole.y + (i + 0.3) * high, w: each, h: high * 0.7 }, z, [1, 3]);
      else kit.pane(art.sky[(i + k) % art.sky.length], x, hole.y + (i + 0.3) * high, z, each, high * 0.7, 0x8a94a4);
    }
    if (near)
      beam(
        kit,
        METAL,
        GOLD,
        [-hole.w / 2, hole.y + (i + 0.3) * high - 0.03, hole.w / 2, hole.y + (i + 0.3) * high + 0.03],
        z,
        0.08
      );
  }
  if (fine) reveal(kit, hole, back, down(wall, 0.84), CREAM);
  for (let k = near ? 0 : 1; k <= lights; k += near ? 1 : 2) {
    const x = (k / lights - 0.5) * hole.w;
    const proud = k % 3 === 0;
    kit.relief(
      METAL,
      proud ? GOLD : BRONZE,
      [x, hole.y, z + 0.1],
      [proud ? 0.1 : 0.05, hole.h, proud ? back + 0.26 : 0.2]
    );
  }
  if (!near) return;
  for (const [grow, out] of [
    [0.34, 0.1],
    [0.16, 0.2],
  ]) {
    for (const side of [-1, 1]) {
      const x = side * (hole.w / 2 + grow / 2);
      beam(kit, 'trim', CREAM, [x - grow / 2, hole.y - grow, x + grow / 2, hole.y + hole.h + grow], 0, out);
    }
    for (const y of [hole.y - grow, hole.y + hole.h])
      beam(kit, 'trim', CREAM, [-hole.w / 2, y, hole.w / 2, y + grow], 0, out);
  }
  if (fine) eagle(kit, [0, hole.y + hole.h - 0.2, 0.3], 1.1);
  frieze(site, 'laurels', [-w / 2 + 0.2, w / 2 - 0.2], [h - 0.45, 0.34, 0.02]);
  ledge(kit, CREAM, [0, h - 0.12, 0], [w + 0.06, 0.2, 0.36]);
};

/** Long windows between bands of coloured marble, and round balconies full of roses at one end. */
export const streamline: Facade = (site, extent) => {
  const { kit, art, near, fine, marble, rng } = site;
  const { w, h, storey, floors, depth } = extent;
  carcass(site, w, h, depth, 0.28);
  const side = rng() < 0.5 ? 1 : -1;
  const long = w * 0.56;
  const holes: Hole[] = Array.from({ length: floors }, (_, i) => ({
    x: side * (w / 2 - long / 2 - 0.3),
    y: i * storey + 0.72,
    w: long,
    h: storey - 1.4,
  }));
  masonry(site, w, h, fine ? holes : []);
  for (const [i, hole] of holes.entries()) {
    const lights = 3;
    for (let k = 0; k < lights; k++)
      glazing(
        site,
        { ...hole, x: hole.x + ((k + 0.5) / lights - 0.5) * hole.w, w: hole.w / lights },
        fine ? -0.28 : 0.03,
        [2, 3]
      );
    if (fine) reveal(kit, hole, 0.28, down(marble, 0.8), CREAM);
    if (!near) continue;
    for (const [from, to, colour, out] of [
      [i * storey + 0.2, i * storey + 0.6, marble, 0.05],
      [i * storey + 0.6, i * storey + 0.72, CREAM, 0.16],
      [(i + 1) * storey - 0.68, (i + 1) * storey - 0.54, CREAM, 0.34],
      [(i + 1) * storey - 0.54, (i + 1) * storey - 0.48, GOLD, 0.36],
    ] as const)
      beam(kit, colour === GOLD ? METAL : 'trim', colour, [-w / 2, from, w / 2, to], 0, out);
    const x = -side * (w / 2 - 1.15);
    const door = { x, y: i * storey + 0.12, w: 1, h: storey - 0.9 };
    kit.pane(art.lit[i % art.lit.length], x, door.y + 0.1, 0.07, door.w, door.h);
    kit.shape(HALF_DRUM, 'trim', CREAM, [x, i * storey, 0], [1.02, 0.2, 1.05]);
    kit.shape(DISC, 'trim', down(CREAM, 0.55), [x, i * storey, 0], [1.02, 1.05, 1], [Math.PI / 2, 0, 0]);
    kit.shape(DISC, 'trim', CREAM, [x, i * storey + 0.2, 0], [1.02, 1.05, 1], [-Math.PI / 2, 0, 0]);
    kit.shape(HALF_DRUM, 'trim', marble, [x, i * storey + 0.2, 0], [0.98, 0.42, 1.01]);
    for (const y of [0.62, 0.82, 1.02]) kit.shape(HALF_DRUM, METAL, GOLD, [x, i * storey + y, 0], [1, 0.05, 1.03]);
    if (fine) whiteRoses(site, [x, i * storey + 0.86, 0.7], [0.62, 0.16, 0.24], 9);
  }
  ledge(kit, CREAM, [0, h - 0.22, 0], [w + 0.06, 0.24, 0.4]);
};

/** Bare and very large: small deep windows, and two banners the height of the house. */
export const imperial: Facade = (site, extent) => {
  const { kit, art, near, fine } = site;
  const { w, h, storey, floors, depth } = extent;
  carcass(site, w, h, depth, 0.4);
  const holes: Hole[] = [];
  for (let i = 0; i < floors; i++)
    for (const x of [-w / 2 + 0.72, 0, w / 2 - 0.72])
      holes.push({ x, y: i * storey + 0.62, w: x ? 0.72 : 1.3, h: storey - 1.4 });
  masonry(site, w, h, fine ? holes : []);
  for (const hole of holes) {
    casement(site, hole, 0.4, hole.x ? 'none' : 'stepped');
    if (!near || hole.x) continue;
    kit.pane(art.obsidian, 0, hole.y - 0.62, 0.05, hole.w + 0.3, 0.44);
  }
  if (near)
    for (const side of [-1, 1]) {
      const x = side * (w / 4 + 0.13);
      const drop = h - 1.35;
      const wide = Math.min(1.25, w / 2 - 1.5);
      kit.relief('trim', GRANITE, [x, 0.3, 0.02], [wide + 0.36, drop + 0.2, 0.08]);
      kit.rod(METAL, GOLD, [x - wide * 0.6, h - 0.95, 0.42], [x + wide * 0.6, h - 0.95, 0.42], 0.05);
      for (const end of [-0.45, 0.45])
        kit.rod(METAL, GOLD, [x + end * wide, h - 0.95, 0], [x + end * wide, h - 0.95, 0.42], 0.03);
      kit.sheet(
        'cloth',
        0xffffff,
        [x - wide / 2, h - 0.97 - drop + 0.1, 0.42],
        [wide, 0, 0],
        [0, drop - 0.1, 0],
        0xffffff,
        art.banners[0]
      );
    }
  if (fine)
    for (let y = 0.1, i = 0; y < h - 1; y += 0.52, i++)
      for (const side of [-1, 1]) {
        const long = i % 2 ? 0.44 : 0.3;
        const x = side * (w / 2 - long / 2);
        beam(kit, 'trim', CREAM, [x - long / 2, y, x + long / 2, y + 0.47], 0, 0.07);
      }
  entablature(site, w, h - 0.96, 0.5);
};
