import * as THREE from 'three';
import { heart, STAR } from '../confections';
import { DISC, DRUM } from '../front-shapes';
import { modelled } from '../modelled';
import { makeRng, pickFloat, pickFrom } from '../rng';
import type { Point, Shade, StreetKit } from '../street-kit';
import type { Stage } from '../world-set';
import { bow } from './ribbon-bow';

const HOT = 0xff3f94;
const CREAM = 0xfff3e6;
const GOLD = 0xe9b85a;
const CASES = [0xf0459a, 0xe8327f, 0xf76fb0, 0xd92a78, 0xf58cc0, 0xa678e8, 0x7fdccb];

/** Lies on its back or stands on its long side, handle up; the face is towards z. */
function suitcase(kit: StreetKit, [w, h, d]: Point, colour: Shade, charm: number) {
  kit.slab('solid', colour, [0, h / 2, 0], [w, h, d]);
  for (const side of [-1, 1]) {
    kit.slab('trim', CREAM, [side * w * 0.3, h / 2 + 0.005, 0], [w * 0.07, h + 0.02, d + 0.03]);
    kit.slab('trim', GOLD, [side * w * 0.47, h * 0.94, d * 0.3], [w * 0.1, h * 0.16, d * 0.46]);
  }
  kit.slab('trim', GOLD, [0, h + 0.045, 0], [w * 0.26, 0.09, 0.07]);
  if (!kit.fine) return;
  if (charm === 1) heart(kit, [0, h * 0.24, d / 2 + 0.02], h * 0.56, 0xfffaf4);
  if (charm === 2) kit.shape(STAR, 'trim', 0xffd36e, [0, h * 0.5, d / 2 + 0.02], [h * 0.5, h * 0.5, h * 0.4]);
  if (charm === 3) kit.shape(DISC, 'trim', 0x9fe6d6, [w * 0.05, h * 0.5, d / 2 + 0.012], [h * 0.24, h * 0.24, 1]);
}

const ROOF = 8.86;

export function suitcaseMountain({ kit, fine, rng }: Stage) {
  const own = makeRng(Math.floor(rng() * 1e6));
  for (const side of [-1, 1]) {
    for (let level = 0; level < 6; level++) {
      const [from, to] = [3.2 + level * 0.78, 10 - level * 0.3];
      const count = Math.round((to - from) / 1.42);
      for (let i = 0; i < count; i++) {
        const x = from + ((i + 0.5) / count) * (to - from) + pickFloat(own, -0.12, 0.12);
        const size: Point = [pickFloat(own, 1.25, 1.62), pickFloat(own, 0.84, 1), pickFloat(own, 0.6, 0.8)];
        const [yaw, lean] = [pickFloat(own, -0.32, 0.32), pickFloat(own, -0.09, 0.09)];
        const [colour, charm] = [pickFrom(own, CASES), Math.floor(own() * 4)];
        const z = -24 - level * 0.34 + pickFloat(own, -0.25, 0.25);
        const place = new THREE.Matrix4()
          .makeRotationFromEuler(new THREE.Euler(0, yaw, lean))
          .setPosition(side * x, ROOF + level * 0.92, z);
        kit.within(place, () => suitcase(kit, size, colour, charm));
        if (!fine || level > 2) continue;
        const behind = pickFrom(own, CASES);
        kit.at(side * x, ROOF + level * 0.92, z - 0.95, -yaw, () =>
          kit.box('solid', behind, [0, 0, 0], [1.5, 0.9, 0.7])
        );
      }
    }
    bow(kit, [side * 7.9, ROOF + 5.9, -25.2], 1.7, HOT);
  }
}

const bouncing = () =>
  modelled((kit) => {
    kit.layers.set('trim', kit.layer('solid'));
    suitcase(kit, [1.7, 1.15, 0.8], HOT, 0);
    heart(kit, [0, 0.26, 0.42], 0.7, 0xfffaf4);
    for (const side of [-1, 1]) {
      kit.rod('solid', CREAM, [side * 0.5, 0, 0], [side * 0.62, -0.3, 0.1], 0.06);
      kit.ball('solid', GOLD, [side * 0.64, -0.33, 0.18], [0.12, 0.08, 0.2]);
    }
  });

