import * as THREE from 'three';
import { HEART, heart, SWEETS } from '../confections';
import type { UvRect } from '../mesh-batch';
import { modelled } from '../modelled';
import { nameBoard } from '../name-board';
import { livingPicture } from '../stagecraft/piccadilly-circus-living';
import { FACETS, hung, relit } from '../stagecraft/piccadilly-circus-plan';
import { reglazed } from '../stagecraft/piccadilly-circus-window';
import type { Painter } from '../street-atlas';
import type { StreetKit } from '../street-kit';
import type { Restyle } from '../world-set';
import { rose } from './blooms';
import { ADVERT_SHEET, advertSheet, SCENE, SCENT, SHOES } from './piccadilly-circus-adverts';
import { dreamHouse, pinkMist, tapping } from './piccadilly-circus-scenes';
import { bow } from './ribbon-bow';

const CREAM = 0xfff3ea;
const PINK = 0xff8fbe;
const HOT = 0xff3f94;
const GOLD = 0xf6c65a;
const FOUNTAIN = -15.3;

const SHOPS = [
  'Sugar Rush',
  'Tiaras to Go',
  'Coffee & Gossip',
  'The Ticket Booth',
  'Glossy News',
  'Disco Dry Cleaning',
  'Very Big Hats',
];

const board = (text: string, field: string, ink = '#ffffff', size = 0.8): Painter =>
  nameBoard({
    text,
    field,
    ink,
    edge: '#fff3ea',
    font: 'italic 700 {} "Snell Roundhand", "Brush Script MT", cursive',
    size,
    glow: 0.35,
  });

function frame(kit: StreetKit, x: number, y: number, w: number, h: number, rail: number) {
  for (const side of [-1, 1]) {
    const [rx, ry] = [x + side * (w / 2 + rail / 2), side < 0 ? y - rail / 2 : y + h + rail / 2];
    kit.slab('trim', PINK, [x, ry, 0.62], [w + rail * 2, rail, 0.44]);
    kit.slab('trim', PINK, [rx, y + h / 2, 0.62], [rail, h, 0.44]);
    const pitch = kit.fine ? 0.62 : 1.05;
    const [across, up] = [Math.round(w / pitch), Math.round(h / pitch)];
    for (let i = 0; i < across; i++)
      kit.ball('trim', i % 2 ? CREAM : GOLD, [x + ((i + 0.5) / across - 0.5) * w, ry, 0.86], [0.17, 0.17, 0.12]);
    for (let i = 0; i < up; i++)
      kit.ball('trim', i % 2 ? CREAM : GOLD, [rx, y + ((i + 0.5) / up) * h, 0.86], [0.17, 0.17, 0.12]);
    for (const corner of [y - rail * 1.1, y + h - rail * 0.1]) heart(kit, [rx, corner, 0.98], rail * 2.1, HOT);
  }
}

function shopSigns(kit: StreetKit, signs: readonly UvRect[]) {
  const out = kit.fine ? 0.76 : 1;
  let bay = 0;
  for (const { side, x, z, yaw, middle } of FACETS) {
    const [count, clear] = side ? [2, 10.5] : [3, 16.8];
    kit.at(x, 0, z, yaw, () => {
      for (let i = 0; i < count; i++) {
        const at = middle + ((i + 0.5) / count - 0.5) * clear;
        kit.slab('trim', CREAM, [at, 3.62, out], [4.1, 0.74, 0.05]);
        kit.pane(signs[bay++], at, 3.3, out + 0.04, 3.96, 0.64);
        for (const end of [-1, 1]) heart(kit, [at + end * 2.12, 3.28, out + 0.12], 0.62, HOT);
      }
    });
  }
}

