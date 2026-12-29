import * as THREE from 'three';
import { WHOLE } from '../court-kit';
import type { UvRect } from '../mesh-batch';
import { limb } from '../stagecraft/bank-limb';
import type { Painter } from '../street-atlas';
import { bevelled } from '../street-furniture';
import type { Point, StreetKit } from '../street-kit';
import { petal } from '../wizard-blooms';
import { inlaid } from '../wizard-lathe';
import { glassLantern } from '../wizard-props';

const [BONE, PEWTER, BRASS] = [0xe2d3b2, 0x4a4550, 0xb8963e];

const BOWL = inlaid(
  [
    [1, 0, 0x35313c],
    [1.03, 0.03, 0x5a5462],
    [1.02, 0.09, PEWTER],
    [0.93, 0.13, 0x3b3742],
    [0.88, 0.32, PEWTER],
    [0.88, 0.5, 0x5e5866],
    [0.93, 0.565, 0x8d8698],
    [0.93, 0.6, 0xa49caf],
    [0.885, 0.615, 0x8d8698],
    [0.84, 0.59, 0x6e6778],
    [0.8, 0.5, PEWTER],
    [0.7, 0.42, 0x4e4a56],
    [0.4, 0.375, 0x716a7c],
    [0, 0.365, 0x7d7689],
  ],
  30
);
const [STEEL, GLEAM, DARK] = [0x7c8494, 0xb4bccb, 0x14121a];
const HELM = inlaid(
  [
    [0, 0.07, DARK],
    [0.165, 0.05, DARK],
    [0.2, 0, 0x4d5462],
    [0.235, -0.012, STEEL],
    [0.24, 0.01, GLEAM],
    [0.215, 0.03, STEEL],
    [0.2, 0.08, 0x646c7b],
    [0.222, 0.2, STEEL],
    [0.226, 0.3, STEEL],
    [0.212, 0.42, STEEL],
    [0.165, 0.53, GLEAM],
    [0.09, 0.595, GLEAM],
    [0.03, 0.612, STEEL],
    [0.028, 0.65, BRASS],
    [0, 0.655, BRASS],
  ],
  18
);
const VISOR = new THREE.CylinderGeometry(0.238, 0.232, 1, 12, 1, true, -1.25, 2.5);
const PLUME = petal({ long: 0.46, wide: 0.13, cup: 0.03, curl: 0.2, belly: 0.7, point: 0.6, rows: 5 });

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
  const run = new THREE.Vector3(to[0] - from[0], to[1] - from[1], to[2] - from[2]);
  const at = (t: number, r: number) =>
    [from[0] + run.x * t, from[1] + run.y * t, from[2] + run.z * t, thick * r] as const;
  const shaft = limb([at(0, 1.25), at(0.14, 0.92), at(0.5, 0.72), at(0.86, 0.92), at(1, 1.25)], {
    sides: 8,
    steps: 10,
  });
  kit.shape(shaft, 'trim', BONE, [0, 0, 0], WHOLE);
  shaft.dispose();
  const across = new THREE.Vector3(-run.y, run.x, run.z * 0.2).normalize();
  for (const [end, way] of [
    [from, -1],
    [to, 1],
  ] as const)
    for (const side of [-1, 1]) {
      const knob = new THREE.Vector3(...end)
        .addScaledVector(across, side * thick * 0.95)
        .addScaledVector(run, (way * thick * 0.25) / run.length());
      kit.ball('trim', BONE, [knob.x, knob.y, knob.z], [thick * 1.3, thick * 1.3, thick * 1.3]);
    }
}

function helmet(kit: StreetKit) {
  kit.shape(HELM, 'trim', 0xffffff, [0, 0, 0], WHOLE);
  for (const [y, tall, colour] of [
    [0.24, 0.05, DARK],
    [0.13, 0.022, DARK],
    [0.1, 0.022, DARK],
  ])
    kit.shape(VISOR, 'trim', colour, [0, y + tall / 2, 0], [1, tall, 1]);
  for (const y of [0.225, 0.302]) kit.shape(VISOR, 'trim', BRASS, [0, y, 0], [1.016, 0.018, 1.016]);
  kit.slab('trim', BRASS, [0, 0.235, 0.236], [0.04, 0.4, 0.02]);
  for (const side of [-1, 1]) {
    kit.ball('trim', BRASS, [side * 0.228, 0.262, 0.03], [0.022, 0.036, 0.036]);
    for (const z of [0.12, -0.1])
      kit.ball('trim', GLEAM, [side * Math.sqrt(0.2 ** 2 - z * z), 0.085, z], [0.012, 0.012, 0.012]);
  }
  for (const [turn, lean, long, colour] of [
    [Math.PI, 0.5, 1, 0xa83248],
    [Math.PI - 0.5, 0.75, 0.82, 0x8e2a40],
    [Math.PI + 0.5, 0.8, 0.8, 0xc04a5c],
    [Math.PI + 0.1, 1.1, 0.7, 0x7a2236],
  ])
    kit.at(0, 0.63, 0, turn, () => kit.shape(PLUME, 'trim', colour, [0, 0, 0], [long, long, long], [lean, 0, 0]));
}

/** The dragon's bowl, licked clean but for the bones and one knight's helmet. */
export function supper(kit: StreetKit, name: UvRect) {
  kit.shape(BOWL, 'trim', 0xffffff, [0, 0, 0], [0.92, 1, 0.92]);
  kit.shape(bevelled(1.02, 0.31, 0.04, 0.012), 'trim', BRASS, [0, 0.27, 0.865], WHOLE);
  kit.pane(name, 0, 0.14, 0.887, 0.96, 0.26);
  bone(kit, [-0.55, 0.47, -0.1], [0.05, 1.3, 0.05], 0.066);
  bone(kit, [0.5, 0.5, 0.25], [-0.2, 0.62, 0.42], 0.054);
  bone(kit, [0.1, 0.5, -0.3], [0.62, 1.05, -0.2], 0.054);
  if (!kit.fine) {
    kit.shape(HELM, 'trim', 0xffffff, [0.32, 0.5, 0.34], WHOLE, [0.12, 0, -0.35]);
    return;
  }
  const lying = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(0.3, 0.5, -0.4)).setPosition(0.3, 0.5, 0.3);
  kit.within(lying, () => helmet(kit));
}

/** A lantern on a post, so that nobody walks into the notice in the dark. */
export function postLantern(kit: StreetKit, [x, y, z]: Point) {
  glassLantern(kit, [x, y + 0.54, z], 0xffb250, 1, kit.fine);
}
