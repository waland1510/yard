import * as THREE from 'three';
import { makeRng } from '../rng';
import { sendHome } from '../stagecraft/camden-market-tools';
import type { Restyle, Stage } from '../world-set';
import { archBouquet } from './covent-garden-flowers';
import { runway } from './covent-garden-runway';
import { fashionShow } from './covent-garden-show';
import { SIGNS } from './covent-garden-signs';

const PETALS = [0xff5fa8, 0xffc4dc, 0xffffff, 0xffe27a];

function confetti({ group, fine, onTick }: Stage) {
  const count = fine ? 90 : 34;
  const paper = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });
  paper.userData.surface = 'none';
  const mesh = new THREE.InstancedMesh(new THREE.CircleGeometry(0.06, 5).scale(1, 0.7, 1), paper, count);
  mesh.name = 'runway-petals';
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.frustumCulled = false;
  const rng = makeRng(214);
  const plan = Array.from({ length: count }, () => [rng(), rng(), rng(), 0.5 + rng() * 0.5]);
  plan.forEach((_, i) => {
    mesh.setColorAt(i, new THREE.Color(PETALS[i % PETALS.length]));
  });
  group.add(mesh);
  const each = new THREE.Object3D();
  onTick((t) => {
    plan.forEach(([across, along, from, pace], i) => {
      const fallen = (from + t * 0.07 * pace) % 1;
      const sway = Math.sin(t * 1.3 * pace + i) * 0.3;
      each.position.set((across - 0.5) * 8 + sway, 0.1 + (1 - fallen) * 8.2, -13.2 + along * 7);
      each.rotation.set(t * pace * 1.6 + i, i, t * pace);
      each.scale.setScalar(Math.min(1, fallen * 12, (1 - fallen) * 12) * 1.1 + 0.001);
      each.updateMatrix();
      mesh.setMatrixAt(i, each.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  });
}

export const coventGarden: Restyle = {
  signs: SIGNS,
  paint: (colour, { name }) => {
    if (name === 'piazza-setts') colour.lerp(new THREE.Color(4.6, 3.3, 3.9), 0.6);
  },
  add: (stage) => {
    const { kit, london } = stage;
    sendHome(london, (part) => part instanceof THREE.Group && part.getObjectByName('juggling-orb') !== undefined);
    archBouquet(kit);
    runway(stage);
    fashionShow(stage);
    confetti(stage);
  },
};
