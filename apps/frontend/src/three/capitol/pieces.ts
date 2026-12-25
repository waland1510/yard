import type * as THREE from 'three';
import { CONE, DISC, DRUM, RING } from '../front-shapes';
import type { UvRect } from '../mesh-batch';
import type { Ctx, Painter, StreetAtlas } from '../street-atlas';
import { DOME, lit, type Point, type StreetKit, tinted } from '../street-kit';
import { bannerPicture, emblem, sealPicture } from './emblem';

export const CRIMSON = 0xa3231f;
export const GILT = 0xe7c15a;
export const MARBLE = 0xf1ede4;
export const STEEL = 0x8c9aa6;
export const SOOT = 0x1d1b1c;
export const PEACEKEEPER = 0xf4f5f6;

const AMBER = '#ffb84a';
const SIDEWAYS: Point = [Math.PI / 2, 0, 0];

export interface CapitolArt {
  banner: UvRect;
  seal: UvRect;
}

export const capitolArt = (atlas: StreetAtlas): CapitolArt => ({
  banner: atlas.cell('capitol-banner', 96, 208, bannerPicture()),
  seal: atlas.cell('capitol-seal', 128, 128, sealPicture),
});

/** Hangs down from the middle of its rod. */
export function banner(kit: StreetKit, cloth: UvRect, [x, y, z]: Point, [w, h]: readonly [number, number], yaw = 0) {
  kit.at(x, y, z, yaw, () => {
    kit.rod('solid', GILT, [-w / 2 - 0.12, 0, 0], [w / 2 + 0.12, 0, 0], 0.035);
    kit.sheet('cloth', 0xffffff, [-w / 2, -h, 0], [w, 0, 0], [0, h, 0], 0xffffff, cloth);
  });
}

/** A banner on a pole of its own. */
export function standard(kit: StreetKit, cloth: UvRect, [x, y, z]: Point, height = 6, yaw = 0) {
  kit.at(x, y, z, yaw, () => {
    kit.post('solid', MARBLE, [0, 0, 0], 0.2, 0.3);
    kit.post('solid', SOOT, [0, 0.3, 0], 0.055, height - 0.3);
    kit.ball('solid', GILT, [0, height + 0.1, 0], [0.13, 0.13, 0.13]);
    kit.rod('solid', SOOT, [0, height - 0.25, 0], [1.15, height - 0.25, 0], 0.03);
    banner(kit, cloth, [0.62, height - 0.25, 0], [0.9, 2.5]);
  });
}

/** Returns where its fire burns, for `flames`. */
export function brazier(kit: StreetKit, [x, y, z]: Point, size = 1): THREE.Vector3 {
  kit.box('solid', MARBLE, [x, y, z], [0.7 * size, 0.16 * size, 0.7 * size]);
  kit.post('solid', MARBLE, [x, y + 0.16 * size, z], 0.2 * size, 0.78 * size);
  kit.shape(DOME, 'solid', 0x7a5a2e, [x, y + 1.3 * size, z], [0.52 * size, 0.38 * size, 0.52 * size], [Math.PI, 0, 0]);
  kit.shape(RING, 'solid', GILT, [x, y + 1.3 * size, z], [0.52 * size, 0.52 * size, 0.52 * size], SIDEWAYS);
  kit.ball('glow', lit(0xff7a22, 1.8), [x, y + 1.27 * size, z], [0.42 * size, 0.1 * size, 0.42 * size]);
  return kit.world(x, y + 1.3 * size, z);
}

/** Returns where its fire burns, for `flames`. */
export function torch(kit: StreetKit, [x, y, z]: Point, height = 3.2): THREE.Vector3 {
  kit.post('solid', SOOT, [x, y, z], 0.14, 0.22);
  kit.post('solid', GILT, [x, y + 0.22, z], 0.045, height - 0.5);
  kit.shape(CONE, 'solid', GILT, [x, y + height, z], [0.2, 0.34, 0.2], [Math.PI, 0, 0]);
  return kit.world(x, y + height, z);
}

