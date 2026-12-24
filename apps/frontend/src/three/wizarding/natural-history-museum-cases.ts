import * as THREE from 'three';
import { DISC, FINE_RING, RING } from '../front-shapes';
import { lathed } from '../lathe';
import type { UvRect } from '../mesh-batch';
import { modelled } from '../modelled';
import { makeRng } from '../rng';
import { lit, type Point, type StreetKit } from '../street-kit';
import type { Stage } from '../world-set';

const OAK = 0x9a6238;
const DEEP_OAK = 0x6b4226;
const BRASS = 0xc99542;
const IRON = 0x2a2830;

const CUPBOARD = { x: -5.5, z: -7.7, yaw: 0.6 };
const EGG = { x: 5.5, z: -7.7, yaw: -0.6 };

const cupboardShape = () =>
  modelled((kit) => {
    kit.slab('solid', OAK, [0, 1.2, 0], [1.3, 2.1, 0.8]);
    kit.slab('solid', DEEP_OAK, [0, 0.1, 0], [1.42, 0.2, 0.9]);
    kit.slab('solid', DEEP_OAK, [0, 2.3, 0], [1.46, 0.14, 0.94]);
    kit.slab('solid', OAK, [0, 2.42, 0], [1.2, 0.12, 0.8]);
    for (const side of [-1, 1]) {
      kit.slab('solid', 0xb0764a, [side * 0.31, 0.62, 0.41], [0.5, 0.72, 0.05]);
      kit.slab('solid', 0x0a080c, [side * 0.31, 1.62, 0.405], [0.5, 0.86, 0.02]);
      for (let i = -1; i <= 1; i++)
        kit.rod('solid', IRON, [side * 0.31 + i * 0.13, 1.2, 0.43], [side * 0.31 + i * 0.13, 2.05, 0.43], 0.018);
      for (const y of [1.19, 2.05]) kit.slab('solid', DEEP_OAK, [side * 0.31, y, 0.42], [0.56, 0.07, 0.06]);
      kit.ball('solid', BRASS, [side * 0.07, 1.06, 0.46], [0.045, 0.045, 0.045]);
    }
    for (const [y0, y1] of [
      [0.5, 1.75],
      [1.75, 0.5],
    ]) {
      for (let i = 0; i < 13; i++) {
        const t = i / 12;
        const at: Point = [THREE.MathUtils.lerp(-0.68, 0.68, t), THREE.MathUtils.lerp(y0, y1, t), 0.47];
        const turn = Math.atan2(y1 - y0, 1.36);
        kit.shape(RING, 'solid', 0x77747c, at, [0.08, 0.045, 0.2], [i % 2 ? 1.2 : 0.1, 0, turn]);
      }
    }
    kit.slab('solid', BRASS, [0, 1.06, 0.53], [0.2, 0.22, 0.1]);
    kit.shape(RING, 'solid', IRON, [0, 1.2, 0.53], [0.075, 0.09, 0.2]);
  });

const eggShape = () => {
  const rng = makeRng(66);
  const shell = lathed(
    [
      [0, 0],
      [0.2, 0.03],
      [0.33, 0.16],
      [0.38, 0.36],
      [0.35, 0.58],
      [0.24, 0.8],
      [0.1, 0.92],
      [0, 0.94],
    ],
    18
  );
  const egg = modelled((kit) => {
    kit.shape(shell, 'solid', 0x3f7f78, [0, 0, 0], [1, 1, 1]);
    for (let i = 0; i < 44; i++) {
      const [a, y] = [rng() * Math.PI * 2, 0.12 + rng() * 0.68];
      const r = 0.385 * Math.sin(Math.PI * (0.13 + 0.8 * (y / 0.94)) ** 0.86);
      kit.bud('solid', i % 3 ? 0xd9b45a : 0x1f4a48, [Math.sin(a) * r, y, Math.cos(a) * r], 0.02 + rng() * 0.03, i);
    }
    const crack: Point[] = [
      [-0.16, 0.74, 0.25],
      [-0.06, 0.62, 0.335],
      [-0.12, 0.52, 0.355],
      [0.03, 0.42, 0.39],
      [-0.03, 0.3, 0.375],
    ];
    for (let i = 1; i < crack.length; i++) kit.rod('solid', lit(0xffb84e, 3.5), crack[i - 1], crack[i], 0.014);
  });
  shell.dispose();
  return egg;
};

function labelled(kit: StreetKit, label: UvRect, [x, y, z]: Point, [w, h]: readonly [number, number]) {
  kit.slab('trim', BRASS, [x, y + h / 2, z - 0.02], [w + 0.07, h + 0.07, 0.03]);
  kit.pane(label, x, y, z, w, h);
}

