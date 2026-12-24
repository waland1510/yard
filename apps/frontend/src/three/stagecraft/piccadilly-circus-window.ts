import * as THREE from 'three';
import { paintTexture } from '../canvas-textures';
import { makeRng, pickFrom } from '../rng';

interface Look {
  back: readonly [string, string];
  frame: string;
  shelf: string;
  goods: readonly string[];
}

const shopWindow = ({ back, frame, shelf, goods }: Look) =>
  paintTexture(768, 448, (c) => {
    const rng = makeRng(88);
    const glow = c.createLinearGradient(0, 0, 0, 448);
    glow.addColorStop(0, back[0]);
    glow.addColorStop(1, back[1]);
    c.fillStyle = glow;
    c.fillRect(0, 0, 768, 448);
    for (const y of [190, 300, 410]) {
      for (let x = 24; x < 744; x += 20 + rng() * 16) {
        const [w, h] = [12 + rng() * 15, 28 + rng() * 54];
        c.fillStyle = pickFrom(rng, goods);
        if (rng() > 0.4) c.fillRect(x, y - h, w, h);
        else {
          c.beginPath();
          c.arc(x + w / 2, y - w * 0.7, w * 0.7, 0, Math.PI * 2);
          c.fill();
          c.fillRect(x + w * 0.35, y - w * 2.2, w * 0.3, w);
        }
      }
      c.fillStyle = shelf;
      c.fillRect(0, y, 768, 8);
    }
    c.fillStyle = frame;
    for (let i = 0; i <= 6; i++) c.fillRect(i * 126 - (i % 3 ? 3 : 7), 0, i % 3 ? 6 : 14, 448);
    for (const y of [0, 96, 436]) c.fillRect(0, y, 768, 12);
  });

/** The phone setting has no rooms behind the glass, only London's painted cinema. This changes the picture. */
export function reglazed(london: THREE.Group, look: Look) {
  const picture = shopWindow(look);
  london.traverse((part) => {
    if (part.name !== 'piccadilly-arcade' || !(part instanceof THREE.Mesh)) return;
    part.material = new THREE.MeshBasicMaterial({ map: picture });
  });
  return picture;
}
