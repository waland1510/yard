import * as THREE from 'three';
import { heart, SWEETS } from '../confections';
import { parasol } from '../dream-props';
import { DISC, DRUM } from '../front-shapes';
import type { UvRect } from '../mesh-batch';
import { bankHeight } from '../park-bank';
import { ARCH_SPAN, BRIDGE_DISTANCE } from '../serpentine';
import type { Painter } from '../street-atlas';
import { BULB, type Point, type StreetKit, tinted } from '../street-kit';
import { bead } from './blooms';
import { sitter } from './hyde-park-people';
import { bow } from './ribbon-bow';
import { cream, plate, puck, sundae } from './tableware';

type Rng = () => number;

const [HOT, WHITE, GOLD, PEARLY] = [0xff4f9f, 0xffffff, 0xf0bd55, 0xf3a3cb];
const RUG_LIFT = 0.05;

function bridgeEnds(kit: StreetKit) {
  const [middle, deep] = [-49.75, 6.7];
  for (const side of [-1, 1]) {
    const end = side * (2.5 * ARCH_SPAN + 0.95);
    kit.box('trim', PEARLY, [end, -0.6, middle], [2, 7.9, deep]);
    kit.box('trim', WHITE, [end, 7.3, middle], [2.4, 0.3, deep + 0.4]);
    kit.box('trim', HOT, [end, 5.2, middle], [2.12, 0.24, deep + 0.12]);
    for (const z of [middle - deep / 2 + 0.7, middle + deep / 2 - 0.7]) {
      kit.box('trim', PEARLY, [end, 7.6, z], [1, 1.1, 1]);
      kit.ball('trim', GOLD, [end, 9.1, z], [0.44, 0.44, 0.44]);
    }
    for (let i = 0; i < 4; i++) {
      const [x, tall] = [end + side * (1.8 + i * 1.6), 5.4 - i * 1.4];
      kit.box('trim', PEARLY, [x, -0.6, middle], [1.6, tall + 0.6, deep - 0.8]);
      kit.box('trim', WHITE, [x, tall, middle], [1.7, 0.2, deep - 0.6]);
    }
  }
}

/** Roses in swags from pier to pier. */
export function dressBridge(kit: StreetKit, rng: Rng) {
  const [face, top] = [0.55 - BRIDGE_DISTANCE, 5.55];
  for (let i = -2; i <= 2; i++) {
    const [middle, count] = [i * ARCH_SPAN, 22];
    for (let k = 0; k <= count; k++) {
      const u = (k / count) * 2 - 1;
      const [size, spin] = [0.2 + 0.14 * rng(), rng() * 6];
      if (!kit.fine && k % 2) continue;
      const y = top - 1.25 * (1 - u * u);
      const colour = k % 5 === 0 ? WHITE : k % 3 ? 0xff7fb8 : 0xffd3e4;
      const at: Point = [middle + u * (ARCH_SPAN / 2 - 0.6), y, face];
      bead(kit, 'trim', colour, at, kit.fine ? size : size * 1.5, spin);
    }
    if (Math.abs(i) < 2) bow(kit, [middle + ARCH_SPAN / 2, 5.5, face + 0.35], 0.9, HOT);
  }
  bow(kit, [-1.5 * ARCH_SPAN, 5.5, face + 0.35], 0.9, HOT);
  bridgeEnds(kit);
}

export const gingham: Painter = (ctx, _, w, h) => {
  ctx.fillStyle = '#fffafa';
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = 'rgba(255, 79, 159, 0.5)';
  const check = w / 12;
  for (let i = 0; i < 12; i += 2) {
    ctx.fillRect(i * check, 0, check, h);
    ctx.fillRect(0, i * check, w, check);
  }
};