function vitrine({ kit, glaze }: Stage, label: UvRect) {
  kit.box('solid', DEEP_OAK, [0, 0.07, 0], [1.44, 0.16, 1.2]);
  kit.box('solid', OAK, [0, 0.23, 0], [1.3, 0.72, 1.06]);
  kit.box('solid', DEEP_OAK, [0, 0.95, 0], [1.42, 0.08, 1.18]);
  labelled(kit, label, [0, 0.34, 0.56], [1.14, 0.5]);
  for (const x of [-0.62, 0.62])
    for (const z of [-0.5, 0.5]) kit.rod('solid', BRASS, [x, 1.03, z], [x, 2.28, z], 0.028);
  kit.box('solid', DEEP_OAK, [0, 2.28, 0], [1.4, 0.1, 1.16]);
  kit.box('solid', BRASS, [0, 2.38, 0], [1.1, 0.06, 0.86]);
  glaze([0, 1.03, 0.5], [1.24, 1.25]);
  for (let i = 0; i < 3; i++)
    kit.shape(
      FINE_RING,
      'solid',
      [0xc9a04c, 0xa67c34, 0xd8b566][i],
      [0, 1.08 + i * 0.05, 0],
      [0.4 + i * 0.03, 0.36 + i * 0.03, 0.9],
      [Math.PI / 2, 0, i]
    );
}

const KNOCKS = [0, 0.22, 0.44, 1.5, 1.68] as const;
const knock = (at: number) => {
  let hit = 0;
  for (const beat of KNOCKS) {
    const since = at - beat;
    if (since > 0 && since < 0.3) hit = Math.max(hit, Math.exp(-since * 14) * Math.sin(since * 60));
  }
  return hit;
};

export function restlessExhibits(stage: Stage, labels: { knock: UvRect; egg: UvRect }) {
  const { kit, group, onTick } = stage;
  const wood = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, emissive: 0x1e120a });
  const stand = (name: string, shape: THREE.BufferGeometry, { x, z, yaw }: typeof EGG, y: number) => {
    const holder = new THREE.Group();
    holder.position.set(x, y, z);
    holder.rotation.y = yaw;
    const mesh = new THREE.Mesh(shape, wood);
    mesh.name = name;
    holder.add(mesh);
    group.add(holder);
    return mesh;
  };
  const cupboard = stand('knocking-cupboard', cupboardShape(), CUPBOARD, 0.07);
  const egg = stand('hatching-egg', eggShape(), EGG, 1.05);
  const eyes = new THREE.Mesh(
    modelled((own) => {
      for (const side of [-1, 1]) {
        own.shape(DISC, 'solid', lit(0xffd23c, 2.2), [side * 0.115, 0, 0], [0.095, 0.115, 1], [0, 0, side * 0.3]);
        own.shape(DISC, 'solid', 0x100804, [side * 0.1, 0, 0.004], [0.026, 0.09, 1]);
      }
    }),
    new THREE.MeshBasicMaterial({ vertexColors: true, fog: false })
  );
  eyes.name = 'cupboard-eyes';
  cupboard.add(eyes);

  kit.at(EGG.x, 0, EGG.z, EGG.yaw, () => vitrine(stage, labels.egg));
  kit.at(CUPBOARD.x, 0, CUPBOARD.z, CUPBOARD.yaw, () => {
    for (const x of [0.98, 1.72]) kit.rod('solid', BRASS, [x, 0.07, 0.42], [x, 1, 0.42], 0.024);
    labelled(kit, labels.knock, [1.35, 0.98, 0.46], [1.14, 0.5]);
  });

  onTick((t) => {
    const at = (t + 0.4) % 6.2;
    const hit = knock(at);
    cupboard.rotation.z = hit * 0.05;
    cupboard.position.set(hit * 0.05, Math.abs(hit) * 0.05, 0);
    const [side, blink] = [Math.sin(t * 0.7) > 0 ? 0.31 : -0.31, Math.sin(t * 2.3) > 0.94];
    eyes.position.set(side + Math.sin(t * 1.9) * 0.05, 1.63 + Math.sin(t * 1.3) * 0.08, 0.455);
    eyes.scale.set(1, blink ? 0.08 : 1, 1);
    const wobble = Math.max(0, Math.sin(t * 0.9)) ** 3;
    egg.rotation.set(Math.sin(t * 9) * 0.05 * wobble, t * 0.05, Math.sin(t * 7.3) * 0.2 * wobble);
    egg.position.y = 0.05 + Math.abs(Math.sin(t * 7.3)) * 0.07 * wobble;
  });
}
