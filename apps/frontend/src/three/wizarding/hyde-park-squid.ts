import * as THREE from 'three';
import { mix, smooth } from '../figure-sculpt';
import { CONE } from '../front-shapes';
import { lathed } from '../lathe';
import { markRestless } from '../mesh-flags';
import { modelled } from '../modelled';
import { BULB, DOME, lit, type Point } from '../street-kit';
import { type Arm, squidArms } from './hyde-park-arms';

const HOME: Point = [0.3, 0.35, -24.6];
const GROWN = 1.2;
const [LEFT, RIGHT] = [-Math.PI / 2, Math.PI / 2];
const COIL = 0.5;
const COILED = -0.47;
const TURNS = 1.18;

const curled = (lean: number, bend: number, curl: number) => (share: number) =>
  lean + bend * share * share + curl * smooth(0.46, 1.05, share) ** 1.25;

const LANTERN: Arm = {
  foot: [2.6, -0.4, -23.4],
  way: RIGHT - 0.35,
  long: 15,
  girth: 0.72,
  slope: (share) => -0.12 + 3 * smooth(0.26, 0.9, share) + 1.9 * smooth(0.88, 1, share),
  phase: 0.6,
  play: 0.55,
};
const CRADLE: Arm = {
  foot: [-0.9, -0.4, -26.2],
  way: 0.22,
  long: 17.6,
  girth: 0.78,
  slope: (share) =>
    share < COIL
      ? 0.5 * Math.sin((share / COIL) * Math.PI * 1.6)
      : COILED + ((share - COIL) / (1 - COIL)) * TURNS * Math.PI * 2,
  slide: (share) => 0.1 * smooth(COIL, COIL + 0.1, share),
  phase: 2.4,
  play: 0.4,
};
const ARMS: readonly Arm[] = [
  LANTERN,
  CRADLE,
  { foot: [-2.9, -0.4, -24.6], way: LEFT - 0.15, long: 15.5, girth: 0.8, slope: curled(0.05, 0.75, 4.6), phase: 0 },
  { foot: [-2.2, -0.4, -27.4], way: LEFT + 0.5, long: 11.5, girth: 0.62, slope: curled(0.4, 0.5, -3.8), phase: 1.3 },
  { foot: [0.9, -0.4, -28.2], way: RIGHT + 0.2, long: 18, girth: 0.78, slope: curled(-0.18, 0.5, 5.2), phase: 3.1 },
  { foot: [3.3, -0.4, -26.8], way: RIGHT - 0.1, long: 10.5, girth: 0.6, slope: curled(0.35, 0.7, 3.6), phase: 4.4 },
  {
    foot: [-1.4, -0.4, -21.9],
    way: LEFT + 0.3,
    long: 6,
    girth: 0.42,
    slope: curled(0.1, 0.4, 3.4),
    phase: 5.2,
    play: 1.9,
  },
];

const MANTLE = new THREE.SphereGeometry(1, 24, 14);
const [WINE, PLUM] = [0x7c2c48, 0x46203e];

const head = () =>
  modelled((kit) => {
    kit.shape(MANTLE, 'solid', WINE, [0, 0.1, -0.3], [2.05, 1.7, 2.1]);
    kit.shape(MANTLE, 'solid', PLUM, [0, 0.05, -2.2], [1.6, 1.25, 1.9]);
    for (const side of [-1, 1]) {
      kit.shape(MANTLE, 'solid', PLUM, [side * 1.12, 0.98, 1], [0.76, 0.74, 0.62]);
      for (let i = 0; i < 9; i++) {
        const [a, b] = [((i * 2.4) % 1.9) - 0.5, 0.35 + ((i * 1.7) % 1)];
        kit.ball(
          'solid',
          i % 2 ? 0xa8485c : 0x5b2546,
          [
            side * Math.sin(a) * 1.75 * Math.cos(b * 0.8),
            0.1 + 1.62 * Math.sin(b),
            -0.3 + Math.cos(a) * 1.7 * Math.cos(b),
          ],
          [0.16, 0.12, 0.16]
        );
      }
    }
  });

const ROBE = lathed(
  [
    [0.46, 0],
    [0.36, 0.3],
    [0.25, 0.72],
    [0.2, 0.86],
    [0.09, 0.94],
  ],
  12
);

const passenger = () =>
  modelled((kit) => {
    const [robe, skin] = [0x4f7fc4, 0xe8bd9a];
    kit.shape(ROBE, 'solid', robe, [0, 0.2, 0], [1, 1, 1]);
    kit.shape(CONE, 'solid', 0xe8e2da, [0, 1.3, 0.12], [0.13, -0.42, 0.08]);
    kit.ball('solid', skin, [0, 1.34, 0.02], [0.15, 0.17, 0.16]);
    kit.shape(BULB, 'solid', 0xd99a80, [0, 1.33, 0.19], [0.03, 0.03, 0.05]);
    kit.shape(CONE, 'solid', robe, [0, 1.42, 0], [0.36, 0.06, 0.36]);
    kit.shape(CONE, 'solid', robe, [0, 1.45, 0], [0.19, 0.6, 0.19], [-0.24, 0, 0.12]);
    kit.shape(CONE, 'solid', 0xd8ae52, [0, 1.45, 0], [0.2, 0.1, 0.2]);
    for (const side of [-1, 1]) {
      kit.rod('solid', robe, [side * 0.18, 1.06, 0], [side * 0.5, 1.36, 0.08], 0.075);
      kit.rod('solid', robe, [side * 0.5, 1.36, 0.08], [side * 0.56, 1.66, 0.08], 0.065);
      kit.ball('solid', skin, [side * 0.565, 1.74, 0.08], [0.065, 0.08, 0.065]);
    }
  });

