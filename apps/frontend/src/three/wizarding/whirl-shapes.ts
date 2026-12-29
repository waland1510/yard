import * as THREE from 'three';
import type { Profile } from '../lathe';

type Marks = Readonly<Record<string, readonly number[]>>;

export interface Piece {
  shape: THREE.BufferGeometry;
  marks?: Marks;
}

export function assembled(pieces: readonly Piece[], corners: Readonly<Record<string, number>>): THREE.BufferGeometry {
  const pointsOf = (shape: THREE.BufferGeometry) => shape.getAttribute('position').count;
  const indexOf = (shape: THREE.BufferGeometry) =>
    shape.getIndex()?.array ?? Array.from({ length: pointsOf(shape) }, (_, i) => i);
  const points = pieces.reduce((sum, { shape }) => sum + pointsOf(shape), 0);
  const order = new Uint32Array(pieces.reduce((sum, { shape }) => sum + indexOf(shape).length, 0));
  const whole = new THREE.BufferGeometry();
  for (const [name, size] of Object.entries(corners)) {
    const data = new Float32Array(points * size);
    let base = 0;
    for (const { shape, marks = {} } of pieces) {
      const end = base + pointsOf(shape) * size;
      const mark = marks[name];
      if (mark) for (let i = base; i < end; i++) data[i] = mark[(i - base) % size] ?? 0;
      else if (shape.hasAttribute(name)) data.set(shape.getAttribute(name).array, base);
      base = end;
    }
    whole.setAttribute(name, new THREE.BufferAttribute(data, size));
  }
  let [first, next] = [0, 0];
  for (const { shape } of pieces) {
    for (const corner of indexOf(shape)) order[next++] = first + corner;
    first += pointsOf(shape);
    shape.dispose();
  }
  whole.setIndex(new THREE.BufferAttribute(order, 1));
  return whole;
}

export function copies(
  shape: THREE.BufferGeometry,
  sizes: Readonly<Record<string, number>>,
  many: number,
  copy: (i: number) => Marks
): THREE.InstancedBufferGeometry {
  const all = new THREE.InstancedBufferGeometry();
  for (const [name, attribute] of Object.entries(shape.attributes)) all.setAttribute(name, attribute);
  all.setIndex(shape.getIndex());
  all.instanceCount = many;
  const columns = Object.entries(sizes).map(([name, size]) => ({ name, size, data: new Float32Array(many * size) }));
  for (let i = 0; i < many; i++) {
    const marks = copy(i);
    for (const { name, size, data } of columns) data.set(marks[name].slice(0, size), i * size);
  }
  for (const { name, size, data } of columns) all.setAttribute(name, new THREE.InstancedBufferAttribute(data, size));
  return all;
}

interface Turning {
  inward?: boolean;
  flat?: boolean;
}

export function turned(
  profile: Profile,
  sides: number,
  { inward = false, flat = false }: Turning = {}
): THREE.BufferGeometry {
  const position: number[] = [];
  const normal: number[] = [];
  const uv: number[] = [];
  const index: number[] = [];
  const out = inward ? -1 : 1;
  const reach = flat ? 1 / Math.cos(Math.PI / sides) : 1;
  for (let side = 0; side < sides; side++) {
    const middle = (side / sides) * Math.PI * 2;
    const angles = [middle - Math.PI / sides, middle + Math.PI / sides];
    for (let j = 0; j + 1 < profile.length; j++) {
      const [[r0, y0], [r1, y1]] = [profile[j], profile[j + 1]];
      const long = Math.hypot(r1 - r0, y1 - y0) || 1;
      const [away, up] = [(out * (y1 - y0)) / long, (-out * (r1 - r0)) / long];
      const base = position.length / 3;
      for (const [r, y] of [
        [r0, y0],
        [r1, y1],
      ]) {
        angles.forEach((angle, i) => {
          const facing = flat ? middle : angle;
          position.push(r * reach * Math.cos(angle), y, r * reach * Math.sin(angle));
          normal.push(away * Math.cos(facing), up, away * Math.sin(facing));
          uv.push(flat ? (i - 0.5) * 2 * r * Math.tan(Math.PI / sides) : r * angle, y);
        });
      }
      index.push(...(inward ? [0, 1, 2, 1, 3, 2] : [0, 2, 1, 1, 2, 3]).map((corner) => base + corner));
    }
  }
  const shape = new THREE.BufferGeometry();
  shape.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  shape.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
  shape.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  shape.setIndex(index);
  return shape;
}

export function pushed(shape: THREE.BufferGeometry, to: (corner: THREE.Vector3) => void): THREE.BufferGeometry {
  const { position } = shape.attributes;
  const corner = new THREE.Vector3();
  for (let i = 0; i < position.count; i++) {
    to(corner.fromBufferAttribute(position, i));
    position.setXYZ(i, corner.x, corner.y, corner.z);
  }
  shape.computeVertexNormals();
  return shape;
}
