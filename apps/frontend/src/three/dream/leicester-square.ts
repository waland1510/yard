import * as THREE from 'three';
import { heart, SWEETS } from '../confections';
import { DRUM } from '../front-shapes';
import type { UvRect } from '../mesh-batch';
import { sideBills } from '../premiere-front';
import { relit } from '../stagecraft/piccadilly-circus-plan';
import type { Point, StreetKit } from '../street-kit';
import type { Restyle } from '../world-set';
import { filmPoster, nameInLights, pinkCarpet, premiereBoard, slate, treatCard } from './leicester-square-art';
import { clapper, heartBeams, popcorn, SLATE, towerStars } from './leicester-square-show';
import { bow } from './ribbon-bow';

const [CREAM, PINK, HOT, GOLD] = [0xfff3e6, 0xff9fc8, 0xe8267f, 0xf6c65a];
const TUBS: readonly Point[] = [
  [-6.7, 6.66, -20.6],
  [6.7, 6.66, -20.6],
];

function clapperboard(kit: StreetKit, face: UvRect) {
  const { width, height, foot, z, stick } = SLATE;
  kit.box('trim', CREAM, [0, foot, z], [width, height, 0.4]);
  kit.pane(face, 0, foot + 0.12, z + 0.22, width - 0.24, height - 0.24);
  kit.box('trim', CREAM, [0, foot + height, z], [width, stick, 0.42]);
  for (let i = 0; i < 7; i++)
    kit.box('trim', HOT, [-width / 2 + 0.7 + i * 1.27, foot + height, z + 0.215], [0.52, stick, 0.02]);
  kit.ball('trim', GOLD, [-width / 2 + 0.35, foot + height + stick, z + 0.26], [0.3, 0.3, 0.12]);
  for (const side of [-1, 1]) {
    kit.rod('trim', GOLD, [side * 3.2, foot - 3, z], [side * 3.2, foot + 0.1, z], 0.16);
    heart(kit, [side * (width / 2 + 0.1), foot + 0.3, z + 0.3], 1.3, GOLD);
  }
}

function tub(kit: StreetKit, [x, y, z]: Point) {
  const shape = new THREE.CylinderGeometry(0.72, 0.52, 1.25, 16, 1, true);
  kit.shape(shape, 'trim', CREAM, [x, y + 0.62, z], [1, 1, 1]);
  shape.dispose();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const [dx, dz] = [Math.sin(a), Math.cos(a)];
    kit.sheet(
      'trim',
      HOT,
      [x + dx * 0.53 - dz * 0.1, y, z + dz * 0.53 + dx * 0.1],
      [dz * 0.2, 0, -dx * 0.2],
      [dx * 0.2, 1.24, dz * 0.2]
    );
  }
  for (let i = 0; i < 12; i++) {
    const a = i * 2.4;
    const r = 0.17 * Math.sqrt(i) * 1.02;
    kit.ball(
      'trim',
      i % 3 ? 0xfffaf0 : 0xffe39a,
      [x + Math.cos(a) * r, y + 1.36 - r * 0.2, z + Math.sin(a) * r],
      [0.21, 0.17, 0.21]
    );
  }
}

function pedestal(kit: StreetKit, x: number, y: number) {
  for (const [low, r, tall, colour] of [
    [0, 1.1, 0.3, PINK],
    [0.3, 0.62, 1.1, CREAM],
    [1.4, 0.8, 0.16, GOLD],
  ] as const) {
    kit.shape(DRUM, 'trim', colour, [x, y + low, -23], [r, tall, r]);
    kit.ball('trim', colour, [x, y + low + tall, -23], [r, 0.05, r]);
  }
}