/** The archer looses a heart, watches it go, and finds another on the string. */
function heartArrow(group: THREE.Group) {
  const shape = modelled((kit) => {
    kit.rod('solid', GOLD, [0.55, 0, 0], [-1.35, 0, 0], 0.045);
    kit.shape(HEART, 'solid', HOT, [-2.5, 0, 0], [1.35, 1.35, 1.35], [0, 0, -Math.PI / 2]);
    for (const [i, x] of [0.34, 0.5, 0.66].entries())
      for (const side of [-1, 1])
        kit.slab('solid', i % 2 ? CREAM : PINK, [x, side * 0.12, 0], [0.13, 0.26, 0.03], [0, 0, side * -0.6]);
  });
  const arrow = new THREE.Mesh(shape, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4 }));
  arrow.name = 'heart-arrow';
  group.add(arrow);
  return (t: number) => {
    const at = (t + 1.5) % 11;
    const flown = Math.max(0, at - 7);
    const drawn = THREE.MathUtils.smoothstep(at, 5.4, 6.9) * 0.35 * (flown ? 0 : 1);
    arrow.position.set(
      -1.05 + drawn - flown * 7,
      5.8 + flown * 3.6 - flown * flown * 0.5,
      FOUNTAIN - 0.1 + flown * 0.4
    );
    arrow.rotation.z = -0.42 * Math.min(1, flown * 2);
    arrow.scale.setScalar(THREE.MathUtils.smoothstep(at, 0, 0.7));
    arrow.visible = flown < 3.4;
  };
}

function gild(statue: THREE.Object3D | undefined) {
  statue?.traverse((part) => {
    if (part instanceof THREE.Mesh)
      part.material = new THREE.MeshStandardMaterial({ color: 0xf4b95e, roughness: 0.34, metalness: 0.35 });
  });
}

export const piccadillyCircus: Restyle = {
  without: ['piccadilly-screen', 'piccadilly-shop-names', 'piccadilly-bills'],
  atlas: [1024, 512],
  add: ({ kit, atlas, rng, group, london, fine, onTick, keep }) => {
    relit(london, [0xffb0d0, 0xffe0c0]);
    if (!fine)
      keep(
        reglazed(london, {
          back: ['#fff3ee', '#ffd3e4'],
          frame: '#ff8fbe',
          shelf: '#f3c14e',
          goods: ['#ff5fa8', '#ffc95e', '#7fd3c4', '#b79bee', '#ff9b83', '#ffffff'],
        })
      );
    gild(london.getObjectByName('winged-archer'));
    const sheet = keep(advertSheet(fine ? 1 : 0.5));
    const perfume = livingPicture('perfume-advert', sheet, ADVERT_SHEET, SCENT, 'scent', 1.05);
    const house = livingPicture('dream-house-advert', sheet, ADVERT_SHEET, SCENE, 'sky', 1.05);
    const shoes = livingPicture('shoe-advert', sheet, ADVERT_SHEET, SHOES, 'shoes', 1.05);
    hung(group, [perfume, house, shoes]);
    onTick(pinkMist(perfume.move));
    onTick(dreamHouse(house.move));
    onTick(tapping(shoes.move));

    const name = atlas.cell('name', 1000, 150, board('Piccadilly Circus', '#ef2f86', '#ffffff', 0.98));
    const fields = ['#d81b78', '#12806c', '#6d3fbd', '#c2560f'];
    shopSigns(
      kit,
      SHOPS.map((shop, i) => atlas.cell(shop, 320, 52, board(shop, fields[i % 4], '#ffffff', 0.92)))
    );
    for (const { side, x, z, yaw, middle } of FACETS)
      kit.at(x, 0, z, yaw, () => {
        if (side) {
          frame(kit, middle, 4.88, 9.68, 11, 0.4);
          return;
        }
        frame(kit, 0, 5.25, 14.9, 10.2, 0.75);
        kit.slab('trim', CREAM, [0, 16.1, 0.98], [13.4, 2.06, 0.2]);
        kit.pane(name, 0, 15.17, 1.1, 13, 1.86);
        bow(kit, [0, 18.2, 1.25], 1.7, HOT);
        for (const end of [-1, 1]) heart(kit, [end * 7, 15, 1.12], 1.9, GOLD);
      });
    onTick(heartArrow(group));
    for (let i = 0; i < 46; i++) {
      const angle = (i / 46) * Math.PI * 2;
      const [size, spin] = [0.12 + rng() * 0.06, rng() * 6];
      if (!fine && i % 2) continue;
      const [out, along, up] = [Math.sin(angle), Math.cos(angle), i % 2];
      const at = [out * 1.54, 3.1 + up * 0.1, FOUNTAIN + along * 1.54] as const;
      rose(kit, SWEETS[i % 3], at, [out, 0.35 + up * 0.7, along], fine ? size : size * 1.5, { spin });
    }
  },
};
