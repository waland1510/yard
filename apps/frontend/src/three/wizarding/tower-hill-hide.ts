import * as THREE from 'three';
import { paintTexture } from '../canvas-textures';
import { makeRng } from '../rng';

/** Overlapping scales, eight across. Dark at the root of each, so that it serves as a relief too. */
export function dragonScales() {
  const rng = makeRng(451);
  const [size, across] = [256, 8];
  const each = size / across;
  const map = paintTexture(size, size, (ctx) => {
    ctx.fillStyle = '#4a4a46';
    ctx.fillRect(0, 0, size, size);
    for (let row = -1; row <= across * 2; row++) {
      for (let k = -1; k <= across; k++) {
        const [x, y] = [(k + (row % 2 ? 0.5 : 0)) * each + each / 2, size - row * each * 0.5];
        const tone = 170 + rng() * 60;
        const lit = ctx.createLinearGradient(0, y - each * 0.62, 0, y + each * 0.34);
        lit.addColorStop(0, 'rgb(74, 74, 70)');
        lit.addColorStop(0.65, `rgb(${tone}, ${tone}, ${tone - 6})`);
        lit.addColorStop(1, 'rgb(255, 255, 248)');
        ctx.fillStyle = lit;
        ctx.beginPath();
        ctx.moveTo(x, y + each * 0.42);
        ctx.quadraticCurveTo(x + each * 0.56, y + each * 0.12, x + each * 0.46, y - each * 0.6);
        ctx.lineTo(x - each * 0.46, y - each * 0.6);
        ctx.quadraticCurveTo(x - each * 0.56, y + each * 0.12, x, y + each * 0.42);
        ctx.fill();
      }
    }
  });
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  return map;
}

const [RIDGE, FLANK, BELLY] = [0x17382f, 0x2a624a, 0x8f8250].map((tone) => new THREE.Color(tone));

/** `around` runs from the back over the flank to the belly at one half. */
export function hide(along: number, around: number): THREE.Color {
  const down = 0.5 - 0.5 * Math.cos(around * Math.PI * 2);
  const colour = RIDGE.clone().lerp(FLANK, THREE.MathUtils.smoothstep(down, 0, 0.45));
  colour.lerp(BELLY, THREE.MathUtils.smoothstep(down, 0.7, 0.92));
  return colour.multiplyScalar(0.92 + 0.2 * Math.sin(along * 90) ** 2);
}
