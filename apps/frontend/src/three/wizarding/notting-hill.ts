import * as THREE from 'three';
import { clearOut, sendHome } from '../stagecraft/camden-market-tools';
import { clearBoxes } from '../stagecraft/notting-hill-boards';
import { lit, type Point, type StreetKit } from '../street-kit';
import type { Restyle, Stage } from '../world-set';
import { learner, tetheredBrooms } from './notting-hill-brooms';
import { nameBoardPlace, sleepingOwls } from './notting-hill-owls';
import { pumpkinStall } from './notting-hill-pumpkins';
import { hangWizardBoards, nameBoard, stallBoard } from './notting-hill-signs';

const IRON = 0x1d1b26;

/** What the two middle barrows sold: flowers on the left, antiques on the right. */
export function wares(x: number, y: number, z: number) {
  const [across, deep] = [Math.abs(Math.abs(x) - 5.205), z + 12.663];
  if (across > 1.89 || deep < -0.72 || deep > 1.45) return false;
  return (y > 0.93 && y < 2.2 && deep < 0.78) || (y > 0.085 && y < 0.95 && deep > 0.8 && across < 1.95);
}

export const plainWares = (x: number, y: number, z: number) => {
  const [across, deep] = [Math.abs(Math.abs(x) - 5.205), z + 12.663];
  if (across > 2.3 || Math.abs(across - 1.937) < 0.004 || deep < -0.8 || deep > 1.45) return false;
  return (y > 1.06 && y < 2.4) || (y < 1.2 && y > 0.09 && deep > 0.6);
};

function hangingSign({ kit, atlas }: Stage) {
  const { y, z, wide, high } = nameBoardPlace();
  kit.box('solid', 0x4a2a1c, [0, y - 0.05, z - 0.05], [wide + 0.12, high + 0.1, 0.08]);
  kit.pane(atlas.cell('notting hill', 800, 128, nameBoard), 0, y, z, wide, high);
  for (const side of [-1, 1]) {
    const eye: Point = [side * wide * 0.44, y + high + 0.03, z - 0.04];
    const tree: Point = [side * 6.1, 7.1, -9.6];
    kit.rod('trim', 0x8a744e, eye, tree, 0.022);
    kit.rod('trim', 0x8a744e, [side * wide * 0.5, y + 0.1, z - 0.04], [side * 5.9, 5.4, -9.6], 0.016);
  }
}

function lantern(kit: StreetKit, [x, y, z]: Point, drop: number) {
  kit.rod('trim', IRON, [x, y, z], [x, y + drop, z], 0.011);
  kit.ball('glow', lit(0xffb85c, 2.4), [x, y - 0.14, z], [0.1, 0.13, 0.1]);
  for (const dy of [-0.29, 0]) kit.box('trim', IRON, [x, y + dy - 0.015, z], [0.24, 0.035, 0.24]);
  for (const dx of [-0.105, 0.105])
    for (const dz of [-0.105, 0.105]) kit.rod('trim', IRON, [x + dx, y - 0.28, z + dz], [x + dx, y, z + dz], 0.011);
  kit.light({ colour: 0xffb866, intensity: 0.26, reach: 5, size: 0.5 }, [x, y - 0.1, z + 0.3]);
}

function stallSigns({ kit, atlas }: Stage) {
  for (const [x, cell] of [
    [-5.205, atlas.cell('pumpkins', 420, 110, stallBoard('PUMPKINS', 'some of them bite', '#5a2a12'))],
    [5.205, atlas.cell('brooms', 420, 110, stallBoard('BROOMSTICKS', 'tied up for a reason', '#1f2f52'))],
  ] as const) {
    kit.box('solid', 0x4a2a1c, [x, 2.62, -11.6], [2.2, 0.6, 0.06]);
    kit.pane(cell, x, 2.65, -11.565, 2.12, 0.54);
  }
}

/** Moonlight on silver leaves: whatever is not green in London's leaf batch is a flower. */
const isBlossom = ({ r, g, b }: THREE.Color) => r > g * 1.04 && b > g * 0.45;

export const nottingHill: Restyle = {
  hour: 'night',
  atlas: [1024, 512],
  paint: (colour, { name }) => {
    if (name !== 'set-leaf' || !isBlossom(colour)) return;
    const light = colour.r * 0.35 + colour.g * 0.5 + colour.b * 0.15;
    colour.setRGB(0.55, 0.76, 1.12).multiplyScalar(0.35 + light * 0.9);
  },
  add: (stage) => {
    const { kit, london, fine } = stage;
    if (fine) clearOut(london, wares);
    else clearBoxes(london, plainWares);
    sendHome(london, (part) => part.name === 'market-cycle');
    const petals = london.getObjectByName('cherry-petals');
    if (petals instanceof THREE.InstancedMesh && petals.instanceColor) {
      const silver = new THREE.Color();
      for (let i = 0; i < petals.count; i++)
        petals.setColorAt(i, silver.setRGB(0.62, 0.8, 1.1).multiplyScalar(0.8 + (i % 3) * 0.2));
    }
    hangWizardBoards(stage);
    hangingSign(stage);
    stallSigns(stage);
    sleepingOwls(stage);
    pumpkinStall(stage);
    tetheredBrooms(stage);
    learner(stage);
    const { y, z, wide } = nameBoardPlace();
    for (const side of [-1, 1]) {
      lantern(kit, [side * wide * 0.42, y - 0.42, z - 0.04], 0.42);
      lantern(kit, [side * 8.7, 3.25, -7.9], 1.6);
    }
  },
};
