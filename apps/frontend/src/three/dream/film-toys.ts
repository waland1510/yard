import * as THREE from 'three';
import { pool } from './film-palaces';
import type { Point, Toybox } from './film-toybox';
import { stiletto } from './oxford-circus-stiletto';

const [CREAM, BLUSH, ROSE, GOLD, PEARL, MINT, LILAC] = [
  0xfff0dc, 0xffc9da, 0xe0619c, 0xf6c45c, 0xfff8f0, 0xa9ead8, 0xb9a4ec,
];

/** A cylinder cut at a slant, as every lipstick is. */
function bullet(sides: number) {
  const shape = new THREE.CylinderGeometry(0.93, 1, 1, sides).translate(0, 0.5, 0);
  const { position } = shape.attributes;
  for (let i = 0; i < position.count; i++) if (position.getY(i) > 0.5) position.setY(i, 1 + position.getX(i) * 0.34);
  shape.computeVertexNormals();
  return shape;
}

export function lipstick(box: Toybox, at: Point, size: number, shade: number, turn: number, strength = 0) {
  const stick = bullet(box.fine ? 16 : 9);
  box.at(at, turn, size, () => {
    box.drum(PEARL, [0, 0, 0], 0.3, 0.92);
    box.drum(GOLD, [0, 0.4, 0], 0.31, 0.06);
    box.drum(GOLD, [0, 0.92, 0], 0.25, 0.44);
    box.drum(0xffe3a4, [0, 1.3, 0], 0.27, 0.08);
    box.model(stick, shade, [0, 1.36, 0], [0.2, 0.62, 0.2], [0, 0, 0], strength);
  });
  stick.dispose();
}

export function lipstickPowerStation(box: Toybox) {
  box.on('lipsticks', 0.35, 1.9, () => {
    box.drum(CREAM, [0, 0, 0], 1.85, 0.05);
    box.box(0xffa890, [0, 0.05, 0], [1.5, 0.72, 0.9]);
    box.box(PEARL, [0, 0.77, 0], [1.56, 0.06, 0.96]);
    box.box(0xffa890, [0, 0.83, 0], [1, 0.14, 0.6]);
    for (let i = -4; i <= 4; i++)
      for (const side of [-1, 1]) box.box(0xffc272, [i * 0.13, 0.2, side * 0.452], [0.05, 0.42, 0.01], 1.2);
    box.put('heart', 0xff5fa8, [0, 1.22, 0.3], [0.66, 0.66, 0.08], [0, 0, 0], 1.7);
    [0xd6284e, 0xff7a59, 0xc23a8e, 0xff9ab8].forEach((shade, i) => {
      const [x, z] = [i % 2 ? 0.82 : -0.82, i < 2 ? 0.5 : -0.5];
      box.box(0xffa890, [x, 0.05, z], [0.62, 0.5, 0.62]);
      lipstick(box, [x, 0.55, z], 1, shade, i * 1.3);
    });
  });
}

export function lostSlipper(box: Toybox) {
  const shoe = stiletto({ leather: 0xff7ab4, steps: box.fine ? 22 : 11, around: box.fine ? 12 : 8, bow: false });
  box.on('stiletto', -0.5, 1, () => {
    box.drum(LILAC, [0, 0, 0], 1.65, 0.08);
    box.drum(PEARL, [0, 0.08, 0], 1.45, 0.09);
    box.ring(0x8ff4ff, [0, 0.16, 0], 1.5, 0.3, 1.5);
    box.model(shoe, 0xffffff, [0, 0.17, 0], [0.46, 0.46, 0.46]);
  });
  shoe.dispose();
}

