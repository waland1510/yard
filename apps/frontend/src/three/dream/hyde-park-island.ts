import * as THREE from 'three';
import { heart } from '../confections';
import { LID } from '../dream-lids';
import { DISC, DRUM, flatUv, made, type Quad } from '../front-shapes';
import { modelled } from '../modelled';
import { WATER_LEVEL } from '../serpentine';
import { BULB, type Point, type StreetKit, tinted } from '../street-kit';
import { bead, rose } from './blooms';
import { heartLine } from './hyde-park-loft';
import { sitter } from './hyde-park-people';

type Rng = () => number;

const HALF = 4.35;
const MIDDLE = -25.1;
const [HOT, WHITE, GOLD] = [0xff4f9f, 0xffffff, 0xf0bd55];
const FLOOR = 1.75;
const EAVES = 5.45;
const RADIUS = 2.15;

/** The island leans towards the shore, so that its shape shows from there. */
const lift = (z: number) => 0.32 + 0.19 * (HALF * 1.06 - z);

const BELL = [
  [2.85, 0],
  [2.5, 0.3],
  [1.86, 0.95],
  [1.1, 1.55],
  [0.52, 1.95],
  [0.44, 2.15],
] as const;

function heartBed(kit: StreetKit) {
  const line = heartLine(kit.fine ? 56 : 28);
  const spot = (i: number, reach: number, y: number): Point => {
    const [x, up] = line[(i + line.length) % line.length];
    const z = -up * HALF * reach;
    return [x * HALF * reach, y + lift(z), z];
  };
  const band = (from: number, to: number, [low, high]: readonly [number, number], colour: number) => {
    const strip = made(
      line.map((_, i): Quad => [spot(i, from, low), spot(i, to, high), spot(i + 1, to, high), spot(i + 1, from, low)]),
      flatUv
    );
    kit.shape(strip, 'trim', colour, [0, 0, 0], [1, 1, 1]);
    strip.dispose();
  };
  const foot = made(
    line.map((_, i): Quad => {
      const [[x0, y0, z0], [x1, y1, z1]] = [spot(i, 1, 0), spot(i + 1, 1, 0)];
      const down = -0.1;
      return [
        [x0 * 1.02, down, z0 * 1.02],
        [x0, y0, z0],
        [x1, y1, z1],
        [x1 * 1.02, down, z1 * 1.02],
      ];
    }),
    flatUv
  );
  kit.shape(foot, 'trim', 0xffd9e6, [0, 0, 0], [1, 1, 1]);
  foot.dispose();
  band(1, 0.95, [0, 0.03], WHITE);
  band(0.95, 0.72, [0.03, 0.05], 0xff8fc0);
  band(0.72, 0.69, [0.08, 0.08], WHITE);
  band(0.69, 0, [0.05, 0.05], 0x9fd68a);
}

function flowers(kit: StreetKit, rng: Rng) {
  const rows = [0.91, 0.835, 0.765];
  const count = 66;
  for (const [row, reach] of rows.entries())
    for (const [i, [x, up]] of heartLine(count - row * 6).entries()) {
      const [size, spin] = [0.17 + rng() * 0.07, rng() * 6];
      if (!kit.fine && (i % 2 || row === 1)) continue;
      const z = -up * HALF * reach;
      const colour = [HOT, 0xffa9cf, WHITE][row === 1 ? 2 : i % 7 ? 0 : 1];
      const at: Point = [x * HALF * reach, lift(z) + 0.17, z];
      if (kit.fine) rose(kit, colour, at, [0, 1, 0.5], size * 1.1, { spin, light: true });
      else bead(kit, 'trim', colour, at, size * 1.7, spin);
    }
}

