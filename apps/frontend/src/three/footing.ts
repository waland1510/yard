import * as THREE from 'three';
import { nextFrame } from './in-turns';
import { createLandings, spanOf } from './landings';
import { isGlass, isRestless, isWater } from './mesh-flags';

const CELL = 0.2;
const BIN = 0.1;
const LOWEST = -0.6;
/** No more than 32, because the heights are bits of one number. */
const BINS = 32;
const HIGHEST = LOWEST + BIN * BINS;
const STEP_UP = 3;
const ROUNDING = 1e-4;
const BODY = 0.3;
const WORK_BETWEEN_LOOKS = 1500;
const ROWS_AT_ONCE = 24;
const MEANWHILE_MS = 5;
/** A wall right between two cells would otherwise be rounded out of both. */
const SEAM = 0.001;

export interface Footing {
  readonly ready: boolean;
  /** Has to go on after `ready`: where jumps may end is found out last. */
  survey: (ms: number) => void;
  floorAt: (x: number, z: number, feet: number, drop?: number) => number | null;
  crowding: (x: number, z: number, feet: number, tall?: number) => number;
  headroom: (x: number, z: number, feet: number, sits?: boolean) => number;
  clear?: (point: THREE.Vector3, girth: number) => void;
  mayLand?: (x: number, z: number, floor: number) => boolean | undefined;
  isIndoors?: (x: number, z: number, feet: number) => boolean;
}

export const STEP_DOWN = 0.4;
export const BODY_HEIGHT = 1.6;
const OVERHEAD = 1;

const reachOfBody = Math.ceil(BODY / CELL);
const AROUND = Array.from({ length: (reachOfBody * 2 + 1) ** 2 }, (_, i) => {
  const side = reachOfBody * 2 + 1;
  return [(i % side) - reachOfBody, Math.floor(i / side) - reachOfBody] as const;
}).filter(([x, z]) => Math.hypot(x, z) * CELL <= BODY);

export function solidBlocks(owner: THREE.Object3D, boxes: readonly THREE.Box3[]): THREE.Mesh[] {
  owner.updateWorldMatrix(true, false);
  return boxes.map((box) => {
    const size = box.getSize(new THREE.Vector3());
    const { x, y, z } = box.getCenter(new THREE.Vector3());
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size).translate(x, y, z));
    mesh.matrixWorld.copy(owner.matrixWorld);
    return mesh;
  });
}

