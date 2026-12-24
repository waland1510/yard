import * as THREE from 'three';
import { lit, type StreetKit } from '../street-kit';

/** Two units wide with its middle at the origin. */
const outline = new THREE.Shape()
  .moveTo(0, -0.98)
  .bezierCurveTo(-0.3, -0.62, -1, -0.28, -1, 0.3)
  .bezierCurveTo(-1, 0.98, -0.24, 1.02, 0, 0.5)
  .bezierCurveTo(0.24, 1.02, 1, 0.98, 1, 0.3)
  .bezierCurveTo(1, -0.28, 0.3, -0.62, 0, -0.98);

const upperLip = new THREE.Shape()
  .moveTo(-1, 0)
  .bezierCurveTo(-0.75, 0.22, -0.48, 0.5, -0.26, 0.48)
  .quadraticCurveTo(-0.08, 0.46, 0, 0.34)
  .quadraticCurveTo(0.08, 0.46, 0.26, 0.48)
  .bezierCurveTo(0.48, 0.5, 0.75, 0.22, 1, 0)
  .quadraticCurveTo(0.6, 0.1, 0.28, 0.06)
  .quadraticCurveTo(0, 0, -0.28, 0.06)
  .quadraticCurveTo(-0.6, 0.1, -1, 0);
const lowerLip = new THREE.Shape()
  .moveTo(-0.94, -0.07)
  .quadraticCurveTo(-0.5, 0, 0, -0.07)
  .quadraticCurveTo(0.5, 0, 0.94, -0.07)
  .bezierCurveTo(0.6, -0.5, 0.3, -0.62, 0, -0.62)
  .bezierCurveTo(-0.3, -0.62, -0.6, -0.5, -0.94, -0.07);

export const flatHeart = (steps: number) => new THREE.ShapeGeometry(outline, steps);

/** One solid heart to be thrown about in numbers. */
export const smallHeart = (fine: boolean) =>
  new THREE.ExtrudeGeometry(outline, {
    depth: 0.3,
    curveSegments: fine ? 9 : 4,
    bevelEnabled: fine,
    bevelSize: 0.08,
    bevelThickness: 0.1,
    bevelSegments: 2,
  });

/** An enamelled heart in relief, kissed once. `size` is half its width. */
export function marqueeHeart(kit: StreetKit, size: number) {
  const steps = kit.fine ? 20 : 9;
  const layer = (grow: number, depth: number, z: number, colour: number) => {
    const slab = new THREE.ExtrudeGeometry(outline, {
      depth,
      curveSegments: steps,
      bevelSize: 0.045,
      bevelThickness: 0.05,
      bevelSegments: kit.fine ? 3 : 1,
    });
    kit.shape(slab, 'solid', colour, [0, 0, z], [size * grow, size * grow, size * 0.55]);
    slab.dispose();
  };
  layer(1.05, 0.22, 0, 0xffd77a);
  layer(1, 0.22, size * 0.05, 0xfff3f7);
  layer(0.83, 0.26, size * 0.07, 0xf2388f);
  const lips = new THREE.ShapeGeometry([upperLip, lowerLip], steps);
  const kiss = size * 0.46;
  kit.shape(lips, 'glow', lit(0xffe3ee, 1.12), [0, size * 0.1, size * 0.29], [kiss, kiss, 1], [0, 0, -0.13]);
  lips.dispose();
}

const BULBS = 44;

/** Every other bulb round the edge, beginning with the first or the second. */
export function heartBulbs(kit: StreetKit, size: number, first: 0 | 1) {
  const spots = outline.getSpacedPoints(BULBS);
  const bulb = new THREE.SphereGeometry(1, kit.fine ? 10 : 6, kit.fine ? 7 : 4);
  for (let i = first; i < BULBS; i += 2) {
    const [x, y] = [spots[i].x * size * 0.965, spots[i].y * size * 0.965];
    kit.shape(bulb, 'glow', lit(0xffeab0, 1.9), [x, y, size * 0.26], [0.2, 0.2, 0.2]);
  }
  bulb.dispose();
}
