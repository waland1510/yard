import * as THREE from 'three';
import { FINE_RING } from '../front-shapes';
import { lathed, type Profile } from '../lathe';
import { markRestless } from '../mesh-flags';
import { coats, craft } from '../stagecraft/tower-bridge-craft';
import { lit, type StreetKit } from '../street-kit';
import { fire, goo } from './battersea-goo';
import { Serpent } from './tower-hill-serpent';

export const POT = { x: 0, foot: 17, z: -47.5, brim: 26.2, radius: 5 };

const BELLY: Profile = [
  [0.6, 1.1],
  [2.7, 1.45],
  [4.5, 2.9],
  [5.25, 4.9],
  [5.05, 6.9],
  [4.35, 8.2],
  [4.3, 8.5],
  [5, 8.95],
  [5.05, 9.25],
  [4.7, 9.3],
  [4.45, 8.9],
];

/** Iron that takes on the green of what is in it, more so towards the brim. */
function belly(kit: StreetKit) {
  const skin = lathed(BELLY, kit.fine ? 44 : 20);
  const { position } = skin.attributes;
  const tones = new Float32Array(position.count * 3);
  const [iron, glare, ember, tone] = [0x57506a, 0x7fae5a, 0xb0592c, 0].map((colour) => new THREE.Color(colour));
  for (let i = 0; i < position.count; i++) {
    const y = position.getY(i);
    tone.copy(iron).lerp(glare, THREE.MathUtils.smoothstep(y, 6.4, 9.3) * 0.75);
    tone.lerp(ember, 1 - THREE.MathUtils.smoothstep(y, 1, 4));
    tones.set(tone.toArray(), i * 3);
  }
  skin.setAttribute('color', new THREE.BufferAttribute(tones, 3));
  kit.shape(skin, 'solid', 0xffffff, [0, 0, 0], [1, 1, 1]);
  skin.dispose();
}

/** What has boiled over: runs down the outside in long tongues with a drop at the end of each. */
function dribbles(kit: StreetKit) {
  const outline = new THREE.CatmullRomCurve3(
    [
      [4.7, 9.5],
      [5.2, 9.3],
      [5.42, 8.6],
      [5.4, 7.6],
      [5.42, 6.4],
      [5.5, 5],
    ].map(([r, y]) => new THREE.Vector3(r, y, 0))
  );
  const white = new THREE.Color(1, 1, 1);
  const wax = new THREE.MeshStandardMaterial();
  for (let i = 0; i < 19; i++) {
    const [angle, long] = [i * 0.33 - 3, 0.34 + 0.6 * Math.abs(Math.sin(i * 2.3))];
    const wide = 0.5 + 0.22 * Math.abs(Math.sin(i * 4.7));
    const run = new Serpent('dribble', {
      rings: kit.fine ? 22 : 10,
      sides: kit.fine ? 10 : 6,
      tone: () => white,
      material: wax,
    });
    run.bend((along, middle) => {
      outline.getPoint(along * long, middle);
      const drop = Math.exp(-(((along - 0.87) / 0.13) ** 2));
      return (
        Math.sqrt(Math.max(0, 1 - along ** 8)) * (wide * (0.42 + 0.58 * (1 - along) ** 2) + drop * wide * 0.34) + 0.01
      );
    });
    kit.at(0, 0, 0, angle, () => kit.shape(run.mesh.geometry, 'solid', 0xffffff, [0, 0, 0], [1, 1, 1]));
    run.mesh.geometry.dispose();
  }
  wax.dispose();
}