export function roseUrn(kit: StreetKit, [x, y, z]: Point, size = 1) {
  kit.post('solid', MARBLE, [x, y, z], 0.34 * size, 0.16 * size);
  kit.post('solid', MARBLE, [x, y + 0.16 * size, z], 0.16 * size, 0.42 * size);
  kit.post('solid', MARBLE, [x, y + 0.58 * size, z], 0.4 * size, 0.26 * size);
  kit.clump('solid', 0x3f6b3a, [x, y + 0.98 * size, z], [0.46 * size, 0.34 * size, 0.46 * size]);
  for (let i = 0; i < 7; i++) {
    const turn = i * 2.4;
    const reach = (0.14 + (i % 3) * 0.09) * size;
    kit.bud(
      'solid',
      0xfbfaf6,
      [x + Math.cos(turn) * reach, y + (1.2 + (i % 3) * 0.06) * size, z + Math.sin(turn) * reach],
      0.09 * size,
      turn
    );
  }
}

/** White roses in a marble kerb, as the president grows them. */
export function roseBed(kit: StreetKit, [x, y, z]: Point, [w, d]: readonly [number, number]) {
  kit.box('solid', MARBLE, [x, y, z], [w, 0.26, d], 0x3a2f28);
  const [across, deep] = [Math.max(1, Math.round(w / 0.55)), Math.max(1, Math.round(d / 0.55))];
  for (let i = 0; i < across; i++) {
    for (let j = 0; j < deep; j++) {
      const [bx, bz] = [x - w / 2 + ((i + 0.5) / across) * w, z - d / 2 + ((j + 0.5) / deep) * d];
      const tall = 0.42 + ((i * 3 + j * 5) % 4) * 0.07;
      kit.clump('solid', 0x35603a, [bx, y + tall, bz], [0.24, 0.22, 0.24], i + j);
      kit.bud('solid', (i + j) % 5 === 4 ? 0xf3e2e2 : 0xfbfaf6, [bx, y + tall + 0.2, bz], 0.1, i * 1.7 + j);
    }
  }
}

/** The golden horn, lying with its mouth towards +z. `size` 1 stands three metres tall at the mouth. */
export function cornucopia(kit: StreetKit, [x, y, z]: Point, size = 1, yaw = 0) {
  const rings = 9;
  const girth = (t: number) => size * (1.5 * (1 - t) ** 1.4 + 0.1);
  kit.at(x, y, z, yaw, () => {
    for (let i = 0; i < rings; i++) {
      const [t, next] = [i / rings, (i + 1) / rings];
      const r = girth(t);
      const tone = tinted(GILT, 1.05 - (i % 2) * 0.16);
      kit.shape(
        DRUM,
        'solid',
        tone,
        [t * t * 1.4 * size, r + t * t * 1.8 * size, -next * 4.4 * size],
        [r, (4.4 * size) / rings + 0.04, r],
        SIDEWAYS
      );
    }
    const mouth = girth(0);
    kit.shape(RING, 'solid', tinted(GILT, 1.15), [0, mouth, 0], [mouth, mouth, mouth]);
    kit.shape(DISC, 'solid', 0x2a1f10, [0, mouth, -0.5 * size], [mouth * 0.96, mouth * 0.96, 1]);
    kit.ball('solid', GILT, [1.4 * size, girth(1) + 1.8 * size, -4.4 * size], [0.14 * size, 0.14 * size, 0.2 * size]);
  });
}

const PACKS = [0xe2553a, 0x4d6a3a, 0x2d2f36, 0xd9a521];

/** What the tributes run for: crates, packs and a few spears. */
export function supplies(kit: StreetKit, [x, y, z]: Point, spread = 1.6, yaw = 0) {
  kit.at(x, y, z, yaw, () => {
    kit.box('solid', 0x5a6247, [-0.5 * spread, 0, 0], [0.8, 0.5, 0.6], 0x69724f);
    kit.box('solid', STEEL, [0.35 * spread, 0, -0.2 * spread], [0.62, 0.62, 0.62], 0xa9b6c0);
    kit.box('solid', 0x5a6247, [0.3 * spread, 0.62, -0.2 * spread], [0.5, 0.34, 0.5], 0x69724f);
    PACKS.forEach((pack, i) => {
      const turn = 0.6 + i * 1.5;
      const [px, pz] = [Math.cos(turn) * spread * 0.75, Math.sin(turn) * spread * 0.45 + 0.5];
      kit.ball('solid', pack, [px, 0.22, pz], [0.24, 0.22, 0.17]);
      kit.ball('solid', tinted(pack, 0.7), [px, 0.34, pz + 0.12], [0.14, 0.1, 0.06]);
    });
    for (const lean of [-0.22, 0, 0.2]) {
      kit.rod('solid', 0x6b4a2c, [-0.5 * spread + lean, 0.5, -0.1], [-0.5 * spread + lean * 2.4, 2.15, -0.42], 0.022);
      kit.shape(CONE, 'solid', STEEL, [-0.5 * spread + lean * 2.4, 2.15, -0.42], [0.05, 0.26, 0.05], [-0.18, 0, -lean]);
    }
  });
}