const toast = () => {
  const slice = new THREE.Shape();
  slice.moveTo(-0.42, -0.45);
  slice.lineTo(0.42, -0.45);
  slice.lineTo(0.42, -0.02);
  slice.absarc(0.44, 0.2, 0.2, -1.6, 2.6, true);
  slice.lineTo(-0.28, 0.4);
  slice.absarc(-0.36, 0.2, 0.2, 1.4, 4.4, false);
  slice.closePath();
  const bread = new THREE.ExtrudeGeometry(slice, { depth: 0.14, bevelEnabled: false, curveSegments: 5 });
  const made = modelled((kit) => {
    kit.shape(bread, 'solid', 0x9a5a26, [0, 0, 0], [1, 1, 0.9]);
    kit.shape(bread, 'solid', 0xf0c274, [0, 0.01, -0.015], [0.86, 0.86, 1.18]);
  });
  bread.dispose();
  return made;
};

const matt = () => {
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 });
  material.userData.surface = 'none';
  return material;
};

export function giantSquid(group: THREE.Group, fine: boolean) {
  const arms = squidArms(group, ARMS, fine);
  const body = new THREE.Group();
  body.name = 'giant-squid';
  markRestless(body);
  body.add(new THREE.Mesh(head(), matt()));
  const eyes = new THREE.Mesh(
    modelled((kit) => {
      for (const side of [-1, 1]) {
        kit.shape(MANTLE, 'solid', lit(0xffb52e, 1.25), [side * 1.17, 1.04, 1.3], [0.55, 0.55, 0.42]);
        kit.shape(MANTLE, 'solid', lit(0xffe9a8, 1.7), [side * 1.17 - 0.2, 1.26, 1.66], [0.08, 0.08, 0.05]);
      }
    }),
    new THREE.MeshBasicMaterial({ vertexColors: true })
  );
  const pupils = new THREE.Mesh(
    modelled((kit) => {
      for (const side of [-1, 1]) kit.shape(MANTLE, 'solid', 0x0b0710, [side * 1.17, 0, 1.64], [0.27, 0.13, 0.12]);
    }),
    new THREE.MeshBasicMaterial({ vertexColors: true })
  );
  const lids = new THREE.Mesh(
    modelled((kit) => {
      for (const side of [-1, 1]) kit.shape(DOME, 'solid', 0x9a3c55, [side * 1.17, 0, 0], [0.62, 0.62, 0.5]);
    }),
    matt()
  );
  lids.position.set(0, 1.04, 1.28);
  body.add(eyes, pupils, lids);
  body.scale.setScalar(GROWN);
  group.add(body);

  const wizard = new THREE.Mesh(passenger(), matt());
  wizard.name = 'squid-passenger';
  markRestless(wizard);
  group.add(wizard);

  const supper = new THREE.Mesh(toast(), matt());
  supper.name = 'squid-toast';
  markRestless(supper);
  group.add(supper);

  const lantern = new THREE.Vector3();
  const boat = new THREE.Matrix4();
  const [middle, up, bow, over] = [0, 1, 2, 3].map(() => new THREE.Vector3());
  return {
    lantern,
    boat,
    stir(t: number) {
      arms.wave(t);
      const [lamp, cradle, , , , , fork] = arms.chains;
      const last = lamp.points.length - 1;
      supper.position.copy(fork.points[last]);
      supper.position.y += 0.24;
      supper.position.z += 0.2;
      supper.rotation.set(-0.2, 0.25, 0.3 + 0.16 * Math.sin(t * 1.3));
      lantern.copy(lamp.points[Math.round(last * 0.92)]);
      lantern.y -= 0.16;

      const from = Math.ceil((1 - (1 - COIL) / TURNS) * last);
      middle.set(0, 0, 0);
      bow.set(0, 0, 0);
      for (let i = from; i <= last; i++) {
        middle.add(cradle.points[i]);
        bow.add(cradle.across[i]);
      }
      middle.divideScalar(last - from + 1);
      bow.normalize();
      bow.y = Math.sin(t * 0.53) * 0.1;
      up.set(0, 1, 0);
      over.crossVectors(up, bow.normalize()).normalize();
      up.crossVectors(bow, over);
      boat.makeBasis(over, up, bow).setPosition(middle.x, middle.y - 0.2, middle.z);
      wizard.matrixAutoUpdate = false;
      wizard.matrix.copy(boat).multiply(new THREE.Matrix4().makeRotationY(-bow.x * 1.2).setPosition(0, 0.05, -1.25));

      body.position.set(HOME[0], HOME[1] + Math.sin(t * 0.52) * 0.16, HOME[2]);
      const glance = smooth(-0.3, 0.3, Math.sin(t * 0.37)) * 2 - 1;
      body.rotation.set(0.02 * Math.sin(t * 0.7), 0.12 * glance, 0.03 * Math.sin(t * 0.44));
      pupils.position.set(0.16 * glance, 1.02 + 0.05 * Math.sin(t * 0.6), 0);
      const blink = smooth(0.965, 0.995, Math.sin(t * 0.9 + 0.5));
      lids.rotation.x = mix(-0.28, 1.35, blink);
    },
  };
}
