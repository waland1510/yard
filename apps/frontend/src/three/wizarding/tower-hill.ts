import * as THREE from 'three';
import { WHOLE } from '../court-kit';
import { candles } from '../enchantments';
import { steamPlumes } from '../marylebone-art';
import { modelled } from '../modelled';
import type { Painter } from '../street-atlas';
import { bevelled } from '../street-furniture';
import type { Point } from '../street-kit';
import type { Restyle } from '../world-set';
import { sleepingDragon } from './tower-hill-dragon';
import { bowlName, postLantern, supper } from './tower-hill-supper';

const SNORES = 4;
const CANDLES: readonly Point[] = Array.from({ length: 18 }, (_, i) => [
  (i % 2 ? 1 : -1) * (3.4 + ((i * 5) % 9) * 1.15),
  1.6 + ((i * 7) % 11) * 0.24,
  -9 - ((i * 4) % 9) * 1.05,
]);

const notice: Painter = (ctx, glow, w, h) => {
  ctx.fillStyle = '#2b1b13';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#a87b35';
  ctx.lineWidth = 5;
  ctx.strokeRect(9, 9, w - 18, h - 18);
  for (const layer of [ctx, glow]) {
    layer.fillStyle = '#f0cd86';
    layer.textAlign = 'center';
    layer.textBaseline = 'middle';
    for (const [line, size, y] of [
      ['PLEASE DO NOT', 34, 0.3],
      ['TICKLE', 58, 0.61],
      ['it is only resting its eyes', 21, 0.85],
    ] as const) {
      layer.font = `700 ${size}px Georgia, serif`;
      layer.fillText(line, w / 2, h * y, w * 0.86);
    }
    layer.globalAlpha = 0.35;
  }
};

/** Letters of smoke, for anybody who doubts that it is asleep. */
function snores(group: THREE.Group, [x, y, z]: readonly [number, number, number]) {
  const letter = modelled((kit) => {
    for (const up of [0.42, -0.42]) kit.slab('solid', 0xffffff, [0, up, 0], [0.8, 0.16, 0.12]);
    kit.slab('solid', 0xffffff, [0, 0, 0], [0.16, 1.02, 0.12], [0, 0, -0.72]);
  });
  const smoke = new THREE.MeshBasicMaterial({ color: 0xbfb2dc, transparent: true, opacity: 0.6, depthWrite: false });
  const letters = new THREE.InstancedMesh(letter, smoke, SNORES);
  letters.name = 'dragon-snores';
  letters.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  letters.frustumCulled = false;
  group.add(letters);
  const place = new THREE.Object3D();
  return (t: number) => {
    for (let i = 0; i < SNORES; i++) {
      const age = (t * 0.11 + i / SNORES + 0.18) % 1;
      place.position.set(x + age * 2.4 + Math.sin(age * 7 + i) * 0.4, y + 0.6 + age * 5.4, z + age * 0.6);
      place.rotation.z = Math.sin(age * 5 + i) * 0.3;
      place.scale.setScalar(Math.sin(Math.min(1, age * 1.08) * Math.PI) ** 0.6 * (0.35 + age * 0.85));
      place.updateMatrix();
      letters.setMatrixAt(i, place.matrix);
    }
    letters.instanceMatrix.needsUpdate = true;
  };
}

export const towerHill: Restyle = {
  add: ({ kit, group, atlas, fine, keep, onTick }) => {
    const breathe = sleepingDragon(group, fine, keep);
    const nose = breathe(0);
    const { steam, time } = steamPlumes(group);
    steam(nose.x + 0.3, nose.y, nose.z + 0.1, 3.6, 4.4);
    steam(nose.x + 0.1, nose.y, nose.z + 0.35, 2.6, 3.4);
    const snore = snores(group, [nose.x, nose.y, nose.z]);

    const board = atlas.cell('notice', 320, 170, notice);
    kit.at(-4.7, 0, -6.7, 0.42, () => {
      for (const side of [-1, 1]) kit.post('solid', 0x4a3324, [side * 0.55, 0, -0.1], 0.06, side > 0 ? 1.7 : 1.76);
      kit.shape(bevelled(1.56, 0.86, 0.08, 0.014), 'solid', 0x3a271a, [0, 1.24, 0], WHOLE);
      kit.pane(board, 0, 0.85, 0.05, 1.47, 0.78);
      postLantern(kit, [0.55, 1.72, -0.1]);
    });
    const bowl = atlas.cell('bowl', 320, 86, bowlName);
    kit.at(4.6, 0, -6.6, -0.38, () => supper(kit, bowl));
    candles(kit, CANDLES);
    onTick((t) => {
      breathe(t);
      time.value = t;
      snore(t);
    });
  },
};
