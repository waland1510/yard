import * as THREE from 'three';
import type { StreetKit } from '../street-kit';

type Surface = (u: number, v: number) => readonly [x: number, y: number, z: number, tone: number];

/** Smooth cloth from a formula. Its corners take the tone as a shade of whatever it is painted. */
function cloth([columns, rows]: readonly [number, number], at: Surface): THREE.BufferGeometry {
  const sheet = new THREE.PlaneGeometry(1, 1, columns, rows);
  const { position, uv } = sheet.attributes;
  const tones = new Float32Array(position.count * 3);
  for (let i = 0; i < position.count; i++) {
    const [x, y, z, tone] = at(uv.getX(i), uv.getY(i));
    position.setXYZ(i, x, y, z);
    tones.fill(tone, i * 3, i * 3 + 3);
  }
  sheet.setAttribute('color', new THREE.BufferAttribute(tones, 3));
  sheet.computeVertexNormals();
  return sheet;
}

const { sin, cos, PI, abs, max } = Math;

/** One unit long from the knot, gathered there and open at the far end, so the lining shows. */
const loop: Surface = (u, v) => {
  const angle = v * PI * 2;
  const swell = sin(Math.min(1, u * 1.16) * PI * 0.5) ** 0.85;
  const fold = cos(angle * 6 + 0.7) * (1 - u * 0.55);
  const [tall, deep] = [0.1 + 0.5 * swell, 0.09 + 0.2 * sin(u * PI * 0.72)];
  const front = max(0, cos(angle));
  const long = 1 + 0.09 * cos(sin(angle) * PI * 0.5) - 0.3 * front * u;
  return [
    u * long,
    sin(angle) * tall * (1 + 0.05 * fold) + 0.05 * u,
    cos(angle) * deep * (1 + 0.24 * fold),
    0.86 + 0.14 * fold * (1 - u * 0.4) - 0.34 * max(0, -cos(angle)) * u,
  ];
};

/** One unit long, hanging from the knot, with a swallow's tail. */
const tail: Surface = (u, v) => {
  const [across, down] = [u * 2 - 1, 1 - v];
  const wide = 0.07 + 0.16 * down ** 0.7;
  const notch = down > 0.99 ? 0.13 * (1 - abs(across)) : 0;
  const wave = sin(down * 9 + across * 0.9);
  return [
    0.05 + down ** 1.25 * 0.5 + across * wide,
    -down + notch + across * 0.07 * down,
    0.06 * wave * down + 0.05,
    0.9 + 0.14 * wave,
  ];
};

/** `size` is how far each loop reaches. It faces z with the knot in the middle. */
export function satinBow(kit: StreetKit, size: number, satin: number) {
  const [fold, end] = [cloth(kit.fine ? [18, 40] : [9, 20], loop), cloth(kit.fine ? [8, 26] : [4, 12], tail)];
  for (const side of [-1, 1]) {
    kit.shape(fold, 'solid', satin, [side * size * 0.06, 0, 0], [side * size, size, size], [0, 0, side * 0.1]);
    kit.shape(end, 'solid', satin, [0, -size * 0.06, -size * 0.04], [side * size * 0.9, size * 1.15, size * 0.9]);
  }
  for (const piece of [fold, end]) piece.dispose();
  const knot = cloth(kit.fine ? [20, 10] : [12, 6], (u, v) => {
    const angle = u * PI * 2;
    const round = 0.13 + 0.035 * sin(v * PI);
    const pleat = 1 + 0.06 * cos(v * PI * 6);
    return [
      cos(angle) * round * 0.95 * pleat,
      (v - 0.5) * 0.34,
      sin(angle) * round * pleat,
      0.84 + 0.14 * cos(v * PI * 6),
    ];
  });
  kit.shape(knot, 'solid', satin, [0, 0, size * 0.07], [size, size, -size]);
  knot.dispose();
}
