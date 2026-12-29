import * as THREE from 'three';
import { SWEETS } from '../confections';
import { DRUM } from '../front-shapes';
import { lathed } from '../lathe';
import { modelled } from '../modelled';
import { makeRng, pickFrom } from '../rng';
import type { Point } from '../street-kit';
import type { Stage } from '../world-set';
import { bead } from './blooms';
import { puck } from './tableware';

const FOLDS = 30;
const [CASE, SWIRL] = [1.5, 3.1];
const TURNS = 3.5;

/** Closed round the middle; `edge` gives radius and colour at `turn` 0 to 1 round and `up` 0 to 1 high. */
function revolved(
  [columns, rows]: readonly [number, number],
  tall: number,
  edge: (turn: number, up: number, tone: THREE.Color) => number
) {
  const [position, colour, index]: [number[], number[], number[]] = [[], [], []];
  const tone = new THREE.Color();
  for (let r = 0; r <= rows; r++)
    for (let c = 0; c < columns; c++) {
      const [up, turn] = [r / rows, c / columns];
      const radius = edge(turn, up, tone);
      position.push(Math.sin(turn * Math.PI * 2) * radius, up * tall, Math.cos(turn * Math.PI * 2) * radius);
      colour.push(tone.r, tone.g, tone.b);
      if (r === rows) continue;
      const [a, b] = [r * columns + c, r * columns + ((c + 1) % columns)];
      index.push(a, b, a + columns, b, b + columns, a + columns);
    }
  const shape = new THREE.BufferGeometry();
  shape.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  shape.setAttribute('color', new THREE.Float32BufferAttribute(colour, 3));
  shape.setIndex(index);
  shape.computeVertexNormals();
  return shape;
}

const [CREASE, CREAM] = [new THREE.Color(0xf0529c), new THREE.Color(0xffd3e6)];

const ridge = (turn: number, up: number) => {
  const wave = (up * TURNS + turn) % 1;
  return Math.sin(wave * Math.PI) ** 0.62;
};
const plump = (up: number) => 2.7 * (1 - up) ** 0.8 * (0.86 + 0.14 * Math.min(1, up * 9)) + 0.06;
const swirlAt = (turn: number, up: number) => {
  const settled = Math.min(1, up * 6);
  return plump(up) * (0.76 + 0.28 * (0.55 + (ridge(turn, up) - 0.55) * settled));
};

const PLATE = lathed(
  [
    [0, 0],
    [2.3, 0],
    [2.6, 0.12],
    [2.56, 0.18],
    [0, 0.18],
  ],
  26
);

/** Icing the height of a bus, on a paper case, standing on y = 0. */
export function giantCupcake(stage: Stage, [x, y, z]: Point) {
  const { kit, group, fine } = stage;
  const icing = revolved(fine ? [72, 64] : [26, 26], SWIRL, (turn, up, tone) => {
    tone.lerpColors(CREASE, CREAM, ridge(turn, up) ** 1.5);
    return swirlAt(turn, up);
  });
  const pleats = fine ? FOLDS * 4 : FOLDS * 2;
  const [mint, white] = [new THREE.Color(0x5fd0c0), new THREE.Color(0xfffaf2)];
  const paper = revolved([pleats, 1], CASE, (turn, up, tone) => {
    const fold = (turn * FOLDS) % 1;
    const out = Math.abs(fold - 0.5) * 2;
    tone.copy(Math.floor(turn * FOLDS) % 2 ? mint : white).multiplyScalar(0.78 + 0.22 * out);
    return (1.85 + 0.46 * up) * (0.965 + 0.05 * out);
  });
  const paint = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42 });
  const cake = new THREE.Mesh(icing, paint);
  cake.name = 'giant-cupcake';
  cake.position.set(x, y + CASE - 0.12, z);
  const cup = new THREE.Mesh(paper, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 }));
  cup.name = 'giant-cupcake-case';
  cup.position.set(x, y, z);
  for (const part of [cake, cup]) {
    part.castShadow = fine;
    part.receiveShadow = fine;
    group.add(part);
  }
  kit.shape(PLATE, 'solid', 0xfff4f8, [x, y - 0.18, z], [1, 1, 1]);
  const pearls = fine ? 40 : 20;
  for (let i = 0; i < pearls; i++) {
    const angle = (i / pearls) * Math.PI * 2;
    const size = fine ? 0.13 : 0.2;
    bead(kit, 'solid', 0xffc4dd, [x + Math.sin(angle) * 2.58, y - 0.06, z + Math.cos(angle) * 2.58], size, i);
  }
  const rng = makeRng(512);
  const spots = fine ? 90 : 34;
  for (let i = 0; i < spots; i++) {
    const [turn, up] = [((i * 0.618) % 1) * 0.62 - 0.31, 0.04 + 0.86 * rng()];
    const around = (turn + 1) % 1;
    const r = swirlAt(around, up) + 0.015;
    const angle = around * Math.PI * 2;
    kit.slab(
      'trim',
      pickFrom(rng, SWEETS),
      [x + Math.sin(angle) * r, y + CASE - 0.12 + up * SWIRL, z + Math.cos(angle) * r],
      [0.24, 0.075, 0.075],
      [0, angle, rng() * Math.PI]
    );
  }
  const top = y + CASE + SWIRL - 0.2;
  kit.ball('solid', 0xe0103c, [x, top + 0.38, z], [0.56, 0.5, 0.56]);
  kit.ball('trim', 0xffb9c8, [x - 0.17, top + 0.56, z + 0.38], [0.1, 0.12, 0.06]);
  kit.rod('trim', 0x5f8a3a, [x, top + 0.78, z], [x + 0.28, top + 1.32, z], 0.035);
}

