import * as THREE from 'three';
import type { Span } from '../saloon-kit';
import { type Entrance, reflective } from '../vehicle-kit';
import { type Outline, rectangle, rounded, type Shell, type ShellFace, surface } from '../vehicle-shell';

export interface Opening {
  face: ShellFace;
  along: Span;
  up: Span;
}

export const SIDES = [1, -1] as const;
export const flank = (side: 1 | -1) => (side === 1 ? 'left' : 'right');

export const inOpening = ({ along, up }: Opening, a: number, b: number) =>
  a > along[0] && a < along[1] && b > up[0] && b < up[1];

const RADIUS = 0.12;

export const outlineOf = ({ along, up }: Opening, fine: boolean): Outline =>
  rounded(rectangle(along[0], up[0], along[1], up[1]), RADIUS, fine ? 4 : 1, 0.6);

export function cornersOf(
  shell: Shell,
  { face, along, up }: Opening,
  fine: boolean,
  sheet: (face: ShellFace, a: number, b: number) => readonly [number, number] = () => [0, 0]
) {
  const [position, normal, uv, index]: number[][] = [[], [], [], []];
  const put = (a: number, b: number) => {
    position.push(...shell.at(face, a, b));
    normal.push(...shell.normal(face, a, b));
    uv.push(...sheet(face, a, b));
    return position.length / 3 - 1;
  };
  const curve = fine ? 4 : 1;
  const outline = rounded(rectangle(along[0], up[0], along[1], up[1]), RADIUS, curve, 99);
  const corners = [
    [along[0], up[0]],
    [along[1], up[0]],
    [along[1], up[1]],
    [along[0], up[1]],
  ];
  const turned = face === 'left' || face === 'rear';
  corners.forEach(([a, b], i) => {
    const middle = put(a, b);
    const arc = outline.slice(i * (curve + 1), (i + 1) * (curve + 1)).map(([p, q]) => put(p, q));
    for (let k = 0; k < curve; k++)
      index.push(...(turned ? [middle, arc[k], arc[k + 1]] : [middle, arc[k + 1], arc[k]]));
  });
  return surface(position, uv, index, normal);
}

export function turnedOver(sheet: THREE.BufferGeometry): THREE.BufferGeometry {
  const { index, attributes } = sheet;
  if (index)
    for (let i = 0; i < index.count; i += 3) {
      const first = index.getX(i);
      index.setX(i, index.getX(i + 1));
      index.setX(i + 1, first);
    }
  const { normal } = attributes;
  for (let i = 0; i < normal.count; i++) normal.setXYZ(i, -normal.getX(i), -normal.getY(i), -normal.getZ(i));
  return sheet;
}

/** Must stay one-sided, or those inside look out through a tinted pane. */
export const clearGlass = (colour = 0xd6ecf5, opacity = 0.16, shine = 1.2) =>
  reflective(
    new THREE.MeshStandardMaterial({ color: colour, roughness: 0.05, transparent: true, opacity, depthWrite: false }),
    shine
  );

function heartShape(size: number): THREE.Shape {
  const s = size;
  const heart = new THREE.Shape();
  heart.moveTo(0, -s * 0.9);
  heart.bezierCurveTo(-s * 1.2, -s * 0.1, -s * 0.9, s * 0.9, 0, s * 0.35);
  heart.bezierCurveTo(s * 0.9, s * 0.9, s * 1.2, -s * 0.1, 0, -s * 0.9);
  return heart;
}

export function heartPart(size: number, depth: number, fine: boolean): THREE.BufferGeometry {
  return new THREE.ExtrudeGeometry(heartShape(size), { depth, bevelEnabled: false, curveSegments: fine ? 10 : 4 });
}

export const leadAround =
  (ends: Span, side: number, door: THREE.Vector3): Entrance['way'] =>
  ({ x, z }) => {
    if (x > side / 2) return [door.clone()];
    const end = z > 0 ? ends[1] : ends[0];
    const corner = new THREE.Vector3(side, door.y, end);
    const isPast = Math.abs(z) > Math.abs(end) - 0.55;
    return isPast ? [corner, door.clone()] : [new THREE.Vector3(-side, door.y, end), corner, door.clone()];
  };
