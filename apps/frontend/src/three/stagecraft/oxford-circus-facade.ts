import * as THREE from 'three';
import { paintTexture } from '../canvas-textures';
import { CENTRE, RADIUS } from '../oxford-lights';

interface Look {
  stone: string;
  shade: string;
  frame: string;
  glass: readonly [string, string];
  door: string;
}

/** The phone setting has no carved front: all there is behind London's lights is a bare drum. */
export function paintedFront(group: THREE.Group, { stone, shade, frame, glass, door }: Look) {
  const [w, h] = [1536, 768];
  const metre = w / ((Math.PI / 2) * RADIUS);
  const up = (y: number) => h - y * metre;
  const picture = paintTexture(w, h, (c) => {
    c.fillStyle = stone;
    c.fillRect(0, 0, w, h);
    c.fillStyle = shade;
    for (const y of [3.1, 4.7, 8.05, 11.7]) c.fillRect(0, up(y + 0.14), w, 0.14 * metre);
    for (let y = 0.5; y < 3; y += 0.45) c.fillRect(0, up(y), w, 2);
    const light = c.createLinearGradient(0, up(11.4), 0, up(8.7));
    light.addColorStop(0, glass[0]);
    light.addColorStop(1, glass[1]);
    for (let i = 0; i < 15; i++) {
      const [x, r] = [((i + 0.5) / 15) * w, 0.48 * metre];
      for (const [grow, tone] of [
        [6, frame],
        [0, light],
      ] as const) {
        c.fillStyle = tone;
        c.beginPath();
        c.arc(x, up(10.85), r + grow, Math.PI, 0);
        c.lineTo(x + r + grow, up(8.75) + grow);
        c.lineTo(x - r - grow, up(8.75) + grow);
        c.fill();
      }
      c.fillStyle = frame;
      c.fillRect(x - 2, up(11.3), 4, 2.6 * metre);
      for (const y of [9.4, 10.1, 10.8]) c.fillRect(x - r, up(y), r * 2, 3);
    }
    c.fillStyle = door;
    c.fillRect(w / 2 - 3.4 * metre, up(3), 6.8 * metre, 3 * metre);
    for (let i = 0; i < 6; i++) {
      c.fillStyle = glass[i % 2];
      c.fillRect(w / 2 + (i - 3) * 1.12 * metre + 8, up(2.5), 1.12 * metre - 16, 2.2 * metre);
    }
  });
  const front = new THREE.Mesh(
    new THREE.CylinderGeometry(RADIUS, RADIUS, 12, 48, 1, true, -Math.PI / 4, Math.PI / 2),
    new THREE.MeshBasicMaterial({ map: picture })
  );
  front.name = 'painted-corner';
  front.position.set(0, 6, -CENTRE);
  group.add(front);
  return picture;
}
