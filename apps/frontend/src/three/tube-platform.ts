import * as THREE from 'three';
import type { Grain } from './figure-sculpt';
import type { Steps } from './in-turns';
import { MeshBatch } from './mesh-batch';
import { neighbour } from './neighbour';
import { type Paint, vaulted, WOOD } from './saloon-kit';
import { seated } from './still-figure';
import { POSTER_COUNT } from './tube-art';
import { type Spot, TubeKit, tubeLight, tubeMesh, tubePrints } from './tube-light';
import { bench, framedPoster, nameSign, WAITING, type Waiting } from './tube-line';
import type { StationLook } from './tube-look';
import { tubePrintBook } from './tube-prints';
import { SHAFT } from './tube-shaft';
import { block } from './vehicle-kit';
import { every } from './vehicle-shell';

/** In the frame of the train: x = 0 is the middle of the track, y = 0 the floor of the car. */
export const PLATFORM = {
  edge: 1.3,
  wall: 4.4,
  far: -1.9,
  half: 20,
  spring: 2.3,
  crown: 4.15,
  bed: -0.95,
  lobby: 4.6,
} as const;
const { edge: EDGE, wall: WALL, far: FAR, half: LONG, spring: SPRING, crown: CROWN, bed: BED } = PLATFORM;
const { half: OPEN, high: HEAD } = SHAFT.opening;
const AXIS = (WALL + FAR) / 2;
const REACH = (WALL - FAR) / 2;

const GLAZE = { ground: 'tile', gloss: 0.66 } as const;
const STEEL = { ground: 'steel', gloss: 0.9 } as const;

const LAMPS = { x: 2.85, y: 3.05, gap: 2.4, first: 1.2, last: 18 };
const SIGNS = [3.6, 8.4, 13.2, 18];
const BENCHES = [6, -10.8];

/** Nobody may stand on the way to the doors. */
interface Place {
  who: number;
  out: number;
  z: number;
  turn?: number;
}
const CROWDS: readonly (readonly Place[])[] = [
  [
    { who: 0, out: 1.55, z: 2.5 },
    { who: 1, out: 2.05, z: -3.4 },
    { who: 2, out: 0.42, z: 5.6 },
    { who: 3, out: 0.42, z: 6.4 },
    { who: 4, out: 1.2, z: -7.2 },
  ],
  [
    { who: 3, out: 0.42, z: -10.4 },
    { who: 4, out: 1.9, z: 3.3, turn: 0.3 },
    { who: 1, out: 1.1, z: -2.6, turn: 0.5 },
    { who: 2, out: 0.42, z: 5.5 },
    { who: 0, out: 2.1, z: 8.6 },
  ],
];

export const platformSolids = (crowd: number): THREE.Box3[] => [
  block(EDGE - 0.06, -1, -LONG, PLATFORM.lobby + 0.4, 0, LONG),
  block(WALL - 0.05, -0.5, -LONG, WALL + 0.5, 4, -OPEN),
  block(WALL - 0.05, -0.5, OPEN, WALL + 0.5, 4, LONG),
  ...[1, -1].map((end) => block(EDGE - 0.1, -0.5, end * (LONG - 0.1), WALL, 4, end * (LONG + 0.3))),
  ...BENCHES.map((z) => block(WALL - 0.52, 0, z - 1, WALL, 0.95, z + 1)),
  ...CROWDS[crowd].map(({ out, z }) => block(WALL - out - 0.27, 0, z - 0.3, WALL - out + 0.27, 1.75, z + 0.3)),
];

const vaultAt = (turn: number) => [AXIS + Math.cos(turn) * REACH, SPRING + Math.sin(turn) * (CROWN - SPRING)] as const;
const arc = (low: number, high: number, steps: number) =>
  Array.from({ length: steps + 1 }, (_, i) => vaultAt(low + ((high - low) * i) / steps));