function tieredCake(kit: StreetKit, [x, y, z]: Point) {
  puck(kit, GOLD, [x, y, z], 0.17, 0.03);
  puck(kit, GOLD, [x, y + 0.03, z], 0.05, 0.16);
  plate(kit, WHITE, [x, y + 0.18, z], 0.45, 0.07);
  let foot = y + 0.215;
  for (const [i, r] of [0.36, 0.26, 0.16].entries()) {
    puck(kit, [0xffb4d4, WHITE, 0xa8e6dc][i], [x, foot, z], r, 0.22);
    const drops = kit.fine ? 13 - i * 3 : 5;
    for (let k = 0; k < drops; k++) {
      const angle = (k / drops) * Math.PI * 2;
      const at: Point = [x + Math.cos(angle) * r * 0.86, foot + 0.215, z + Math.sin(angle) * r * 0.86];
      cream(kit, i === 1 ? HOT : WHITE, at, 0.05);
    }
    foot += 0.22;
  }
  heart(kit, [x, foot, z], 0.22, HOT);
}

const RUG = { wide: 2.7, deep: 2.2, turn: -0.4, cells: 8 };

function rug(kit: StreetKit, cloth: UvRect, x: number, z: number) {
  const { wide, deep, turn, cells } = RUG;
  const [s, c] = [Math.sin(turn), Math.cos(turn)];
  const lying = new THREE.PlaneGeometry(wide, deep, cells, cells).rotateX(-Math.PI / 2);
  const { position } = lying.attributes;
  for (let i = 0; i < position.count; i++) {
    const [dx, dz] = [position.getX(i), position.getZ(i)];
    const [wx, wz] = [x + dx * c + dz * s, z - dx * s + dz * c];
    position.setXYZ(i, wx, bankHeight(wx, wz) + RUG_LIFT, wz);
  }
  lying.computeVertexNormals();
  kit.shape(lying, 'cutout', WHITE, [0, 0, 0], [1, 1, 1], [0, 0, 0], cloth);
  lying.dispose();
}

export function picnic(kit: StreetKit, cloth: UvRect) {
  const [x, z] = kit.fine ? [-7.2, -12.1] : [-6.9, -11.7];
  const level = kit.fine ? bankHeight(x, z) + RUG_LIFT : 1;
  const turn = 0.42;
  const [s, c] = [Math.sin(turn), Math.cos(turn)];
  const on = (dx: number, dz: number): Point => {
    if (!kit.fine) return [dx, 0.01, dz];
    return [dx, bankHeight(x + dx * c + dz * s, z - dx * s + dz * c) + RUG_LIFT - level, dz];
  };
  if (kit.fine) rug(kit, cloth, x, z);
  kit.at(x, level, z, turn, () => {
    if (!kit.fine) kit.sheet('cutout', WHITE, [-1.65, 0, 1.25], [3.3, 0, 0], [0, 0, -2.5], WHITE, cloth);
    tieredCake(kit, on(0.2, 0.15));
    kit.at(-0.15, 0, -0.75, 0, () => parasol(kit, 0, 0, 1.55, [0xff8fc0, 0xfffaf4]));
    const feet = [
      [0.12, 0.08, 0.8],
      [-0.1, 0.08, 0.76],
    ] as const;
    sitter(kit, 0, on(-0.85, -0.2), 0.75, 0.04, { feet });
    sitter(kit, 4, on(0.95, -0.15), -0.6, 0.04, {
      feet,
      hands: [
        [0.4, 0.82, 0.3],
        [-0.14, 0.3, 0.3],
      ],
    });
    kit.at(...on(-0.6, 0.62), 0, () => {
      kit.box('solid', 0xe0ae6c, [0, 0, 0], [0.56, 0.32, 0.36]);
      if (kit.fine) for (const up of [0.07, 0.17, 0.27]) kit.box('solid', 0xb98348, [0, up, 0], [0.58, 0.022, 0.38]);
      kit.slab('solid', 0xe0ae6c, [0, 0.42, -0.24], [0.58, 0.34, 0.04], [-0.5, 0, 0]);
      kit.slab('trim', 0xff8fc0, [0, 0.33, 0.02], [0.5, 0.03, 0.3]);
    });
    for (const [i, [dx, dz]] of [
      [0.85, 0.62],
      [0.5, 0.86],
      [-0.08, 0.8],
    ].entries())
      sundae(kit, SWEETS[i + 2], SWEETS[i], on(dx, dz), 0.08);
  });
}

