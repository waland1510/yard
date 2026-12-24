import * as THREE from 'three';
import type { Point, StreetKit } from './street-kit';
import { festoon } from './street-props';

function silk(sides: number, hoops: number, steps: number) {
  const rows = hoops * steps;
  const profile = Array.from({ length: rows + 1 }, (_, i) => {
    const t = i / rows;
    const angle = (t - 0.5) * Math.PI * 0.82;
    const pinch = steps > 1 && i % steps === 0 ? 0.975 : 1;
    return new THREE.Vector2(Math.cos(angle) * pinch, Math.sin(angle));
  });
  const shape = new THREE.LatheGeometry(profile, sides);
  const { position } = shape.attributes;
  const color = new Float32Array(position.count * 3);
  const [bulb, rim, tone] = [new THREE.Color(1.5, 0.085, 0.03), new THREE.Color(0.34, 0.006, 0.008), new THREE.Color()];
  for (let i = 0; i < position.count; i++) {
    const y = position.getY(i);
    const warmth = Math.exp(-((y + 0.12) ** 2) * 2.6);
    const hoop = steps > 1 && (i % (rows + 1)) % steps === 0 ? 0.55 : 1;
    tone
      .copy(rim)
      .lerp(bulb, warmth)
      .multiplyScalar(hoop)
      .toArray(color, i * 3);
  }
  shape.setAttribute('color', new THREE.BufferAttribute(color, 3));
  return shape;
}

const NEAR = silk(18, 9, 2);
const PLAIN_NEAR = silk(10, 7, 2);
const MIDDLE = silk(12, 6, 1);
const FAR = silk(7, 4, 1);
const TASSEL = new THREE.CylinderGeometry(0.45, 1, 1, 7, 1, true).translate(0, 0.5, 0);
const GOLD = 0xb98a35;
const WHITE = new THREE.Color(1, 1, 1);

/** `y` is its middle; its cord ends at `y + 2r`. */
export function paperLantern(kit: StreetKit, [x, y, z]: Point, r: number, reach: 'near' | 'middle' | 'far') {
  const shapes = { near: kit.fine ? NEAR : PLAIN_NEAR, middle: MIDDLE, far: FAR };
  kit.shape(shapes[reach], 'glow', WHITE, [x, y, z], [r, r * 0.92, r]);
  kit.rod('iron', 0x1b1512, [x, y + r, z], [x, y + r * 2, z], 0.012);
  if (reach === 'far') {
    kit.slab('solid', GOLD, [x, y - r * 0.9, z], [r * 0.8, r * 0.16, r * 0.8]);
    kit.slab('solid', GOLD, [x, y + r * 0.92, z], [r * 0.8, r * 0.16, r * 0.8]);
    return;
  }
  kit.post('iron', GOLD, [x, y + r * 0.84, z], r * 0.4, r * 0.16);
  kit.post('iron', GOLD, [x, y - r * 0.98, z], r * 0.4, r * 0.14);
  kit.rod('solid', 0xa3161a, [x, y - r * 1.72, z], [x, y - r * 0.98, z], r * 0.1);
  if (reach === 'near') {
    kit.ball('iron', GOLD, [x, y - r * 1.12, z], [r * 0.11, r * 0.11, r * 0.11]);
    kit.shape(TASSEL, 'solid', 0xb01a1c, [x, y - r * 1.95, z], [r * 0.16, r * 0.72, r * 0.16]);
  }
}

export function lanternString(
  kit: StreetKit,
  {
    half,
    height,
    sag,
    z,
    r,
    count,
    reach,
  }: {
    half: number;
    height: number;
    sag: number;
    z: number;
    r: number;
    count: number;
    reach: 'near' | 'middle' | 'far';
  }
) {
  const cord = 0x14100f;
  festoon(
    half,
    height,
    sag,
    count,
    (x, y) => paperLantern(kit, [x, y - r * 2, z], r, reach),
    (a, b) => kit.rod('iron', cord, a, b, 0.014),
    z
  );
}

export const lanternGlow = (intensity: number) => ({ colour: 0xff5426, intensity, reach: 11, size: 2.4 });