function tiles(kit: TubeKit, { tile, foot, line, vault, rib }: StationLook, fine: boolean) {
  const glazed = (colour: number): Paint => ({ colour, ...GLAZE });
  const bands = [
    [0, 0.33, foot],
    [0.33, 0.56, tile],
    [0.56, 0.635, line],
    [0.635, 1.98, tile],
    [1.98, 2.06, line],
  ] as const;
  const stretches = [
    [-LONG, -OPEN],
    [OPEN, LONG],
  ] as const;
  for (const along of stretches) {
    for (const [low, high, colour] of bands) kit.wall(WALL, [low, high], along, colour, GLAZE);
    kit.wall(WALL - 0.004, [2.06, SPRING], along, foot, { ground: 'chequer', gloss: 0.6 });
  }
  kit.wall(WALL, [HEAD, SPRING], [-OPEN, OPEN], tile, GLAZE);
  const whole = [-LONG, LONG] as const;
  kit.wall(FAR, [BED, 0], whole, 0x2b2622, { ground: 'render', gloss: 0.05 });
  for (const [low, high, colour] of bands) kit.wall(FAR, [low, high], whole, colour, GLAZE);
  kit.wall(FAR + 0.004, [2.06, SPRING], whole, foot, { ground: 'chequer', gloss: 0.6 });
  const steps = fine ? 1 : 0.5;
  for (const [low, high, count, paint] of [
    [0, 0.62, 7, glazed(tile)],
    [0.62, 0.68, 1, glazed(line)],
    [0.68, Math.PI - 0.68, 18, { colour: vault, ground: 'render', gloss: 0.1 }],
    [Math.PI - 0.68, Math.PI - 0.62, 1, glazed(line)],
    [Math.PI - 0.62, Math.PI, 7, glazed(tile)],
  ] as const)
    vaulted(kit, arc(low, high, Math.ceil(count * steps)), whole, paint);
  for (const z of fine ? every(-LONG + 2.4, LONG, 4.8) : [])
    kit.pipe(
      arc(0, Math.PI, 14).map(([x, y]): Spot => [x, y - 0.01, z]),
      0.045,
      rib,
      { gloss: 0.35 },
      6,
      2
    );
  kit.pipe(
    [
      [WALL - 0.012, 0.02, OPEN],
      [WALL - 0.012, 0.02, LONG],
    ],
    0.03,
    0x231612,
    { gloss: 0.4 }
  );
}

function ground(kit: TubeKit) {
  const slab = 0.6;
  const [from, to] = [EDGE + 0.45, PLATFORM.lobby];
  kit.shape(new THREE.PlaneGeometry(to - EDGE, 2 * LONG).rotateX(-Math.PI / 2), 0x25221d, [(EDGE + to) / 2, -0.006, 0]);
  const tones = [0x8a8577, 0x928c7d, 0x7f7a6d, 0x8d8779];
  for (let i = 0; from + i * slab < to; i++)
    for (let k = 0; k < (2 * LONG) / slab; k++) {
      const wide = Math.min(slab, to - from - i * slab);
      const tile = new THREE.PlaneGeometry(wide - 0.008, slab - 0.008).rotateX(-Math.PI / 2);
      const at: Spot = [from + i * slab + wide / 2, 0, -LONG + (k + 0.5) * slab];
      kit.shape(tile, tones[(i * 7 + k * 5 + ((i * k) % 3)) % tones.length], at, { ground: 'render', gloss: 0.3 });
    }
  for (let z = -LONG; z < LONG; z += 1.2)
    kit.block([0.45, 0.09, 1.192], 0x8d887c, [EDGE + 0.225, -0.045, z + 0.6], { ground: 'render', gloss: 0.22 });
  kit.box([0.09, 0.012, 2 * LONG], 0xcfa02a, [EDGE + 0.49, -0.002, 0], { gloss: 0.25 });
  kit.box([0.05, 0.095, 2 * LONG], 0xe4dcc6, [EDGE - 0.004, -0.046, 0], { gloss: 0.2 });
  kit.wall(EDGE + 0.02, [BED, -0.08], [-LONG, LONG], 0x2b2622, { ground: 'render', gloss: 0.05 });
  kit.shape(new THREE.PlaneGeometry(EDGE - FAR, 2 * LONG).rotateX(-Math.PI / 2), 0x3a342d, [(EDGE + FAR) / 2, BED, 0], {
    ground: 'ballast',
    gloss: 0.05,
  });
}

