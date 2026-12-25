import type * as THREE from 'three';
import { SITES } from './film-map';
import { type Point, Toybox } from './film-toybox';
import { flamingo, parasols } from './film-toys';

const [FUR, STRIPE, CREAM, PEARL, ROSE] = [0xffb066, 0xe07a35, 0xfff0dc, 0xfff8f0, 0xe0619c];

function catsHead(box: Toybox) {
  box.ball(FUR, [0, 0, 0], [0.86, 0.68, 0.72]);
  for (const side of [-1, 1]) {
    box.ball(CREAM, [side * 0.17, -0.18, 0.56], [0.25, 0.2, 0.2]);
    box.put('pyramid', FUR, [side * 0.52, 0.34, -0.05], [0.56, 0.78, 0.34], [0.08, 0, -side * 0.24]);
    box.put('pyramid', ROSE, [side * 0.52, 0.36, 0.05], [0.34, 0.54, 0.24], [0.08, 0, -side * 0.24]);
    const lid: Point[] = [
      [side * 0.2, 0.1, 0.7],
      [side * 0.36, 0, 0.68],
      [side * 0.52, 0.1, 0.6],
    ];
    box.rod(0x4a2438, lid[0], lid[1], 0.04);
    box.rod(0x4a2438, lid[1], lid[2], 0.04);
    for (const y of [-0.22, -0.1]) box.rod(PEARL, [side * 0.3, y, 0.66], [side * 1.15, y * 2 + 0.16, 0.6], 0.016);
    box.put('box', STRIPE, [side * 0.16, 0.56, 0.26], [0.08, 0.05, 0.42], [0.72, 0, 0]);
  }
  box.ball(ROSE, [0, -0.04, 0.74], [0.09, 0.065, 0.05]);
}

/** Somebody's cat has found the one warm lawn in town. She is the right size; the town is not. */
export function sleepingCat(group: THREE.Group, fine: boolean) {
  const box = new Toybox(fine);
  const [long, high, deep] = [1.55, 0.95, 1.1];
  box.at([0.3, 0, -0.35], 0, 1, () => {
    box.ball(FUR, [0, high * 0.86, 0], [long, high, deep]);
    for (const x of [-0.5, -0.05, 0.4, 0.82]) {
      const share = Math.sqrt(1 - (x / long) ** 2) * 1.004;
      box.put('ring', STRIPE, [x, high * 0.86, 0], [high * share, 0.9, deep * share], [0, 0, Math.PI / 2]);
    }
  });
  box.ball(FUR, [1.12, 0.62, 0.32], [0.82, 0.7, 0.72]);
  box.ball(FUR, [-0.82, 0.62, 0.2], [0.72, 0.66, 0.8]);
  box.ring(0x3fd0cc, [-0.78, 0.72, 0.62], 0.56, 1.6);
  box.at([-0.78, 0.98, 0.98], 0.12, 1, () => catsHead(box));
  for (const x of [-1.12, -0.42]) box.ball(CREAM, [x, 0.17, 1.62], [0.26, 0.17, 0.4]);
  const tail = 13;
  for (let i = 0; i <= tail; i++) {
    const t = i / tail;
    const angle = -0.25 + t * 1.75;
    const at: Point = [0.35 + Math.cos(angle) * 1.72, 0.22, 0.3 + Math.sin(angle) * 1.5];
    box.ball(t > 0.78 ? CREAM : i % 3 ? FUR : STRIPE, at, [0.24, 0.22, 0.24]);
  }
  const cat = box.unpack('cat');
  const { x, z } = SITES.cat;
  cat.position.set(x, 0.08, z);
  cat.rotation.y = 1.3;
  group.add(cat);
  return (t: number) => {
    const breath = Math.sin(t * 1.3);
    cat.scale.set(1.32 + breath * 0.008, 1.32 + breath * 0.045, 1.32 + breath * 0.008);
  };
}

export function catLawn(box: Toybox) {
  box.on('cat', 0, 1.14, () => {
    box.drum(0x6fc7a8, [0, 0, 0], 2.85, 0.03);
    box.put('box', 0xb9a4ec, [0, 0.03, 0], [4, 0.02, 3.8], [0, 0.5, 0]);
    box.put('box', CREAM, [0, 0.04, 0], [3.7, 0.02, 3.5], [0, 0.5, 0]);
    for (const [u, v, r, colour] of [
      [2.1, 1.55, 0.36, 0x57c9c4],
      [1.62, 1.9, 0.2, 0xffd36e],
    ]) {
      box.ball(colour, [u, r, v], [r, r, r]);
      box.put('ring', 0xfff8f0, [u, r, v], [r * 1.01, 0.5, r * 1.01], [0.6, 0, 0.7]);
    }
  });
}

/** The museum's best-dressed resident, out for a paddle. */
export function dinosaur(box: Toybox) {
  const [HIDE, BELLY, SPECTACLES] = [0x8fdcc4, 0xfff0dc, 0xff5fa8];
  box.on('dinosaur', 0.7, 1.3, () => {
    box.drum(0xf2d3b0, [0, 0, 0], 2.8, 0.05);
    box.put('drum', 0x3fe0d8, [0, 0.05, 0.1], [2.35, 0.03, 1.9], [0, 0, 0], 0.8);
    box.at([-0.2, 0, -0.1], 0.3, 1, () => {
      box.ball(HIDE, [0, 1.25, 0], [0.56, 0.72, 0.78]);
      box.ball(BELLY, [0, 1.12, 0.22], [0.42, 0.56, 0.62]);
      for (let i = 0; i < 7; i++)
        box.ball(HIDE, [0, 1.05 - i * 0.12, -0.6 - i * 0.24], [0.4 - i * 0.05, 0.4 - i * 0.05, 0.34]);
      box.ball(HIDE, [0, 1.9, 0.42], [0.3, 0.46, 0.34]);
      box.ball(HIDE, [0, 2.4, 0.68], [0.36, 0.34, 0.5]);
      box.ball(HIDE, [0, 2.3, 1.04], [0.28, 0.2, 0.34]);
      box.ball(BELLY, [0, 2.14, 0.96], [0.24, 0.1, 0.36]);
      for (const side of [-1, 1]) {
        box.ball(HIDE, [side * 0.42, 0.72, -0.02], [0.25, 0.42, 0.34]);
        box.rod(HIDE, [side * 0.42, 0.5, 0], [side * 0.44, 0.02, 0.12], 0.14);
        box.rod(HIDE, [side * 0.34, 1.5, 0.52], [side * 0.36, 1.3, 0.86], 0.07);
        box.put('drum', 0x4a2438, [side * 0.2, 2.5, 1.02], [0.17, 0.07, 0.14], [Math.PI / 2, 0, 0]);
      }
      box.rod(SPECTACLES, [-0.36, 2.52, 1.02], [0.36, 2.52, 1.02], 0.035);
      box.around(box.fine ? 14 : 8, (x, z) => box.bead(0xfff8f0, [x * 0.36, 2.02 + z * 0.12, 0.44 + z * 0.36], 0.075));
      for (let i = 0; i < 6; i++)
        box.put('cone', ROSE, [0, 2.6 - i * 0.26, 0.32 - i * 0.26], [0.05, 0.22, 0.12], [-0.7, 0, 0]);
    });
    box.ring(0xffd36e, [1.25, 0.14, 0.7], 0.24, 1.6);
    flamingo(box, [-1.4, 0.08, 0.75], 1.2, 0.6);
    parasols(box, [
      [2, 0.05, -1.4, 0xff9a78],
      [1.3, 0.05, -2.05, ROSE],
    ]);
  });
}