/** The plate a tribute waits on. Lower than a kerb, so it may lie anywhere. */
export function tributePlate(kit: StreetKit, [x, y, z]: Point) {
  kit.post('solid', STEEL, [x, y, z], 0.55, 0.09);
  kit.post('glow', lit(0x9fd8ff, 1.4), [x, y + 0.09, z], 0.2, 0.012);
}

/** A screen, standing on the middle of its lower edge. */
export function screen(kit: StreetKit, picture: UvRect, [x, y, z]: Point, [w, h]: readonly [number, number], yaw = 0) {
  kit.at(x, y, z, yaw, () => {
    kit.slab('solid', SOOT, [0, h / 2, -0.1], [w + 0.3, h + 0.3, 0.18]);
    kit.pane(picture, 0, 0, 0, w, h);
  });
}

/** A screen lifted on two masts, with room to walk under it when `lift` is above head height. */
export function mastScreen(
  kit: StreetKit,
  picture: UvRect,
  [x, y, z]: Point,
  [w, h]: readonly [number, number],
  lift: number,
  yaw = 0
) {
  kit.at(x, y, z, yaw, () => {
    for (const side of [-1, 1]) {
      kit.post('solid', SOOT, [side * (w / 2 - 0.2), 0, -0.1], 0.09, lift);
      kit.post('solid', MARBLE, [side * (w / 2 - 0.2), 0, -0.1], 0.2, 0.3);
    }
    screen(kit, picture, [0, lift, 0], [w, h]);
  });
}

/** A carpeted stage with steps down its front, which faces +z. */
export function stage(kit: StreetKit, [x, y, z]: Point, [w, d]: readonly [number, number], height = 0.9, yaw = 0) {
  kit.at(x, y, z, yaw, () => {
    kit.box('solid', 0x2a2426, [0, 0, 0], [w, height, d], CRIMSON);
    kit.box('solid', GILT, [0, height - 0.07, d / 2 + 0.01], [w, 0.07, 0.03]);
    const steps = Math.max(1, Math.round(height / 0.22));
    for (let i = 0; i < steps; i++) {
      const tall = height * (1 - (i + 1) / (steps + 1));
      kit.box('solid', MARBLE, [0, 0, d / 2 + 0.15 + i * 0.3], [Math.min(w, 2.4), tall, 0.3]);
    }
  });
}

/** The glass bowl the names are drawn from. */
export function reapingBowl(kit: StreetKit, [x, y, z]: Point) {
  kit.post('solid', MARBLE, [x, y, z], 0.26, 0.1);
  kit.post('solid', MARBLE, [x, y + 0.1, z], 0.09, 0.95);
  kit.shape(DOME, 'solid', 0xd4e8ee, [x, y + 1.45, z], [0.42, 0.4, 0.42], [Math.PI, 0, 0]);
  kit.shape(RING, 'solid', 0xeef6f8, [x, y + 1.45, z], [0.42, 0.42, 0.42], SIDEWAYS);
  for (let i = 0; i < 9; i++) {
    const turn = i * 2.4;
    kit.slab(
      'solid',
      0xfbf8ee,
      [x + Math.cos(turn) * 0.2, y + 1.4 + (i % 3) * 0.035, z + Math.sin(turn) * 0.2],
      [0.16, 0.012, 0.07],
      [0.3, turn, 0.2]
    );
  }
}

/** A straw butt on a stand. Its face looks towards +z. */
export function target(kit: StreetKit, [x, y, z]: Point, yaw = 0) {
  kit.at(x, y, z, yaw, () => {
    for (const [fx, fz] of [
      [-0.5, 0.25],
      [0.5, 0.25],
      [0, -0.6],
    ])
      kit.rod('solid', 0x6b4a2c, [fx, 0, fz], [fx * 0.2, 1.5, fz * 0.1 - 0.12], 0.03);
    kit.slab('solid', 0xcaa45a, [0, 1.3, 0], [1.2, 1.2, 0.2]);
    [0xfbfaf6, SOOT, CRIMSON, GILT].forEach((ring, i) => {
      const r = 0.54 - i * 0.14;
      kit.shape(DISC, 'solid', ring, [0, 1.3, 0.105 + i * 0.004], [r, r, 1]);
    });
    kit.rod('solid', 0x3a3a3f, [0.06, 1.34, 0.11], [0.12, 1.4, 0.75], 0.012);
  });
}

