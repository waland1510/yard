import * as THREE from 'three';

const FACES = 4;
const NEAR = 0.08;

export interface Soup {
  count: number;
  spots: Float32Array;
  /** Which side of it is drawn: 1 the front, -1 the back, 0 both. 2 is glass and the like. */
  sides: Int8Array;
  owners: Uint16Array;
  things: THREE.Mesh[];
}

const isShown = (thing: THREE.Object3D | null): boolean => !thing || (thing.visible && isShown(thing.parent));

function isWall(paint: THREE.Material): boolean {
  return !paint.transparent && paint.alphaTest === 0 && paint.depthWrite && paint.colorWrite;
}

export function newSoup(most: number): Soup {
  return {
    count: 0,
    spots: new Float32Array(most * 9),
    sides: new Int8Array(most),
    owners: new Uint16Array(most),
    things: [],
  };
}

const [place, own] = [new THREE.Matrix4(), new THREE.Matrix4()];

export function gather(scene: THREE.Object3D, soup: Soup, skip: (thing: THREE.Mesh) => boolean = () => false) {
  soup.count = 0;
  soup.things.length = 0;
  scene.traverse((thing) => {
    if (!(thing instanceof THREE.Mesh) || thing instanceof THREE.SkinnedMesh || !isShown(thing) || skip(thing)) return;
    const paints: THREE.Material[] = [thing.material].flat();
    const geometry: THREE.BufferGeometry = thing.geometry;
    const { index } = geometry;
    const spots = geometry.getAttribute('position');
    if (!spots) return;
    const total = index?.count ?? spots.count;
    const { start, count } = geometry.drawRange;
    const [first, last] = [start, Math.min(total, start + count)];
    const parts = Array.isArray(thing.material)
      ? geometry.groups.map((part) => ({
          from: part.start,
          to: part.start + part.count,
          paint: paints[part.materialIndex ?? 0],
        }))
      : [{ from: first, to: last, paint: paints[0] }];
    const owner = soup.things.push(thing) - 1;
    const mirrored = thing.matrixWorld.determinant() < 0 ? -1 : 1;
    const copies = thing instanceof THREE.InstancedMesh ? thing.count : 1;
    for (const { from, to, paint } of parts) {
      if (!paint?.visible) continue;
      const facing = paint.side === THREE.DoubleSide ? 0 : (paint.side === THREE.BackSide ? -1 : 1) * mirrored;
      const side = isWall(paint) ? facing : 2;
      for (let copy = 0; copy < copies; copy++) {
        place.copy(thing.matrixWorld);
        if (thing instanceof THREE.InstancedMesh) {
          thing.getMatrixAt(copy, own);
          place.multiply(own);
        }
        const e = place.elements;
        for (let i = from; i + 2 < to; i += 3) {
          const t = soup.count;
          if (t >= soup.sides.length) throw new Error('More triangles than expected');
          for (let k = 0; k < 3; k++) {
            const n = index ? index.getX(i + k) : i + k;
            const [x, y, z] = [spots.getX(n), spots.getY(n), spots.getZ(n)];
            const o = t * 9 + k * 3;
            soup.spots[o] = e[0] * x + e[4] * y + e[8] * z + e[12];
            soup.spots[o + 1] = e[1] * x + e[5] * y + e[9] * z + e[13];
            soup.spots[o + 2] = e[2] * x + e[6] * y + e[10] * z + e[14];
          }
          soup.sides[t] = side;
          soup.owners[t] = owner;
          soup.count = t + 1;
        }
      }
    }
  });
}

export class Panorama {
  private readonly nearest: Float32Array;
  private readonly drawn: Float32Array;
  private readonly whose: Int32Array;
  private readonly corners = new Float32Array(3 * 8);

  constructor(readonly size: number) {
    const pixels = FACES * size * size;
    this.nearest = new Float32Array(pixels);
    this.drawn = new Float32Array(pixels);
    this.whose = new Int32Array(pixels);
  }

  look(soup: Soup, eye: THREE.Vector3) {
    this.nearest.fill(0);
    this.drawn.fill(0);
    this.whose.fill(-1);
    const { spots, sides, count } = soup;
    const p = this.corners;
    for (let t = 0, o = 0; t < count; t++, o += 9) {
      if (sides[t] === 2) continue;
      const ax = spots[o] - eye.x;
      const ay = spots[o + 1] - eye.y;
      const az = spots[o + 2] - eye.z;
      const bx = spots[o + 3] - eye.x;
      const by = spots[o + 4] - eye.y;
      const bz = spots[o + 5] - eye.z;
      const cx = spots[o + 6] - eye.x;
      const cy = spots[o + 7] - eye.y;
      const cz = spots[o + 8] - eye.z;
      const nx = (by - ay) * (cz - az) - (bz - az) * (cy - ay);
      const ny = (bz - az) * (cx - ax) - (bx - ax) * (cz - az);
      const nz = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
      const facing = -(nx * ax + ny * ay + nz * az);
      if (facing === 0) continue;
      const isDrawn = sides[t] === 0 || sides[t] > 0 === facing > 0;
      for (let f = 0; f < FACES; f++) {
        if (f === 0) this.set(ax, ay, -az, bx, by, -bz, cx, cy, -cz);
        else if (f === 1) this.set(az, ay, ax, bz, by, bx, cz, cy, cx);
        else if (f === 2) this.set(-ax, ay, az, -bx, by, bz, -cx, cy, cz);
        else this.set(-az, ay, -ax, -bz, by, -bx, -cz, cy, -cx);
        const z0 = p[2];
        const z1 = p[5];
        const z2 = p[8];
        if (z0 < NEAR && z1 < NEAR && z2 < NEAR) continue;
        if (p[0] > z0 && p[3] > z1 && p[6] > z2) continue;
        if (-p[0] > z0 && -p[3] > z1 && -p[6] > z2) continue;
        if (p[1] > z0 && p[4] > z1 && p[7] > z2) continue;
        if (-p[1] > z0 && -p[4] > z1 && -p[7] > z2) continue;
        const corners = z0 < NEAR || z1 < NEAR || z2 < NEAR ? this.clip() : 3;
        for (let k = 2; k < corners; k++) this.fill(f, 0, k - 1, k, t, isDrawn);
      }
    }
  }

