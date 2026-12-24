import * as THREE from 'three';
import { bow } from '../confections';
import { tiledDome } from '../dream-props';
import { made, type Quad } from '../front-shapes';
import type { UvRect } from '../mesh-batch';
import type { Painter } from '../street-atlas';
import type { Point, StreetKit } from '../street-kit';

const [ROUND, TALL] = [3.7, 4.6];
const [PINK, DEEP, CREAM, FLAPS] = [0xff7ab8, 0xe23f8f, 0xfff0e2, 0xff4f9e];

export const tweed: Painter = (ctx, _, w, h) => {
  ctx.fillStyle = '#ff9fcb';
  ctx.fillRect(0, 0, w, h);
  const check = w / 6;
  for (let i = 0; i < 6; i++) {
    ctx.fillStyle = 'rgba(214, 52, 132, 0.5)';
    if (i % 2) {
      ctx.fillRect(i * check, 0, check, h);
      ctx.fillRect(0, i * check, w, check);
    }
    ctx.fillStyle = 'rgba(255, 246, 236, 0.85)';
    ctx.fillRect(i * check + check * 0.44, 0, check * 0.1, h);
    ctx.fillRect(0, i * check + check * 0.44, w, check * 0.1);
  }
};

/** One brim, reaching out along z from a crown of radius 1. */
function brim(reach: number, spread: number, droop: number, under: boolean) {
  const steps = 16;
  const at = (i: number, out: number): Point => {
    const share = (i / steps) * 2 - 1;
    const angle = share * spread;
    const long = 1 + out * reach * Math.sqrt(Math.max(0, 1 - share * share));
    const fall = out * droop * (1 - share * share) + 0.05 * share * share;
    return [Math.sin(angle) * long, -fall - (under ? 0.028 : 0), Math.cos(angle) * long];
  };
  const quads: Quad[] = [];
  for (let i = 0; i < steps; i++)
    for (const [a, b] of [
      [0, 0.5],
      [0.5, 1],
    ]) {
      const face: Quad = [at(i, b), at(i + 1, b), at(i + 1, a), at(i, a)];
      quads.push(under ? [face[1], face[0], face[3], face[2]] : face);
    }
  return made(quads, ([x, , z]) => [x, z]);
}

const PEAK = [brim(0.62, 1.15, 0.2, false), brim(0.62, 1.15, 0.2, true)];
/** Tied up over the crown, from one ear to the other. */
const FLAP = (() => {
  const steps = 12;
  const at = (i: number, side: number): Point => {
    const up = (i / steps) * Math.PI * 0.47;
    const wide = 0.52 * Math.cos(up * 0.72) * (i === 0 ? 0.92 : 1);
    const out = 1.045;
    return [Math.cos(up) * out, Math.sin(up) * out, side * wide * (0.4 + 0.6 * Math.cos(up))];
  };
  const quads = Array.from({ length: steps }, (_, i): Quad => [at(i, 1), at(i, -1), at(i + 1, -1), at(i + 1, 1)]);
  return made(quads, ([, y, z]) => [z + 0.5, y]);
})();

/** A deerstalker for a house. */
export function deerstalker(kit: StreetKit, cloth: UvRect, [x, y, z]: Point, yaw: number, nod: number) {
  kit.at(x, y, z, 0, () =>
    kit.within(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(nod, yaw, 0, 'XYZ')), () => {
      tiledDome(kit, cloth, [0, 0, 0], ROUND, TALL, 0xffffff);
      for (const turn of [0, Math.PI]) {
        kit.shape(PEAK[0], 'solid', PINK, [0, 0.12, 0], [ROUND, ROUND, ROUND], [0, turn, 0]);
        kit.shape(PEAK[1], 'trim', DEEP, [0, 0.12, 0], [ROUND, ROUND, ROUND], [0, turn, 0]);
      }
      for (const side of [0, Math.PI]) kit.shape(FLAP, 'solid', FLAPS, [0, 0, 0], [ROUND, TALL, ROUND], [0, side, 0]);
      const band = 28;
      for (let i = 0; i < band; i++) {
        const [a, b] = [i, i + 1].map((k) => (k / band) * Math.PI * 2);
        const [r, s] = [ROUND * 1.03, 0.42];
        kit.sheet(
          'trim',
          DEEP,
          [Math.sin(a) * r, -0.06, Math.cos(a) * r],
          [(Math.sin(b) - Math.sin(a)) * r, 0, (Math.cos(b) - Math.cos(a)) * r],
          [0, s, 0]
        );
      }
      bow(kit, [0, TALL * 1.07, 0.3], 1.9, 0xff2f8d);
      kit.ball('trim', CREAM, [0, TALL * 1.08, 0.62], [0.2, 0.2, 0.2]);
    })
  );
}
