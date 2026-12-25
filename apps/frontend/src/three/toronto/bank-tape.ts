import * as THREE from 'three';
import { paintTexture } from '../canvas-textures';

const QUOTES: readonly (readonly [what: string, trend: 1 | -1, figure: string])[] = [
  ['501 CAR', -1, '45 MIN'],
  ['RENT', 1, 'AGAIN'],
  ['ELEVATOR', -1, 'OUT'],
  ['PATIENCE', -1, '0.00'],
  ['RACCOONS', 1, '+3'],
];
const [WIDTH, HEIGHT] = [2560, 96];

const tape = () => {
  const map = paintTexture(WIDTH, HEIGHT, (ctx) => {
    ctx.fillStyle = '#07090c';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    ctx.font = '700 66px "Helvetica Neue", Arial, sans-serif';
    ctx.textBaseline = 'middle';
    QUOTES.forEach(([what, trend, figure], i) => {
      const x = (i / QUOTES.length) * WIDTH + 14;
      ctx.fillStyle = '#f4f6f8';
      ctx.fillText(what, x, 51, 226);
      ctx.fillStyle = trend > 0 ? '#5ee08a' : '#ff6a52';
      ctx.beginPath();
      ctx.moveTo(x + 238, 48 + 20 * trend);
      ctx.lineTo(x + 282, 48 + 20 * trend);
      ctx.lineTo(x + 260, 48 - 22 * trend);
      ctx.fill();
      ctx.fillText(figure, x + 294, 51, 200);
    });
  });
  map.wrapS = THREE.RepeatWrapping;
  return map;
};

export function delayTape(
  group: THREE.Group,
  [x, y, z]: readonly [number, number, number],
  [width, height]: readonly [number, number],
  keep: <T extends THREE.Texture>(texture: T) => T
) {
  const map = keep(tape());
  map.repeat.x = (width / height) * (HEIGHT / WIDTH);
  const tint = new THREE.Color(1.25, 1.25, 1.25);
  const band = new THREE.Mesh(
    new THREE.PlaneGeometry(width, height),
    new THREE.MeshBasicMaterial({ map, color: tint, fog: false })
  );
  band.name = 'delay-tape';
  band.position.set(x, y, z);
  group.add(band);
  return (t: number) => {
    map.offset.x = (t * 0.028) % 1;
  };
}
