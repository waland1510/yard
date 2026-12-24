import type * as THREE from 'three';
import { v3 } from './growth';
import { pickFloat } from './rng';

type Rng = () => number;

export interface Outline {
  foot: number;
  /** `wide` is half the width; `widest` is a level, 0 at the foot to 1 at the top. */
  wide: number;
  widest: number;
  /** Exponents: 1 is a straight cone, 2 an ellipse, more is squarer. */
  above: number;
  below: number;
}

export interface Cluster {
  middle: THREE.Vector3;
  size: THREE.Vector3;
}

const GOLDEN = 2.39996;

export function reachAt({ wide, widest, above, below }: Outline, level: number): number {
  const away = level < widest ? (widest - level) / widest : (level - widest) / (1 - widest);
  const round = level < widest ? below : above;
  return wide * Math.max(0, 1 - Math.min(1, away) ** round) ** (1 / round);
}

export function crownClusters(
  rng: Rng,
  outline: Outline,
  height: number,
  count: number,
  axis: THREE.Vector3
): Cluster[] {
  const leaning = rng() * Math.PI * 2;
  const uneven = pickFloat(rng, 0.08, 0.2);
  const clusters: Cluster[] = [];
  for (let i = 0; i < count; i++) {
    const level = 1 - (i + 0.5) / count;
    const angle = i * GOLDEN + (rng() - 0.5) * 0.7;
    const size = outline.wide * pickFloat(rng, 0.27, 0.44) * Math.min(1.3, 1.15 + 3 / count);
    if (i > 1 && rng() < 0.1) continue;
    const lopsided = 1 + uneven * Math.cos(angle - leaning) + 0.07 * Math.cos(angle * 3 + leaning);
    const reach = Math.max(0, reachAt(outline, level) * lopsided * pickFloat(rng, 0.82, 1.06) - size * 0.7);
    const flat = pickFloat(rng, 0.66, 0.86);
    const y = Math.max(outline.foot + size * flat, outline.foot + (1 - outline.foot) * level);
    clusters.push({
      middle: v3(
        axis.x + Math.cos(angle) * reach * height,
        Math.min(y, 1 - size * flat * 0.7) * height,
        axis.z + Math.sin(angle) * reach * height
      ),
      size: v3(size, size * flat, size).multiplyScalar(height),
    });
  }
  return clusters;
}
