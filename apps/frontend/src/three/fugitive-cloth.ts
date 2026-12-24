import * as THREE from 'three';
import { type Grain, hill, mix, Sculpt, smooth } from './figure-sculpt';

const { mapLinear } = THREE.MathUtils;

/** Must run upwards, from the hem to the collar. */
type Outline = readonly (readonly [radius: number, height: number])[];

type Strip = readonly [height: number, from: number, to: number];

export const thinned = <T>(rings: readonly T[], grain: Grain) =>
  grain === 'near' ? rings : rings.filter((_, i) => i % 2 === 0 || i === rings.length - 1);

const FOLDS = 0.045;

function radiusAt(outline: Outline, y: number) {
  const last = outline.length - 1;
  if (y <= outline[0][1]) return outline[0][0];
  if (y >= outline[last][1]) return outline[last][0];
  const i = outline.findIndex(([, top]) => top > y) - 1;
  const [a, b] = [outline[i], outline[i + 1]];
  const [before, after] = [outline[Math.max(0, i - 1)], outline[Math.min(last, i + 2)]];
  const span = b[1] - a[1];
  const from = ((b[0] - before[0]) / (b[1] - before[1])) * span;
  const to = ((after[0] - a[0]) / (after[1] - a[1])) * span;
  const k = (y - a[1]) / span;
  const [k2, k3] = [k * k, k * k * k];
  return (2 * k3 - 3 * k2 + 1) * a[0] + (k3 - 2 * k2 + k) * from + (3 * k2 - 2 * k3) * b[0] + (k3 - k2) * to;
}

function ringsOf(grain: Grain, outline: Outline) {
  const steps = grain === 'near' ? 6 : 2;
  return outline.flatMap(([, y], i) => {
    const next = outline[i + 1];
    if (!next) return [y];
    return Array.from({ length: steps }, (_, k) => mix(y, next[1], k / steps));
  });
}

function surface(outline: Outline) {
  const inner = outline.slice(0, -2);
  const [, waist] = inner.reduce((a, b) => (b[0] < a[0] ? b : a), inner[0]);
  const hem = outline[0][1];
  return (angle: number, y: number) => {
    const low = waist - hem > 0.08 ? smooth(waist, hem, y) : 0;
    const swing = Math.sin(angle * 7 + 0.9 + low * 0.5) * 0.65 + Math.sin(angle * 11 + 2.4) * 0.35;
    const tuck = 0.012 * hill(y, waist, 0.075) * Math.sin(y * 95 + 1.7 * Math.sin(angle * 2 + 0.4));
    const armpit = -0.03 * hill(y, 1.33, 0.1) * Math.abs(Math.sin(angle)) ** 6;
    return radiusAt(outline, y) * (1 + FOLDS * low * swing + tuck + armpit);
  };
}

export function garment(grain: Grain, outline: Outline): THREE.BufferGeometry {
  const columns = grain === 'near' ? 60 : 28;
  const at = surface(outline);
  const heights = ringsOf(grain, outline);
  const geometry = new Sculpt()
    .sheet(
      heights.length,
      columns + 1,
      (r, c) => {
        const angle = (c / columns) * Math.PI * 2;
        const radius = at(angle, heights[r]);
        return { x: Math.sin(angle) * radius, y: heights[r], z: Math.cos(angle) * radius };
      },
      false
    )
    .finish();
  const uv = heights.flatMap((_, r) =>
    Array.from({ length: columns + 1 }, (_, c) => [c / columns, r / (heights.length - 1)]).flat()
  );
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  const normals = geometry.getAttribute('normal');
  for (let r = 0; r < heights.length; r++) {
    const [first, last] = [r * (columns + 1), r * (columns + 1) + columns];
    const joined = new THREE.Vector3().fromBufferAttribute(normals, first);
    joined.add(new THREE.Vector3().fromBufferAttribute(normals, last)).normalize();
    for (const i of [first, last]) normals.setXYZ(i, joined.x, joined.y, joined.z);
  }
  geometry.userData.garment = true;
  return geometry;
}