function bandstand(kit: StreetKit) {
  kit.shape(DRUM, 'trim', 0xffe1ec, [0, 0.4, 0], [RADIUS + 0.35, FLOOR - 0.52, RADIUS + 0.35]);
  kit.shape(DRUM, 'trim', WHITE, [0, FLOOR - 0.13, 0], [RADIUS + 0.45, 0.13, RADIUS + 0.45]);
  kit.shape(LID, 'trim', 0xfff4ee, [0, FLOOR, 0], [RADIUS + 0.45, RADIUS + 0.45, 1], [-Math.PI / 2, 0, 0]);
  for (let i = 0; i < 4; i++)
    kit.box(
      'trim',
      i % 2 ? WHITE : 0xffc4dc,
      [0, 0.3, RADIUS + 0.45 + i * 0.27],
      [1.7, (FLOOR - 0.3) * (1 - i / 4.6), 0.3]
    );
  for (let i = 0; i < 8; i++) {
    const turn = ((i + 0.5) * Math.PI) / 4;
    const [x, z] = [Math.sin(turn) * RADIUS, Math.cos(turn) * RADIUS];
    kit.post('trim', WHITE, [x, FLOOR, z], 0.085, EAVES - FLOOR);
    kit.shape(BULB, 'trim', GOLD, [x, EAVES - 0.42, z], [0.15, 0.13, 0.15]);
    kit.shape(DRUM, 'trim', HOT, [x, FLOOR, z], [0.15, 0.2, 0.15]);
    if (i === 7) continue;
    kit.at(0, 0, 0, ((i + 1) * Math.PI) / 4, () => {
      const [wide, out] = [RADIUS * 2 * Math.sin(Math.PI / 8), RADIUS * Math.cos(Math.PI / 8)];
      kit.slab('trim', WHITE, [0, FLOOR + 0.78, out], [wide, 0.07, 0.08]);
      heart(kit, [0, FLOOR + 0.1, out], 0.62, 0xff8fc0);
      if (kit.fine)
        for (const at of [-0.62, -0.44, 0.44, 0.62])
          kit.rod('trim', WHITE, [at, FLOOR, out], [at, FLOOR + 0.78, out], 0.025);
    });
  }
  for (let i = 0; i < 8; i++)
    kit.at(0, 0, 0, (i * Math.PI) / 4, () => {
      const out = RADIUS * Math.cos(Math.PI / 8);
      for (const side of [-1, 1]) {
        const steps = kit.fine ? 5 : 2;
        for (let k = 0; k < steps; k++) {
          const [a, b] = [k, k + 1].map((n) => {
            const angle = (n / steps) * (Math.PI / 2);
            return [side * 0.76 * Math.cos(angle), EAVES - 0.72 + 0.66 * Math.sin(angle), out] as const;
          });
          kit.rod('trim', WHITE, a, b, 0.045);
        }
      }
    });
  kit.shape(DRUM, 'trim', WHITE, [0, EAVES - 0.08, 0], [RADIUS + 0.28, 0.24, RADIUS + 0.28]);

  const gores = 16;
  for (let i = 0; i < gores; i++) {
    const gore = new THREE.LatheGeometry(
      BELL.map(([r, y]) => new THREE.Vector2(r, y)),
      kit.fine ? 2 : 1,
      (i / gores) * Math.PI * 2,
      (Math.PI * 2) / gores
    );
    kit.shape(gore, 'trim', i % 2 ? 0xfffaf4 : 0xff8fc0, [0, EAVES + 0.16, 0], [1, 1, 1]);
    gore.dispose();
    const turn = ((i + 0.5) / gores) * Math.PI * 2;
    kit.shape(
      DISC,
      'trim',
      i % 2 ? 0xff8fc0 : 0xfffaf4,
      [Math.sin(turn) * 2.83, EAVES + 0.16, Math.cos(turn) * 2.83],
      [0.5, 0.34, 1],
      [0, turn, 0]
    );
    kit.shape(
      BULB,
      'glow',
      tinted(0xfff0c8, 1.3),
      [Math.sin(turn) * 2.86, EAVES - 0.2, Math.cos(turn) * 2.86],
      [0.07, 0.08, 0.07]
    );
  }
  kit.shape(DISC, 'trim', 0xffd9e8, [0, EAVES + 0.1, 0], [2.83, 2.83, 1], [Math.PI / 2, 0, 0]);
  kit.shape(DRUM, 'trim', GOLD, [0, EAVES + 2.28, 0], [0.5, 0.12, 0.5]);
  kit.ball('trim', WHITE, [0, EAVES + 2.52, 0], [0.34, 0.24, 0.34]);
  heart(kit, [0, EAVES + 2.62, 0], 2.6, HOT);
}