function pot(kit: StreetKit) {
  belly(kit);
  for (const [y, r] of [
    [4.95, 5.3],
    [7.6, 4.8],
  ]) {
    kit.shape(FINE_RING, 'solid', 0xc7923f, [0, y, 0], [r, r, 2.4], [Math.PI / 2, 0, 0]);
    for (let i = 0; i < 22 && kit.fine; i++) {
      const angle = i * 0.2856;
      kit.ball('solid', 0xe0b25e, [Math.sin(angle) * (r + 0.16), y, Math.cos(angle) * (r + 0.16)], [0.16, 0.16, 0.16]);
    }
  }
  for (const side of [-1, 1]) {
    kit.shape(FINE_RING, 'solid', 0xc7923f, [side * 5.75, 5.9, 0.6], [1.15, 1.15, 1.6], [0, side * 0.5, side * 0.12]);
    kit.ball('solid', 0xc7923f, [side * 5.2, 6.95, 0.5], [0.5, 0.4, 0.5]);
  }
  for (const angle of [-0.85, 0.85, Math.PI]) {
    const [x, z] = [Math.sin(angle), Math.cos(angle)];
    kit.rod('solid', 0x403a4e, [x * 3.6, 2.7, z * 3.6], [x * 4.5, 0.3, z * 4.5], 0.42);
    kit.ball('solid', 0x403a4e, [x * 4.6, 0.25, z * 4.6], [0.65, 0.4, 0.65]);
  }
  for (let i = 0; i < 13; i++) {
    const [x, z] = [(i - 6) * 0.5, 1.9 + Math.cos(i * 1.7) * 0.8];
    kit.rod('solid', 0x4a2f22, [x - 0.8, 0.2, z], [x + 0.8, 0.55, z - 0.6], 0.2);
    kit.ball('glow', lit(0xff5a1e, 1.6), [x, 0.3, z + 0.3], [0.4, 0.3, 0.3]);
  }
}

function spoon(kit: StreetKit) {
  kit.rod('solid', 0xa8764a, [0, -3, 0], [0, 7.6, 0], 0.27);
  kit.ball('solid', 0xb9875a, [0, 7.7, 0], [0.42, 0.5, 0.42]);
  kit.shape(FINE_RING, 'solid', 0x7a5230, [0, 7.1, 0], [0.33, 0.33, 0.8], [Math.PI / 2, 0, 0]);
}

const FROTH = 34;

/** Nobody is holding the spoon. */
export function cauldron(group: THREE.Group, fine: boolean) {
  const home = new THREE.Group();
  home.position.set(POT.x, POT.foot, POT.z);
  group.add(home);
  const { mesh: blaze, time } = fire('cauldron-fire');
  blaze.scale.set(8.2, 5, 1);
  blaze.position.set(0, -0.9, 4.2);
  const stirrer = craft('cauldron-spoon', fine, 0.25, spoon);
  const sheen = { roughness: 0.42, metalness: 0.2 };
  home.add(craft('cauldron', fine, 0.42, pot, sheen), blaze, stirrer);

  const wet = goo(0x1c7a10, 0x9cf03a);
  const spilt = coats(fine, dribbles);
  spilt.lamps.dispose();
  const runs = new THREE.Mesh(spilt.body, wet);
  runs.name = 'cauldron-dribbles';
  const froth = new THREE.InstancedMesh(new THREE.SphereGeometry(1, fine ? 20 : 10, fine ? 14 : 7), wet, FROTH);
  froth.name = 'cauldron-froth';
  froth.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  froth.frustumCulled = false;
  markRestless(froth);
  home.add(froth, runs);
  const bead = new THREE.Object3D();
  return (t: number) => {
    for (let i = 0; i < FROTH; i++) {
      const swell = (t * (0.24 + (i % 5) * 0.045) + i * 0.377) % 1;
      const [angle, out] = [i * 2.399, 4.35 * Math.sqrt((i + 0.4) / FROTH)];
      const size = (2.1 - out * 0.17) * (0.5 + 0.75 * Math.sin(Math.min(1, swell * 1.12) * Math.PI) ** 0.7);
      bead.position.set(Math.cos(angle) * out, 8.85 + (4.4 - out) * 0.22 + swell * 0.35, Math.sin(angle) * out);
      bead.scale.set(size, size * 0.92, size);
      bead.updateMatrix();
      froth.setMatrixAt(i, bead.matrix);
    }
    froth.instanceMatrix.needsUpdate = true;
    const round = t * 0.95 + 0.6;
    stirrer.position.set(Math.cos(round) * 2.3, 9.2, Math.sin(round) * 2.3);
    stirrer.rotation.set(Math.sin(round) * 0.42, 0, -Math.cos(round) * 0.42);
    time.value = t;
  };
}
