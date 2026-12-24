import * as THREE from 'three';
import { CONE, DISC, DRUM, FINE_RING } from '../front-shapes';
import { lathed } from '../lathe';
import type { UvRect } from '../mesh-batch';
import type { Painter } from '../street-atlas';
import { lit, type Point, type StreetKit } from '../street-kit';

const [BRASS, COPPER, IRON] = [0xc9963f, 0xa85f38, 0x2b2430];
const FRONT = -41.9;

export const DIAL = { x: 0, y: 9.1, z: FRONT, radius: 2.75 };
/** How far the needle turns either side of upright. */
const SWEEP = 2.05;
const MOODS = ['CALM', 'BUBBLY', 'LIVELY', 'RUN!'];

export const dialFace: Painter = (ctx, glow, w, h) => {
  const [x, y, r] = [w / 2, h / 2, w / 2];
  const tones = ['#5fae52', '#dcbf2c', '#e2832a', '#cf3526'];
  for (const layer of [ctx, glow]) {
    if (layer === glow) layer.globalAlpha = 0.62;
    layer.fillStyle = '#f0ddb0';
    layer.beginPath();
    layer.arc(x, y, r, 0, Math.PI * 2);
    layer.fill();
    layer.textAlign = 'center';
    MOODS.forEach((mood, i) => {
      const [from, to] = [i, i + 1].map((k) => -Math.PI / 2 - SWEEP + (k / MOODS.length) * SWEEP * 2);
      layer.strokeStyle = tones[i];
      layer.lineWidth = r * 0.3;
      layer.beginPath();
      layer.arc(x, y, r * 0.79, from + 0.02, to - 0.02);
      layer.stroke();
      layer.save();
      layer.translate(x, y);
      layer.rotate((from + to) / 2 + Math.PI / 2);
      layer.fillStyle = '#1c0e0a';
      layer.font = `700 ${r * 0.2}px Georgia, serif`;
      layer.fillText(mood, 0, -r * 0.73, r * 0.74);
      layer.restore();
    });
    layer.fillStyle = '#1c0e0a';
    layer.font = `italic 700 ${r * 0.19}px Georgia, serif`;
    layer.fillText('temper of', x, y + r * 0.46);
    layer.fillText('the brew', x, y + r * 0.66);
  }
};

const FLASK = lathed(
  [
    [0, -1],
    [0.55, -0.84],
    [0.92, -0.4],
    [1, 0],
    [0.9, 0.44],
    [0.52, 0.86],
    [0.3, 1.04],
    [0.28, 1.7],
    [0.38, 1.76],
  ],
  24
);

/** Light as seen through a round glass: dark at the rim, brightest low in the middle. */
function brew(kit: StreetKit, colour: number, radius: number) {
  const face = new THREE.CircleGeometry(1, kit.fine ? 28 : 14);
  const { position } = face.attributes;
  const tones = new Float32Array(position.count * 3);
  for (let i = 0; i < position.count; i++) {
    const level = Math.min(position.getY(i), 0.36);
    position.setY(i, level);
    const bright = i === 0 ? 1.5 : 0.42 + 0.3 * (level + 1) * 0.5;
    tones.fill(bright, i * 3, i * 3 + 3);
  }
  face.setAttribute('color', new THREE.BufferAttribute(tones, 3));
  const wide = radius * 0.93;
  kit.shape(face, 'pulse', lit(colour, 1.5), [0, 0, radius * 1.02], [wide, wide, 1]);
  kit.sheet('glow', lit(0xffffff, 1), [-wide * 0.9, wide * 0.34, radius * 1.03], [wide * 1.8, 0, 0], [0, 0.07, 0]);
  face.dispose();
}

export interface Flask {
  x: number;
  colour: number;
}

