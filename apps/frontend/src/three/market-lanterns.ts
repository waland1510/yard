import * as THREE from 'three';
import { castLantern } from './street-furniture';
import { lit, type Point, type StreetKit } from './street-kit';

const IRON = 0x1d2a29;
const GILT = 0xa9803c;

function glass() {
  const made = new THREE.CylinderGeometry(0.87, 0.64, 1, 6, 4, true);
  const { position } = made.attributes;
  const color = new Float32Array(position.count * 3);
  const [mantle, dim, tone] = [new THREE.Color(3.4, 1.75, 0.62), new THREE.Color(0.62, 0.27, 0.08), new THREE.Color()];
  for (let i = 0; i < position.count; i++) {
    const y = position.getY(i);
    tone
      .copy(dim)
      .lerp(mantle, Math.exp(-((y + 0.08) ** 2) * 11))
      .toArray(color, i * 3);
  }
  made.setAttribute('color', new THREE.BufferAttribute(color, 3));
  return made;
}

const PANES = glass();
const CAP = new THREE.CylinderGeometry(0.18, 1, 1, 6);
const PLATE = new THREE.CylinderGeometry(1, 1, 1, 6);
const WHITE = new THREE.Color(1, 1, 1);

/** `y` is the middle of its glass. */
export function gasLantern(kit: StreetKit, [x, y, z]: Point, size: number, chain = 0) {
  const r = size * 0.305;
  const half = 0.314 * size;
  kit.shape(PANES, 'glow', WHITE, [x, y, z], [r, half * 2, r]);
  kit.shape(CAP, 'iron', IRON, [x, y + size * 0.422, z], [r * 1.19, size * 0.238, r * 1.19]);
  kit.shape(PLATE, 'iron', IRON, [x, y - size * 0.347, z], [r * 0.8, 0.08 * size, r * 0.8]);
  if (chain > 0) kit.rod('iron', IRON, [x, y + size * 0.5, z], [x, y + size * 0.5 + chain, z], 0.012);
  if (!kit.fine) return;
  kit.shape(PLATE, 'iron', GILT, [x, y + size * 0.3, z], [r * 1.02, 0.045 * size, r * 1.02]);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const [s, c] = [Math.sin(a), Math.cos(a)];
    kit.rod(
      'iron',
      IRON,
      [x + s * r * 0.64, y - half, z + c * r * 0.64],
      [x + s * r * 0.87, y + half, z + c * r * 0.87],
      0.014 * size
    );
  }
  kit.ball('iron', GILT, [x, y + size * 0.57, z], [r * 0.2, r * 0.26, r * 0.2]);
  kit.ball('iron', GILT, [x, y - size * 0.43, z], [r * 0.24, r * 0.26, r * 0.24]);
}

export function lanternPost(kit: StreetKit, [x, y, z]: Point, height: number) {
  if (kit.fine) {
    kit.at(x, y, z, 0, () => castLantern(kit, IRON, 0xffd9a0, height));
    return;
  }
  kit.post('iron', IRON, [x, 0, z], 0.07, height - 0.5);
  kit.post('iron', IRON, [x, 0, z], 0.15, 1.2);
  gasLantern(kit, [x, height - 0.06, z], 1.1);
}

export function bulbSwag(
  kit: StreetKit,
  from: Point,
  to: Point,
  sag: number,
  count: number,
  hang: (at: Point) => void
) {
  const on = (t: number): Point => [
    from[0] + (to[0] - from[0]) * t,
    from[1] + (to[1] - from[1]) * t - 4 * sag * t * (1 - t),
    from[2] + (to[2] - from[2]) * t,
  ];
  const lamp = lit(0xffa850, 4.5);
  for (let i = 0; i <= count; i++) {
    const [x, y, z] = on(i / count);
    if (i < count) kit.rod('iron', 0x17141a, [x, y, z], on((i + 1) / count), 0.014);
    if (kit.fine) {
      kit.rod('iron', 0x17141a, [x, y - 0.07, z], [x, y, z], 0.016);
      kit.ball('glow', lamp, [x, y - 0.11, z], [0.042, 0.056, 0.042]);
    } else kit.bud('glow', lamp, [x, y - 0.08, z], 0.055, 0);
    if (i % 7 === 4) hang([x, y, z]);
  }
}
