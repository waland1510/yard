import * as THREE from 'three';
import { heart } from '../confections';
import { DISC, DRUM } from '../front-shapes';
import { modelled } from '../modelled';
import { mannequin } from '../shop-window';
import { withoutCrystals } from '../stagecraft/bond-street-clear';
import { lit, type Point, type StreetKit } from '../street-kit';
import type { Restyle } from '../world-set';
import { greatBow, swags, windowBows } from './bond-street-bows';
import { BAG, collarBow, puppy, quiltedBag } from './bond-street-handbag';
import { bulb, perfume, scent } from './bond-street-perfume';
import { bagBanner, label, perfumeBanner, shopName } from './bond-street-signs';

const FRONTS = [
  { text: 'Glass Slippers', field: '#7a4fb8', ink: '#ffffff', x: -18.41, z: -30.17, yaw: -Math.PI / 4 },
  { text: 'Eau La La', field: '#0f8f7c', ink: '#ffffff', x: -10.07, z: -21.82, yaw: -Math.PI / 4 },
  { text: '♥  Bond Street  ♥', field: '#ff4f9f', ink: '#ffffff', x: 0, z: -17.65, yaw: 0 },
  { text: "It's in the Bag", field: '#c2185b', ink: '#ffffff', x: 10.07, z: -21.82, yaw: Math.PI / 4 },
  { text: 'Pup Couture', field: '#e0267e', ink: '#ffffff', x: 18.41, z: -30.17, yaw: Math.PI / 4 },
] as const;

const GOLD = 0xf2c25c;
const CREAM = 0xfff6ee;
const [SHELF, MIDDLE] = [5.24, -15.5];
const [SCENT, HANDS] = [-3, 3];
const LEVEL: Point = [-Math.PI / 2, 0, 0];

/** The shelf over the shop's door that the two giants stand on. */
function shelf(kit: StreetKit) {
  const [w, d, back] = [11.6, 3.7, -17.2];
  const front = back + d;
  kit.box('trim', 0xffa9cf, [0, SHELF - 0.26, back + d / 2], [w, 0.26, d], CREAM);
  kit.box('trim', GOLD, [0, SHELF - 0.07, back + d / 2], [w + 0.1, 0.07, d + 0.1]);
  const count = kit.fine ? 29 : 15;
  for (let i = 0; i < count; i++) {
    const x = ((i + 0.5) / count - 0.5) * w;
    kit.ball('trim', i % 2 ? CREAM : 0xff6fae, [x, SHELF - 0.28, front], [w / count / 1.9, 0.24, 0.1]);
    if (i % 2) kit.ball('glow', lit(0xfff0c8, 1.7), [x, SHELF - 0.13, front + 0.03], [0.07, 0.07, 0.07]);
  }
  kit.sheet('trim', 0xffc6dd, [-w / 2, SHELF - 0.26, back], [w, 0, 0], [0, 0, d]);
  for (const side of [-1, 1])
    kit.rod('trim', GOLD, [side * 5.6, SHELF - 0.2, front - 0.2], [side * 5.6, SHELF - 1.2, back + 0.1], 0.06);
}

function turntable(fine: boolean) {
  return modelled((kit) => {
    kit.shape(DRUM, 'solid', CREAM, [0, 0.3, 0], [1.24, 0.14, 1.24]);
    kit.shape(DISC, 'solid', 0xffb3cf, [0, 0.445, 0], [1.24, 1.24, 1], LEVEL);
    const looks = [
      { garment: 'gown', cloth: 0xff4f9f, trim: GOLD },
      { garment: 'gown', cloth: 0x86dcc8, trim: 0xffffff },
      { garment: 'skirt', cloth: 0xffd868, trim: 0xff4f9f },
    ] as const;
    for (const [i, look] of (fine ? looks : looks.slice(0, 2)).entries()) {
      const angle = (i / (fine ? 3 : 2)) * Math.PI * 2;
      mannequin(kit, [Math.sin(angle) * 0.68, 0.44, Math.cos(angle) * 0.68], look, angle);
    }
  });
}

const gloss = () =>
  new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.2, metalness: 0.04, emissive: 0x2a0c1a });