const [SHELL, FAR_SHELL] = [26, 12].map((sides) =>
  lathed(
    [
      [0.97, 0.1],
      [1.05, 0.13],
      [1.04, 0.2],
      [0.99, 0.22],
      [1, 0.28],
      [0.9, 0.44],
      [0.64, 0.55],
      [0.3, 0.6],
      [0, 0.61],
    ],
    sides
  )
);

/** A unit wide, half of it above y = 0. */
const macaron = (fine: boolean) =>
  modelled((kit) => {
    for (const over of [0, Math.PI]) {
      kit.shape(fine ? SHELL : FAR_SHELL, 'solid', 0xffffff, [0, 0, 0], [1, 1, 1], [over, 0, 0]);
      if (fine)
        for (let i = 0; i < 26; i++) {
          const angle = (i / 26) * Math.PI * 2;
          const up = over ? -0.15 : 0.15;
          bead(kit, 'solid', 0xf0e8e8, [Math.sin(angle) * 1.01, up, Math.cos(angle) * 1.01], 0.075, i);
        }
    }
    kit.shape(DRUM, 'solid', 0xfff6ea, [0, -0.12, 0], [0.95, 0.24, 0.95]);
  });

const SHELLS = [0xff8fc0, 0x8fe0d0, 0xffd98a, 0xc9b2f5, 0xff6aa8, 0xa8dcf5, 0xffb79a];

/** A leaning pile of them that never quite falls, and some to sit on. Seats are `[x, z]`. */
export function macarons({ group, fine, onTick, kit }: Stage, [x, y, z]: Point, seats: readonly (readonly number[])[]) {
  const pile = 7;
  const all = new THREE.InstancedMesh(
    macaron(fine),
    new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 }),
    pile + seats.length
  );
  all.name = 'macarons';
  all.castShadow = fine;
  all.frustumCulled = false;
  for (let i = 0; i < all.count; i++) all.setColorAt(i, new THREE.Color(SHELLS[i % SHELLS.length]));
  const spot = new THREE.Object3D();
  for (const [i, [sx, sz]] of seats.entries()) {
    kit.rod('trim', 0xe8b04a, [sx, 0.05, sz], [sx, 0.42, sz], 0.035);
    puck(kit, 0xe8b04a, [sx, 0.05, sz], 0.19, 0.04);
    spot.position.set(sx, 0.5, sz);
    spot.scale.setScalar(0.25);
    spot.updateMatrix();
    all.setMatrixAt(pile + i, spot.matrix);
  }
  group.add(all);
  onTick((t) => {
    let up = y;
    for (let i = 0; i < pile; i++) {
      const size = 1.25 - i * 0.085;
      const half = size * 0.55;
      const sway = 0.035 * i * Math.sin(t * 1.1 - i * 0.35);
      spot.position.set(x + (i % 2 ? 0.14 : -0.12) + 0.04 * i + sway, up + half, z + 0.08 * Math.sin(i * 2.1));
      spot.rotation.set(
        0.03 * Math.sin(i * 1.7),
        i * 0.8,
        (i % 2 ? 0.07 : -0.06) - 0.012 * i * Math.sin(t * 1.1 - i * 0.35)
      );
      spot.scale.setScalar(size);
      spot.updateMatrix();
      all.setMatrixAt(i, spot.matrix);
      up += half * 2 * 0.94;
    }
    spot.rotation.set(0, 0, 0);
    all.instanceMatrix.needsUpdate = true;
  });
}