/** Spears, a bow and blades on a stand, facing +z. */
export function weaponRack(kit: StreetKit, [x, y, z]: Point, yaw = 0) {
  kit.at(x, y, z, yaw, () => {
    for (const side of [-0.9, 0.9]) kit.box('solid', SOOT, [side, 0, 0], [0.1, 1.5, 0.4]);
    for (const rail of [0.45, 1.4]) kit.box('solid', SOOT, [0, rail, 0], [1.9, 0.07, 0.12]);
    for (let i = 0; i < 4; i++) {
      const sx = -0.66 + i * 0.3;
      kit.rod('solid', 0x8a8f96, [sx, 0.06, 0.08], [sx, 2.1, 0.02], 0.018);
      kit.shape(CONE, 'solid', 0xc9d2da, [sx, 2.1, 0.02], [0.045, 0.3, 0.045]);
    }
    kit.shape(RING, 'solid', 0x6b4a2c, [0.62, 0.98, 0.1], [0.16, 0.56, 0.16]);
    kit.rod('solid', 0xe8e2d2, [0.62, 0.43, 0.1], [0.62, 1.53, 0.1], 0.006);
  });
}

/** A Peacekeeper's post, open towards +z. */
export function sentryBox(kit: StreetKit, [x, y, z]: Point, yaw = 0) {
  kit.at(x, y, z, yaw, () => {
    kit.box('solid', PEACEKEEPER, [0, 0, 0], [1.15, 2.45, 1.15]);
    kit.box('solid', 0x18191d, [0, 0.05, 0.56], [0.72, 2, 0.04]);
    kit.box('solid', CRIMSON, [0, 2.12, 0], [1.19, 0.14, 1.19]);
    kit.box('solid', 0x2a2c33, [0, 0, 0], [1.21, 0.16, 1.21]);
    kit.box('solid', 0x18191d, [0, 1.3, -0.56], [0.34, 0.3, 0.04]);
    kit.shape(CONE, 'solid', PEACEKEEPER, [0, 2.45, 0], [0.9, 0.55, 0.9]);
    kit.ball('glow', lit(0xff4a3a, 1.6), [0, 3.06, 0], [0.07, 0.07, 0.07]);
  });
}

/** A crowd barrier running along x from its middle. */
export function barrier(kit: StreetKit, [x, y, z]: Point, length: number, yaw = 0) {
  kit.at(x, y, z, yaw, () => {
    const posts = Math.max(2, Math.round(length / 1.3) + 1);
    for (let i = 0; i < posts; i++) {
      const px = -length / 2 + (i / (posts - 1)) * length;
      kit.post('solid', PEACEKEEPER, [px, 0, 0], 0.035, 1.02);
    }
    for (const rail of [0.42, 1]) kit.rod('solid', PEACEKEEPER, [-length / 2, rail, 0], [length / 2, rail, 0], 0.028);
    kit.slab('solid', CRIMSON, [0, 0.72, 0], [length * 0.6, 0.16, 0.02]);
  });
}

/** A dress form in a gown that burns at the hem. */
export function gown(kit: StreetKit, [x, y, z]: Point, cloth: number, yaw = 0) {
  kit.at(x, y, z, yaw, () => {
    kit.post('solid', SOOT, [0, 0, 0], 0.2, 0.05);
    kit.post('solid', SOOT, [0, 0.05, 0], 0.025, 0.6);
    kit.shape(CONE, 'solid', cloth, [0, 0.12, 0], [0.62, 1.05, 0.62]);
    kit.ball('solid', cloth, [0, 1.25, 0], [0.19, 0.3, 0.14]);
    kit.ball('solid', GILT, [0, 1.56, 0], [0.06, 0.05, 0.06]);
    for (let i = 0; i < 10; i++) {
      const turn = (i / 10) * Math.PI * 2;
      const hot = i % 2 ? 0xff8a2a : 0xffc24a;
      kit.shape(
        CONE,
        'glow',
        lit(hot, 1.5),
        [Math.cos(turn) * 0.52, 0.12, Math.sin(turn) * 0.52],
        [0.1, 0.3 + (i % 3) * 0.1, 0.1]
      );
    }
  });
}