  private set(
    ax: number,
    ay: number,
    az: number,
    bx: number,
    by: number,
    bz: number,
    cx: number,
    cy: number,
    cz: number
  ) {
    const p = this.corners;
    p[0] = ax;
    p[1] = ay;
    p[2] = az;
    p[3] = bx;
    p[4] = by;
    p[5] = bz;
    p[6] = cx;
    p[7] = cy;
    p[8] = cz;
  }

  private clip(): number {
    const p = this.corners;
    const from = Array.from(p.subarray(0, 9));
    let n = 0;
    for (let i = 0; i < 3; i++) {
      const [a, b] = [i * 3, ((i + 1) % 3) * 3];
      const [za, zb] = [from[a + 2], from[b + 2]];
      if (za >= NEAR) {
        p.set(from.slice(a, a + 3), n * 3);
        n++;
      }
      if (za >= NEAR !== zb >= NEAR) {
        const u = (NEAR - za) / (zb - za);
        for (let k = 0; k < 3; k++) p[n * 3 + k] = from[a + k] + (from[b + k] - from[a + k]) * u;
        n++;
      }
    }
    return n;
  }

  private fill(f: number, i: number, j: number, k: number, t: number, isDrawn: boolean) {
    const { corners: p, size, nearest, drawn, whose } = this;
    const [wa, wb, wc] = [1 / p[i * 3 + 2], 1 / p[j * 3 + 2], 1 / p[k * 3 + 2]];
    const half = size / 2;
    const xa = (p[i * 3] * wa + 1) * half;
    const ya = (1 - p[i * 3 + 1] * wa) * half;
    const xb = (p[j * 3] * wb + 1) * half;
    const yb = (1 - p[j * 3 + 1] * wb) * half;
    const xc = (p[k * 3] * wc + 1) * half;
    const yc = (1 - p[k * 3 + 1] * wc) * half;
    const left = Math.max(0, Math.ceil(Math.min(xa, xb, xc) - 0.5));
    const right = Math.min(size - 1, Math.floor(Math.max(xa, xb, xc) - 0.5));
    if (left > right) return;
    const top = Math.max(0, Math.ceil(Math.min(ya, yb, yc) - 0.5));
    const bottom = Math.min(size - 1, Math.floor(Math.max(ya, yb, yc) - 0.5));
    if (top > bottom) return;
    const area = (xb - xa) * (yc - ya) - (yb - ya) * (xc - xa);
    if (Math.abs(area) < 1e-9) return;
    const per = 1 / area;
    for (let y = top; y <= bottom; y++) {
      const py = y + 0.5;
      for (let x = left; x <= right; x++) {
        const px = x + 0.5;
        const u = ((xb - px) * (yc - py) - (yb - py) * (xc - px)) * per;
        if (u < 0) continue;
        const v = ((xc - px) * (ya - py) - (yc - py) * (xa - px)) * per;
        if (v < 0 || u + v > 1) continue;
        const w = u * wa + v * wb + (1 - u - v) * wc;
        const at = (f * size + y) * size + x;
        if (w > nearest[at]) {
          nearest[at] = w;
          whose[at] = isDrawn ? -2 : t;
        }
        if (isDrawn && w > drawn[at]) drawn[at] = w;
      }
    }
  }

  holes(
    eye: THREE.Vector3,
    gap: number,
    tell: (triangle: number, at: THREE.Vector3, away: number, seen: number) => void
  ) {
    const { size, nearest, drawn, whose } = this;
    const isHole = (i: number) => whose[i] >= 0 && (drawn[i] > 0 ? 1 / drawn[i] : 1e9) - 1 / nearest[i] >= gap;
    const at = new THREE.Vector3();
    for (let i = 0; i < whose.length; i++) {
      const [x, y] = [i % size, Math.floor(i / size) % size];
      if (x === size - 1 || y === size - 1) continue;
      if (!isHole(i) || !isHole(i + 1) || !isHole(i + size) || !isHole(i + size + 1)) continue;
      const away = 1 / nearest[i];
      this.towards(i, at).multiplyScalar(away).add(eye);
      tell(whose[i], at, away, drawn[i] > 0 ? 1 / drawn[i] : Number.POSITIVE_INFINITY);
    }
  }

  private towards(i: number, out: THREE.Vector3): THREE.Vector3 {
    const { size } = this;
    const f = Math.floor(i / (size * size));
    const right = (((i % size) + 0.5) / size) * 2 - 1;
    const up = 1 - (((Math.floor(i / size) % size) + 0.5) / size) * 2;
    if (f === 0) return out.set(right, up, -1);
    if (f === 1) return out.set(1, up, right);
    if (f === 2) return out.set(-right, up, 1);
    return out.set(-1, up, -right);
  }
}
