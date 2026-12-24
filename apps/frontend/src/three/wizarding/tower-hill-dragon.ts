import * as THREE from 'three';
import { CONE } from '../front-shapes';
import { coat, craft } from '../stagecraft/tower-bridge-craft';
import type { Point, StreetKit } from '../street-kit';
import { dragonEyes, dragonHead, EYE_LEVEL } from './tower-hill-head';
import { dragonScales, hide } from './tower-hill-hide';
import { Serpent } from './tower-hill-serpent';
import { dragonWings } from './tower-hill-wings';

type Bead = readonly [x: number, y: number, z: number, radius: number];

/** From the tip of the tail round one gate tower, behind the gate and over the top of the other tower. */
const BODY: readonly Bead[] = [
  [5.9, 11.5, -18.2, 0.05],
  [4.8, 11, -18.2, 0.17],
  [4.3, 9.6, -18.1, 0.29],
  [5.2, 8, -17.7, 0.44],
  [8, 7.2, -17.2, 0.62],
  [11.4, 7.5, -18.8, 0.8],
  [12.6, 8.8, -23.6, 1],
  [9.6, 10.2, -27.3, 1.45],
  [5, 11.4, -28, 2.1],
  [0.6, 12, -27.6, 2.7],
  [-4, 12, -28, 2.35],
  [-8.8, 11.6, -27.4, 1.75],
  [-12, 11.5, -24, 1.36],
  [-10.6, 12.4, -20.9, 1.16],
  [-7.4, 13, -20.2, 1.08],
  [-4.7, 11.8, -20.3, 1.04],
  [-3.4, 10.1, -20.8, 1],
  [-2.5, 9.05, -21, 1],
];
const NECK = new THREE.Vector3(-2.9, 8.85, -21);
const HEADING = 1.02;
const NOD = 0.13;
const SIZE = 1.42;
const CLAW = 0xd9c7a0;
const LIMB = 0x2c5c48;

function paw(kit: StreetKit, [x, y, z]: Point, size: number, from: Point, knee: Point) {
  kit.rod('solid', LIMB, from, knee, size * 0.95);
  kit.ball('solid', LIMB, knee, [size, size, size]);
  kit.rod('solid', LIMB, knee, [x, y + size * 0.3, z - size * 0.3], size * 0.72);
  kit.ball('solid', LIMB, [x, y + size * 0.2, z], [size * 1.15, size * 0.62, size]);
  for (let i = 0; i < 4; i++) {
    const across = x + (i - 1.5) * size * 0.62;
    const knuckle: Point = [across, y + size * 0.22, z + size * 1.05];
    kit.rod('solid', LIMB, [x + (i - 1.5) * size * 0.4, y + size * 0.3, z], knuckle, size * 0.27);
    kit.ball('solid', LIMB, knuckle, [size * 0.29, size * 0.29, size * 0.29]);
    kit.shape(
      CONE,
      'solid',
      CLAW,
      [across, knuckle[1], knuckle[2] + size * 0.1],
      [size * 0.19, size, size * 0.19],
      [2.6, 0, 0]
    );
  }
}

function limbs(kit: StreetKit) {
  paw(kit, [3.3, 7.2, -21.1], 0.66, [2.6, 10.2, -25], [4, 9.6, -23]);
  paw(kit, [6.6, 10.25, -18.95], 0.68, [4.4, 9.4, -25], [6.9, 11.6, -21.9]);
  paw(kit, [-8.4, 10.25, -18.75], 0.62, [-5.6, 10, -26], [-8, 11.4, -21.9]);
  kit.shape(CONE, 'solid', LIMB, [5.6, 11.45, -18.2], [0.5, 1.2, 0.14], [0, 0, -1.15]);
}

/** A dragon as long as a street, fast asleep. It opens one eye now and then to see who is there. */
export function sleepingDragon(
  group: THREE.Group,
  fine: boolean,
  keep: (texture: THREE.CanvasTexture) => THREE.CanvasTexture
) {
  const scales = keep(dragonScales());
  const skin = { map: scales, bumpMap: scales, bumpScale: 3, roughness: 0.5 };
  const [rings, sides] = fine ? [190, 18] : [84, 10];
  const body = new Serpent('dragon-body', {
    rings,
    sides,
    tone: (along, around) => hide(along, around).multiplyScalar(along > 0.36 && along < 0.64 ? 0.62 : 0.95),
    material: coat(0.16, skin),
    crest: (ring) => (ring % (fine ? 4 : 2) === 0 && ring > 9 ? 0.42 : 0.04),
    tile: [17, 3],
  });
  const head = craft('dragon-head', fine, 0.16, dragonHead, skin);
  const eyes = craft('dragon-eyes', fine, 0, dragonEyes);
  const wings = craft('dragon-wings', fine, 0.14, dragonWings, { roughness: 0.75 });
  const feet = craft('dragon-feet', fine, 0.16, limbs, skin);
  head.add(eyes);
  eyes.position.y = EYE_LEVEL;
  head.scale.setScalar(SIZE);
  group.add(body.mesh, head, wings, feet);

  const path = new THREE.CatmullRomCurve3(BODY.map(([x, y, z]) => new THREE.Vector3(x, y, z)));
  const girth = new THREE.CubicInterpolant(
    new Float32Array(BODY.map((_, i) => i)),
    new Float32Array(BODY.map((bead) => bead[3])),
    1
  );
  const nose = new THREE.Vector3();
  return (t: number) => {
    const breath = Math.sin(t * 0.85);
    body.bend((along, middle) => {
      path.getPoint(along, middle);
      const chest = Math.exp(-(((along - 0.53) / 0.12) ** 2));
      const tip = Math.max(0, 1 - along / 0.17) ** 2;
      middle.y += chest * breath * 0.07 + tip * Math.sin(t * 0.7) * 0.22;
      middle.x += tip * Math.sin(t * 0.55 + 1) * 0.55;
      return Math.max(0.03, girth.evaluate(along * (BODY.length - 1))[0]) * (1 + chest * breath * 0.05);
    });
    head.position.copy(NECK);
    head.position.y += breath * 0.035;
    head.rotation.set(NOD - breath * 0.012, HEADING, 0, 'YXZ');
    wings.position.y = breath * 0.09;
    const peep = THREE.MathUtils.smoothstep(Math.sin(t * 0.42 + 0.75), 0.45, 0.72);
    eyes.scale.y = 0.05 + 0.95 * peep;
    head.updateMatrixWorld();
    return head.localToWorld(nose.set(0.2, 0.35, 3.2));
  };
}
