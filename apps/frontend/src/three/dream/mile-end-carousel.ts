import * as THREE from 'three';
import { STAR } from '../confections';
import { CONE, DISC, DRUM } from '../front-shapes';
import type { Holder } from '../stagecraft/mile-end-cage';
import { BULB, lit, StreetKit, tinted } from '../street-kit';
import { loft, PAPER_HEART, type Rib } from './hyde-park-loft';

const [HOT, PINK, BLUSH, CREAM, MINT, GOLD] = [0xff4f9f, 0xff9cc8, 0xffd3e4, 0xfffaf2, 0xa8e6dc, 0xf0bd55];
const BULBS = lit(0xfff0c4, 1.5);
const GORES = 16;

const ROOF = [
  [1.17, 0],
  [1, 0.13],
  [0.74, 0.36],
  [0.44, 0.63],
  [0.2, 0.86],
  [0.12, 1],
] as const;

function deck(kit: StreetKit, r: number, y: number) {
  const reach = r * 1.09;
  kit.shape(DRUM, 'trim', HOT, [0, y - 0.5, 0], [reach, 0.5, reach]);
  kit.shape(DRUM, 'trim', GOLD, [0, y - 0.08, 0], [reach * 1.012, 0.16, reach * 1.012]);
  for (let i = 0; i < GORES * 2; i++) {
    const turn = ((i + 0.5) / (GORES * 2)) * Math.PI * 2;
    const [s, c] = [Math.sin(turn), Math.cos(turn)];
    if (i % 2 === 0) {
      const slice = new THREE.CircleGeometry(reach, 2, 0, Math.PI / GORES);
      for (const [at, colour] of [
        [i, BLUSH],
        [i + 1, CREAM],
      ])
        kit.shape(
          slice,
          'trim',
          colour,
          [0, y - 0.5, 0],
          [1, 1, 1],
          [Math.PI / 2, 0, (at / (GORES * 2)) * Math.PI * 2]
        );
      slice.dispose();
    }
    kit.shape(
      DISC,
      'trim',
      i % 2 ? PINK : CREAM,
      [s * reach * 1.015, y - 0.5, c * reach * 1.015],
      [0.72, 0.62, 1],
      [0, turn, 0]
    );
    if (c > -0.35 && (kit.fine || i % 2))
      kit.shape(BULB, 'glow', BULBS, [s * reach * 1.03, y - 0.3, c * reach * 1.03], [0.16, 0.16, 0.12]);
  }
}

function heartOfIt(kit: StreetKit, y: number, tall: number, r: number) {
  const panels = 10;
  for (let i = 0; i < panels; i++) {
    const turn = (i / panels) * Math.PI * 2;
    if (Math.cos(turn) < -0.3) continue;
    kit.at(0, 0, 0, turn, () => {
      const wide = 2 * r * Math.tan(Math.PI / panels);
      kit.sheet('trim', i % 2 ? PINK : CREAM, [-wide / 2, y, r], [wide, 0, 0], [0, tall, 0]);
      kit.shape(DISC, 'trim', GOLD, [0, y + tall * 0.55, r + 0.03], [wide * 0.4, tall * 0.27, 1]);
      kit.shape(DISC, 'trim', 0xcdeefa, [0, y + tall * 0.55, r + 0.05], [wide * 0.33, tall * 0.235, 1]);
      kit.shape(PAPER_HEART, 'trim', HOT, [0, y + tall * 0.84, r + 0.05], [0.95, 0.95, 1]);
    });
  }
}