function band(kit: StreetKit) {
  const pink = 0xff6fb0;
  kit.at(-0.35, FLOOR, 0.25, -0.5, () => {
    kit.shape(DRUM, 'trim', pink, [0, 0.62, 0], [0.62, 0.3, 0.9]);
    kit.slab('trim', pink, [0.02, 0.77, 0.75], [1.2, 0.3, 0.5]);
    kit.shape(LID, 'trim', 0xffa9cf, [0, 0.92, 0], [0.62, 0.9, 1], [-Math.PI / 2, 0, 0]);
    kit.slab('trim', 0xff8fc0, [-0.28, 1.4, -0.1], [0.05, 1.05, 1.5], [0, 0, 0.5]);
    kit.slab('trim', WHITE, [0, 0.8, 1.04], [1.05, 0.05, 0.2]);
    for (const [x, z] of [
      [-0.45, 0.6],
      [0.45, 0.6],
      [0, -0.65],
    ])
      kit.rod('trim', GOLD, [x, 0, z], [x, 0.64, z], 0.04);
    sitter(kit, 4, [0, 0, 1.6], Math.PI, 0.5, {
      hands: [
        [0.2, 0.9, 0.46],
        [-0.2, 0.9, 0.46],
      ],
    });
  });
  kit.at(1.05, FLOOR, 0.55, 0.35, () => {
    sitter(kit, 2, [0, 0, 0], 0, 0.5, {
      hands: [
        [0.16, 1.1, 0.3],
        [-0.3, 0.72, 0.4],
      ],
    });
    kit.shape(DISC, 'trim', 0xd98a4a, [0.02, 0.6, 0.42], [0.3, 0.42, 1]);
    kit.rod('trim', 0x8a5230, [0.05, 0.9, 0.41], [0.13, 1.5, 0.3], 0.03);
  });
}

export function heartIsland(kit: StreetKit, rng: Rng) {
  kit.at(0, WATER_LEVEL - 0.1, MIDDLE, 0, () => {
    heartBed(kit);
    flowers(kit, rng);
    kit.at(0, 0, 0.05, 0, () => {
      bandstand(kit);
      band(kit);
    });
  });
}

const NOTES = 9;

/** What the band plays goes up as quavers. */
export function tune(group: THREE.Group) {
  const notes = new THREE.InstancedMesh(
    modelled((kit) => {
      kit.shape(BULB, 'solid', WHITE, [0, 0, 0], [0.16, 0.12, 0.08], [0, 0, 0.4]);
      kit.shape(BULB, 'solid', WHITE, [0.5, 0.06, 0], [0.16, 0.12, 0.08], [0, 0, 0.4]);
      kit.rod('solid', WHITE, [0.14, 0.02, 0], [0.14, 0.72, 0], 0.03);
      kit.rod('solid', WHITE, [0.64, 0.08, 0], [0.64, 0.8, 0], 0.03);
      kit.slab('solid', WHITE, [0.39, 0.74, 0], [0.55, 0.13, 0.06], [0, 0, 0.16]);
    }),
    new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5 }),
    NOTES
  );
  notes.name = 'music';
  notes.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  notes.frustumCulled = false;
  for (let i = 0; i < NOTES; i++) notes.setColorAt(i, new THREE.Color([HOT, GOLD, 0xb48cff][i % 3]));
  group.add(notes);
  const note = new THREE.Object3D();
  return (t: number) => {
    for (let i = 0; i < NOTES; i++) {
      const u = (t * 0.075 + i / NOTES) % 1;
      const side = i % 2 ? 1 : -1;
      note.position.set(
        side * (2 + 3.4 * u) + 0.5 * Math.sin(t * 0.9 + i),
        3 + 8.5 * u ** 0.9,
        MIDDLE + 2.2 * Math.cos(i * 2.4)
      );
      note.rotation.set(0, 0.5 * Math.sin(t * 0.7 + i), 0.25 * Math.sin(t * 1.4 + i * 2));
      note.scale.setScalar(1.15 * Math.min(1, u * 7, (1 - u) * 4));
      note.updateMatrix();
      notes.setMatrixAt(i, note.matrix);
    }
    notes.instanceMatrix.needsUpdate = true;
  };
}