/** Skips what is `hollow`, so `solids` must hold its walls, or one walks through them. */
export function createFooting(
  scene: THREE.Object3D,
  solids: readonly THREE.Mesh[],
  reach: number,
  hollow: readonly THREE.Object3D[] = []
): Footing {
  const side = Math.ceil((reach * 2) / CELL);
  const filled = new Uint32Array(side * side);
  const flooded = new Uint32Array(side * side);
  const cellOf = (metres: number) => Math.floor((metres + reach) / CELL);
  const binOf = (y: number) => THREE.MathUtils.clamp(Math.floor((y - LOWEST) / BIN + ROUNDING), 0, BINS - 1);

  const [a, b, c] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  function fill(grid: Uint32Array, z0: number, z1: number): number {
    const [low, high] = [Math.min(a.y, b.y, c.y), Math.max(a.y, b.y, c.y)];
    if (low > HIGHEST || high < LOWEST) return 1;
    const x0 = Math.max(0, cellOf(Math.min(a.x, b.x, c.x)));
    const x1 = Math.min(side - 1, cellOf(Math.max(a.x, b.x, c.x)));
    if (x0 > x1) return 1;
    if (x0 === x1 && cellOf(Math.min(a.z, b.z, c.z)) === cellOf(Math.max(a.z, b.z, c.z))) {
      grid[z0 * side + x0] |= spanOf(binOf(low), binOf(high));
      return 1;
    }
    const nx = (b.y - a.y) * (c.z - a.z) - (b.z - a.z) * (c.y - a.y);
    const ny = (b.z - a.z) * (c.x - a.x) - (b.x - a.x) * (c.z - a.z);
    const nz = (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
    const half = CELL / 2 + SEAM;
    const rise = ((Math.abs(nx) + Math.abs(nz)) / Math.max(Math.abs(ny), 1e-9)) * half;
    const gentle = rise < BIN / 2;
    for (let iz = z0; iz <= z1; iz++) {
      const z = (iz + 0.5) * CELL - reach;
      for (let ix = x0; ix <= x1; ix++) {
        const x = (ix + 0.5) * CELL - reach;
        if (apart(a, b, c, x, z, half) || apart(b, c, a, x, z, half) || apart(c, a, b, x, z, half)) continue;
        const y = gentle ? a.y - (nx * (x - a.x) + nz * (z - a.z)) / ny : 0;
        const [from, to] = gentle
          ? [Math.max(low, y - rise), Math.min(high, y + rise)]
          : heightsOver(a, b, c, x, z, half);
        if (to < LOWEST || from > HIGHEST) continue;
        grid[iz * side + ix] |= spanOf(binOf(from), binOf(to));
      }
    }
    return (x1 - x0 + 1) * (z1 - z0 + 1);
  }

  function* shapes(): Generator<{ mesh: THREE.Mesh; grid: Uint32Array }> {
    const skipped = new Set(hollow);
    const waiting: THREE.Object3D[] = [scene];
    for (let object = waiting.pop(); object; object = waiting.pop()) {
      if (skipped.has(object) || (object !== scene && (!object.visible || isRestless(object)))) continue;
      if (object instanceof THREE.Mesh && !isAir(object))
        yield { mesh: object, grid: isWater(object) ? flooded : filled };
      waiting.push(...object.children);
    }
    for (const mesh of solids) yield { mesh, grid: filled };
  }

  const ball = new THREE.Sphere();
  const near = new THREE.Box3(new THREE.Vector3(-reach, LOWEST, -reach), new THREE.Vector3(reach, HIGHEST, reach));
  function* work(): Generator<void> {
    scene.updateMatrixWorld();
    const place = new THREE.Matrix4();
    let done = 0;
    for (const { mesh, grid } of shapes()) {
      const geometry = mesh.geometry as THREE.BufferGeometry;
      const { position } = geometry.attributes;
      if (!position) continue;
      if (!geometry.boundingSphere) geometry.computeBoundingSphere();
      const copies = mesh instanceof THREE.InstancedMesh ? mesh.count : 1;
      const { index, drawRange } = geometry;
      const end = Math.min((index ?? position).count, drawRange.start + drawRange.count);
      for (let copy = 0; copy < copies; copy++) {
        place.copy(mesh.matrixWorld);
        if (mesh instanceof THREE.InstancedMesh) {
          mesh.getMatrixAt(copy, place);
          place.premultiply(mesh.matrixWorld);
        }
        if (geometry.boundingSphere && !near.intersectsSphere(ball.copy(geometry.boundingSphere).applyMatrix4(place)))
          continue;
        for (let i = drawRange.start; i + 2 < end; i += 3) {
          a.fromBufferAttribute(position, index ? index.getX(i) : i).applyMatrix4(place);
          b.fromBufferAttribute(position, index ? index.getX(i + 1) : i + 1).applyMatrix4(place);
          c.fromBufferAttribute(position, index ? index.getX(i + 2) : i + 2).applyMatrix4(place);
          const last = Math.min(side - 1, cellOf(Math.max(a.z, b.z, c.z)));
          let row = Math.max(0, cellOf(Math.min(a.z, b.z, c.z)));
          do {
            done += row > last ? 1 : fill(grid, row, Math.min(last, row + ROWS_AT_ONCE - 1));
            row += ROWS_AT_ONCE;
            if (done < WORK_BETWEEN_LOOKS) continue;
            done = 0;
            yield;
          } while (row <= last);
        }
      }
    }
  }

  const at = (grid: Uint32Array, ix: number, iz: number) =>
    ix < 0 || iz < 0 || ix >= side || iz >= side ? 0 : grid[iz * side + ix];

  function floorsOf(ix: number, iz: number): number {
    const column = at(filled, ix, iz);
    // The top bit has to go: what reaches out of the survey has no top to stand on.
    const tops = column & ~(column >>> 1) & 0x7fffffff;
    const water = at(flooded, ix, iz);
    return water ? tops & ~spanOf(0, BINS - 1 - Math.clz32(water)) : tops;
  }

  function floorAt(x: number, z: number, feet: number, drop = STEP_DOWN): number | null {
    const from = binOf(feet);
    const within = spanOf(Math.max(0, from - Math.round(drop / BIN)), Math.min(BINS - 1, from + STEP_UP));
    const floors = floorsOf(cellOf(x), cellOf(z)) & within;
    return floors ? LOWEST + (BINS - 1 - Math.clz32(floors)) * BIN : null;
  }

  function crowdingAt(ix: number, iz: number, from: number, tall = BODY_HEIGHT): number {
    const body = spanOf(Math.min(BINS - 1, from + STEP_UP + 1), Math.min(BINS - 1, from + Math.round(tall / BIN)));
    let sum = 0;
    for (const [dx, dz] of AROUND) if (at(filled, ix + dx, iz + dz) & body) sum++;
    return sum;
  }

  function roomOver(ix: number, iz: number, bin: number): number {
    const above = at(filled, ix, iz) & spanOf(bin + Math.round(OVERHEAD / BIN), BINS - 1);
    return above ? BINS - 1 - Math.clz32(above & -above) - bin : Number.POSITIVE_INFINITY;
  }

  const landings = createLandings({ side, floorsOf, crowdingAt, roomOver });
  let ready = false;
  let isOpen = false;
  function* findOut(): Generator<void> {
    yield* work();
    ready = true;
    const [middle, floor] = [cellOf(0), floorAt(0, 0, 0)];
    isOpen = floor !== null && crowdingAt(middle, middle, binOf(floor)) === 0;
    if (floor !== null && isOpen) yield* landings.find(middle, middle, binOf(floor));
  }
  let task: Generator<void> | null = findOut();

  return {
    get ready() {
      return ready;
    },
    survey(ms) {
      const until = performance.now() + ms;
      while (task && performance.now() < until) if (task.next().done) task = null;
    },
    floorAt,
    crowding: (x, z, feet, tall) => crowdingAt(cellOf(x), cellOf(z), binOf(feet), tall),
    headroom: (x, z, feet) => LOWEST + (binOf(feet) + roomOver(cellOf(x), cellOf(z), binOf(feet))) * BIN - feet,
    mayLand: (x, z, floor) => (task || !isOpen ? undefined : landings.allow(cellOf(x), cellOf(z), binOf(floor))),
  };
}

function isAir(mesh: THREE.Mesh): boolean {
  const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
  return materials.every((material) => !material.visible || !(material.depthWrite || isGlass(material)));
}

/** Needs room for seven corners, the most that a triangle has once four lines cut it. */
const rings = [new Float64Array(24), new Float64Array(24)];

/** Must cut the triangle to the square first, or a thin one on a slope counts as a wall. */
function heightsOver(a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, x: number, z: number, half: number) {
  let [ring, next] = rings;
  let corners = 3;
  a.toArray(ring, 0);
  b.toArray(ring, 3);
  c.toArray(ring, 6);
  for (let line = 0; line < 4; line++) {
    const axis = line < 2 ? 0 : 2;
    const sign = line % 2 ? -1 : 1;
    const edge = (axis ? z : x) * sign + half;
    let kept = 0;
    for (let i = 0; i < corners; i++) {
      const [p, q] = [i * 3, ((i + 1) % corners) * 3];
      const [here, there] = [edge - ring[p + axis] * sign, edge - ring[q + axis] * sign];
      if (here >= 0) {
        for (let k = 0; k < 3; k++) next[kept * 3 + k] = ring[p + k];
        kept++;
      }
      if (here >= 0 === there >= 0) continue;
      const t = here / (here - there);
      for (let k = 0; k < 3; k++) next[kept * 3 + k] = ring[p + k] + (ring[q + k] - ring[p + k]) * t;
      kept++;
    }
    corners = kept;
    [ring, next] = [next, ring];
  }
  let [low, high] = [Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY];
  for (let i = 0; i < corners; i++) {
    low = Math.min(low, ring[i * 3 + 1]);
    high = Math.max(high, ring[i * 3 + 1]);
  }
  return [low, high];
}

function apart(p: THREE.Vector3, q: THREE.Vector3, third: THREE.Vector3, x: number, z: number, half: number) {
  const [nx, nz] = [q.z - p.z, p.x - q.x];
  const size = (Math.abs(nx) + Math.abs(nz)) * half;
  const square = nx * (x - p.x) + nz * (z - p.z);
  const inner = nx * (third.x - p.x) + nz * (third.z - p.z);
  return square - size > Math.max(0, inner) || square + size < Math.min(0, inner);
}

export async function surveyed(footing: Footing, signal: AbortSignal): Promise<void> {
  while (!footing.ready && !signal.aborted) {
    await nextFrame();
    footing.survey(MEANWHILE_MS);
  }
}