function flask(kit: StreetKit, { x, colour }: Flask, radius: number) {
  const y = 4.5 + 1.5 + radius;
  kit.at(x, y, FRONT + 0.4, 0, () => {
    kit.shape(FLASK, 'trim', 0x4a4560, [0, 0, 0], [radius, radius, radius]);
    brew(kit, colour, radius);
    kit.ball(
      'glow',
      lit(0xffffff, 1.3),
      [-radius * 0.45, radius * 0.5, radius * 1.03],
      [radius * 0.1, radius * 0.2, 0.02]
    );
    kit.shape(
      FINE_RING,
      'trim',
      BRASS,
      [0, -radius * 0.62, 0],
      [radius * 0.86, radius * 0.86, 1.6],
      [Math.PI / 2, 0, 0]
    );
    for (const angle of [-0.9, 0.9, Math.PI]) {
      const foot: Point = [Math.sin(angle) * radius, -radius - 1.45, Math.cos(angle) * radius * 0.7];
      kit.rod(
        'trim',
        BRASS,
        [Math.sin(angle) * radius * 0.86, -radius * 0.62, Math.cos(angle) * radius * 0.8],
        foot,
        0.08
      );
    }
    kit.shape(DRUM, 'trim', IRON, [0, -radius - 1.45, 0.2], [0.34, 0.5, 0.34]);
    kit.shape(CONE, 'offbeat', lit(0xff9a3a, 2), [0, -radius - 0.95, 0.2], [0.24, 0.85, 0.24]);
    kit.shape(DRUM, 'trim', BRASS, [0, radius * 1.6, 0], [radius * 0.42, 0.36, radius * 0.42]);
  });
  return y + radius * 1.76;
}

function pipe(kit: StreetKit, points: readonly Point[], thick: number, colour: number) {
  points.forEach((point, i) => {
    const next = points[i + 1];
    if (next) kit.rod('trim', colour, point, next, thick);
    kit.ball('trim', colour, point, [thick * 1.3, thick * 1.3, thick * 1.3]);
  });
}

/** Glass, brass and one very honest gauge, where the lights used to be thrown. */
export function apparatus(kit: StreetKit, flasks: readonly Flask[], face: UvRect) {
  for (const [i, each] of flasks.entries()) {
    const radius = i % 3 ? 1.5 : 1.75;
    const top = flask(kit, each, radius);
    const side = Math.sign(each.x);
    pipe(
      kit,
      [
        [each.x, top, FRONT + 0.4],
        [each.x, 13.2 - (i % 3 ? 0.9 : 0), FRONT + 0.4],
        [side * 2.4, 13.2 - (i % 3 ? 0.9 : 0), FRONT + 0.4],
      ],
      0.17,
      i % 3 ? COPPER : BRASS
    );
    pipe(
      kit,
      [
        [side * 2.4, 12.3, FRONT + 0.4],
        [side * 2.4, 16, FRONT + 0.4],
        [side * 2.4, 17.6, -44.2],
      ],
      0.24,
      BRASS
    );
    if (kit.fine) kit.shape(FINE_RING, 'trim', 0xa8322c, [side * 4.6, 12.75, FRONT + 0.75], [0.42, 0.42, 0.9]);
  }
  const { x, y, z, radius } = DIAL;
  kit.shape(DRUM, 'trim', IRON, [x, y, z - 0.6], [radius * 1.08, 0.9, radius * 1.08], [Math.PI / 2, 0, 0]);
  kit.shape(FINE_RING, 'trim', BRASS, [x, y, z + 0.32], [radius * 1.04, radius * 1.04, 3]);
  kit.pane(face, x, y - radius, z + 0.34, radius * 2, radius * 2);
  if (kit.fine)
    for (let i = 0; i < 12; i++) {
      const angle = (i * Math.PI) / 6;
      kit.ball(
        'trim',
        0xe8c070,
        [x + Math.sin(angle) * radius * 1.05, y + Math.cos(angle) * radius * 1.05, z + 0.55],
        [0.11, 0.11, 0.11]
      );
    }
}

export function needle(kit: StreetKit) {
  kit.shape(CONE, 'solid', 0x5a1420, [0, -0.35, 0], [0.17, 1.85, 0.05]);
  kit.shape(DISC, 'solid', BRASS, [0, 0, 0.07], [0.3, 0.3, 1]);
}

/** It dawdles between bubbly and lively, and now and then looks at the last word on the dial. */
export function temper(t: number) {
  const fright = Math.max(0, Math.sin(t * 0.31 + 0.4)) ** 6;
  const mood = 0.18 + 0.32 * Math.sin(t * 0.5) + 0.05 * Math.sin(t * 7.3);
  return -SWEEP * (mood * (1 - fright) + (0.84 + 0.05 * Math.sin(t * 23)) * fright);
}
