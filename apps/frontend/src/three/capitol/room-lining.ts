import * as THREE from 'three';
import { keptFaces } from '../kept-faces';
import type { Paint } from '../saloon-kit';
import type { Spot, TubeKit } from '../tube-light';
import type { Outline, Shell, ShellFace } from '../vehicle-shell';

const PLAIN: Spot = [0, 0, 0];

function sheet(points: readonly THREE.Vector3[], index: number[]) {
  const made = new THREE.BufferGeometry();
  made.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(
      points.flatMap((point) => point.toArray()),
      3
    )
  );
  made.setIndex(index);
  made.computeVertexNormals();
  return made;
}

function netted(points: readonly THREE.Vector3[], across: number) {
  const index: number[] = [];
  for (let i = 0; i + across < points.length; i += across)
    for (let k = i; k < i + across - 1; k++) index.push(k, k + 1, k + across, k + 1, k + across + 1, k + across);
  return sheet(points, index);
}

/** `as` and `bs` must hold its neighbours' columns and rows, or light shows through the seam. */
export function edged(
  [a0, a1]: readonly [number, number],
  [b0, b1]: readonly [number, number],
  as: readonly number[] = [],
  bs: readonly number[] = []
): Outline {
  const between = (cuts: readonly number[], from: number, to: number) => cuts.filter((c) => c > from && c < to);
  const [across, up] = [between(as, a0, a1), between(bs, b0, b1)];
  return [
    [a0, b0],
    ...across.map((a) => [a, b0] as const),
    [a1, b0],
    ...up.map((b) => [a1, b] as const),
    [a1, b1],
    ...[...across].reverse().map((a) => [a, b1] as const),
    [a0, b1],
    ...[...up].reverse().map((b) => [a0, b] as const),
  ];
}

export class Lining {
  constructor(
    private readonly kit: TubeKit,
    private readonly hull: Shell,
    private readonly inset = 0.06,
    private readonly berth?: THREE.Matrix4
  ) {}

  private put(geometry: THREE.BufferGeometry, { colour, ...look }: Paint) {
    this.kit.shape(this.berth ? geometry.applyMatrix4(this.berth) : geometry, colour, PLAIN, look);
  }

  at(face: ShellFace, a: number, b: number, inset = this.inset) {
    return this.hull.at(face, a, b, -inset);
  }

  net(face: ShellFace, as: readonly number[], bs: readonly number[], paint: Paint, inset = this.inset) {
    const points = bs.flatMap((b) => as.map((a) => this.at(face, a, b, inset)));
    this.put(netted(points, as.length), paint);
  }

  cut(face: ShellFace, outline: Outline, openings: readonly Outline[], paint: Paint) {
    const flat = (line: Outline) => line.map(([a, b]) => new THREE.Vector2(a, b));
    const shape = new THREE.Shape(flat(outline));
    shape.holes = openings.map((opening) => new THREE.Path(flat(opening)));
    const made = new THREE.ShapeGeometry(shape);
    const { position } = made.attributes;
    for (let i = 0; i < position.count; i++) {
      const { x, y, z } = this.at(face, position.getX(i), position.getY(i));
      position.setXYZ(i, x, y, z);
    }
    made.computeVertexNormals();
    this.put(made, paint);
  }

  reveal(face: ShellFace, outline: Outline, paint: Paint, wide = 0) {
    const closed = [...outline, outline[0]];
    const [as, bs] = [outline.map(([a]) => a), outline.map(([, b]) => b)];
    const middle = (all: number[]) => (Math.min(...all) + Math.max(...all)) / 2;
    const half = (all: number[]) => (Math.max(...all) - Math.min(...all)) / 2;
    const [a0, b0, across, up] = [middle(as), middle(bs), 1 + wide / half(as), 1 + wide / half(bs)];
    const rows = [
      ...(wide ? [closed.map(([a, b]) => this.at(face, a0 + (a - a0) * across, b0 + (b - b0) * up))] : []),
      closed.map(([a, b]) => this.at(face, a, b, this.inset + wide * 0.7)),
      closed.map(([a, b]) => this.at(face, a, b, 0)),
    ];
    this.put(netted(rows.flat(), closed.length), paint);
  }

  bead(face: ShellFace, line: Outline, radius: number, paint: Paint, sides = 4, closed = false) {
    const whole = this.hull.bead(face, line, radius, { sides, closed, lift: -this.inset });
    const isInTheWall = (corner: number) => Math.sin(((corner % sides) / sides) * Math.PI * 2) > 0.1;
    this.put(
      keptFaces(whole, (corner) => !isInTheWall(corner)),
      paint
    );
  }

  floor(y: number, zs: readonly number[], paint: Paint, ahead: readonly number[] = []) {
    const points = zs.flatMap((z) => (['right', 'left'] as const).map((face) => this.at(face, z, y)));
    this.put(netted(points, 2), paint);
    if (!ahead.length) return;
    const edge = ahead.map((x) => this.at('front', x, y));
    const chord = edge.map((point) => point.clone().setZ(this.at('left', zs[zs.length - 1], y).z));
    this.put(netted([...chord, ...edge], edge.length), paint);
  }
}
