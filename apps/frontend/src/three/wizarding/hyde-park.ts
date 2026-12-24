import * as THREE from 'three';
import { modelled } from '../modelled';
import { WATER_LEVEL } from '../serpentine';
import { plainLake, reflectionsOf } from '../stagecraft/hyde-park-lake';
import type { Restyle } from '../world-set';
import { drawBoat, HOOK, travellingLanterns } from './hyde-park-boats';
import {
  bridgeLamps,
  fullMoon,
  moonLilies,
  noticeBoard,
  rulesOfTheLake,
  schoolAcrossTheLake,
  willowLanterns,
} from './hyde-park-shore';
import { giantSquid } from './hyde-park-squid';
import { smallLights, swanHats } from './hyde-park-wisps';

const FLEET = 5;
const APART = 0.86;

export const hydePark: Restyle = {
  hour: 'moonless',
  without: ['rowing-boat'],
  paint: (colour, { name }) => {
    if (name === 'serpentine') colour.set(0x0b1420);
  },
  add: ({ kit, rng, atlas, group, london, fine, onTick, keep }) => {
    fullMoon(group, keep);
    schoolAcrossTheLake(kit, rng);
    bridgeLamps(kit);
    willowLanterns(kit);
    moonLilies(kit, rng);
    noticeBoard(kit, atlas.cell('rules', 500, 250, rulesOfTheLake));
    kit.light({ colour: 0xffb060, intensity: 1.1, reach: 12 }, [7.6, 4.4, -21.8]);
    kit.light({ colour: 0xffb060, intensity: 0.3, reach: 8 }, [-1.2, 10.4, -22.6]);
    reflectionsOf(london, 0x3f2a22, 0x343a58);
    if (!fine) onTick(plainLake(group, london, 'moonlit'));
    const squid = giantSquid(group, fine);
    const wood = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62 });
    wood.userData.surface = 'none';
    const boats = new THREE.InstancedMesh(
      modelled((kit) => drawBoat(kit, 0x3f2a22, 0xa87b35)),
      wood,
      FLEET + 1
    );
    boats.name = 'boats-that-row-themselves';
    boats.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    boats.frustumCulled = false;
    group.add(boats);
    const lanterns = travellingLanterns(group, FLEET + 2, keep);
    if (fine) onTick(swanHats(group, london));
    const wisps = smallLights(group);
    const boat = new THREE.Object3D();
    const hook = new THREE.Vector3();
    onTick((t, visitSeconds = t) => {
      const time = visitSeconds;
      squid.stir(time);
      wisps(time);
      const wide = window.innerWidth / window.innerHeight < 0.64 ? 5.32 : 6.42;
      for (let i = 0; i < FLEET; i++) {
        const heading = 0.108 * time - 0.462 - i * APART;
        const [s, c] = [Math.sin(heading), Math.cos(heading)];
        boat.position.set(-wide * s, WATER_LEVEL + 0.03 * Math.sin(time * 1.4 + i * 2), -25 + 6 * c);
        boat.rotation.set(
          0.02 * Math.sin(time * 1.1 + i),
          Math.atan2(-wide * c, -6 * s),
          0.04 * Math.sin(time + i),
          'YXZ'
        );
        boat.updateMatrix();
        boats.setMatrixAt(i, boat.matrix);
        lanterns.hang(i, hook.set(...HOOK).applyMatrix4(boat.matrix), 1, time);
      }
      boats.setMatrixAt(FLEET, squid.boat);
      lanterns.hang(FLEET, hook.set(...HOOK).applyMatrix4(squid.boat), 1, time);
      lanterns.hang(FLEET + 1, squid.lantern, 2.1, time);
      boats.instanceMatrix.needsUpdate = true;
      lanterns.flicker(time);
    });
  },
};
