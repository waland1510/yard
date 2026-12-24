import * as THREE from 'three';
import { modelled } from '../modelled';
import type { Paint } from '../repaint';
import { makeRng, pickFloat } from '../rng';
import type { Restyle } from '../world-set';
import { paperDragon } from './chinatown-dragon';
import { apothecary, chest, restlessDrawers, SHOP_SIGNS } from './chinatown-shops';

const hsl = { h: 0, s: 0, l: 0 };

/** Lanterns are red here too. */
const paint: Paint = (colour, { glows, name }) => {
  if (!glows || name !== 'set-glow') return;
  const strength = Math.max(1, colour.r, colour.g, colour.b);
  colour.multiplyScalar(1 / strength).getHSL(hsl, THREE.SRGBColorSpace);
  if (hsl.s > 0.72) colour.setHSL(0.002, 0.94, hsl.l * 0.86, THREE.SRGBColorSpace);
  colour.multiplyScalar(strength);
};

function skyLantern() {
  const shape = new THREE.CylinderGeometry(0.62, 0.42, 1.35, 8, 3, false);
  const { position } = shape.attributes;
  const color = new Float32Array(position.count * 3);
  const [low, high] = [new THREE.Color(2.3, 1.05, 0.28), new THREE.Color(0.95, 0.27, 0.06)];
  const tone = new THREE.Color();
  for (let i = 0; i < position.count; i++) {
    tone
      .copy(low)
      .lerp(high, position.getY(i) / 1.35 + 0.5)
      .toArray(color, i * 3);
  }
  shape.setAttribute('color', new THREE.BufferAttribute(color, 3));
  return shape;
}

function wishes(group: THREE.Group, count: number) {
  const rng = makeRng(815);
  const sky = new THREE.InstancedMesh(skyLantern(), new THREE.MeshBasicMaterial({ vertexColors: true }), count);
  sky.name = 'sky-lanterns';
  sky.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  sky.frustumCulled = false;
  const flights = Array.from({ length: count }, (_, i) => ({
    x: pickFloat(rng, -7, 7) * (1 + (i % 3) * 0.7),
    z: -24 - (i % 5) * 7 - rng() * 4,
    from: i / count,
    lean: pickFloat(rng, -5, 9),
    size: pickFloat(rng, 0.75, 1.15),
  }));
  group.add(sky);
  const lantern = new THREE.Object3D();
  return (t: number) => {
    flights.forEach(({ x, z, from, lean, size }, i) => {
      const up = (from + t / 70) % 1;
      lantern.position.set(x + lean * up + Math.sin(t * 0.4 + i) * 0.4, 5 + up * (18 - z * 0.75), z);
      lantern.rotation.set(Math.sin(t * 0.6 + i) * 0.08, i, Math.sin(t * 0.5 + i * 2) * 0.1);
      lantern.scale.setScalar(size * Math.min(1, up * 9, (1 - up) * 6));
      lantern.updateMatrix();
      sky.setMatrixAt(i, lantern.matrix);
    });
    sky.instanceMatrix.needsUpdate = true;
  };
}

const drawer = () =>
  modelled((kit) => {
    kit.box('solid', 0xffffff, [0, -0.47, -0.14], [0.94, 0.94, 0.28]);
    kit.slab('solid', 0xffe6b0, [0, 0.16, 0.004], [0.5, 0.32, 0.01]);
    kit.ball('solid', 0xffc25a, [0, -0.2, 0.02], [0.13, 0.13, 0.04]);
  });

const CHESTS = [
  [7.05, 0.07, -14.5, -0.22],
  [-7.05, 0.07, -14.5, 0.22],
] as const;

export const chinatown: Restyle = {
  signs: SHOP_SIGNS,
  paint,
  add: ({ kit, atlas, group, fine, onTick }) => {
    const wall = atlas.cell('apothecary', 500, 214, apothecary);
    kit.pane(wall, 11.19, 0.7, -13.93, 5.32, 2.22);
    for (const [x, y, z, turn] of CHESTS) kit.at(x, y, z, turn, () => chest(kit));
    kit.light({ colour: 0xffb35a, intensity: 0.5, reach: 7, size: 1.4 }, [11.2, 1.9, -12.6]);
    onTick(paperDragon(group, fine));
    onTick(wishes(group, fine ? 26 : 14));
    if (fine) onTick(restlessDrawers(group, drawer(), CHESTS));
  },
};
