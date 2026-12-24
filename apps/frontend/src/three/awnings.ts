import * as THREE from 'three';
import { within } from './front-shapes';
import { JOINERY_REACH } from './house-windows';
import { type Shade, type StreetKit, shade, tinted } from './street-kit';

const [DROP, REACH] = [0.72, 1.4];

const TONGUE = new THREE.BufferGeometry();
{
  const rim = Array.from({ length: 7 }, (_, i) => {
    const angle = (Math.PI * i) / 6;
    return [-Math.cos(angle) / 2, -Math.sin(angle), 0];
  });
  const front = [0, 1, 2, 3, 4].flatMap((i) => [0, i + 1, i + 2]);
  const points = [...rim, ...rim].flat();
  TONGUE.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  TONGUE.setAttribute(
    'normal',
    new THREE.Float32BufferAttribute(
      [...rim, ...rim].flatMap((_, i) => [0, 0, i < 7 ? 1 : -1]),
      3
    )
  );
  TONGUE.setIndex([...front, ...[0, 1, 2, 3, 4].flatMap((i) => [7, i + 9, i + 8])]);
}

/** `y` is the height of the front edge, and the blind rises from there to the wall. */
export function awning(
  kit: StreetKit,
  colours: readonly [number, number],
  x: number,
  y: number,
  width: number,
  box: Shade = 0x2a2c2e
): void {
  const stripes = Math.max(4, Math.round(width / 0.42));
  const each = width / stripes;
  const fine = kit.fine && within(kit, JOINERY_REACH);
  for (let i = 0; i < stripes; i++) {
    const colour = shade(colours[i % 2]);
    const left = x - width / 2 + i * each;
    const under = tinted(0xffffff, 0.6).multiply(colour);
    kit.sheet('solid', colour, [left, y, REACH + 0.05], [each, 0, 0], [0, DROP, -REACH]);
    kit.sheet('solid', under, [left, y + DROP, 0.04], [each, 0, 0], [0, -DROP, REACH]);
    if (!fine) {
      kit.sheet('solid', colour, [left, y - 0.24, REACH + 0.06], [each, 0, 0], [0, 0.25, 0]);
      continue;
    }
    const front = REACH + 0.075;
    kit.sheet('solid', colour, [left, y - 0.1, front], [each, 0, 0], [0, 0.13, 0]);
    kit.sheet('solid', under, [left + each, y - 0.1, front], [-each, 0, 0], [0, 0.13, 0]);
    kit.shape(TONGUE, 'solid', colour, [left + each / 2, y - 0.1, front], [each, 0.13, 1]);
  }
  if (fine) works(kit, x, y, width, box);
}

function works(kit: StreetKit, x: number, y: number, width: number, box: Shade) {
  const steel: Shade = 0x6d7072;
  kit.box('trim', box, [x, y + DROP - 0.02, 0.07], [width + 0.12, 0.16, 0.16]);
  kit.rod('iron', steel, [x - width / 2, y + 0.01, REACH + 0.04], [x + width / 2, y + 0.01, REACH + 0.04], 0.022);
  for (const side of [-1, 1]) {
    const at = x + side * (width / 2 - 0.25);
    const elbow = [at - side * 0.55, y + DROP * 0.45, REACH * 0.52] as const;
    kit.rod('iron', steel, [at, y + DROP - 0.1, 0.12], elbow, 0.02);
    kit.rod('iron', steel, elbow, [at, y - 0.02, REACH + 0.02], 0.02);
  }
}
