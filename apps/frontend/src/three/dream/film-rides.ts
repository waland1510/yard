import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RIVER_HALF_WIDTH } from '../night-river';
import { makeRng } from '../rng';
import { dollPaint } from './film-dusk';
import { SITES, type Site } from './film-map';
import { type Point, Toybox } from './film-toybox';
import { filmStar, neonHeart } from './film-toys';

const [CREAM, BLUSH, ROSE, GOLD, PEARL, MINT, LILAC] = [
  0xfff0dc, 0xffc9da, 0xe0619c, 0xf6c45c, 0xfff8f0, 0xa9ead8, 0xb9a4ec,
];
const NEON = [0x6ff0ff, 0xffe27a, 0xb58cff, 0xff8a5c];

/** The pier stands in the lagoon off Waterloo. */
export const PIER = { x: -25.7, z: 34.9 } as const;
const WHEEL = { y: 2.05, radius: 1.6, turn: 0.65 } as const;
const CAROUSEL = 1.35;
const DISCO = 1.75;

function wheel(box: Toybox) {
  const { radius } = WHEEL;
  box.at([PIER.x, WHEEL.y, PIER.z], WHEEL.turn, 1, () => {
    for (const z of [-0.09, 0.09]) {
      box.put('ring', PEARL, [0, 0, z], [radius, 0.3, radius], [Math.PI / 2, 0, 0]);
      box.put('ring', 0x6ff0ff, [0, 0, z * 1.25], [radius * 0.97, 0.16, radius * 0.97], [Math.PI / 2, 0, 0], 1.7);
    }
    box.around(16, (x, y, _, i) => {
      box.rod(NEON[i % 4], [0, 0, 0], [x * radius, y * radius, 0], 0.018, 1.25);
      box.ball([ROSE, MINT, 0xffd36e, LILAC][i % 4], [x * 1.72, y * 1.72, 0], [0.13, 0.13, 0.13]);
    });
    for (const side of [-1, 1]) box.put('heart', 0xff5fa8, [0, 0, side * 0.14], [0.74, 0.72, 0.08], [0, 0, 0], 1.6);
  });
}

function pierDeck(box: Toybox) {
  const shore = PIER.z - RIVER_HALF_WIDTH - 0.5;
  box.box(CREAM, [PIER.x, 0.02, (shore + PIER.z) / 2 - 0.3], [0.62, 0.16, PIER.z - shore]);
  box.drum(CREAM, [PIER.x, 0.02, PIER.z], 1.5, 0.17);
  box.ring(0xffc272, [PIER.x, 0.2, PIER.z], 1.48, 0.3, 1.6);
  box.at([PIER.x, 0.19, PIER.z], WHEEL.turn, 1, () => {
    for (const side of [-1, 1]) {
      for (const x of [-0.62, 0.62]) box.rod(PEARL, [x, 0, side * 0.42], [0, WHEEL.y - 0.19, side * 0.16], 0.045);
      box.drum(BLUSH, [side * 1.12, 0, -0.6], 0.2, 0.26);
      box.cone(side > 0 ? ROSE : 0x57c9c4, [side * 1.12, 0.26, -0.6], 0.29, 0.24);
    }
  });
}

function carousel(box: Toybox) {
  box.on('carousel', 0, CAROUSEL, () => {
    box.drum(BLUSH, [0, 0.16, 0], 1.62, 0.07);
    box.drum(GOLD, [0, 0.2, 0], 0.3, 1.1);
    const [wedges, rim] = [16, 1.78];
    const wide = (rim * Math.PI * 2) / wedges;
    box.around(wedges, (u, v, angle, i) => {
      const turn = Math.PI / 2 - angle;
      box.put('box', i % 2 ? PEARL : ROSE, [u * 0.98, 1.44, v * 0.98], [wide * 0.66, 0.04, 1.86], [0.335, turn, 0]);
      box.put('box', i % 2 ? ROSE : PEARL, [u * 1.72, 1.12, v * 1.72], [wide, 0.17, 0.03], [0, turn, 0]);
      box.bead(NEON[i % 2], [u * rim, 1.24, v * rim], 0.07, 2);
    });
    box.cone(PEARL, [0, 1.62, 0], 0.7, 0.42);
    box.put('star', GOLD, [0, 2.22, 0], [0.42, 0.42, 0.1], [0, 0, 0], 1.6);
    box.around(8, (u, v, angle, i) => {
      const [out, y] = [1.22, 0.62 + (i % 2) * 0.16];
      box.rod(GOLD, [u * out, 0.2, v * out], [u * out, 1.24, v * out], 0.022);
      box.at([u * out, y, v * out], -angle, 1, () => horse(box, [PEARL, BLUSH, MINT, 0xd8c8ff][i % 4]));
    });
  });
}

