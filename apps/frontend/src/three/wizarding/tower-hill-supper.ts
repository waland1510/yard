import * as THREE from 'three';
import { DRUM } from '../front-shapes';
import { lathed } from '../lathe';
import type { UvRect } from '../mesh-batch';
import type { Painter } from '../street-atlas';
import { lit, type Point, type StreetKit } from '../street-kit';

const BOWL = lathed(
  [
    [1, 0],
    [1.02, 0.08],
    [0.86, 0.5],
    [0.9, 0.58],
    [0.8, 0.6],
    [0.74, 0.46],
    [0, 0.4],
  ],
  28
);
const HELM = lathed(
  [
    [0.21, 0],
    [0.23, 0.26],
    [0.2, 0.42],
    [0.1, 0.53],
    [0, 0.56],
  ],
  14
);
const [BONE, STEEL, PEWTER] = [0xe2d3b2, 0x7c8494, 0x4a4550];

export const bowlName: Painter = (ctx, glow, w, h) => {
  ctx.fillStyle = '#5a2436';
  ctx.fillRect(0, 0, w, h);
  for (const layer of [ctx, glow]) {
    layer.fillStyle = '#f0cd86';
    layer.textAlign = 'center';
    layer.textBaseline = 'middle';
    layer.font = `700 ${h * 0.66}px Georgia, serif`;
    layer.fillText('GOOD GIRL', w / 2, h * 0.54, w * 0.9);
    layer.globalAlpha = 0.3;
  }
};

function bone(kit: StreetKit, from: Point, to: Point, thick: number) {
  kit.rod('trim', BONE, from, to, thick);
  const across = new THREE.Vector3(to[0] - from[0], to[1] - from[1], to[2] - from[2]).normalize();
  for (const [x, y, z] of [from, to])
    for (const side of [-1, 1])
      kit.ball(
        'trim',
        BONE,
        [x - across.y * side * thick * 1.1, y + across.x * side * thick * 1.1, z],
        [thick * 1.5, thick * 1.5, thick * 1.5]
      );
}

/** The dragon's bowl, licked clean but for the bones and one knight's helmet. */
export function supper(kit: StreetKit, name: UvRect) {
  kit.shape(BOWL, 'trim', PEWTER, [0, 0, 0], [0.92, 1, 0.92]);
  kit.slab('trim', 0xb8963e, [0, 0.25, 0.87], [1.02, 0.31, 0.03]);
  kit.pane(name, 0, 0.12, 0.89, 0.96, 0.26);
  bone(kit, [-0.55, 0.45, -0.1], [0.05, 1.3, 0.05], 0.075);
  bone(kit, [0.5, 0.5, 0.25], [-0.2, 0.68, 0.4], 0.06);
  bone(kit, [0.1, 0.5, -0.3], [0.62, 1.05, -0.2], 0.06);
  const [x, y, z] = [0.32, 0.56, 0.34];
  kit.shape(HELM, 'trim', STEEL, [x, y, z], [1, 1, 1], [0.12, 0, -0.35]);
  kit.shape(DRUM, 'trim', 0x14121a, [x + 0.09, y + 0.25, z + 0.02], [0.226, 0.05, 0.226], [0.12, 0, -0.35]);
  kit.slab('trim', 0xb8963e, [x + 0.09, y + 0.24, z + 0.24], [0.045, 0.46, 0.04], [0, 0, -0.35]);
  kit.ball('trim', 0xa83248, [x + 0.24, y + 0.62, z - 0.05], [0.09, 0.2, 0.14]);
}

/** A lantern on a post, so that nobody walks into the notice in the dark. */
export function postLantern(kit: StreetKit, [x, y, z]: Point) {
  kit.slab('trim', 0x2a2126, [x, y + 0.3, z], [0.24, 0.05, 0.24]);
  kit.slab('trim', 0x2a2126, [x, y, z], [0.24, 0.05, 0.24]);
  kit.slab('glow', lit(0xffb250, 2.4), [x, y + 0.15, z], [0.15, 0.25, 0.15]);
}