export function carousel(kit: StreetKit, { x, z, r, tall }: Holder) {
  const [low, high] = decks(tall);
  kit.at(x, 0, z, 0, () => {
    for (let i = 0; i < GORES; i++) {
      const turn = (i / GORES) * Math.PI * 2;
      const at = [Math.sin(turn) * r, Math.cos(turn) * r] as const;
      kit.post('trim', CREAM, [at[0], 5.5, at[1]], 0.27, tall - 5.5);
      if (at[1] < -r * 0.5) continue;
      const step = kit.fine ? 1.5 : 3.6;
      for (let y = 6.2; y < tall - 0.4; y += step)
        kit.shape(DRUM, 'trim', i % 2 ? HOT : GOLD, [at[0], y, at[1]], [0.3, step * 0.42, 0.3]);
    }
    deck(kit, r, low);
    deck(kit, r, high);
    heartOfIt(kit, low, high - low - 0.5, 2.3);
    heartOfIt(kit, high, tall - high, 2.3);

    const top = r * 1.28;
    for (let i = 0; i < GORES; i++) {
      const gore = new THREE.LatheGeometry(
        ROOF.map(([out, up]) => new THREE.Vector2(out * r, up * top)),
        kit.fine ? 3 : 1,
        (i / GORES) * Math.PI * 2,
        (Math.PI * 2) / GORES
      );
      kit.shape(gore, 'trim', i % 2 ? CREAM : PINK, [0, tall + 0.2, 0], [1, 1, 1]);
      gore.dispose();
      const turn = ((i + 0.5) / GORES) * Math.PI * 2;
      const [s, c] = [Math.sin(turn) * r * 1.165, Math.cos(turn) * r * 1.165];
      kit.shape(DISC, 'trim', i % 2 ? PINK : CREAM, [s, tall + 0.2, c], [1.5, 1.25, 1], [0, turn, 0]);
      if (c < -r * 0.4) continue;
      kit.shape(BULB, 'glow', BULBS, [s * 1.015, tall - 0.35, c * 1.015], [0.24, 0.24, 0.16]);
      kit.shape(
        PAPER_HEART,
        'trim',
        i % 2 ? HOT : GOLD,
        [s * 1.02, tall + 0.1, c * 1.02],
        [1.25, 1.25, 1],
        [0, turn, 0]
      );
    }
    kit.shape(DISC, 'trim', tinted(BLUSH, 0.92), [0, tall + 0.18, 0], [r * 1.16, r * 1.16, 1], [Math.PI / 2, 0, 0]);
    kit.shape(DRUM, 'trim', GOLD, [0, tall + top * 0.99, 0], [r * 0.16, 0.7, r * 0.16]);
    kit.ball('trim', HOT, [0, tall + top * 0.99 + 1.2, 0], [r * 0.12, 0.8, r * 0.12]);
    kit.shape(STAR, 'trim', GOLD, [0, tall + top * 0.99 + 2.9, 0], [2.3, 2.3, 2.3]);
  });
}

const decks = (tall: number) => [tall * 0.37, tall * 0.69] as const;

const rib = (z: number, y: number, w: number, h = w, tone = 0xffffff): Rib => ({ at: [0, y, z], size: [w, h], tone });