/** A sponsor's gift that has already come down. */
export function landedGift(kit: StreetKit, [x, y, z]: Point, turn = 0) {
  kit.post('solid', 0xc9d2da, [x, y, z], 0.15, 0.3);
  kit.ball('solid', 0xdfe6ea, [x, y + 0.3, z], [0.15, 0.08, 0.15]);
  kit.shape(
    DOME,
    'solid',
    0xe6eaee,
    [x + Math.cos(turn) * 0.55, y + 0.02, z + Math.sin(turn) * 0.55],
    [0.62, 0.16, 0.5],
    [0, turn, 0]
  );
  for (const side of [-0.2, 0.2])
    kit.rod(
      'solid',
      0xbfc6cc,
      [x, y + 0.32, z],
      [x + Math.cos(turn + side) * 0.5, y + 0.12, z + Math.sin(turn + side) * 0.5],
      0.006
    );
}

/** A gilded victor on a plinth, one arm raised with a laurel crown. Faces +z. */
export function victorStatue(kit: StreetKit, [x, y, z]: Point, size = 1, yaw = 0) {
  kit.at(x, y, z, yaw, () => {
    kit.box('solid', MARBLE, [0, 0, 0], [1.1 * size, 1.3 * size, 1.1 * size]);
    kit.box('solid', GILT, [0, 1.3 * size, 0], [1.2 * size, 0.07 * size, 1.2 * size]);
    const foot = 1.37 * size;
    for (const side of [-0.13, 0.13])
      kit.rod('solid', GILT, [side * size, foot, 0], [side * 0.8 * size, foot + 0.95 * size, 0], 0.085 * size);
    kit.shape(CONE, 'solid', GILT, [0, foot + 0.85 * size, 0], [0.3 * size, 0.85 * size, 0.2 * size], [Math.PI, 0, 0]);
    kit.ball('solid', GILT, [0, foot + 1.92 * size, 0], [0.15 * size, 0.18 * size, 0.16 * size]);
    kit.rod(
      'solid',
      GILT,
      [0.24 * size, foot + 1.6 * size, 0],
      [0.52 * size, foot + 2.3 * size, 0.08 * size],
      0.06 * size
    );
    kit.rod(
      'solid',
      GILT,
      [-0.24 * size, foot + 1.6 * size, 0],
      [-0.36 * size, foot + 0.98 * size, 0.1 * size],
      0.06 * size
    );
    kit.shape(
      RING,
      'solid',
      tinted(GILT, 1.15),
      [0.56 * size, foot + 2.42 * size, 0.08 * size],
      [0.2 * size, 0.2 * size, 0.2 * size],
      SIDEWAYS
    );
  });
}

/** A searchlight on its carriage. Give the same spot to `searchlights` for its beam. */
export function lampCarriage(kit: StreetKit, [x, y, z]: Point) {
  kit.box('solid', SOOT, [x, y, z], [0.8, 0.3, 0.8]);
  for (const side of [-0.32, 0.32]) kit.box('solid', 0x3a3d44, [x + side, y + 0.3, z], [0.07, 0.6, 0.2]);
  kit.post('solid', 0x4a4e57, [x, y + 0.5, z], 0.3, 0.42);
  kit.post('glow', lit(0xfff2d0, 1.8), [x, y + 0.92, z], 0.26, 0.02);
}

function field(ctx: Ctx, glow: Ctx, w: number, h: number, fill: string) {
  ctx.fillStyle = fill;
  ctx.fillRect(0, 0, w, h);
  glow.fillStyle = fill;
  glow.globalAlpha = 0.5;
  glow.fillRect(0, 0, w, h);
  glow.globalAlpha = 1;
}

function lettered(
  layers: readonly Ctx[],
  text: string,
  [x, y]: readonly [number, number],
  size: number,
  ink: string,
  width: number,
  face = '700 {} "Helvetica Neue", Arial, sans-serif'
) {
  for (const layer of layers) {
    layer.fillStyle = ink;
    layer.font = face.replace('{}', `${size}px`);
    layer.textAlign = 'center';
    layer.textBaseline = 'middle';
    layer.fillText(text, x, y, width);
  }
}