export const bondStreet: Restyle = {
  atlas: [1024, 512],
  without: ['boutique-name', 'boutique-banner', 'crystal-glints'],
  add: ({ kit, atlas, group, london, fine, onTick }) => {
    withoutCrystals(london, 7.2);
    const [high, out] = fine ? [3.82, 0.37] : [3.94, 0.41];
    for (const [i, { text, field, ink, x, z, yaw }] of FRONTS.entries()) {
      const middle = i === 2;
      const board = atlas.cell(text, middle ? 860 : 480, middle ? 100 : 56, shopName(text, field, ink));
      kit.at(x, 0, z, yaw, () => {
        kit.pane(board, 0, high, out, 8.06, 0.94);
        if (Math.abs(i - 2) === 1) {
          swags(kit, 11.53, 0xffffff);
          windowBows(kit, fine ? [6.2, 8.2] : [6.2]);
        }
      });
    }
    for (const [side, painter] of [
      [-1, perfumeBanner],
      [1, bagBanner],
    ] as const)
      kit.pane(atlas.cell(`banner ${side}`, 116, 240, painter), side * 11.8, 5.43, -20.08, 1.62, 3.35);

    shelf(kit);
    kit.at(0, 0, -17.65, 0, () => swags(kit, 12.21, 0xffffff));
    greatBow(kit, [0, 13.6, -16.9], 2.9);

    const giants = new THREE.Mesh(
      modelled((solid) => {
        solid.at(SCENT, SHELF, MIDDLE, 0.12, () => perfume(solid, fine));
        solid.at(HANDS, SHELF, MIDDLE, -0.14, () => quiltedBag(solid, fine));
      }),
      gloss()
    );
    giants.name = 'giant-perfume-and-bag';
    group.add(giants);
    kit.at(SCENT, SHELF, MIDDLE, 0.12, () => {
      kit.pane(atlas.cell('label', 300, 190, label), 0, 1.15, 2.36, 2.7, 1.7);
      heart(kit, [0, 4.72, 0.86], 0.7, 0xff3f97);
    });

    const squeezed = new THREE.Mesh(bulb(fine), gloss());
    squeezed.name = 'atomiser-bulb';
    squeezed.position.set(SCENT + 2.7, SHELF + 3.4, MIDDLE + 1.04);
    group.add(squeezed);
    onTick(scent(group, squeezed, [SCENT - 1.6, SHELF + 5.2, MIDDLE + 0.5], fine ? 14 : 4));

    const pup = new THREE.Mesh(puppy(fine), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }));
    pup.name = 'bag-puppy';
    pup.position.set(HANDS + 0.75, SHELF + BAG.height + 0.1, MIDDLE - 0.05);
    group.add(pup);
    onTick((t) => {
      const look = Math.sin(t * 0.55) + 0.5 * Math.sin(t * 1.27);
      pup.rotation.set(0.12 + Math.sin(t * 0.9) * 0.08, look * 0.42 - 0.1, Math.sin(t * 0.7 + 1) * 0.16);
      pup.position.y = SHELF + BAG.height + 0.1 + Math.abs(Math.sin(t * 2.2)) * 0.07;
    });
    kit.at(HANDS, SHELF, MIDDLE, -0.14, () => collarBow(kit, [-BAG.width * 0.34, BAG.height + 0.1, 0.6]));

    const tables = new THREE.InstancedMesh(
      turntable(fine),
      new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, emissive: 0x1c0c14 }),
      2
    );
    tables.name = 'turntables';
    tables.frustumCulled = false;
    group.add(tables);
    const table = new THREE.Object3D();
    onTick((t) => {
      for (const [i, side] of [-1, 1].entries()) {
        table.position.set(side * 3.44, 0, -16);
        table.rotation.y = side * t * 0.6 + i;
        table.updateMatrix();
        tables.setMatrixAt(i, table.matrix);
      }
      tables.instanceMatrix.needsUpdate = true;
    });
    for (const side of [-1, 1]) {
      kit.shape(DRUM, 'trim', 0xff6fae, [side * 3.44, 0.06, -16], [1.3, 0.25, 1.3]);
      const bulbs = fine ? 9 : 5;
      for (let i = 0; i < bulbs; i++) {
        const angle = (i / (bulbs - 1) - 0.5) * 2.8;
        const at: Point = [side * 3.44 + Math.sin(angle) * 1.31, 0.19, -16 + Math.cos(angle) * 1.31];
        kit.ball('glow', lit(0xfff0c8, 1.7), at, [0.055, 0.055, 0.055]);
      }
    }
  },
};