export function perfume(box: Toybox) {
  box.on('perfume', 0.75, 1.75, () => {
    box.drum(CREAM, [0, 0, 0], 1.65, 0.05);
    box.box(0xffb7a0, [0, 0.05, 0], [1.6, 1.24, 0.72]);
    box.box(0xffd8c4, [0, 1.29, 0], [1.6, 0.16, 0.72]);
    box.box(0xfff0e4, [0, 1.45, 0], [1.1, 0.1, 0.56]);
    for (const x of [-0.82, 0.82]) box.box(0xfff0e4, [x, 0.05, 0], [0.08, 1.4, 0.78]);
    for (const side of [-1, 1]) {
      box.box(PEARL, [0, 0.4, side * 0.37], [0.98, 0.62, 0.03]);
      box.put('heart', ROSE, [0, 0.72, side * 0.4], [0.42, 0.4, 0.05]);
    }
    box.drum(GOLD, [0, 1.55, 0], 0.26, 0.24);
    box.ring(0xffe3a4, [0, 1.62, 0], 0.27, 0.6);
    box.put('ball', 0x8fe0e8, [0, 2.12, 0], [0.42, 0.42, 0.42]);
    box.bead(0xffffff, [0.14, 2.3, 0.24], 0.08, 1.8);
  });
}

const ROOMS = [0xffd27d, 0xff9ab8, 0x8ff0e6, 0xd8b4ff, 0xffb27d, 0xfff0a8];

/** The front stands open, and everybody has gone to the beach and left the lights on. */
export function dollsHouse(box: Toybox) {
  box.on('dollsHouse', 0.75, 1, () => {
    box.drum(CREAM, [0, 0, 0], 1.65, 0.05);
    box.at([0, 0.05, -0.1], 0, 1, () => {
      box.box(BLUSH, [0, 0, -0.22], [1.76, 1.86, 0.5]);
      for (let i = 0; i < 6; i++) {
        const [x, y] = [i % 2 ? 0.42 : -0.42, 0.08 + Math.floor(i / 2) * 0.61];
        box.box(ROOMS[i], [x, y, 0.03], [0.76, 0.52, 0.02], 1.05);
        box.box(ROOMS[(i + 3) % 6], [x - 0.18, y, 0.1], [0.24, 0.16, 0.12]);
        box.box(i % 2 ? ROSE : 0x6a4fae, [x + 0.16, y, 0.09], [0.13, 0.3, 0.1]);
        box.bead(0xfff6d8, [x, y + 0.44, 0.1], 0.045, 2);
      }
      for (let k = 0; k < 4; k++) box.box(PEARL, [0, 0.02 + k * 0.61, 0.06], [1.8, 0.06, 0.24]);
      for (const x of [-0.87, 0, 0.87]) box.box(PEARL, [x, 0, 0.06], [0.06, 1.9, 0.24]);
      box.put('pyramid', 0x7a68c8, [0, 1.9, -0.1], [2.1, 0.78, 1]);
      box.box(ROSE, [0.55, 2, -0.12], [0.18, 0.62, 0.18]);
      for (const side of [-1, 1]) {
        box.at([side * 0.88, 0, 0.16], side * 0.6, 1, () => {
          box.box(BLUSH, [0, 0, 0.42], [0.07, 1.86, 0.86]);
          for (let i = 0; i < 6; i++)
            box.box(PEARL, [side * 0.04, 0.24 + Math.floor(i / 2) * 0.58, i % 2 ? 0.24 : 0.62], [0.02, 0.3, 0.2]);
        });
      }
    });
  });
}