export function eagerCase({ group, onTick }: Stage) {
  const mesh = new THREE.Mesh(
    bouncing(),
    new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, side: THREE.DoubleSide })
  );
  mesh.name = 'eager-suitcase';
  group.add(mesh);
  onTick((t) => {
    const hop = Math.abs(Math.sin(t * 2.9));
    mesh.position.set(-4.6 + Math.sin(t * 0.45) * 0.5, ROOF + 1.35 + hop * 0.85, -23.7);
    mesh.scale.set(1, 0.9 + hop * 0.14, 1);
    mesh.rotation.set(0, Math.sin(t * 0.45) * 0.4, Math.sin(t * 2.9) * 0.13);
  });
}

const STRAW = 0xffe0a0;
const BRIM = new THREE.CylinderGeometry(1, 1, 1, 40, 1);

function weaveRings(kit: StreetKit, fine: boolean) {
  const rings = fine ? 7 : 4;
  for (let i = 0; i < rings; i++) {
    const r = 3.95 - i * 0.3;
    kit.shape(BRIM, 'solid', i % 2 ? STRAW : 0xf6c878, [0, 0.02 + i * 0.055, 0], [r, 0.075, r * 0.72]);
  }
}

export function sunHat({ kit, fine, group, onTick }: Stage) {
  const hat = modelled((own) => {
    own.layers.set('trim', own.layer('solid'));
    weaveRings(own, fine);
    own.shape(
      new THREE.SphereGeometry(1, fine ? 28 : 16, fine ? 12 : 8, 0, Math.PI * 2, 0, Math.PI / 2),
      'solid',
      STRAW,
      [0, 0.3, 0],
      [1.95, 1.9, 1.7]
    );
    own.shape(BRIM, 'solid', HOT, [0, 0.66, 0], [2.02, 0.62, 1.77]);
    bow(own, [1.1, 0.95, 1.72], 1.25, 0xd92a78);
    for (const [x, z, colour] of [
      [-0.4, 1.8, 0xffffff],
      [-1.05, 1.58, 0xff9cc4],
      [-1.6, 1.15, 0xffd36e],
    ] as const) {
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        own.ball('solid', colour, [x + Math.sin(a) * 0.24, 0.95 + Math.cos(a) * 0.24, z], [0.2, 0.2, 0.1]);
      }
      own.ball('solid', 0xffa51f, [x, 0.95, z + 0.08], [0.13, 0.13, 0.1]);
    }
  });
  const mesh = new THREE.Mesh(hat, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75 }));
  mesh.name = 'sun-hat';
  mesh.castShadow = fine;
  mesh.position.set(0, 14.85, -26.4);
  mesh.scale.setScalar(1.08);
  group.add(mesh);
  const shades = new THREE.Mesh(
    modelled((own) => {
      own.layers.set('trim', own.layer('solid'));
      for (const side of [-1, 1]) {
        heart(own, [side * 0.62, -0.58, 0], 1.24, HOT);
        heart(own, [side * 0.62, -0.46, 0.09], 0.98, 0x5a1a44);
        own.slab('solid', 0xffd3e8, [side * 0.62 - 0.2, 0.16, 0.2], [0.09, 0.26, 0.01], [0, 0, -0.6]);
      }
      own.slab('solid', HOT, [0, 0.12, 0], [0.4, 0.13, 0.14]);
    }),
    new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.25 })
  );
  shades.name = 'clock-sunglasses';
  shades.position.set(0, 13.2, -26.72);
  if (fine) group.add(shades);
  else kit.at(0, 13.2, -26.72, 0, () => kit.shape(shades.geometry, 'solid', 0xffffff, [0, 0, 0], [1, 1, 1]));
  kit.shape(DRUM, 'trim', GOLD, [0, 14.7, -26.9], [0.12, 0.7, 0.12]);
  onTick((t) => {
    const peek = THREE.MathUtils.smoothstep(Math.sin(t * 0.55), 0.55, 0.85);
    shades.position.y = 13.25 - peek * 0.42;
    shades.rotation.z = Math.sin(t * 1.1) * 0.05;
    mesh.rotation.set(0.6, Math.sin(t * 0.5) * 0.08, -0.13 + Math.sin(t * 1.1) * 0.03);
  });
}
