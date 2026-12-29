import * as THREE from 'three';
import type { UvRect } from './mesh-batch';
import { type Layer, type Point, type Shade, StreetKit, shade } from './street-kit';

type Corner = readonly [x: number, y: number];

const SPARE = 0.035;
const FEWEST = 3;
const MOST = 7;
const NOWHERE: UvRect = [0, 0, 0, 0];

const cross = (o: Corner, a: Corner, b: Corner) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);

/** Must run anticlockwise, or what `flat` makes of it faces away. */
function hull(corners: readonly Corner[]): Corner[] {
  const sorted = [...corners].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const half = (from: readonly Corner[]) => {
    const kept: Corner[] = [];
    for (const corner of from) {
      while (kept.length > 1 && cross(kept[kept.length - 2], kept[kept.length - 1], corner) <= 1e-12) kept.pop();
      kept.push(corner);
    }
    return kept.slice(0, -1);
  };
  return [...half(sorted), ...half([...sorted].reverse())];
}

function simpler(outline: Corner[]): Corner[] {
  const kept = [...outline];
  const whole = kept.reduce((sum, corner, i) => sum + cross(kept[0], corner, kept[(i + 1) % kept.length]), 0);
  while (kept.length > FEWEST) {
    const losses = kept.map((corner, i) =>
      Math.abs(cross(kept[(i + kept.length - 1) % kept.length], corner, kept[(i + 1) % kept.length]))
    );
    const least = Math.min(...losses);
    if (kept.length <= MOST && least > whole * SPARE) break;
    kept.splice(losses.indexOf(least), 1);
  }
  return kept;
}

/** Flattens every piece to face +z. `texel` is a spot of the sheet that leaves colours as they are. */
export class FrontKit extends StreetKit {
  private inward = new THREE.Matrix4();
  private outward = new THREE.Matrix4();

  constructor(private readonly texel: (layer: Layer, colour: THREE.Color) => UvRect = () => NOWHERE) {
    super();
  }

  override start(frame: THREE.Matrix4) {
    super.start(frame);
    this.outward = frame.clone();
    this.inward = frame.clone().invert();
  }

  protected override place(source: THREE.BufferGeometry, layer: Layer, colour: Shade, matrix: THREE.Matrix4) {
    const seen = matrix.clone().premultiply(this.inward);
    const spots: Corner[] = [];
    const spot = new THREE.Vector3();
    let front = Number.NEGATIVE_INFINITY;
    const { position } = source.attributes;
    for (let i = 0; i < position.count; i++) {
      spot.fromBufferAttribute(position, i).applyMatrix4(seen);
      front = Math.max(front, spot.z);
      spots.push([spot.x, spot.y]);
    }
    const tint = shade(colour);
    const draw = (outline: readonly Corner[]) =>
      this.layer(layer).flat(
        this.outward,
        outline.map(([x, y]) => [x, y, front] as const),
        tint,
        this.texel(layer, tint)
      );
    if (!(source instanceof THREE.LatheGeometry)) {
      draw(simpler(hull(spots)));
      return;
    }
    const { points } = source.parameters;
    const rim = ({ x, y }: THREE.Vector2, side: 1 | -1): Corner => {
      spot.set(side * x, y, 0).applyMatrix4(seen);
      return [spot.x, spot.y];
    };
    for (let i = 1; i < points.length; i++) {
      const [low, high] = [points[i - 1], points[i]];
      const outline = hull([rim(low, 1), rim(low, -1), rim(high, 1), rim(high, -1)]);
      if (outline.length >= FEWEST) draw(outline);
    }
  }

  override box(layer: Layer, colour: Shade, [x, y, z]: Point, [w, h, d]: Point) {
    this.slab(layer, colour, [x, y + h / 2, z], [w, h, d]);
  }

  override pane(rect: UvRect, x: number, y: number, z: number, w: number, h: number, colour?: Shade) {
    const facing = this.world(0, 0, 1)
      .sub(this.world(0, 0, 0))
      .transformDirection(this.inward);
    if (facing.z > 0.5) super.pane(rect, x, y, z, w, h, colour);
  }
}