/** The clock every screen in the Capitol counts down on. */
export const countdownPicture =
  (seconds: string, caption = 'UNTIL THE GAMES BEGIN'): Painter =>
  (ctx, glow, w, h) => {
    field(ctx, glow, w, h, '#0c0e13');
    lettered([ctx, glow], seconds, [w / 2, h * 0.44], h * 0.62, AMBER, w * 0.9);
    lettered([ctx, glow], caption, [w / 2, h * 0.86], h * 0.11, '#e9edf2', w * 0.9);
  };

/** Training scores, one row a tribute. */
export const scoresPicture =
  (rows: readonly (readonly [who: string, score: number])[], title = 'TRAINING SCORES'): Painter =>
  (ctx, glow, w, h) => {
    field(ctx, glow, w, h, '#101a2c');
    lettered([ctx, glow], title, [w / 2, h * 0.12], h * 0.13, AMBER, w * 0.9);
    const line = (h * 0.76) / rows.length;
    rows.forEach(([who, score], i) => {
      const y = h * 0.26 + line * (i + 0.5);
      lettered([ctx, glow], who, [w * 0.36, y], line * 0.6, '#e9edf2', w * 0.56);
      lettered([ctx, glow], String(score), [w * 0.82, y], line * 0.74, score > 9 ? AMBER : '#e9edf2', w * 0.2);
    });
  };

/** The seal over a line of words: what the Capitol shows when it wants the streets watching. */
export const broadcastPicture =
  (line: string, sub = 'MANDATORY VIEWING'): Painter =>
  (ctx, glow, w, h) => {
    field(ctx, glow, w, h, '#2a0d10');
    for (const layer of [ctx, glow]) emblem(layer, w / 2, h * 0.36, h * 0.27);
    lettered([ctx, glow], line, [w / 2, h * 0.74], h * 0.13, '#f6efe0', w * 0.92);
    lettered([ctx, glow], sub, [w / 2, h * 0.9], h * 0.08, AMBER, w * 0.9);
  };

/** A plain board of the Capitol's: gold capitals on crimson, or whatever colours are asked for. */
export const noticePicture =
  (text: string, { field: fill = '#7d1a1a', ink = '#f4dc9a', size = 0.5 } = {}): Painter =>
  (ctx, glow, w, h) => {
    ctx.fillStyle = fill;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = ink;
    ctx.lineWidth = h * 0.05;
    ctx.strokeRect(h * 0.08, h * 0.08, w - h * 0.16, h * 0.84);
    lettered([ctx], text, [w / 2, h * 0.53], h * size, ink, w * 0.88, '700 {} Georgia, serif');
    glow.globalAlpha = 0.45;
    lettered([glow], text, [w / 2, h * 0.53], h * size, ink, w * 0.88, '700 {} Georgia, serif');
    glow.globalAlpha = 1;
  };

/** A songbird stencilled on a wall by somebody who did not stay to sign it. */
export const stencilPicture: Painter = (ctx, glow, w, h) => {
  glow.fillStyle = '#000';
  glow.fillRect(0, 0, w, h);
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = '#16130f';
  const [cx, cy, s] = [w / 2, h / 2, Math.min(w, h) / 2];
  ctx.beginPath();
  ctx.ellipse(cx, cy + s * 0.05, s * 0.3, s * 0.17, -0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(cx + s * 0.3, cy - s * 0.14, s * 0.11, 0, Math.PI * 2);
  ctx.fill();
  for (const [dx, dy, tipX, tipY] of [
    [-0.02, -0.02, -0.5, -0.78],
    [0.05, 0.02, 0.28, -0.82],
  ]) {
    ctx.beginPath();
    ctx.moveTo(cx + s * (dx - 0.18), cy + s * dy);
    ctx.quadraticCurveTo(cx + s * (tipX - 0.2), cy + s * tipY * 0.6, cx + s * tipX, cy + s * tipY);
    ctx.quadraticCurveTo(cx + s * (tipX + 0.25), cy + s * tipY * 0.4, cx + s * (dx + 0.2), cy + s * dy);
    ctx.fill();
  }
  ctx.beginPath();
  ctx.moveTo(cx - s * 0.24, cy + s * 0.08);
  ctx.lineTo(cx - s * 0.74, cy + s * 0.2);
  ctx.lineTo(cx - s * 0.66, cy + s * 0.36);
  ctx.lineTo(cx - s * 0.16, cy + s * 0.2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(cx + s * 0.39, cy - s * 0.17);
  ctx.lineTo(cx + s * 0.56, cy - s * 0.12);
  ctx.lineTo(cx + s * 0.39, cy - s * 0.08);
  ctx.fill();
};
