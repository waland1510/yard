import type * as THREE from 'three';
import type { AerialPlan } from '../aerial-plan';
import { catLawn, dinosaur, sleepingCat } from './film-animals';
import { harbour } from './film-fleet';
import { crownPalace, dreamCastle, heartClock, pool, ribbonBridge } from './film-palaces';
import { buildRides, standRides } from './film-rides';
import { Toybox } from './film-toybox';
import {
  deerstalker,
  dollsHouse,
  droppedIceCream,
  lido,
  lipstickPowerStation,
  lostSlipper,
  parasols,
  perfume,
  signposts,
} from './film-toys';
import { cupcake, fan, flowers, piggyBank, teapot, weddingCake } from './film-treats';

const TOYS = [
  dreamCastle,
  crownPalace,
  heartClock,
  weddingCake,
  cupcake,
  teapot,
  piggyBank,
  fan,
  flowers,
  lipstickPowerStation,
  lostSlipper,
  perfume,
  dollsHouse,
  droppedIceCream,
  deerstalker,
  signposts,
  lido,
  dinosaur,
  catLawn,
  standRides,
  harbour,
];

const TOWER_BRIDGE = [40, 0, -0.5] as const;

/** London keeps these lots free for its own sights. */
function gardensOnSpareLots(box: Toybox, { sights }: AerialPlan) {
  for (const { name, x, z, turn } of sights) {
    if (name === 'wheel' || name === 'bridge') continue;
    box.at([x, 0, z], turn, 1, () => {
      box.box(0xf2d3b0, [0, 0, 0], [2.1, 0.04, 1.1]);
      pool(box, [-0.2, 0.04, 0], [1.2, 0.6]);
      parasols(box, [
        [0.75, 0.04, 0.3, 0xff9a78],
        [0.72, 0.04, -0.32, 0x57c9c4],
      ]);
    });
  }
}

export function buildTown(group: THREE.Group, plan: AerialPlan | null) {
  const fine = plan !== null;
  const box = new Toybox(fine);
  for (const toy of TOYS) toy(box);
  ribbonBridge(box, TOWER_BRIDGE);
  if (plan) gardensOnSpareLots(box, plan);
  group.add(box.unpack('toys'));
  const spin = buildRides(group, fine);
  const doze = sleepingCat(group, fine);
  return (t: number) => {
    spin(t);
    doze(t);
  };
}
