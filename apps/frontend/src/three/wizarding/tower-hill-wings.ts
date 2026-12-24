import * as THREE from 'three';
import { CONE } from '../front-shapes';
import type { Point, StreetKit } from '../street-kit';

interface Wing {
  shoulder: Point;
  wrist: Point;
  /** From the outermost finger to where the skin meets the flank. */
  fingers: readonly Point[];
}

const WINGS: readonly Wing[] = [
  {
    shoulder: [-3.4, 13.4, -28.4],
    wrist: [-8.4, 21.6, -29.6],
    fingers: [
      [-20.4, 18.4, -31.4],
      [-18.8, 13.4, -30.8],
      [-14.8, 10.4, -30.2],
      [-9.6, 10.4, -29.8],
      [-4.4, 12.6, -29.4],
    ],
  },
  {
    shoulder: [4.2, 13.2, -28.4],
    wrist: [10, 20.8, -29.8],
    fingers: [
      [20.6, 19.4, -31.6],
      [19.6, 13.8, -31],
      [16, 10.4, -30.4],
      [11, 10.2, -30],
      [5.4, 12.4, -29.4],
    ],
  },
];
const BONE = 0x1f4236;
const SKIN = 0x5b3238;

/** The skin between two fingers hangs back from the line between their tips. */
function web(kit: StreetKit, wrist: Point, from: Point, to: Point) {
  const [columns, rows] = kit.fine ? [7, 8] : [3, 4];
  const skin = new THREE.PlaneGeometry(1, 1, columns, rows);
  const { position, uv } = skin.attributes;
  const tones = new Float32Array(position.count * 3);
  for (let i = 0; i < position.count; i++) {
    const [u, v] = [uv.getX(i), 1 - uv.getY(i)];
    const slack = Math.sin(u * Math.PI);
    const reach = v * (1 - slack * 0.2 * v);
    const at = [0, 1, 2].map((axis) => wrist[axis] + (from[axis] + (to[axis] - from[axis]) * u - wrist[axis]) * reach);
    position.setXYZ(i, at[0], at[1], at[2] - slack * v * 0.55);
    const tone = 0.62 + slack * 0.55 * v + 0.1 * Math.sin(v * 23 + u * 5);
    tones.set([tone * 1.05, tone, tone * 0.94], i * 3);
  }
  skin.setAttribute('color', new THREE.BufferAttribute(tones, 3));
  skin.computeVertexNormals();
  kit.shape(skin, 'solid', SKIN, [0, 0, 0], [1, 1, 1]);
  skin.dispose();
}

const nearer = ([x, y, z]: Point): Point => [x, y, z + 0.08];

export function dragonWings(kit: StreetKit) {
  for (const { shoulder, wrist, fingers } of WINGS) {
    kit.rod('solid', BONE, shoulder, wrist, 0.3);
    kit.ball('solid', BONE, wrist, [0.36, 0.36, 0.36]);
    kit.shape(CONE, 'solid', 0xd9c7a0, [wrist[0], wrist[1] + 0.2, wrist[2]], [0.13, 0.95, 0.13], [0.3, 0, 0]);
    fingers.forEach((tip, i) => {
      if (i < fingers.length - 1) kit.rod('solid', BONE, nearer(wrist), nearer(tip), 0.13 - i * 0.015);
      const next = fingers[i + 1];
      if (next) web(kit, wrist, tip, next);
    });
  }
}