export function sewn(
  grain: Grain,
  outline: Outline,
  rows: readonly Strip[],
  { out = 0.008, columns = 6 }: { out?: number; columns?: number } = {}
): THREE.BufferGeometry {
  const round = surface(outline);
  const rings = ringsOf(grain, outline);
  // The garment is flat between its rings and columns: whatever lies on it has to bend at the same places, or the
  // garment shows through.
  const at = (angle: number, y: number) => {
    const above = rings.findIndex((ring) => ring > y);
    const [low, high] = [rings[above - 1], rings[above]];
    return mapLinear(y, low, high, round(angle, low), round(angle, high));
  };
  const widest = Math.max(...rows.map(([, from, to]) => to - from));
  const across = grain === 'near' ? columns : 2 + Math.ceil(widest / 0.24);
  const bent = rows.flatMap((row, i): Strip[] => {
    const next = rows[i + 1];
    if (!next) return [row];
    return [row[0], ...rings.filter((y) => y > row[0] && y < next[0])].map((y) => [
      y,
      mapLinear(y, row[0], next[0], row[1], next[1]),
      mapLinear(y, row[0], next[0], row[2], next[2]),
    ]);
  });
  const edged = [bent[0], ...bent, bent[bent.length - 1]];
  const turns: number[] = [];
  const geometry = new Sculpt()
    .sheet(
      edged.length,
      across + 2,
      (r, c) => {
        const [y, from, to] = edged[r];
        const angle = mix(from, to, Math.min(1, Math.max(0, (c - 1) / (across - 1))));
        const rim = r === 0 || c === 0 || r === edged.length - 1 || c === across + 1;
        const radius = at(angle, y) + (rim ? -0.004 : out);
        turns.push(angle / (Math.PI * 2), 0.5);
        return { x: Math.sin(angle) * radius, y, z: Math.cos(angle) * radius };
      },
      false
    )
    .finish();
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(turns, 2));
  return geometry;
}

const around = (grain: Grain) => (grain === 'near' ? 40 : 24);

export function brimGeometry(outer: number, dip: number, grain: Grain): THREE.BufferGeometry {
  const reach = thinned([0, 0.35, 0.7, 0.93, 1, 0.97, 0.7, 0.35, 0], grain);
  const columns = around(grain);
  return new Sculpt()
    .sheet(reach.length, columns, (r, c) => {
      const angle = (c / columns) * Math.PI * 2;
      const far = reach[r];
      const radius = mix(0.12, outer, far);
      const lift = 0.03 * Math.sin(angle) ** 2 - dip * Math.max(0, Math.cos(angle)) - dip * 0.3 * Math.cos(angle) ** 2;
      return {
        x: Math.sin(angle) * radius,
        y: lift * far ** 1.6 + Math.sign(r - (reach.length - 1) / 2) * 0.005,
        z: Math.cos(angle) * radius * 1.06,
      };
    })
    .finish();
}

const CROWN = [
  [0, 1],
  [0.18, 0.99],
  [0.45, 0.95],
  [0.72, 0.9],
  [0.9, 0.84],
  [0.98, 0.74],
  [1, 0.58],
  [0.93, 0.36],
  [0.86, 0.16],
  [0.84, 0],
] as const;

export function pinchedCrown(radius: number, height: number, grain: Grain): THREE.BufferGeometry {
  const rings = thinned(CROWN, grain);
  const columns = around(grain);
  return new Sculpt()
    .sheet(rings.length, columns, (r, c) => {
      const [up, wide] = rings[r];
      const angle = (c / columns) * Math.PI * 2;
      const [s, k] = [Math.sin(angle), Math.cos(angle)];
      const pinch =
        0.24 * smooth(0.35, 0.95, up) * hill(Math.abs(angle > Math.PI ? angle - Math.PI * 2 : angle), 0.62, 0.3);
      const rise = 1 + 0.07 * k * smooth(0.6, 1, up);
      return {
        x: s * wide * radius * (1 - pinch),
        y: up * height * rise + 0.012 * smooth(0.4, 0, wide) * Math.abs(k),
        z: k * wide * radius * 1.06 * (1 - pinch * 0.35),
      };
    })
    .finish();
}
