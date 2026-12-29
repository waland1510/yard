import * as THREE from 'three';
import { DISC, RING } from '../front-shapes';
import type { UvRect } from '../mesh-batch';
import { modelled } from '../modelled';
import { nameBoard } from '../name-board';
import type { StreetAtlas } from '../street-atlas';
import { BULB, lit, type StreetKit, tinted } from '../street-kit';

const [GOLD, BRIGHT, OLD] = [0xc08f38, 0xf0c765, 0x7d5722];
const SLATE = 0x4a4578;

export interface Hanging {
  x: number;
  y: number;
  z: number;
  w: number;
  h: number;
}

/** A carved and gilded frame around a picture that faces the water. */
export function gildedFrame(kit: StreetKit, { x, y, z, w, h }: Hanging, title: UvRect) {
  const t = 0.42;
  kit.at(x, y, z, 0, () => {
    for (const side of [-1, 1]) {
      kit.slab('trim', GOLD, [side * (w / 2 + t / 2 - 0.06), 0, 0.08], [t, h + t * 2, 0.24]);
      kit.slab('trim', GOLD, [0, side * (h / 2 + t / 2 - 0.06), 0.08], [w + t * 2, t, 0.24]);
      kit.slab('trim', BRIGHT, [side * (w / 2 + 0.02), 0, 0.17], [0.09, h, 0.12]);
      kit.slab('trim', BRIGHT, [0, side * (h / 2 + 0.02), 0.17], [w, 0.09, 0.12]);
      kit.slab('trim', OLD, [side * (w / 2 + t - 0.1), 0, 0.17], [0.07, h + t * 1.6, 0.08]);
      kit.slab('trim', OLD, [0, side * (h / 2 + t - 0.1), 0.17], [w + t * 1.6, 0.07, 0.08]);
      for (const up of [-1, 1]) {
        const [cx, cy] = [side * (w / 2 + t / 2 - 0.06), up * (h / 2 + t / 2 - 0.06)];
        kit.shape(BULB, 'trim', BRIGHT, [cx, cy, 0.2], [0.42, 0.42, 0.16]);
        if (kit.fine) kit.shape(RING, 'trim', GOLD, [cx, cy, 0.24], [0.3, 0.3, 0.7]);
      }
      if (!kit.fine) continue;
      const count = Math.round(w / 0.55);
      for (let i = 1; i < count; i++)
        kit.shape(
          BULB,
          'trim',
          BRIGHT,
          [(i / count - 0.5) * w, side * (h / 2 + t / 2 - 0.06), 0.2],
          [0.17, 0.09, 0.07]
        );
    }
    kit.slab('trim', OLD, [0, -h / 2 - 0.26, 0.2], [2.86, 0.52, 0.16]);
    kit.pane(title, 0, -h / 2 - 0.48, 0.29, 2.7, 0.44);
  });
}

const GEORGIA = '700 {} Georgia, serif';
const brass = (text: string) =>
  nameBoard({ text, field: '#c49a48', ink: '#2c1608', edge: '#6d4a18', font: GEORGIA, glow: 0 });
const painted = (text: string, field: string) =>
  nameBoard({ text, field, ink: '#f3d58c', edge: '#a87b35', font: GEORGIA, size: 0.6 });

export function wharfBoards(kit: StreetKit, atlas: StreetAtlas) {
  const canal = atlas.cell('canal', 440, 54, painted('✦ REGENT’S CANAL ✦', '#16243a'));
  if (kit.fine) {
    kit.pane(canal, 0, 5.86, -34.9, 5.6, 0.69);
    const beasts = atlas.cell('beasts', 500, 62, painted('TANSLEY’S · BEASTS & PORTRAITS', '#2a1016'));
    const wands = atlas.cell('wands', 500, 62, painted('HALLAM & ROWE · WAND TIMBER', '#12302a'));
    kit.pane(beasts, -13.24, 15.42, -30.54, 7.1, 0.88);
    kit.pane(wands, 14.79, 11.96, -30.47, 7.1, 0.88);
  } else kit.pane(canal, 0, 5.43, -34.75, 8.6, 1.06);
  return {
    dragon: atlas.cell('dragon', 270, 44, brass('PLEASE LET HIM SLEEP')),
    cat: atlas.cell('cat', 200, 44, brass('MIND THE CAT')),
  };
}

const PYRAMID = new THREE.ConeGeometry(Math.SQRT1_2, 1, 4, 1, true).rotateY(Math.PI / 4).translate(0, 0.5, 0);

