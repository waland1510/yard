import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { paintTexture } from '../canvas-textures';
import { CENTRE, RADIUS } from '../oxford-lights';
import { type Doors, doorway, ENTRANCE, paintDoors } from '../oxford-plain';

interface Look extends Doors {
  stone: string;
  shade: string;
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
    c.save();
    c.translate(w / 2 - (ENTRANCE.width / 2) * metre, up(ENTRANCE.height));
    c.scale(metre, metre);
    paintDoors(c, { frame, glass, door });
    c.restore();
  });
  const drum = new THREE.CylinderGeometry(RADIUS, RADIUS, 12, 48, 1, true, -Math.PI / 4, Math.PI / 2).translate(
    0,
    6,
    -CENTRE
  );
  const doors = doorway(0.06);
  const uv = doors.getAttribute('uv');
  for (let i = 0; i < uv.count; i++)
    uv.setXY(i, 0.5 + ((uv.getX(i) - 0.5) * ENTRANCE.width * metre) / w, (uv.getY(i) * ENTRANCE.height * metre) / h);
  const front = new THREE.Mesh(mergeGeometries([drum, doors]), new THREE.MeshBasicMaterial({ map: picture }));
  drum.dispose();
  doors.dispose();
  front.name = 'painted-corner';
  group.add(front);
  return picture;
}
