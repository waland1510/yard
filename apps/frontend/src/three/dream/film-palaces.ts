import type { Point, Toybox } from './film-toybox';

const [BLUSH, CREAM, ROSE, LILAC, GOLD, PEARL] = [0xffd9e2, 0xfff0dc, 0xe0619c, 0x8f7fd6, 0xf6c45c, 0xfff8f0];
const [CANDLE, NIGHTLIGHT, LAGOON] = [0xffc272, 0xffe2a6, 0x3fe0d8];

function turret(box: Toybox, [x, y, z]: Point, radius: number, tall: number, roof: number) {
  box.drum(BLUSH, [x, y, z], radius, tall);
  box.drum(PEARL, [x, y + tall - 0.06, z], radius * 1.16, 0.09);
  box.cone(roof, [x, y + tall + 0.02, z], radius * 1.3, radius * 3.6);
  box.bead(GOLD, [x, y + tall + radius * 3.65, z], radius * 0.2);
  if (!box.fine) return;
  box.around(5, (u, v) => {
    box.box(CANDLE, [x + u * radius, y + tall * 0.62, z + v * radius], [0.05, 0.13, 0.05], 1.5);
  });
}

export function dreamCastle(box: Toybox) {
  box.on('castle', 0.7, 1.1, () => {
    box.drum(CREAM, [0, 0, 0], 2.3, 0.14);
    box.drum(0x5fae93, [0, 0.14, 0], 2.1, 0.06);
    for (let i = 0; i < 8; i++) {
      const [a, b] = [i, i + 1].map((k) => ((k + 0.5) / 8) * Math.PI * 2);
      const [ax, az, bx, bz] = [Math.cos(a) * 1.8, Math.sin(a) * 1.8, Math.cos(b) * 1.8, Math.sin(b) * 1.8];
      turret(box, [ax, 0.14, az], 0.2, i % 2 ? 0.95 : 1.15, i % 2 ? ROSE : LILAC);
      const length = Math.hypot(bx - ax, bz - az);
      const turn = -Math.atan2(bz - az, bx - ax);
      box.put('box', BLUSH, [(ax + bx) / 2, 0.14, (az + bz) / 2], [length, 0.6, 0.13], [0, turn, 0]);
      box.put('box', PEARL, [(ax + bx) / 2, 0.74, (az + bz) / 2], [length, 0.06, 0.2], [0, turn, 0]);
    }
    box.box(BLUSH, [0, 0.14, 0], [1.7, 1.25, 1.35]);
    box.box(PEARL, [0, 1.36, 0], [1.82, 0.09, 1.47]);
    box.box(BLUSH, [0, 1.4, 0], [1.1, 0.95, 0.95]);
    box.box(PEARL, [0, 2.32, 0], [1.2, 0.08, 1.05]);
    for (const x of [-0.85, 0.85])
      for (const z of [-0.68, 0.68]) turret(box, [x, 0.14, z], 0.27, z > 0 ? 1.95 : 2.35, z > 0 ? ROSE : LILAC);
    for (const [x, z, tall] of [
      [-0.45, 0.36, 1.45],
      [0.5, 0.3, 1.1],
      [0.42, -0.4, 1.8],
    ])
      turret(box, [x, 1.4, z], 0.2, tall, LILAC);
    turret(box, [0, 2.3, -0.05], 0.36, 1.25, ROSE);
    box.put('star', GOLD, [0, 5.22, -0.05], [0.42, 0.42, 0.1], [0, 0, 0], 2);
    box.put('heart', CANDLE, [0, 0.95, 0.69], [0.62, 0.6, 0.05], [0, 0, 0], 1.4);
    box.box(CANDLE, [0, 0.14, 0.69], [0.4, 0.52, 0.04], 1.2);
    for (const x of [-0.34, 0, 0.34])
      for (const side of [-1, 1]) box.box(NIGHTLIGHT, [x, 1.72, side * 0.48], [0.13, 0.3, 0.03], 1.3);
    for (const x of [-0.6, 0.6]) box.box(NIGHTLIGHT, [x, 0.62, 0.69], [0.13, 0.3, 0.03], 1.3);
  });
}

/** Her crown would not fit indoors. */
export function crownPalace(box: Toybox) {
  box.on('crown', 1.2, 1, () => {
    box.box(CREAM, [0, 0, 0], [2, 0.08, 1.3]);
    box.box(BLUSH, [0, 0.08, 0], [1.8, 0.42, 0.62]);
    box.box(PEARL, [0, 0.5, 0], [1.9, 0.06, 0.72]);
    for (const x of [-0.78, 0, 0.78]) box.box(BLUSH, [x, 0.08, 0.1], [0.36, 0.52, 0.66]);
    for (let i = -8; i <= 8; i++) {
      if (box.fine) box.rod(PEARL, [i * 0.105, 0.08, 0.46], [i * 0.105, 0.5, 0.46], 0.02);
      box.box(CANDLE, [i * 0.105 + 0.05, 0.2, 0.31], [0.05, 0.2, 0.02], 1.2);
    }
    box.ball(ROSE, [0, 0.72, 0], [0.42, 0.42, 0.42]);
    box.drum(GOLD, [0, 0.56, 0], 0.5, 0.17);
    box.around(8, (x, z, _, i) => {
      box.rod(GOLD, [x * 0.5, 0.7, z * 0.5], [x * 0.58, i % 2 ? 0.98 : 1.12, z * 0.58], 0.05);
      box.bead(i % 2 ? LAGOON : 0xffe9b8, [x * 0.59, i % 2 ? 1.02 : 1.17, z * 0.59], 0.075, 1.5);
      box.bead(i % 2 ? 0xff5fa8 : LAGOON, [x * 0.51, 0.64, z * 0.51], 0.05, 1.3);
    });
    box.rod(GOLD, [0, 1.1, 0], [0, 1.3, 0], 0.03);
    box.put('heart', GOLD, [0, 1.4, 0], [0.24, 0.24, 0.07]);
  });
}

