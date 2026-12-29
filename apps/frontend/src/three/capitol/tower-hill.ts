import * as THREE from 'three';
import { paintTexture } from '../canvas-textures';
import { nameBoard } from '../name-board';
import { lit } from '../street-kit';
import type { Restyle } from '../world-set';
import { emblem } from './emblem';
import { banner, barrier, brazier, broadcastPicture, capitolArt, lampCarriage, mastScreen, sentryBox } from './pieces';
import { flames, hovercraft, searchlights } from './sky';
import { ordersPicture, postedNotice } from './tower-hill-orders';

const PAVEMENT = 0.054;
const CAUSEWAY = 0.17;
const BASTION = { x: 7.67, top: 8.99, z: -21.7 };
const GATEHOUSE = 6.5;
const YARD_LAMP = { x: 8.6, z: -6.2 };
/** Must miss the buttresses and arrow loops in tower-walls.ts, which differ from side to side. */
const WALL_BANNERS = [-24.9, -15.6, -13.1, 13.4, 15.95, 24.9];

const garrisonSilk = () =>
  paintTexture(256, 512, (ctx) => {
    ctx.fillStyle = '#a3231f';
    ctx.fillRect(0, 0, 256, 512);
    ctx.strokeStyle = '#e7c15a';
    ctx.lineWidth = 6;
    ctx.strokeRect(10, 0, 236, 500);
    emblem(ctx, 128, 170, 84);
    ctx.fillStyle = '#e7c15a';
    for (const y of [330, 372, 414]) ctx.fillRect(72, y, 112, 10);
  });

export const towerHill: Restyle = {
  atlas: [1024, 512],
  without: ['gate-name'],
  add: ({ kit, atlas, group, london, keep, onTick }) => {
    const { banner: cloth } = capitolArt(atlas);
    const curfew = atlas.cell(
      'curfew',
      256,
      320,
      ordersPicture([
        { text: 'BY ORDER OF THE CAPITOL', size: 0.05, y: 0.28 },
        { text: 'CURFEW', size: 0.17, y: 0.44, ink: '#8f1d1b' },
        { text: 'FROM NIGHTFALL', size: 0.075, y: 0.6 },
        { text: 'NO CROSSING', size: 0.07, y: 0.76 },
        { text: 'WITHOUT PAPERS', size: 0.07, y: 0.86 },
      ])
    );
    const watch = atlas.cell('gate-broadcast', 352, 192, broadcastPicture('CURFEW IN FORCE', 'RETURN TO YOUR HOMES'));
    const name = atlas.cell(
      'garrison-name',
      800,
      100,
      nameBoard({
        text: 'PEACEKEEPER  GARRISON',
        field: '#18191d',
        ink: '#f4f5f6',
        edge: '#a3231f',
        font: '700 {} "Helvetica Neue", Arial, sans-serif',
        size: 0.56,
        glow: 0.6,
      })
    );
    kit.pane(name, 0, 5.245, -20.82, 6.33, 0.79);
    mastScreen(kit, watch, [0, GATEHOUSE, -22.1], [4.4, 2.4], 1.8);

    const silk = keep(garrisonSilk());
    london.traverse((part) => {
      if (!(part instanceof THREE.InstancedMesh) || !(part.material instanceof THREE.MeshStandardMaterial)) return;
      if (part.material.emissiveMap) Object.assign(part.material, { map: silk, emissiveMap: silk });
    });
    for (const x of WALL_BANNERS) banner(kit, cloth, [x, 5.5, -21.84], [1.25, 2.9], 0.18);
    for (const side of [-1, 1]) {
      sentryBox(kit, [side * 3.5, PAVEMENT, -6.2]);
      barrier(kit, [side * 8.4, PAVEMENT, -7.3], 7.4);
      lampCarriage(kit, [side * YARD_LAMP.x, PAVEMENT, YARD_LAMP.z]);
      lampCarriage(kit, [side * BASTION.x, BASTION.top, BASTION.z]);
      kit.ball('glow', lit(0xff4a3a, 1.6), [side * 1.98, 1.63, -20.4], [0.08, 0.08, 0.08]);
    }
    barrier(kit, [0, CAUSEWAY, -9.5], 3.3);
    postedNotice(kit, curfew, [-5.7, PAVEMENT, -6.5], [1.2, 1.5], 0.35, 0.9);

    onTick(flames(group, [brazier(kit, [-4.1, GATEHOUSE, -22.3]), brazier(kit, [4.1, GATEHOUSE, -22.3])], 1.2));
    onTick(
      searchlights(group, [
        { at: [-YARD_LAMP.x, PAVEMENT + 0.92, YARD_LAMP.z], reach: 70, speed: 0.21 },
        { at: [YARD_LAMP.x, PAVEMENT + 0.92, YARD_LAMP.z], reach: 70, speed: 0.25, from: 2.2 },
        { at: [-BASTION.x, BASTION.top + 0.92, BASTION.z], reach: 80, speed: 0.17, from: 1.3 },
        { at: [BASTION.x, BASTION.top + 0.92, BASTION.z], reach: 80, speed: 0.19, from: 4.1 },
      ])
    );
    onTick(hovercraft(group, [{ centre: [0, 27, -34], radius: 26, speed: 6.5, from: 16.6 }]));
  },
};