function horse(box: Toybox, coat: number) {
  box.ball(coat, [0, 0, 0], [0.11, 0.12, 0.24]);
  box.rod(coat, [0, 0.03, 0.17], [0, 0.23, 0.29], 0.06);
  box.ball(coat, [0, 0.25, 0.34], [0.055, 0.06, 0.11]);
  for (const x of [-0.06, 0.06]) for (const z of [-1, 1]) box.rod(coat, [x, 0, z * 0.15], [x, -0.24, z * 0.22], 0.022);
}

function dancer(box: Toybox) {
  const { x, z } = SITES.dancer;
  const [SKIN, SILK, HAIR] = [0xf0c4a0, 0xffb2d2, 0x6b3a2a];
  box.at([x, 0.62, z], 0, 1.15, () => {
    box.drum(GOLD, [0, 0, 0], 0.24, 0.05);
    box.rod(SKIN, [0, 0.05, 0], [0, 0.78, 0], 0.045);
    box.rod(SKIN, [0, 0.72, 0], [0.34, 0.46, 0], 0.045);
    box.rod(SKIN, [0.34, 0.46, 0], [0.04, 0.4, 0.02], 0.038);
    box.cone(SILK, [0, 0.78, 0], 0.5, 0.16);
    box.cone(PEARL, [0, 0.74, 0], 0.56, 0.1);
    box.put('cone', ROSE, [0, 1.24, 0], [0.13, 0.44, 0.1], [Math.PI, 0, 0]);
    box.ball(SKIN, [0, 1.42, 0], [0.11, 0.13, 0.11]);
    box.ball(HAIR, [0, 1.5, -0.02], [0.115, 0.09, 0.12]);
    box.ball(HAIR, [0, 1.6, -0.02], [0.06, 0.06, 0.06]);
    for (const side of [-1, 1]) {
      box.rod(SKIN, [side * 0.1, 1.22, 0], [side * 0.3, 1.5, 0.05], 0.032);
      box.rod(SKIN, [side * 0.3, 1.5, 0.05], [side * 0.07, 1.8, 0.03], 0.028);
    }
  });
}

function musicBox(box: Toybox) {
  box.on('dancer', 0.7, 1, () => {
    box.drum(CREAM, [0, 0, 0], 1.65, 0.05);
    box.box(ROSE, [0, 0.05, 0], [1.9, 0.52, 1.5]);
    box.box(GOLD, [0, 0.5, 0], [1.96, 0.07, 1.56]);
    box.box(0xffe2ee, [0, 0.55, 0], [1.72, 0.03, 1.32]);
    box.put('box', ROSE, [0, 0.58, -0.78], [1.9, 1.24, 0.12], [-0.28, 0, 0]);
    box.put('box', 0xbfeef6, [0, 0.72, -0.72], [1.5, 0.96, 0.05], [-0.28, 0, 0], 0.75);
    box.put('heart', GOLD, [0, 0.31, 0.77], [0.34, 0.32, 0.05]);
    box.rod(GOLD, [0.95, 0.3, 0], [1.24, 0.3, 0], 0.04);
    box.put('ring', GOLD, [1.34, 0.3, 0], [0.13, 0.5, 0.13], [Math.PI / 2, 0, 0]);
  });
}

const BALL_HIGH = 1.75;

