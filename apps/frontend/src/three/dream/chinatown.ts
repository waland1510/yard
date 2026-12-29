import * as THREE from 'three';
import { treeInStreet } from '../foliage';
import { lionCape } from '../lion-cape';
import { lionJaw, lionMask } from '../lion-mask';
import type { Paint } from '../repaint';
import type { Restyle } from '../world-set';
import { greatFan } from './chinatown-fan';
import { PASTEL_SIGNS } from './chinatown-signs';
import { bubbles, bubbleTea, shelf, silkParasol, steamer } from './chinatown-treats';
import { heartSteam, petals } from './holborn-drift';

const PAINTED_BRICK = new THREE.Color(3.1, 2.3, 2.6);
const hsl = { h: 0, s: 0, l: 0 };

const paint: Paint = (colour, { name, glows }) => {
  if (name === 'set-wall') colour.lerp(PAINTED_BRICK, 0.6);
  if (name !== 'set-glow' || !glows) return;
  const strength = Math.max(1, colour.r, colour.g, colour.b);
  colour.multiplyScalar(1 / strength).getHSL(hsl, THREE.SRGBColorSpace);
  if (hsl.s > 0.85) colour.setHSL(0.94, 0.95, Math.min(0.78, hsl.l * 1.16), THREE.SRGBColorSpace);
  colour.multiplyScalar(Math.min(strength, 1.15));
};

const SILKS = [0xffb3cf, 0xb4ece0, 0xffeab4, 0xe2d2fa, 0xffd0bc, 0xfff6ee];
const SHELF = 4.62;
const [TEA, BUNS] = [10.5, -10.6];
const OUT = -12.05;

function parasols(group: THREE.Group, count: number) {
  const silk = new THREE.InstancedMesh(
    silkParasol(),
    new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.7, emissive: 0x3a2a30 }),
    count
  );
  silk.name = 'silk-parasols';
  silk.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  silk.frustumCulled = false;
  for (let i = 0; i < count; i++) silk.setColorAt(i, new THREE.Color(SILKS[i % SILKS.length]).multiplyScalar(1.35));
  group.add(silk);
  const parasol = new THREE.Object3D();
  return (t: number) => {
    for (let i = 0; i < count; i++) {
      const u = (i / (count - 1)) * 2 - 1;
      const bob = Math.sin(t * 0.9 + i * 1.9);
      parasol.position.set(u * 6.6, 10.5 - u * u * 1.1 + (i % 2) * 0.35 + bob * 0.08, -9 + (i % 2) * 0.9);
      parasol.rotation.set(0.16 + bob * 0.05, t * (i % 2 ? 0.5 : -0.4) + i, u * -0.16, 'ZXY');
      parasol.scale.setScalar(1.05);
      parasol.updateMatrix();
      silk.setMatrixAt(i, parasol.matrix);
    }
    silk.instanceMatrix.needsUpdate = true;
  };
}

/** The dancing lion keeps the colours it is supposed to have, whatever the street around it wears. */
function trueLion(london: THREE.Group, fine: boolean) {
  const head = london.getObjectByName('festival-lion');
  const meshIn = (parent?: THREE.Object3D | null) => parent?.children.find((part) => part instanceof THREE.Mesh);
  const [mask, jaw, cape] = [meshIn(head), meshIn(head?.getObjectByName('lion-jaw')), meshIn(head?.parent)];
  if (mask) mask.geometry = lionMask();
  if (jaw) jaw.geometry = lionJaw();
  cape?.geometry.setAttribute('color', lionCape(fine ? 'near' : 'far').geometry.getAttribute('color'));
}

export const chinatown: Restyle = {
  signs: PASTEL_SIGNS,
  paint,
  *add({ kit, group, london, rng, fine, keep, onTick }) {
    trueLion(london, fine);
    yield;
    const { fan, tick } = greatFan(keep);
    fan.position.set(0, 9.55, -19);
    group.add(fan);
    onTick(tick);

    shelf(kit, TEA, SHELF, OUT, 1.75);
    kit.at(TEA, SHELF, OUT, -0.42, () => bubbleTea(kit));
    shelf(kit, BUNS, SHELF, OUT, 2.2);
    kit.at(BUNS, SHELF, OUT, 0.42, () => steamer(kit));
    if (fine) onTick(bubbles(group, [TEA + 0.5, SHELF + 7.3, OUT], 12));
    onTick(heartSteam(group, { from: [BUNS, SHELF + 4.8, OUT], height: 4.2, size: 0.55, count: fine ? 8 : 4 }));

    for (const side of [-1, 1]) {
      treeInStreet(
        kit,
        rng,
        {
          species: 'cherry',
          height: 9.6,
          colours: [0xffd3e2, 0xffc0d8, 0xfff2f6, 0xffaac9],
          bark: 0x8c6e66,
          detail: fine ? 1.1 : 0.35,
        },
        [side * 6.1, 0.07, -19.7]
      );
      yield;
    }
    onTick(parasols(group, 7));
    onTick(petals(group, { seed: 70, count: fine ? 80 : 36, centre: [0, 0.1, -13], size: [24, 10, 9] }));
  },
};
