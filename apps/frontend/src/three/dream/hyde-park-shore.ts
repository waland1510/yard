import * as THREE from 'three';
import { bow, heart, SWEETS } from '../confections';
import { parasol } from '../dream-props';
import { CONE, DISC, DRUM } from '../front-shapes';
import type { UvRect } from '../mesh-batch';
import { bankHeight } from '../park-bank';
import { ARCH_SPAN, BRIDGE_DISTANCE } from '../serpentine';
import type { Painter } from '../street-atlas';
import { BULB, type Point, type StreetKit, tinted } from '../street-kit';
import { sitter } from './hyde-park-people';

type Rng = () => number;

const [HOT, WHITE, GOLD] = [0xff4f9f, 0xffffff, 0xf0bd55];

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
      kit.bud('trim', colour, [middle + u * (ARCH_SPAN / 2 - 0.6), y, face], kit.fine ? size : size * 1.5, spin);
    }
    if (Math.abs(i) < 2) bow(kit, [middle + ARCH_SPAN / 2, 5.5, face + 0.35], 0.9, HOT);
  }
  bow(kit, [-1.5 * ARCH_SPAN, 5.5, face + 0.35], 0.9, HOT);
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

function tieredCake(kit: StreetKit, x: number, z: number) {
  kit.shape(DRUM, 'trim', GOLD, [x, 0.02, z], [0.12, 0.2, 0.12]);
  kit.shape(DISC, 'trim', WHITE, [x, 0.23, z], [0.44, 0.44, 1], [-Math.PI / 2, 0, 0]);
  let foot = 0.23;
  for (const [i, r] of [0.36, 0.26, 0.16].entries()) {
    kit.shape(DRUM, 'trim', [0xffb4d4, WHITE, 0xa8e6dc][i], [x, foot, z], [r, 0.22, r]);
    kit.shape(DISC, 'trim', 0xfff4ee, [x, foot + 0.221, z], [r, r, 1], [-Math.PI / 2, 0, 0]);
    const drops = kit.fine ? 9 : 5;
    for (let k = 0; k < drops; k++) {
      const angle = (k / drops) * Math.PI * 2;
      kit.bud('trim', i === 1 ? HOT : WHITE, [x + Math.cos(angle) * r, foot + 0.2, z + Math.sin(angle) * r], 0.05, k);
    }
    foot += 0.22;
  }
  heart(kit, [x, foot, z], 0.22, HOT);
}

export function picnic(kit: StreetKit, cloth: UvRect) {
  const [x, z] = [-6.9, -11.7];
  const level = kit.fine ? bankHeight(x, z) + 0.1 : 1;
  const turn = 0.42;
  const ground = (dx: number, dz: number): Point => {
    if (!kit.fine) return [dx, 0, dz];
    const [s, c] = [Math.sin(turn), Math.cos(turn)];
    return [dx, bankHeight(x + dx * c + dz * s, z - dx * s + dz * c) + 0.1 - level, dz];
  };
  kit.at(x, level, z, turn, () => {
    const [wide, deep, cells] = [3.3, 2.5, kit.fine ? 6 : 1];
    const [u0, v0, u1, v1] = cloth;
    for (let i = 0; i < cells; i++)
      for (let k = 0; k < cells; k++) {
        const corner = (a: number, b: number) => ground((a / cells - 0.5) * wide, (0.5 - b / cells) * deep);
        const [p, q, r] = [corner(i, k), corner(i + 1, k), corner(i, k + 1)];
        const [u, v] = [(u1 - u0) / cells, (v1 - v0) / cells];
        kit.sheet(
          'cutout',
          WHITE,
          p,
          [q[0] - p[0], q[1] - p[1], q[2] - p[2]],
          [r[0] - p[0], r[1] - p[1], r[2] - p[2]],
          WHITE,
          [u0 + i * u, v0 + k * v, u0 + (i + 1) * u, v0 + (k + 1) * v]
        );
      }
    tieredCake(kit, 0.2, 0.15);
    kit.at(-0.15, 0, -0.75, 0, () => parasol(kit, 0, 0, 1.55, [0xff8fc0, 0xfffaf4]));
    sitter(kit, 0, [-0.95, 0, -0.25], 0.75, 0.04, {
      feet: [
        [0.12, 0.08, 0.8],
        [-0.1, 0.08, 0.76],
      ],
    });
    sitter(kit, 4, [1.08, 0, -0.2], -0.6, 0.04, {
      feet: [
        [0.12, 0.08, 0.8],
        [-0.1, 0.08, 0.76],
      ],
      hands: [
        [0.4, 0.82, 0.3],
        [-0.14, 0.3, 0.3],
      ],
    });
    kit.box('solid', 0xe0ae6c, [-0.62, 0.02, 0.72], [0.56, 0.32, 0.36]);
    kit.slab('solid', 0xe0ae6c, [-0.62, 0.44, 0.52], [0.58, 0.34, 0.04], [-0.5, 0, 0]);
    for (const [i, [dx, dz]] of [
      [0.85, 0.62],
      [0.5, 0.86],
      [-0.12, 0.8],
    ].entries()) {
      kit.shape(DISC, 'trim', WHITE, [dx, 0.03, dz], [0.14, 0.14, 1], [-Math.PI / 2, 0, 0]);
      kit.shape(CONE, 'trim', SWEETS[i + 2], [dx, 0.17, dz], [0.08, -0.13, 0.08]);
      kit.ball('trim', SWEETS[i], [dx, 0.18, dz], [0.08, 0.07, 0.08]);
    }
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