/** Heart balloons tied to the rope posts, so that nobody walks off with them. */
function balloons(kit: StreetKit) {
  for (const side of [-1, 1])
    for (const [i, z] of [-9.93, -13.77, -17.61].entries()) {
      const x = side * 2.03;
      for (let k = 0; k < 3; k++) {
        const [dx, up] = [side * (0.1 + k * 0.3), 2.25 + (k % 2) * 0.42 + i * 0.12];
        kit.rod('trim', CREAM, [x, 1.05, z], [x + dx, up - 0.1, z], 0.008);
        heart(kit, [x + dx, up, z + k * 0.05], 0.46, SWEETS[(k * 2 + i) % 3]);
      }
      bow(kit, [x, 1.16, z + 0.06], 0.34, HOT);
    }
}

export const leicesterSquare: Restyle = {
  hour: 'dusk',
  paint: (colour, { name }) => {
    if (name === 'premiere-lobby') colour.set(0xffb8d4);
  },
  without: ['premiere-name', 'premiere-sign', 'premiere-poster', 'premiere-bills'],
  keep: ['marquee-reflection'],
  atlas: [1040, 1300],
  add: ({ kit, atlas, group, london, fine, onTick, keep }) => {
    relit(london, [0xffc0d8, 0xffe0c0], 0.8);
    const carpet = london.getObjectByName('red-carpet');
    if (carpet instanceof THREE.Mesh) {
      carpet.material = new THREE.MeshStandardMaterial({ map: keep(pinkCarpet()), roughness: 0.95 });
      carpet.material.userData.surface = 'none';
    }
    const beams: THREE.Mesh[] = [];
    london.traverse((part) => {
      if (part.name === 'premiere-searchlight' && part instanceof THREE.Mesh) beams.push(part);
    });
    for (const { material } of beams)
      if (material instanceof THREE.ShaderMaterial)
        material.fragmentShader = material.fragmentShader.replace('vec4(.78,.83,1.', 'vec4(1.,.62,.8');

    kit.pane(atlas.cell('name', 1000, 134, nameInLights), 0, 7.435, fine ? -22.56 : -22.21, 13.18, 1.75);
    kit.pane(atlas.cell('film', 1000, 156, premiereBoard), 0, 4.265, fine ? -19.58 : -19.44, 13.42, 2.09);
    clapperboard(kit, atlas.cell('slate', 860, 440, slate));
    const posters = [
      atlas.cell(
        'alibi',
        270,
        480,
        filmPoster(['The Pink', 'Alibi'], 'SHE HAS A MOTIVE. AND A HAT.', ['#ffd3e5', '#ff8fbe'], '#8f1450')
      ),
      atlas.cell(
        'heel',
        270,
        480,
        filmPoster(['The Missing', 'Heel'], 'ONE SHOE. NO SUSPECTS.', ['#d9f4ee', '#8fdccd'], '#0f5f52')
      ),
    ];
    const treats = [
      atlas.cell('sing', 130, 196, treatCard('SING', 'ALONG', '#ffe0a8')),
      atlas.cell('popcorn', 130, 196, treatCard('PINK', 'POPCORN', '#c9efe6')),
      atlas.cell('sequel', 130, 196, treatCard('PART 2', 'EVEN PINKER', '#e6dcfb')),
    ];
    for (const [i, side] of [-1, 1].entries()) {
      kit.pane(posters[i], side * 9.66, 2.75, fine ? -22.04 : -21.56, 3.84, 6.84);
      if (fine)
        for (let k = -1; k <= 1; k++)
          kit.pane(treats[(k + 1 + i) % 3], side * 9.66 + k * 1.24, 1.12, -22.03, 0.86, 1.29);
      pedestal(kit, side * 9.66, fine ? 12.35 : 11.6);
      tub(kit, TUBS[i]);
    }
    if (fine) {
      sideBills(kit, treats);
      balloons(kit);
    }
    const clap = clapper(group);
    onTick(heartBeams(group, beams, clap));
    onTick(towerStars(group, fine ? 15.35 : 14.6));
    onTick(
      popcorn(
        group,
        TUBS.map(([x, y, z]) => [x, y + 1.35, z] as const)
      )
    );
  },
};