function mirrorBall(fine: boolean) {
  const rng = makeRng(0xd15c0);
  const tiles = new THREE.SphereGeometry(0.95, fine ? 20 : 12, fine ? 13 : 8).toNonIndexed();
  const { count } = tiles.attributes.position;
  const [colours, tone] = [new Float32Array(count * 3), new THREE.Color()];
  for (let i = 0; i < count; i += 6) {
    const luck = rng();
    tone.set(luck < 0.5 ? 0xd9d2ff : luck < 0.7 ? 0xff9ccb : luck < 0.86 ? 0x8ff0ff : 0xffe6a8);
    tone.multiplyScalar(luck < 0.12 ? 2.4 : 0.35 + rng() * 0.75);
    for (let k = i; k < Math.min(count, i + 6); k++) tone.toArray(colours, k * 3);
  }
  tiles.setAttribute('color', new THREE.BufferAttribute(colours, 3));
  tiles.setIndex(Array.from({ length: count }, (_, i) => i));
  const { x, z } = SITES.disco;
  return tiles.translate(0, BALL_HIGH, 0).scale(DISCO, DISCO, DISCO).translate(x, 0, z);
}

function rink(box: Toybox) {
  box.on('disco', 0.3, DISCO, () => {
    box.drum(LILAC, [0, 0, 0], 1.85, 0.05);
    box.drum(0x7a4fa8, [0, 0.05, 0], 1.62, 0.03);
    box.ring(0x6ff0ff, [0, 0.1, 0], 1.66, 0.3, 1.6);
    box.ring(0xffe27a, [0, 0.09, 0], 1.15, 0.2, 1.1);
    for (let i = 0; i < 4; i++) {
      const angle = (i / 4) * Math.PI * 2 + 0.4;
      box.rod(GOLD, [Math.cos(angle) * 1.5, 0.05, Math.sin(angle) * 1.5], [0, BALL_HIGH + 1.08, 0], 0.03);
    }
  });
}

/** Everything that never moves: decks, lids and stands. */
export function standRides(box: Toybox) {
  pierDeck(box);
  musicBox(box);
  rink(box);
  box.on('carousel', 0, CAROUSEL, () => {
    box.drum(CREAM, [0, 0, 0], 2.25, 0.05);
    box.drum(GOLD, [0, 0.05, 0], 1.78, 0.1);
  });
}

type Ride = readonly [geometry: THREE.BufferGeometry, pivot: Point, axis: Point];

function onAxis([geometry, pivot, axis]: Ride) {
  const { count } = geometry.attributes.position;
  for (const [name, value] of [
    ['pivot', pivot],
    ['axis', axis],
  ] as const) {
    const values = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) values.set(value, i * 3);
    geometry.setAttribute(name, new THREE.BufferAttribute(values, 3));
  }
  return geometry;
}

function upright(site: Site, speed: number): readonly [Point, Point] {
  const { x, z } = SITES[site];
  return [
    [x, 0, z],
    [0, speed, 0],
  ];
}

const WHEEL_AXIS: readonly [Point, Point] = [
  [PIER.x, WHEEL.y, PIER.z],
  [Math.sin(WHEEL.turn) * 0.22, 0, Math.cos(WHEEL.turn) * 0.22],
];

/** All rides in two meshes. The graphics card turns them. */
export function buildRides(group: THREE.Group, fine: boolean) {
  const [plaster, neon]: [Ride[], Ride[]] = [[], []];
  const rides: readonly (readonly [(box: Toybox) => void, readonly [Point, Point]])[] = [
    [wheel, WHEEL_AXIS],
    [carousel, upright('carousel', 0.45)],
    [dancer, upright('dancer', 1.1)],
    [neonHeart, upright('heart', 0.5)],
    [filmStar, upright('star', -0.5)],
  ];
  for (const [draw, on] of rides) {
    const box = new Toybox(fine);
    draw(box);
    const made = box.shapes();
    if (made.plaster) plaster.push([made.plaster, ...on]);
    if (made.neon) neon.push([made.neon, ...on]);
  }
  neon.push([mirrorBall(fine), ...upright('disco', 0.35)]);
  const meshes = [plaster, neon].map((parts, shine) => {
    const shapes = parts.map(onAxis);
    const mesh = new THREE.Mesh(mergeGeometries(shapes), dollPaint({ turns: true, shine }));
    for (const shape of shapes) shape.dispose();
    mesh.name = 'rides';
    mesh.frustumCulled = false;
    group.add(mesh);
    return mesh;
  });
  return (t: number) => {
    for (const { material } of meshes) material.uniforms.time.value = t;
  };
}