/** Two peaks and a bow. The glass beside it is for the detectives. */
export function deerstalker(box: Toybox) {
  box.on('hat', 0.6, 1.2, () => {
    box.drum(0x5fae93, [0, 0, 0], 2.3, 0.05);
    box.at([-0.35, 0.12, -0.25], 0.25, 1, () => {
      const [TWEED, CHECK] = [0xf09abf, 0xb8528c];
      box.ball(TWEED, [0, 0.18, 0], [1.08, 1.02, 1.08]);
      for (let i = 0; i < 4; i++)
        box.put('ring', CHECK, [0, 0.16, 0], [1.085, 0.28, 1.035], [Math.PI / 2, 0, (i * Math.PI) / 4]);
      box.ring(CHECK, [0, 0.62, 0], 0.98, 0.3);
      box.ring(PEARL, [0, 0.2, 0], 1.06, 0.9);
      for (const side of [-1, 1]) {
        box.put('ball', CHECK, [0, 0.12, side * 1.18], [0.72, 0.06, 0.56], [side * 0.16, 0, 0]);
        box.put('ball', TWEED, [side * 0.5, 1.02, 0], [0.5, 0.12, 0.4], [0, 0, -side * 0.62]);
        box.put('cone', ROSE, [side * 0.06, 1.26, 0], [0.2, 0.42, 0.12], [0, 0, (side * Math.PI) / 2]);
      }
      box.bead(GOLD, [0, 1.26, 0], 0.13);
    });
    box.at([1.25, 0.1, 0.9], 0.5, 1, () => {
      box.ring(GOLD, [0, 0.06, 0], 0.56, 0.8);
      box.drum(0xbff6ff, [0, 0.03, 0], 0.54, 0.03, 0.8);
      box.rod(0x7a4fb0, [0.5, 0.08, 0.36], [1.05, 0.08, 0.76], 0.08);
    });
  });
}

/** Somebody very large dropped it, and did not cry about it. */
export function droppedIceCream(box: Toybox) {
  const [WAFFLE, GRID, BERRY, MINT, MELT] = [0xffd79a, 0xf2ab5c, 0xff9fc6, 0x9fe8d2, 0xffc4dc];
  const SPRINKLES = [0x5ce0e8, 0xffe27a, 0xfff8f0, 0x9d7bea];
  box.on('gelato', 0.4, 1, () => {
    box.drum(CREAM, [0, 0, 0], 1.28, 0.04);
    for (const [x, z, wide, deep] of [
      [0, 0, 1.12, 0.98],
      [0.74, 0.44, 0.42, 0.34],
      [-0.7, 0.52, 0.36, 0.42],
    ])
      box.ball(MELT, [x, 0.05, z], [wide, 0.1, deep]);
    box.ball(BERRY, [-0.42, 0.44, 0.1], [0.62, 0.56, 0.62]);
    box.ball(MINT, [0.42, 0.42, 0.16], [0.58, 0.54, 0.58]);
    box.ball(0xfff4dc, [0.02, 0.44, -0.4], [0.58, 0.54, 0.58]);
    box.around(9, (u, v, _, i) =>
      box.put('box', SPRINKLES[i % 4], [u * 0.78, 0.8, v * 0.62], [0.05, 0.05, 0.2], [0.5, i * 1.3, 0.4])
    );
    const [foot, wide, tall] = [0.72, 0.62, 2];
    box.put('cone', WAFFLE, [0, foot, 0], [wide, tall, wide]);
    box.ring(GRID, [0, foot + 0.03, 0], wide, 0.8);
    const twist = 1.5;
    const on = (angle: number, share: number, way: number): Point => {
      const [r, at] = [wide * (1 - share) + 0.012, angle + way * share * twist];
      return [Math.cos(at) * r, foot + share * tall, Math.sin(at) * r];
    };
    for (const way of [-1, 1])
      box.around(6, (_u, _v, angle) => {
        for (let i = 0; i < 4; i++) box.rod(GRID, on(angle, i / 5, way), on(angle, (i + 1) / 5, way), 0.022);
      });
  });
}

export function signposts(box: Toybox) {
  box.on('heart', 0.75, 1, () => {
    box.drum(LILAC, [0, 0, 0], 1.25, 0.05);
    box.drum(PEARL, [0, 0.05, 0], 0.36, 0.2);
    box.rod(GOLD, [0, 0.2, 0], [0, 1.3, 0], 0.09);
  });
  box.on('star', 0.8, 1, () => {
    box.drum(LILAC, [0, 0, 0], 1.45, 0.05);
    box.drum(PEARL, [0, 0.05, 0], 0.5, 0.18);
    box.rod(GOLD, [0, 0.2, 0], [0, 1.4, 0], 0.13);
    box.around(12, (x, z) => box.bead(0xfff0c8, [x * 1.32, 0.12, z * 1.32], 0.05, 2));
  });
}