export function heartClock(box: Toybox) {
  box.on('clock', 0.9, 1, () => {
    box.drum(CREAM, [0, 0, 0], 1.45, 0.05);
    box.at([-0.7, 0, -0.45], 0, 1, () => {
      box.box(BLUSH, [0, 0, 0], [0.62, 1.9, 0.62]);
      for (const y of [0.5, 1, 1.5]) box.box(PEARL, [0, y, 0], [0.68, 0.05, 0.68]);
      box.box(CREAM, [0, 1.9, 0], [0.76, 0.72, 0.76]);
      box.box(GOLD, [0, 2.6, 0], [0.84, 0.07, 0.84]);
      box.put('pyramid', ROSE, [0, 2.67, 0], [0.74, 0.9, 0.74]);
      box.bead(GOLD, [0, 3.6, 0], 0.08);
      for (let side = 0; side < 4; side++)
        box.at([0, 0, 0], (side * Math.PI) / 2, 1, () => {
          box.put('drum', 0xfff2cf, [0, 2.26, 0.375], [0.29, 0.03, 0.29], [Math.PI / 2, 0, 0], 1.25);
          box.put('box', 0x7a2f86, [0, 2.26, 0.42], [0.035, 0.22, 0.02], [0, 0, 0.5]);
          box.put('box', 0x7a2f86, [0, 2.26, 0.42], [0.04, 0.15, 0.02], [0, 0, -1.2]);
          for (const y of [0.16, 0.66, 1.16]) box.box(CANDLE, [0, y, 0.312], [0.14, 0.24, 0.01], 1.2);
        });
    });
    pool(box, [0.45, 0.05, 0.35], [1.35, 0.8], 0.35);
  });
}

/** A bathing pool with its lights on. */
export function pool(box: Toybox, [x, y, z]: Point, [wide, deep]: readonly [number, number], turn = 0) {
  box.at([x, y, z], turn, 1, () => {
    box.box(PEARL, [0, 0, 0], [wide + 0.14, 0.05, deep + 0.14]);
    box.box(LAGOON, [0, 0.03, 0], [wide, 0.03, deep], 0.85);
    for (let i = 1; box.fine && i < 5; i++)
      box.box(0xbdfcf4, [0, 0.032, (i / 5 - 0.5) * deep], [wide * 0.94, 0.03, 0.02], 0.95);
  });
}

/** Tower Bridge, gift-wrapped. Its towers stand beside the road and nothing crosses over it. */
export function ribbonBridge(box: Toybox, at: Point) {
  box.at(at, 0, 1, () => {
    for (const z of [-0.72, 0.72]) {
      box.box(CREAM, [0, -0.02, z], [1.15, 0.14, 0.5]);
      for (const x of [-0.44, 0.44]) {
        box.box(BLUSH, [x, 0, z], [0.26, 1.2, 0.3]);
        box.box(PEARL, [x, 1.18, z], [0.32, 0.06, 0.36]);
        box.put('pyramid', LILAC, [x, 1.24, z], [0.3, 0.5, 0.34]);
        box.bead(GOLD, [x, 1.78, z], 0.05, 1.6);
        for (const y of [0.42, 0.8])
          for (const side of [-1, 1]) box.box(CANDLE, [x, y, z + side * 0.152], [0.09, 0.2, 0.01], 1.4);
        const out = Math.sign(x);
        const knot: Point = [x + out * 0.17, 0.92, z];
        for (const way of [-1, 1]) {
          box.put('cone', ROSE, [knot[0], knot[1], z + way * 0.3], [0.14, 0.3, 0.07], [(-way * Math.PI) / 2, 0, 0]);
          box.rod(ROSE, knot, [knot[0], 0.5, z + way * 0.16], 0.035);
        }
        box.bead(GOLD, knot, 0.07);
      }
    }
    for (const x of [-0.42, 0.42])
      for (const side of [-1, 1])
        for (let i = 0; i < 7; i++) {
          const [a, b] = [i / 7, (i + 1) / 7];
          const sag = (t: number): Point => [x, 0.18 + 0.96 * (1 - t) ** 2, side * (0.87 + t * 1.05)];
          box.rod(0xffb2d2, sag(a), sag(b), 0.022, 0.9);
        }
  });
}