function opening(kit: TubeKit, { line, metal }: StationLook) {
  const deep = PLATFORM.lobby - WALL + 0.06;
  const x = WALL - 0.045 + deep / 2;
  for (const side of [1, -1])
    kit.block([deep, HEAD, 0.1], line, [x, HEAD / 2, side * (OPEN + 0.035)], { gloss: 0.7 }, undefined, 0.02);
  kit.block([deep, 0.1, 2 * OPEN + 0.17], line, [x, HEAD + 0.035, 0], { gloss: 0.7 }, undefined, 0.02);
  for (const z of [-0.5, 0.5])
    kit.shape(new THREE.CylinderGeometry(0.009, 0.009, 1.3, 6), metal, [WALL - 0.62, 3.1, z], STEEL);
}

function portals(kit: TubeKit, { tile, foot }: StationLook, wide: boolean) {
  for (const end of [1, -1]) {
    const wall = new THREE.Shape([
      new THREE.Vector2(FAR, BED),
      new THREE.Vector2(WALL, BED),
      ...arc(0, Math.PI, 24).map(([x, y]) => new THREE.Vector2(x, y)),
    ]);
    const [side, top, round] = [BORE.r - 0.01, 3.1, 0.5];
    const hole = new THREE.Path();
    if (wide)
      hole
        .moveTo(-side, BED + 0.02)
        .lineTo(-side, top - round)
        .quadraticCurveTo(-side, top, round - side, top)
        .lineTo(side - round, top)
        .quadraticCurveTo(side, top, side, top - round)
        .lineTo(side, BED + 0.02);
    else hole.absarc(BORE.x, BORE.y, BORE.r, 0, Math.PI * 2, true);
    wall.holes.push(hole);
    kit.shape(new THREE.ShapeGeometry(wall, 32), tile, [0, 0, end * LONG], GLAZE);
    if (wide) continue;
    kit.shape(new THREE.TorusGeometry(BORE.r + 0.03, 0.09, 6, 40), foot, [BORE.x, BORE.y, end * LONG], {
      gloss: 0.6,
    });
  }
}
export const BORE = { x: 0, y: 0.95, r: 1.85 };

function globes(kit: TubeKit, { metal }: StationLook, fine: boolean) {
  for (const z of every(LAMPS.first - 8 * LAMPS.gap, LAMPS.last, LAMPS.gap)) {
    const top = SPRING + Math.sin(Math.acos((LAMPS.x - AXIS) / REACH)) * (CROWN - SPRING);
    kit.shape(
      new THREE.CylinderGeometry(0.011, 0.011, top - LAMPS.y, 6),
      metal,
      [LAMPS.x, (top + LAMPS.y) / 2, z],
      STEEL
    );
    kit.shape(new THREE.CylinderGeometry(0.045, 0.085, 0.05, 14), metal, [LAMPS.x, LAMPS.y + 0.1, z], STEEL);
    kit.glow(new THREE.SphereGeometry(0.125, fine ? 14 : 8, fine ? 9 : 6), 0xffe6bd, 1.75, [LAMPS.x, LAMPS.y, z]);
  }
}

interface Hung {
  solid: THREE.BufferGeometry;
  plates: THREE.BufferGeometry;
  posters: THREE.BufferGeometry;
}

const BOARD = { wide: 1.9, tall: 0.327, y: 1.56 };

