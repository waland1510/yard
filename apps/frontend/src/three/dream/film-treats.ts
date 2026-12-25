import { makeRng, pickFloat, pickFrom } from '../rng';
import type { Point, Toybox } from './film-toybox';

const [ICING, BLUSH, MINT, ROSE, GOLD, CREAM] = [0xfff6ea, 0xffc9da, 0xa9ead8, 0xe8649f, 0xf6c45c, 0xfff0dc];
const SPRINKLES = [0xffe08a, 0x7fe6e0, 0xff8fc0, 0xc6a8ff];

export function weddingCake(box: Toybox) {
  box.on('cake', 0, 1.75, () => {
    box.drum(CREAM, [0, 0, 0], 1.66, 0.05);
    box.drum(GOLD, [0, 0.05, 0], 1.45, 0.06);
    let y = 0.11;
    for (const [radius, tall, colour, beads] of [
      [1.24, 0.6, ICING, 20],
      [0.9, 0.56, BLUSH, 15],
      [0.6, 0.5, ICING, 11],
    ]) {
      box.drum(colour, [0, y, 0], radius, tall);
      box.drum(ICING, [0, y + tall - 0.05, 0], radius * 1.05, 0.08);
      box.around(beads, (x, z, _, i) => {
        const drip = i % 2 ? 0.2 : 0.11;
        box.ball(ICING, [x * radius * 0.99, y + tall - drip * 0.8, z * radius * 0.99], [0.1, drip, 0.05]);
        box.bead(i % 3 ? MINT : ROSE, [x * (radius + 0.05), y + 0.05, z * (radius + 0.05)], 0.075);
        if (i % 3 === 0) box.bead(0xffd27d, [x * radius * 0.93, y + tall + 0.17, z * radius * 0.93], 0.05, 2.1);
        if (i % 3 === 0)
          box.rod(
            MINT,
            [x * radius * 0.93, y + tall, z * radius * 0.93],
            [x * radius * 0.93, y + tall + 0.14, z * radius * 0.93],
            0.022
          );
      });
      y += tall;
    }
    box.ball(ICING, [0, y, 0], [0.4, 0.42, 0.4]);
    box.put('heart', ROSE, [0, y + 0.66, 0], [0.5, 0.5, 0.14], [0, 0.6, 0]);
  });
}

export function cupcake(box: Toybox) {
  const rng = makeRng(0xca4e);
  box.on('cupcake', 0.4, 1.8, () => {
    box.drum(CREAM, [0, 0, 0], 1.8, 0.05);
    const pleats = box.fine ? 22 : 12;
    box.around(pleats, (x, z, angle, i) => {
      box.put('box', i % 2 ? MINT : ICING, [x * 0.82, 0.05, z * 0.82], [0.12, 0.92, 0.28], [0, -angle, -0.24]);
    });
    box.drum(MINT, [0, 0.05, 0], 0.8, 0.8);
    for (const [radius, y, tall] of [
      [1.18, 1.12, 0.36],
      [0.92, 1.5, 0.34],
      [0.62, 1.86, 0.32],
      [0.3, 2.18, 0.28],
    ])
      box.ball(y > 1.4 && y < 1.6 ? BLUSH : 0xffb3d0, [0, y, 0], [radius, tall, radius]);
    for (let i = 0; i < 34; i++) {
      const [angle, up] = [rng() * Math.PI * 2, rng()];
      const [r, y] = [1.16 - up * 0.72, 1.24 + up * 0.86];
      const colour = pickFrom(rng, SPRINKLES);
      const at: Point = [Math.cos(angle) * r, y, Math.sin(angle) * r];
      box.put('box', colour, at, [0.05, 0.16, 0.05], [rng() * 3, angle, 1], 1);
    }
    box.ball(0xe0304f, [0, 2.58, 0], [0.24, 0.24, 0.24]);
    box.rod(0x5fae93, [0, 2.76, 0], [0.16, 3.06, 0.05], 0.025);
  });
}

export function teapot(box: Toybox) {
  box.on('teapot', 0.5, 1.9, () => {
    box.drum(BLUSH, [0, 0, 0], 1.85, 0.06);
    box.drum(ICING, [0, 0.06, 0], 1.68, 0.03);
    box.at([-0.35, 0.09, -0.2], 0, 1, () => {
      box.drum(GOLD, [0, 0, 0], 0.42, 0.09);
      box.ball(MINT, [0, 0.72, 0], [0.92, 0.7, 0.92]);
      box.ring(GOLD, [0, 1.3, 0], 0.46, 0.5);
      box.ball(ICING, [0, 1.3, 0], [0.45, 0.2, 0.45]);
      box.ball(ROSE, [0, 1.58, 0], [0.13, 0.13, 0.13]);
      const spout: Point[] = [
        [0.72, 0.5, 0],
        [1.12, 0.72, 0],
        [1.26, 1.1, 0],
        [1.46, 1.28, 0],
      ];
      spout.slice(1).forEach((to, i) => box.rod(MINT, spout[i], to, 0.17 - i * 0.035));
      box.put('ring', GOLD, [-1, 0.78, 0], [0.4, 0.9, 0.46], [Math.PI / 2, 0, 0]);
      box.around(box.fine ? 9 : 5, (x, z) => {
        box.ball(ROSE, [x * 0.86, 0.86, z * 0.86], [0.12, 0.12, 0.12]);
        box.ball(ICING, [x * 0.84, 0.5, z * 0.84], [0.08, 0.08, 0.08]);
      });
    });
    for (const [x, z, colour] of [
      [1.1, 0.75, ROSE],
      [0.1, 1.2, 0xc6a8ff],
      [1.05, -0.85, 0xffe08a],
    ]) {
      box.drum(ICING, [x, 0.09, z], 0.36, 0.03);
      box.drum(colour, [x, 0.12, z], 0.2, 0.24);
      box.drum(0x9a5a3c, [x, 0.36, z], 0.17, 0.01);
      box.put('ring', GOLD, [x + 0.24, 0.24, z], [0.09, 0.4, 0.09], [Math.PI / 2, 0, 0]);
    }
  });
}

