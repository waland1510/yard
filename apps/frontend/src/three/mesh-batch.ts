import * as THREE from 'three';

export type UvRect = readonly [number, number, number, number];

const FULL: UvRect = [0, 0, 1, 1];

export class MeshBatch {
  private readonly positions: number[] = [];
  private readonly normals: number[] = [];
  private readonly uvs: number[] = [];
  private readonly colours: number[] = [];
  private readonly indices: number[] = [];
  private readonly point = new THREE.Vector3();
  private readonly turn = new THREE.Matrix3();

  get empty() {
    return this.indices.length === 0;
  }

  get size() {
    return this.indices.length;
  }

  join(other: MeshBatch) {
    const base = this.positions.length / 3;
    for (const name of ['positions', 'normals', 'uvs', 'colours'] as const)
      for (const value of other[name]) this[name].push(value);
    for (const index of other.indices) this.indices.push(base + index);
  }

  add(source: THREE.BufferGeometry, matrix: THREE.Matrix4, colour: THREE.Color, rect: UvRect = FULL) {
    const { position, normal, uv, color } = source.attributes;
    const base = this.positions.length / 3;
    const [u0, v0, u1, v1] = rect;
    this.turn.getNormalMatrix(matrix);
    for (let i = 0; i < position.count; i++) {
      this.point.fromBufferAttribute(position, i).applyMatrix4(matrix);
      this.positions.push(this.point.x, this.point.y, this.point.z);
      this.point.fromBufferAttribute(normal, i).applyMatrix3(this.turn).normalize();
      this.normals.push(this.point.x, this.point.y, this.point.z);
      this.colours.push(
        colour.r * (color?.getX(i) ?? 1),
        colour.g * (color?.getY(i) ?? 1),
        colour.b * (color?.getZ(i) ?? 1)
      );
      this.uvs.push(u0 + (u1 - u0) * (uv?.getX(i) ?? 0), v0 + (v1 - v0) * (uv?.getY(i) ?? 0));
    }
    const { index } = source;
    const flipped = matrix.determinant() < 0;
    const corners = index?.count ?? position.count;
    for (let i = 0; i < corners; i += 3) {
      const a = index ? index.getX(i) : i;
      const b = index ? index.getX(i + 1) : i + 1;
      const c = index ? index.getX(i + 2) : i + 2;
      this.indices.push(base + a, base + (flipped ? c : b), base + (flipped ? b : c));
    }
  }

  face(
    matrix: THREE.Matrix4,
    origin: readonly [number, number, number],
    across: readonly [number, number, number],
    up: readonly [number, number, number],
    colour: THREE.Color,
    top: THREE.Color = colour,
    rect: UvRect = FULL
  ) {
    const base = this.positions.length / 3;
    const nx = across[1] * up[2] - across[2] * up[1];
    const ny = across[2] * up[0] - across[0] * up[2];
    const nz = across[0] * up[1] - across[1] * up[0];
    for (let i = 0; i < 4; i++) {
      const s = i === 1 || i === 2 ? 1 : 0;
      const t = i > 1 ? 1 : 0;
      this.point
        .set(
          origin[0] + across[0] * s + up[0] * t,
          origin[1] + across[1] * s + up[1] * t,
          origin[2] + across[2] * s + up[2] * t
        )
        .applyMatrix4(matrix);
      this.positions.push(this.point.x, this.point.y, this.point.z);
      this.point.set(nx, ny, nz).transformDirection(matrix);
      this.normals.push(this.point.x, this.point.y, this.point.z);
      const shade = t ? top : colour;
      this.colours.push(shade.r, shade.g, shade.b);
      this.uvs.push(s ? rect[2] : rect[0], t ? rect[3] : rect[1]);
    }
    this.indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }

  fan(
    matrix: THREE.Matrix4,
    points: readonly (readonly [number, number, number])[],
    colour: THREE.Color,
    tile: number
  ) {
    const base = this.positions.length / 3;
    const up = new THREE.Vector3(0, 1, 0).transformDirection(matrix);
    for (const [x, y, z] of points) {
      this.point.set(x, y, z).applyMatrix4(matrix);
      this.positions.push(this.point.x, this.point.y, this.point.z);
      this.normals.push(up.x, up.y, up.z);
      this.colours.push(colour.r, colour.g, colour.b);
      this.uvs.push(x / tile, -z / tile);
    }
    for (let i = 2; i < points.length; i++) this.indices.push(base, base + i - 1, base + i);
  }

  /** The corners must go anticlockwise, seen from +z, or the face looks away. */
  flat(
    matrix: THREE.Matrix4,
    points: readonly (readonly [number, number, number])[],
    colour: THREE.Color,
    [u0, v0, u1, v1]: UvRect
  ) {
    const base = this.positions.length / 3;
    const out = new THREE.Vector3(0, 0, 1).transformDirection(matrix);
    for (const [x, y, z] of points) {
      this.point.set(x, y, z).applyMatrix4(matrix);
      this.positions.push(this.point.x, this.point.y, this.point.z);
      this.normals.push(out.x, out.y, out.z);
      this.colours.push(colour.r, colour.g, colour.b);
      this.uvs.push((u0 + u1) / 2, (v0 + v1) / 2);
    }
    for (let i = 2; i < points.length; i++) this.indices.push(base, base + i - 1, base + i);
  }

  card(
    matrix: THREE.Matrix4,
    centre: THREE.Vector3,
    across: THREE.Vector3,
    up: THREE.Vector3,
    normal: THREE.Vector3,
    colour: THREE.Color,
    [u0, v0, u1, v1]: UvRect
  ) {
    const base = this.positions.length / 3;
    const facing = normal.clone().transformDirection(matrix);
    for (let i = 0; i < 4; i++) {
      const s = i === 1 || i === 2 ? 1 : 0;
      const t = i > 1 ? 1 : 0;
      this.point
        .copy(centre)
        .addScaledVector(across, s - 0.5)
        .addScaledVector(up, t - 0.5)
        .applyMatrix4(matrix);
      this.positions.push(this.point.x, this.point.y, this.point.z);
      this.normals.push(facing.x, facing.y, facing.z);
      this.colours.push(colour.r, colour.g, colour.b);
      this.uvs.push(s ? u1 : u0, t ? v1 : v0);
    }
    this.indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
    this.indices.push(base, base + 2, base + 1, base, base + 3, base + 2);
  }

  geometry(): THREE.BufferGeometry {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(this.positions, 3));
    geometry.setAttribute('normal', new THREE.Float32BufferAttribute(this.normals, 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(this.uvs, 2));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(this.colours, 3));
    geometry.setIndex(this.indices);
    return geometry;
  }
}