function nameBoard(kit: TubeKit, plates: MeshBatch, { metal, foot }: StationLook, x: number, z: number) {
  const { wide, tall, y } = BOARD;
  kit.block([0.03, tall + 0.09, wide + 0.09], metal, [x - 0.015, y, z], STEEL, undefined, 0.01);
  kit.box([0.03, tall + 0.02, wide + 0.02], foot, [x - 0.03, y, z], { gloss: 0.8 });
  const place = new THREE.Matrix4().makeRotationY(-Math.PI / 2).setPosition(x - 0.047, y, z);
  plates.add(new THREE.PlaneGeometry(wide, tall), place, new THREE.Color(1, 1, 1));
}

function hung(
  fine: boolean,
  look: StationLook,
  x: number,
  signs: readonly number[],
  pairs: readonly number[],
  seats: readonly number[]
): Hung {
  const kit = new TubeKit(fine);
  const [plates, sheets] = [new MeshBatch(), new MeshBatch()];
  for (const z of signs)
    if (look.london) nameSign(kit, plates, x, z, 0);
    else nameBoard(kit, plates, look, x, z);
  let which = 2;
  for (const z of pairs)
    for (const dz of [-0.62, 0.62]) framedPoster(kit, sheets, x, z + dz, which++ % POSTER_COUNT, 0);
  for (const z of seats) bench(kit, x, z, 0);
  return { solid: kit.geometries()[0], plates: plates.geometry(), posters: sheets.geometry() };
}

function person({ look, pose, up = 0 }: Waiting, { out, z, turn = 0 }: Place, own: number, grain: Grain) {
  const kit = new TubeKit();
  const place = new THREE.Matrix4().makeRotationY(-Math.PI / 2 + own + turn).setPosition(WALL - out, up, z);
  for (const part of neighbour(look, pose, grain))
    kit.painted(part.applyMatrix4(place), { ground: 'cloth', gloss: 0.06 });
  return kit.geometries()[0];
}

const SITTER = seated(0.44, { nod: 0.1, glance: -0.4 });

function signage(): THREE.BufferGeometry[] {
  const made: THREE.BufferGeometry[] = [];
  for (const z of [0, 4.2, -4.2])
    made.push(
      tubePrintBook
        .printSheet('gap')
        .rotateX(-Math.PI / 2)
        .rotateY(Math.PI / 2)
        .translate(EDGE + 0.27, 0.004, z)
    );
  for (const turn of [0, Math.PI])
    made.push(tubePrintBook.printSheet('next').translate(0, 0, 0.045).rotateY(turn).translate(2.35, 2.72, -2.4));
  return made;
}

export interface PlatformShapes {
  solid: THREE.BufferGeometry;
  shining: THREE.BufferGeometry;
  near: Hung;
  far: Hung;
  crowds: THREE.BufferGeometry[][];
  signage: THREE.BufferGeometry[];
  wayOut: THREE.BufferGeometry;
}
const built = new Map<string, PlatformShapes>();

export function* platformShapes(look: StationLook, fine: boolean, wide = false): Steps<PlatformShapes> {
  const id = `${look.key} ${fine} ${wide}`;
  const known = built.get(id);
  if (known) return known;
  const kit = new TubeKit(fine);
  tiles(kit, look, fine);
  yield;
  ground(kit);
  yield;
  opening(kit, look);
  portals(kit, look, wide);
  globes(kit, look, fine);
  kit.block([1.16, 0.36, 0.08], 0x1f1c16, [2.35, 2.72, -2.4], { gloss: 0.4 }, undefined, 0.02);
  for (const x of [1.95, 2.75])
    kit.shape(new THREE.CylinderGeometry(0.009, 0.009, 1.2, 6), look.metal, [x, 3.45, -2.4], STEEL);
  kit.block([0.07, 0.29, 1.35], 0x2a2018, [WALL - 0.62, 2.5, 0], WOOD, undefined, 0.02);
  const [solid, shining] = kit.geometries();
  yield;
  const both = (at: readonly number[]) => at.flatMap((z) => [z, -z]);
  const near = hung(fine, look, WALL, both(SIGNS), both([6, 10.8, 15.6]), BENCHES);
  yield;
  const far = hung(fine, look, -FAR, [0, ...both([4.8, 9.6, 14.4])], both([2.4, 7.2, 12]), []);
  yield;
  const crowds: THREE.BufferGeometry[][] = [];
  for (const crowd of CROWDS) {
    const made: THREE.BufferGeometry[] = [];
    for (const place of crowd) {
      const { people } = look;
      const waiting = WAITING[place.who];
      const sits = place.out < 0.5;
      const who = {
        ...waiting,
        look: people?.[place.who % people.length] ?? waiting.look,
        pose: sits ? SITTER : waiting.pose,
      };
      made.push(person(who, place, waiting.turn, fine ? 'near' : 'far'));
      yield;
    }
    crowds.push(made);
  }
  const wayOut = new THREE.PlaneGeometry(1.28, 0.22).rotateY(-Math.PI / 2).translate(WALL - 0.66, 2.5, 0);
  const shapes = { solid, shining, near, far, crowds, signage: signage(), wayOut };
  built.set(id, shapes);
  return shapes;
}