/** Witches' hats for the tower blocks, the chimneys and the hoists. */
export function crookedRoofs(kit: StreetKit) {
  if (!kit.fine) return;
  for (const { x, wide, tall } of [
    { x: -27, wide: 9, tall: 27 },
    { x: -15.5, wide: 7, tall: 19 },
    { x: 22.5, wide: 8, tall: 24 },
    { x: 33, wide: 10, tall: 31 },
  ]) {
    kit.at(x, tall, -86, x * 0.012, () => {
      kit.box('trim', tinted(SLATE, 0.8), [0, -0.1, 0], [wide + 0.9, 0.5, 8.9]);
      kit.shape(PYRAMID, 'trim', SLATE, [0, 0.4, 0], [wide + 0.7, wide * 1.35, 8.6], [0, 0, 0.03]);
      for (const side of [-1, 1]) {
        kit.box('trim', 0x6f6a86, [side * wide * 0.36, 0, 3.4], [1.5, 3.4, 1.5]);
        kit.shape(PYRAMID, 'trim', SLATE, [side * wide * 0.36, 3.3, 3.4], [2, 3.2, 2], [0, 0, side * -0.05]);
        kit.sheet('glow', lit(0xffb850, 1.3), [side * wide * 0.36 - 0.25, 1.4, 4.18], [0.5, 0, 0], [0, 1.1, 0]);
      }
    });
  }
}

/** The nine bays of `canalTrain` are 1.18 apart. */
const travellers = () =>
  modelled((kit) => {
    const coats = [0x4a2a3c, 0x25403f, 0x5c3a24, 0x2b2c46, 0x5a2222];
    for (const [i, bay] of [-4, -2, -1, 0, 1, 2, 4].entries()) {
      const x = bay * 1.18;
      for (const y of [8.47, 9.5]) kit.sheet('solid', 0x23272f, [x - 0.47, y, -36.085], [0.94, 0, 0], [0, 0.04, 0]);
      kit.sheet('solid', 0x23272f, [x - 0.46, 9.27, -36.085], [0.92, 0, 0], [0, 0.03, 0]);
      for (const [k, side] of [-0.2, 0.22].entries()) {
        if ((i * 3 + k) % 4 === 2) continue;
        const tall = 0.92 + ((i * 5 + k * 3) % 4) * 0.05;
        const coat = coats[(i * 2 + k) % coats.length];
        kit.shape(HALF_ROUND, 'solid', coat, [x + side, 8.5, -36.08], [0.2, 0.32 * tall, 1]);
        kit.shape(
          DISC,
          'solid',
          tinted(0x6d4632, 0.8 + k * 0.4),
          [x + side, 8.5 + 0.43 * tall, -36.075],
          [0.085, 0.11, 1]
        );
        kit.shape(HALF_ROUND, 'solid', 0x1d1512, [x + side, 8.5 + 0.45 * tall, -36.07], [0.092, 0.1, 1]);
      }
    }
  });

const HALF_ROUND = new THREE.CircleGeometry(1, 8, 0, Math.PI);

/** The Underground that crosses here is a wizards' train: maroon, with lamps lit inside. */
export function expressTrain(london: THREE.Group, livery: { body: number; stripe: number; lamps: THREE.Color }) {
  const done = new Set<THREE.Material>();
  const cars = london.getObjectsByProperty('name', 'canal-carriage');
  const isFine = cars.some((car) =>
    car.children.some((part) => part instanceof THREE.Mesh && part.material instanceof THREE.MeshStandardMaterial)
  );
  const people = isFine ? travellers() : null;
  const look = new THREE.MeshBasicMaterial({ vertexColors: true });
  cars.forEach((car) => {
    for (const part of car.children) {
      if (!(part instanceof THREE.Mesh)) continue;
      const material: unknown = part.material;
      if (!(material instanceof THREE.Material) || done.has(material)) continue;
      done.add(material);
      if (material instanceof THREE.MeshBasicMaterial && brightness(material.color) > 0.8)
        material.color.copy(livery.lamps);
      else if (material instanceof THREE.MeshStandardMaterial || material instanceof THREE.MeshBasicMaterial) {
        const { s, l } = material.color.getHSL({ h: 0, s: 0, l: 0 }, THREE.SRGBColorSpace);
        if (l > 0.33) material.color.set(s > 0.3 ? livery.stripe : livery.body);
      }
    }
    if (people) car.add(new THREE.Mesh(people, look));
  });
}

const brightness = ({ r, g, b }: THREE.Color) => Math.max(r, g, b);
