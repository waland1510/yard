import * as THREE from 'three';
import type { Painter } from '../street-atlas';
import type { StreetKit } from '../street-kit';
import type { Restyle } from '../world-set';
import { breakdown, excuse } from './trafalgar-square-breakdown';
import { parade } from './trafalgar-square-parade';
import { grandstands, SILKS, wavers } from './trafalgar-square-stands';
import { gentlemanAhead, vainStatue } from './trafalgar-square-statue';
import { TIN } from './trafalgar-square-tin';

const plaque: Painter = (ctx, glow, w, h) => {
  ctx.fillStyle = '#0d4a4d';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#e0a93a';
  ctx.lineWidth = h * 0.05;
  ctx.strokeRect(h * 0.07, h * 0.07, w - h * 0.14, h * 0.86);
  for (const [layer, strength] of [
    [ctx, 1],
    [glow, 0.75],
  ] as const) {
    layer.globalAlpha = strength;
    layer.fillStyle = '#ffd98a';
    layer.textAlign = 'center';
    layer.textBaseline = 'middle';
    layer.font = `800 ${h * 0.27}px "Gill Sans", "Trebuchet MS", sans-serif`;
    layer.fillText('A VERY HANDSOME MAN', w / 2, h * 0.34, w * 0.86);
    layer.font = `600 ${h * 0.17}px "Gill Sans", "Trebuchet MS", sans-serif`;
    layer.fillText('put up by himself, to himself, for everybody', w / 2, h * 0.68, w * 0.86);
    layer.globalAlpha = 1;
  }
};

const CORNICE = { y: 4.78, z: -23 };

/** The lions have had their manes put in rollers for the parade. */
function rollers(kit: StreetKit) {
  const count = kit.fine ? 13 : 7;
  for (const side of [-1, 1])
    kit.at(side * 3.48, 3.02, -16.9, side * 0.441, () => {
      for (let i = 0; i < count; i++) {
        const turn = (i / (count - 1) - 0.5) * 3.7;
        const [x, y] = [Math.sin(turn) * 0.78, Math.cos(turn) * 0.8];
        kit.slab('trim', SILKS[i % 3], [x, y, -0.02], [0.2, 0.2, 0.42], [0, 0, -turn + Math.PI / 4]);
        kit.slab('trim', SILKS[i % 3], [x, y, -0.02], [0.2, 0.2, 0.42], [0, 0, -turn]);
        kit.rod('trim', TIN.gold, [x * 0.98, y * 0.98, 0.24], [x * 1.25, y * 1.25, 0.24], 0.018);
      }
    });
}

export const trafalgarSquare: Restyle = {
  hour: 'dusk',
  atlas: [1024, 512],
  without: ['trafalgar-fountain'],
  *add({ kit, atlas, rng, group, london, fine, onTick }) {
    yield* gentlemanAhead(fine);
    const [, rear] = london.children.filter(({ name }) => name === 'landseer-lions');
    if (rear instanceof THREE.InstancedMesh) {
      rear.removeFromParent();
      rear.geometry.dispose();
      rear.dispose();
    }
    onTick(vainStatue(group, london, fine));
    yield;
    onTick(parade(group, fine));
    yield;
    onTick(wavers(group, yield* grandstands(kit, rng)));
    yield;
    rollers(kit);
    breakdown(kit, group, atlas.cell('excuse', 300, 300, excuse));
    kit.box('trim', TIN.deep, [0, CORNICE.y, CORNICE.z - 0.13], [4.46, 1.2, 0.12]);
    kit.pane(atlas.cell('plaque', 640, 160, plaque), 0, CORNICE.y + 0.07, CORNICE.z - 0.065, 4.3, 1.08);
  },
};