export function neonHeart(box: Toybox) {
  box.on('heart', 0, 1, () => {
    box.put('heart', 0xfff0dc, [0, 1.95, 0], [1.98, 1.86, 0.1]);
    box.put('heart', 0xff5a9e, [0, 1.95, 0], [1.72, 1.62, 0.16], [0, 0, 0], 1.25);
    box.put('heart', 0xffe2ee, [0, 1.97, 0], [0.92, 0.86, 0.2], [0, 0, 0], 1.5);
  });
}

/** For whoever walks on the boulevard of dreams. */
export function filmStar(box: Toybox) {
  box.on('star', 0, 1, () => {
    box.put('star', 0xffd36e, [0, 2.2, 0], [1.9, 1.9, 0.24], [0, 0, 0], 1.35);
    box.put('star', 0xfff4d8, [0, 2.2, 0], [1.1, 1.1, 0.3], [0, 0, 0], 1.7);
  });
}

/** Holiday-makers' trunks beside the pool, and one flamingo too large for it. */
export function lido(box: Toybox) {
  box.on('lido', 0.45, 1.27, () => {
    box.drum(0xf2d3b0, [0, 0, 0], 2.4, 0.05);
    pool(box, [0.35, 0.05, 0.25], [2.5, 1.5]);
    flamingo(box, [0.55, 0.1, 0.2], 0.62, 0.9);
    for (const [x, z, colour] of [
      [-0.35, 0.62, 0xffe08a],
      [-0.3, -0.12, MINT],
    ])
      box.ring(colour, [x, 0.14, z], 0.19, 1.6);
    parasols(box, [
      [-1.3, 0.05, 1.05, ROSE],
      [-0.4, 0.05, 1.62, 0xffd36e],
      [0.75, 0.05, 1.5, 0x57c9c4],
      [-1.5, 0.05, 0.2, 0xff9a78],
    ]);
    [
      [0x57c9c4, 0.9, 0.42],
      [ROSE, 0.74, 0.36],
      [0xffd36e, 0.56, 0.3],
    ].reduce((y, [colour, wide, tall], i) => {
      box.put('box', colour, [-0.9, y, -1.35], [wide, tall, 0.42], [0, 0.3 * (i - 1), 0]);
      box.put('box', GOLD, [-0.9, y + tall * 0.42, -1.35], [wide * 1.02, 0.05, 0.44], [0, 0.3 * (i - 1), 0]);
      return y + tall;
    }, 0.05);
  });
}

export function parasols(box: Toybox, places: readonly (readonly [number, number, number, number])[]) {
  for (const [x, y, z, colour] of places) {
    box.rod(PEARL, [x, y, z], [x, y + 0.42, z], 0.018);
    box.cone(colour, [x, y + 0.34, z], 0.32, 0.15);
    if (box.fine) box.cone(PEARL, [x, y + 0.42, z], 0.13, 0.075);
    box.box(PEARL, [x + 0.24, y, z + 0.12], [0.14, 0.06, 0.34]);
  }
}

export function flamingo(box: Toybox, at: Point, turn: number, size: number) {
  const [PINK, DEEP] = [0xffaccb, 0xf07aac];
  box.at(at, turn, size, () => {
    box.ring(PINK, [0, 0.12, 0], 0.4, 2.2);
    box.put('ball', DEEP, [0, 0.24, -0.38], [0.18, 0.12, 0.28], [0.6, 0, 0]);
    const neck: Point[] = [
      [0, 0.2, 0.34],
      [0, 0.52, 0.52],
      [0, 0.82, 0.4],
      [0, 0.98, 0.5],
      [0, 0.92, 0.66],
    ];
    neck.slice(1).forEach((to, i) => box.rod(PINK, neck[i], to, 0.085 - i * 0.008));
    box.ball(PINK, [0, 0.94, 0.62], [0.1, 0.1, 0.13]);
    box.put('cone', 0x3a1f4a, [0, 0.9, 0.7], [0.06, 0.2, 0.06], [2.3, 0, 0]);
  });
}
