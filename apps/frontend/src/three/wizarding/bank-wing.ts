import * as THREE from 'three';
import { CONE } from '../front-shapes';
import { modelled } from '../modelled';
import type { Joint } from '../stagecraft/bank-limb';
import type { Point, StreetKit } from '../street-kit';
import { flesh, HORN } from './bank-dragon';

const [ROOT, EDGE, VEIN] = [0x64141f, 0xc4622f, 0x2c0a14].map((tone) => new THREE.Color(tone));
const tone = new THREE.Color();

interface Bones {
  shoulder: Point;
  elbow: Point;
  wrist: Point;
  tips: readonly Point[];
  hip: Point;
}

const WING: Bones = {
  shoulder: [0, 0, 0],
  elbow: [1.5, 1.55, -0.5],
  wrist: [3.05, 2.25, -0.1],
  tips: [
    [7.3, 2.15, -0.9],
    [6.7, 0.1, -0.7],
    [5.2, -1.2, -0.6],
    [3.4, -1.55, -0.9],
  ],
  hip: [0.15, -1.15, -1.5],
};

type Line = readonly [Point, Point, Point];
const on = ([a, b, c]: Line, u: number, axis: 0 | 1 | 2) =>
  (1 - u) ** 2 * a[axis] + 2 * u * (1 - u) * b[axis] + u ** 2 * c[axis];

/** Skin between two bones, slack in the middle and scalloped along its free edge. */
function membrane(kit: StreetKit, a: Line, b: Line, fine: boolean) {
  const [rows, columns] = fine ? [9, 7] : [4, 3];
  const skin = new THREE.PlaneGeometry(1, 1, columns, rows);
  const { position } = skin.attributes;
  const tones = new Float32Array(position.count * 3);
  for (let i = 0; i < position.count; i++) {
    const [v, along] = [position.getX(i) + 0.5, position.getY(i) + 0.5];
    const hang = Math.sin(v * Math.PI);
    const u = along * (1 - 0.24 * hang ** 0.8);
    const at = ([0, 1, 2] as const).map((axis) => on(a, u, axis) * (1 - v) + on(b, u, axis) * v);
    position.setXYZ(i, at[0], at[1], at[2] - hang * u * 0.42);
    tone.lerpColors(ROOT, EDGE, u ** 1.4).lerp(VEIN, (1 - hang) ** 3 * 0.55);
    tone.multiplyScalar(0.92 + 0.12 * Math.sin(u * 23 + v * 9)).toArray(tones, i * 3);
  }
  skin.setAttribute('color', new THREE.BufferAttribute(tones, 3));
  skin.computeVertexNormals();
  kit.shape(skin, 'solid', 0xffffff, [0, 0, 0], [1, 1, 1]);
  skin.dispose();
}

export const dragonWing = (side: 1 | -1, fine: boolean) =>
  modelled((kit) => {
    const flip = ([x, y, z]: Point): Point => [x * side, y, z];
    const [shoulder, elbow, wrist, hip] = [WING.shoulder, WING.elbow, WING.wrist, WING.hip].map(flip);
    const fingers = WING.tips.map(flip).map((tip): Line => {
      const bulge: Point = [
        (wrist[0] + tip[0]) / 2 + side * 0.3,
        (wrist[1] + tip[1]) / 2 + 0.55,
        (wrist[2] + tip[2]) / 2 + 0.2,
      ];
      return [wrist, bulge, tip];
    });
    flesh(
      kit,
      fine,
      [
        [...shoulder, 0.34],
        [...elbow, 0.2],
        [...wrist, 0.16],
      ],
      1.3
    );
    kit.shape(CONE, 'solid', HORN, wrist, [0.13, 0.7, 0.13], [0.35, 0, side * -0.2]);
    for (const line of fingers) {
      const joints = [0, 0.33, 0.66, 1].map(
        (u): Joint => [on(line, u, 0), on(line, u, 1), on(line, u, 2), 0.115 - u * 0.09]
      );
      flesh(kit, fine, joints);
    }
    for (let i = 1; i < fingers.length; i++) membrane(kit, fingers[i - 1], fingers[i], fine);
    const body: Line = [shoulder, [side * 0.1, -0.5, -0.7], hip];
    membrane(kit, fingers[3], body, fine);
    membrane(kit, [shoulder, [side * 0.7, 0.75, -0.25], elbow], [shoulder, [side * 1.4, 1, 0], wrist], fine);
  });
