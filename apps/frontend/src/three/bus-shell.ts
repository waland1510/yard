import * as THREE from 'three';
import { FRONT, REAR, SILL, STOREY } from './bus-plan';
import { Shell } from './vehicle-shell';

type Point = readonly [x: number, y: number, z: number];

const { clamp } = THREE.MathUtils;

export function busShell(decks: 2 | 3): Shell {
  const top = 4.2 + (decks - 2) * STOREY;
  const waist = 2.2;
  return new Shell({
    width: 2.44,
    bottom: SILL,
    top,
    rear: REAR,
    front: FRONT,
    round: [0.34, 0.36, 0.34],
    shape: (p) => {
      const upper = clamp((p.y - waist) / (top - waist), 0, 1);
      const skirt = clamp((0.9 - p.y) / 0.54, 0, 1);
      p.x *= 1 - 0.045 * upper ** 2 - 0.02 * skirt ** 2;
      const across = (p.x / 1.22) ** 2;
      p.z -= (0.26 * upper ** 1.4 + 0.05 * across) * clamp((p.z - 2.9) / 0.8, 0, 1);
      p.z += (0.2 * upper ** 2 + 0.04 * across) * clamp((-p.z - 2.9) / 0.8, 0, 1);
      p.y += 0.06 * (1 - across) * clamp((p.y - top + 0.5) / 0.5, 0, 1);
    },
  });
}

export const BUS_BODY = busShell(2);

interface End {
  shell: Shell;
  face: 'front' | 'rear';
  side: (y: number) => number;
  until: number;
  turn: number;
  thick: (y: number) => number;
}

export type Lining = (column: number, y: number) => Point;

export function endLining({ shell, face, side, until, turn, thick }: End): Lining {
  const depth = (x: number, y: number) => {
    let [a, b] = [x, y];
    let z = 0;
    for (let i = 0; i < 8; i++) {
      const at = shell.at(face, a, b, -thick(y));
      a += x - at.x;
      b += y - at.y;
      z = at.z;
    }
    return z;
  };
  return (column, y) => {
    const past = Math.abs(column) - turn;
    if (past <= 0) return [column, y, depth(column, y)];
    const [sign, angle] = [Math.sign(column), (past * Math.PI) / 2];
    const reach = depth(sign * turn, y) - until;
    return [sign * (turn + (side(y) - turn) * Math.sin(angle)), y, until + reach * Math.cos(angle)];
  };
}

export function sheetOver(columns: readonly (readonly Point[])[]) {
  const rows = columns[0].length;
  const quads = (wanted: (column: number, row: number) => boolean) =>
    columns.slice(1).flatMap((_, column) =>
      Array.from({ length: rows - 1 }, (_, row) => row)
        .filter((row) => wanted(column, row))
        .flatMap((row) => {
          const p = column * rows + row;
          return [p, p + rows, p + 1, p + 1, p + rows, p + rows + 1];
        })
    );
  const whole = new THREE.BufferGeometry();
  whole.setAttribute('position', new THREE.Float32BufferAttribute(columns.flat(2), 3));
  whole.setIndex(quads(() => true));
  whole.computeVertexNormals();
  return (wanted: (column: number, row: number) => boolean = () => true) =>
    whole.clone().setIndex(quads(wanted)).toNonIndexed();
}