export const parkSign: Painter = (ctx, glow, w, h) => {
  ctx.fillStyle = '#ff5fa8';
  ctx.beginPath();
  ctx.roundRect(2, 2, w - 4, h - 4, 70);
  ctx.fill();
  ctx.strokeStyle = '#fff6ee';
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.roundRect(15, 15, w - 30, h - 30, 58);
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(176, 24, 98, 0.55)';
  ctx.font = "italic 700 104px 'Snell Roundhand', 'Brush Script MT', cursive";
  ctx.fillText('Hyde Park', w / 2 + 3, h * 0.38 + 5, w * 0.84);
  for (const layer of [ctx, glow]) {
    layer.textAlign = 'center';
    layer.textBaseline = 'middle';
    layer.fillStyle = layer === ctx ? '#ffffff' : '#7a5566';
    layer.font = "italic 700 104px 'Snell Roundhand', 'Brush Script MT', cursive";
    layer.fillText('Hyde Park', w / 2, h * 0.38, w * 0.84);
    layer.font = '700 32px Georgia, serif';
    layer.fillText('Swan rides all day long', w / 2, h * 0.67, w * 0.8);
    layer.font = 'italic 600 26px Georgia, serif';
    layer.fillText('No hurry. The swans pedal.', w / 2, h * 0.82, w * 0.8);
  }
};

export function signpost(kit: StreetKit, board: UvRect) {
  const [x, z] = [5.5, -7];
  kit.at(x, 0.32, z, Math.atan2(-x, -z), () => {
    for (const side of [-1, 1]) {
      kit.post('solid', WHITE, [side * 1.3, -0.5, -0.06], 0.07, 2.7);
      kit.shape(BULB, 'trim', GOLD, [side * 1.3, 2.32, -0.06], [0.11, 0.15, 0.11]);
      for (let i = 0; i < 8; i++)
        kit.shape(DRUM, 'solid', 0xff8fc0, [side * 1.3, -0.4 + i * 0.32, -0.06], [0.074, 0.13, 0.074]);
    }
    kit.shape(DISC, 'solid', tinted(HOT, 0.8), [0, 1.5, -0.05], [1.34, 0.72, 1], [0, Math.PI, 0]);
    kit.sheet('cutout', WHITE, [-1.24, 0.88, 0], [2.48, 0, 0], [0, 1.24, 0], WHITE, board);
    heart(kit, [0, 2.02, -0.03], 0.6, HOT);
    bow(kit, [-1.3, 2.1, 0.06], 0.3, 0xffd36e);
    bow(kit, [1.3, 2.1, 0.06], 0.3, 0xffd36e);
  });
}

const BLOSSOM = new THREE.Color(0xffb2de).multiplyScalar(2);

/** Weeping willows in blossom instead of leaf, and petals for the falling leaves. */
export function blossomTime(london: THREE.Group) {
  const [matrix, place, colour] = [new THREE.Matrix4(), new THREE.Vector3(), new THREE.Color()];
  london.traverse((part) => {
    if (!(part instanceof THREE.InstancedMesh)) return;
    if (part.count === 48 && part.instanceMatrix.usage === THREE.DynamicDrawUsage)
      for (let i = 0; i < part.count; i++) part.setColorAt(i, colour.set([0xffb7d3, 0xffffff, 0xff8fc0][i % 3]));
    if (part.name !== 'grove-leaves') return;
    for (let i = 0; i < part.count; i++) {
      part.getMatrixAt(i, matrix);
      place.setFromMatrixPosition(matrix);
      if (Math.abs(Math.abs(place.x) - 8.7) < 0.02 && Math.abs(matrix.getMaxScaleOnAxis() - 1.12) < 0.01)
        part.setColorAt(i, BLOSSOM);
    }
  });
}
