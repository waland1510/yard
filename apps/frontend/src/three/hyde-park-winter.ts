import * as THREE from 'three';
import { paintTexture } from './canvas-textures';
import { withyColours } from './foliage-season';
import type { landmarkDetails } from './landmark-details';
import { makeRng } from './rng';

const SIDE = 512;
const INK = ['#d3d3d0', '#b5aa9c', '#8d7e70', '#685849', '#4d4036'] as const;
const FORK = 0.29;

function crownOfTwigs(): THREE.CanvasTexture {
  return paintTexture(SIDE, SIDE, (ctx) => {
    const rng = makeRng(1207);
    ctx.clearRect(0, 0, SIDE, SIDE);
    ctx.lineCap = 'round';
    const grow = (x: number, y: number, heading: number, length: number, order: number) => {
      const tip = [x + Math.cos(heading) * length, y - Math.sin(heading) * length] as const;
      ctx.strokeStyle = INK[order];
      ctx.lineWidth = 1.9 + order ** 1.5 * 1.15;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(...tip);
      ctx.stroke();
      if (order === 0) return;
      for (const side of [-1, 0, 1]) {
        const bend = side * (0.44 + rng() * 0.26) + (rng() - 0.5) * 0.3 + (Math.PI / 2 - heading) * 0.08;
        grow(...tip, heading + bend, length * (0.64 + rng() * 0.2), order - 1);
      }
    };
    for (let i = -3; i <= 3; i++)
      grow(SIDE / 2, SIDE - 3, Math.PI / 2 - i * 0.35 + (rng() - 0.5) * 0.14, 128 - Math.abs(i) * 19, 4);
  });
}

/** Lit from above on every side, or the sheets of one crown would show by their different tones. */
function crownSheet(): THREE.BufferGeometry {
  const sheet = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0);
  const { normal } = sheet.attributes;
  for (let i = 0; i < normal.count; i++) normal.setXYZ(i, 0, 1, 0);
  return sheet;
}

/** Trees without their leaves for the plain tier: real boughs, and a picture of the twigs. */
export function winterTrees({ block }: ReturnType<typeof landmarkDetails>) {
  const twigs = crownOfTwigs();
  const bark = new THREE.MeshStandardMaterial({ color: 0x55463a, emissive: 0x17110e, roughness: 0.96 });
  const spray = new THREE.MeshStandardMaterial({
    map: twigs,
    emissive: 0x2a2320,
    emissiveMap: twigs,
    alphaTest: 0.12,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    roughness: 1,
  });
  const withies = withyColours().map(
    (color) => new THREE.MeshStandardMaterial({ color, emissive: 0x2a1c10, roughness: 0.86 })
  );
  const limb = new THREE.CylinderGeometry(0.52, 1, 1, 6, 1, true).translate(0, 0.5, 0);
  const sheet = crownSheet();

  function crown(x: number, y: number, z: number, size: number, turn: number, sheets: number) {
    for (let i = 0; i < sheets; i++) block(spray, x, y, z, size * 1.04, size, 1, turn + (i * Math.PI) / sheets, sheet);
  }
  return {
    twigs,
    withies,
    crown,
    tree(x: number, z: number, height: number, turn: number, boughs: number) {
      const [fork, thick] = [height * FORK, height * 0.023];
      block(bark, x, -0.1, z, thick, fork + 0.35, thick, turn, limb);
      for (let i = 0; i < boughs; i++) {
        const long = height * (0.24 + (i % 3) * 0.05);
        const lean = 0.22 + (i % 3) * 0.2;
        block(bark, x, fork, z, thick * 0.5, long, thick * 0.5, turn + i * 2.4, limb, lean);
      }
      crown(x, fork, z, height * (1 - FORK), turn, boughs ? 3 : 2);
    },
    bush(x: number, y: number, z: number, size: number, turn: number) {
      crown(x, y, z, size * 1.9, turn, 2);
    },
  };
}