function light(turned: boolean) {
  const way = turned ? -1 : 1;
  return tubeLight(
    [
      {
        at: [way * LAMPS.x, LAMPS.y],
        gap: LAMPS.gap,
        first: LAMPS.first,
        span: [-LAMPS.last, LAMPS.last],
        colour: 0xffe2b8,
        power: 1.75,
        reach: 2.1,
      },
      {
        at: [way * 0.3, 3.2],
        gap: 0,
        first: 0,
        span: [-LONG, LONG],
        colour: 0xffe2b4,
        power: 0.62,
        reach: 2.1,
      },
    ],
    0x423d34,
    [way * AXIS, SPRING, REACH]
  );
}

export interface Platform {
  group: THREE.Group;
  call: (words: string, crowd: number) => void;
}

export function createPlatform(shapes: PlatformShapes, look: StationLook): Platform {
  const group = new THREE.Group();
  const [lit, across] = [light(false), light(true)];
  const walls = tubeMesh(shapes.solid, lit);
  walls.onBeforeRender = (_, __, camera) => {
    walls.worldToLocal(lit.eye.value.setFromMatrixPosition(camera.matrixWorld));
    across.eye.value.set(-lit.eye.value.x, lit.eye.value.y, -lit.eye.value.z);
  };
  group.add(walls, new THREE.Mesh(shapes.shining, new THREE.MeshBasicMaterial({ vertexColors: true })));
  const plates: THREE.MeshBasicMaterial[] = [];
  for (const {
    hung: { solid, plates: names, posters },
    on,
    turn,
  } of [
    { hung: shapes.near, on: lit, turn: 0 },
    { hung: shapes.far, on: across, turn: Math.PI },
  ]) {
    const frames = new THREE.Mesh(solid, turn ? tubeMesh(solid, on).material : walls.material);
    const plate = tubePrints(new THREE.Texture(), names, on, 0.85);
    const paint = plate.material as THREE.MeshBasicMaterial;
    paint.addEventListener('dispose', () => paint.map?.dispose());
    plates.push(paint);
    const sheets = tubePrints(look.pictures(), posters, on, 0.3);
    for (const part of [frames, plate, sheets]) {
      part.rotation.y = turn;
      group.add(part);
    }
  }
  for (const print of shapes.signage) group.add(tubePrints(tubePrintBook.picture(), print, lit, 0.3));
  group.add(new THREE.Mesh(shapes.wayOut, new THREE.MeshBasicMaterial({ map: look.wayOut() })));
  const crowds = shapes.crowds.map((people) => {
    const made = new THREE.Group();
    made.add(...people.map((body) => new THREE.Mesh(body, walls.material)));
    group.add(made);
    return made;
  });
  return {
    group,
    call(words, crowd) {
      const name = look.name(words);
      for (const plate of plates) {
        plate.map?.dispose();
        plate.map = name;
      }
      for (const [i, people] of crowds.entries()) people.visible = i === crowd;
    },
  };
}