/** Caught in a leap, on a barley-sugar pole. Faces +z. */
function pony(kit: StreetKit, pole: number) {
  const [sides, steps] = kit.fine ? [8, 2] : [5, 1];
  const skin = (ribs: readonly Rib[], x = 0) => {
    const shape = loft(ribs, sides, steps);
    kit.shape(shape, 'solid', 0xffffff, [x, 0, 0], [1, 1, 1]);
    shape.dispose();
  };
  skin([
    rib(-0.86, 0.42, 0.06),
    rib(-0.72, 0.4, 0.32, 0.36),
    rib(-0.3, 0.32, 0.35, 0.37),
    rib(0.3, 0.34, 0.36, 0.4),
    rib(0.66, 0.48, 0.27, 0.36),
    rib(0.84, 0.56, 0.06),
  ]);
  skin([
    rib(0.42, 0.5, 0.24, 0.32),
    rib(0.74, 0.92, 0.17, 0.26),
    rib(0.86, 1.32, 0.13, 0.2),
    rib(0.94, 1.52, 0.14, 0.17),
  ]);
  skin([
    rib(0.78, 1.6, 0.13, 0.13),
    rib(1, 1.55, 0.155, 0.17),
    rib(1.28, 1.34, 0.105, 0.11),
    rib(1.44, 1.2, 0.085, 0.09),
    rib(1.48, 1.17, 0.03),
  ]);
  const leg = (x: number, points: readonly (readonly [number, number, number])[]) => {
    skin(
      points.map(([z, y, w]) => rib(z, y, w)),
      x
    );
    const [z, y] = points[points.length - 1];
    kit.shape(BULB, 'solid', GOLD, [x, y, z], [0.12, 0.11, 0.14]);
  };
  leg(0.19, [
    [0.55, 0.3, 0.15],
    [0.98, 0.12, 0.1],
    [1.02, -0.26, 0.07],
    [0.88, -0.46, 0.075],
  ]);
  leg(-0.19, [
    [0.55, 0.3, 0.15],
    [1.1, 0.24, 0.1],
    [1.42, 0.02, 0.07],
    [1.5, -0.18, 0.075],
  ]);
  for (const side of [-1, 1])
    leg(side * 0.2, [
      [-0.6, 0.3, 0.19],
      [-0.92, -0.06, 0.12],
      [-1.32, -0.1, 0.075],
      [-1.55 - side * 0.12, -0.32, 0.08],
    ]);
  const tress = 0xff8fc4;
  skin([
    rib(0.24, 0.62, 0.05, 0.05, tress),
    rib(0.4, 0.92, 0.1, 0.2, tress),
    rib(0.56, 1.34, 0.11, 0.22, tress),
    rib(0.8, 1.74, 0.09, 0.13, tress),
    rib(1.02, 1.72, 0.03, 0.04, tress),
  ]);
  skin([
    rib(-0.8, 0.52, 0.05, 0.05, tress),
    rib(-1.08, 0.56, 0.12, 0.14, tress),
    rib(-1.36, 0.22, 0.13, 0.17, tress),
    rib(-1.52, -0.3, 0.03, 0.05, tress),
  ]);
  for (const side of [-1, 1]) {
    kit.shape(CONE, 'solid', 0xffffff, [side * 0.09, 1.66, 0.86], [0.05, 0.2, 0.04], [0, 0, side * -0.15]);
    kit.shape(BULB, 'solid', 0x35202c, [side * 0.14, 1.57, 1.06], [0.035, 0.06, 0.06]);
    kit.shape(PAPER_HEART, 'solid', HOT, [side * 0.38, 0.2, 0.02], [0.44, 0.44, 0.5], [0, (side * Math.PI) / 2, 0]);
  }
  kit.ball('solid', HOT, [0, 0.62, -0.04], [0.3, 0.15, 0.36]);
  kit.shape(BULB, 'solid', GOLD, [0, 0.78, -0.34], [0.26, 0.16, 0.08]);
  kit.ball('solid', GOLD, [0, 0.52, 0.72], [0.31, 0.06, 0.28]);
  kit.shape(CONE, 'solid', MINT, [0, 1.72, 0.96], [0.07, 0.42, 0.07], [0.2, 0, 0]);
  kit.rod('solid', GOLD, [0, -0.9, 0], [0, pole, 0], 0.05);
}

const HERD = 8;
const TINTS = [0xffffff, 0xffd0e4, 0xe2d4ff, 0xffffff, 0xd2f4ec].map((hex) => new THREE.Color(hex));

export function ponies(group: THREE.Group, { x, z, r, tall }: Holder, fine: boolean) {
  const size = 1.62;
  const [low, high] = decks(tall);
  const kit = new StreetKit(fine);
  pony(kit, (tall - high - 2.2) / size);
  const gloss = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.34 });
  gloss.userData.surface = 'none';
  const count = fine ? HERD * 2 : HERD;
  const herd = new THREE.InstancedMesh(kit.layer('solid').geometry(), gloss, count);
  herd.name = 'carousel-ponies';
  herd.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  herd.frustumCulled = false;
  for (let i = 0; i < count; i++) herd.setColorAt(i, TINTS[i % TINTS.length]);
  group.add(herd);
  const horse = new THREE.Object3D();
  return (t: number) => {
    for (let i = 0; i < count; i++) {
      const upper = i < HERD;
      const angle = (i / HERD) * Math.PI * 2 + (upper ? 0.24 : -0.19) * t;
      const way = upper ? 1 : -1;
      const reach = r * 0.8;
      horse.position.set(
        x + Math.sin(angle) * reach,
        (upper ? high : low) + 1.95 + 0.72 * Math.sin(t * 1.9 + i * 2.2),
        z + Math.cos(angle) * reach
      );
      horse.rotation.set(0, angle + (way * Math.PI) / 2, 0);
      horse.scale.setScalar(size);
      horse.updateMatrix();
      herd.setMatrixAt(i, horse.matrix);
    }
    herd.instanceMatrix.needsUpdate = true;
  };
}