export function piggyBank(box: Toybox) {
  const [PIG, EAR] = [0xffa6c4, 0xe87aa4];
  box.on('pig', 0.55, 0.92, () => {
    box.drum(CREAM, [0, 0, 0], 1.4, 0.05);
    for (let i = 0; i < 9; i++) {
      const [x, z] = [Math.cos(i * 2.4) * (0.8 + (i % 3) * 0.2), Math.sin(i * 2.4) * (0.8 + (i % 3) * 0.2)];
      for (let k = 0; k <= i % 3; k++) box.drum(k % 2 ? 0xffdc8a : GOLD, [x, 0.05 + k * 0.05, z], 0.17, 0.045);
    }
    box.ball(PIG, [0, 0.86, 0], [0.72, 0.68, 0.94]);
    for (const x of [-0.4, 0.4]) {
      for (const z of [-0.5, 0.5]) box.drum(EAR, [x, 0.05, z], 0.17, 0.42);
      box.put('cone', EAR, [x * 0.9, 1.3, 0.6], [0.2, 0.36, 0.1], [0.35, 0, -x * 1.1]);
      box.bead(0x3a1f4a, [x * 0.62, 1.05, 0.83], 0.075);
    }
    box.put('drum', EAR, [0, 0.8, 0.82], [0.27, 0.22, 0.22], [Math.PI / 2, 0, 0]);
    for (const x of [-0.09, 0.09]) box.bead(0x9a3f6a, [x, 0.8, 1.04], 0.05);
    box.put('ring', EAR, [0, 1.02, -0.98], [0.14, 0.5, 0.14], [0, 0, Math.PI / 2]);
    box.put('drum', GOLD, [0, 1.74, -0.05], [0.36, 0.08, 0.36], [0, 0, Math.PI / 2]);
    box.put('drum', 0xffe9b0, [0.045, 1.74, -0.05], [0.26, 0.05, 0.26], [0, 0, Math.PI / 2], 1.1);
    box.put('heart', ICING, [0.66, 0.92, 0], [0.42, 0.42, 0.1], [0, Math.PI / 2, 0]);
  });
}

/** Pleats, wide open, in the colours of a sweet shop. */
export function fan(box: Toybox) {
  box.on('fan', 0.8, 1, () => {
    box.drum(BLUSH, [0, 0, 0], 1.5, 0.05);
    box.box(GOLD, [0, 0.05, 0], [0.5, 0.14, 0.3]);
    const pleats = 13;
    for (let i = 0; i < pleats; i++) {
      const lean = ((i + 0.5) / pleats - 0.5) * 2.9;
      box.at([0, 0.2, 0], 0, 1, () => {
        const colour = [ROSE, ICING, 0x7fd8d2, ICING][i % 4];
        const [x, y] = [Math.sin(lean), Math.cos(lean)];
        box.put('box', colour, [x * 0.5, y * 0.5, (i % 2) * 0.05], [0.33, 0.98, 0.05], [0, 0, -lean]);
        box.rod(GOLD, [0, 0, 0.05], [x * 0.55, y * 0.55, 0.05], 0.03);
        box.bead(GOLD, [x * 1.5, y * 1.5, 0], 0.06, 1.3);
      });
    }
    box.around(8, (x, z) => {
      box.bead(0xff7a59, [x * 1.25, 0.16, z * 1.25], 0.11, 1.2);
    });
  });
}

export function flowers(box: Toybox) {
  const rng = makeRng(0xf10);
  box.on('flowers', 0, 1, () => {
    box.drum(0x5fae93, [0, 0, 0], 1.55, 0.06);
    box.turned(
      [
        [0.42, 0.06],
        [0.72, 0.5],
        [0.5, 0.92],
        [0.62, 1.05],
      ],
      ICING
    );
    box.ring(GOLD, [0, 0.72, 0], 0.62, 0.5);
    for (let i = 0; i < 9; i++) {
      const [angle, out] = [i * 2.4, i ? pickFloat(rng, 0.45, 0.95) : 0];
      const [x, z, y] = [Math.cos(angle) * out, Math.sin(angle) * out, pickFloat(rng, 1.5, 2) - out * 0.35];
      box.rod(0x4f9a7f, [x * 0.3, 0.95, z * 0.3], [x, y, z], 0.03);
      const petal = [ROSE, 0xffd36e, 0xc6a8ff, 0xff9a78, ICING][i % 5];
      box.around(box.fine ? 6 : 5, (u, v) => {
        box.ball(petal, [x + u * 0.17, y + 0.02, z + v * 0.17], [0.13, 0.05, 0.13]);
      });
      box.bead(i % 5 === 1 ? 0x9a5a3c : 0xffe08a, [x, y + 0.07, z], 0.1);
    }
  });
}
