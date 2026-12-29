import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { disposeLandmark } from './dispose-landmark';
import { atOnce } from './in-turns';
import { landmarkDetails } from './landmark-details';
import type { QualityTier } from './post-processing';
import { gateTitle, limestone, royalBanner } from './tower-art';
import { towerNight } from './tower-night';
import { plainWalls } from './tower-plain';
import { floodlights, towerWalls } from './tower-walls';

export const TOWER_HILL_YAW = Math.PI / 2;
const EDGE = -7.62;
const POSTS = 11;

function arch(radius: number, spring: number) {
  const outline = new THREE.Shape();
  outline.moveTo(-radius, 0);
  outline.lineTo(-radius, spring);
  outline.absarc(0, spring, radius, Math.PI, 0, true);
  outline.lineTo(radius, 0);
  return outline;
}

const LINK = 0.112;

function linked(sag: THREE.QuadraticBezierCurve3) {
  const count = Math.round(sag.getLength() / LINK);
  const link = new THREE.TorusGeometry(0.043, 0.014, 4, 8).scale(1.6, 1, 1);
  const along = new THREE.Vector3();
  const side = new THREE.Vector3();
  const placed = Array.from({ length: count }, (_, i) => {
    const u = (i + 0.5) / count;
    sag.getTangentAt(u, along);
    side.set(1, 0, 0);
    const over = along.clone().cross(side);
    const [y, z] = i % 2 ? [side.clone(), over.clone().negate()] : [over, side.clone()];
    const way = new THREE.Matrix4().makeBasis(along, y, z).setPosition(sag.getPointAt(u));
    return link.clone().applyMatrix4(way);
  });
  const chain = mergeGeometries(placed);
  for (const part of [link, ...placed]) part.dispose();
  return chain;
}

const droop = (top: number, low: number) =>
  new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(0, top, 0),
    new THREE.Vector3(0, low, -1.55),
    new THREE.Vector3(0, top, -3.1)
  );

export type Masonry = (
  geometry: THREE.BufferGeometry,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  mat?: THREE.MeshStandardMaterial,
  yaw?: number
) => THREE.Mesh;

function towerFinish(stone: THREE.Texture, banner: THREE.Texture, fine: boolean) {
  const gilt = fine ? 0x1c0c02 : 0x663105;
  return {
    ashlar: new THREE.MeshStandardMaterial({ map: stone, bumpMap: stone, bumpScale: 0.12, color: 0xb4b6b8 }),
    trim: new THREE.MeshStandardMaterial({ color: 0xb4ad99 }),
    slate: new THREE.MeshStandardMaterial({ color: 0x263447, roughness: 0.43 }),
    iron: new THREE.MeshStandardMaterial({ color: 0x221f23, metalness: 0.42, roughness: 0.4 }),
    gold: new THREE.MeshStandardMaterial({ color: 0xe0a849, emissive: gilt }),
    dark: new THREE.MeshBasicMaterial({ color: 0x060b13 }),
    amber: new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, 1.06, 0.22) }),
    silk: new THREE.MeshStandardMaterial({
      map: banner,
      emissiveMap: banner,
      emissive: fine ? 0x000000 : 0x915445,
    }),
  };
}

export type TowerFinish = ReturnType<typeof towerFinish>;

export const buildTowerHill = (quality?: QualityTier) => atOnce(raiseTowerHill(quality));

export function* raiseTowerHill(quality: QualityTier = 'high') {
  const group = new THREE.Group();
  group.name = 'tower-hill';
  group.rotation.y = TOWER_HILL_YAW;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = quality === 'high';
  const night = towerNight(group, !fine);
  const stone = limestone();
  stone.wrapS = stone.wrapT = THREE.RepeatWrapping;
  const banner = royalBanner();
  const title = gateTitle();
  const finish = towerFinish(stone, banner, fine);
  const { ashlar, trim, slate, iron, gold, dark, amber } = finish;
  const paving = ashlar.clone();
  paving.roughness = 0.43;
  paving.color.set(0x727a85);
  const oak = new THREE.MeshStandardMaterial({ color: 0x492818 });

  // Batch the repeated battlements, window tracery and ironwork by finish.
  const details = landmarkDetails();
  const { block, cube, round, addTo } = details;
  function masonry(
    geometry: THREE.BufferGeometry,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    mat = ashlar,
    yaw = 0
  ) {
    const uv = geometry.getAttribute('uv');
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * w) / 5, (uv.getY(i) * h) / 5);
    const wall = new THREE.Mesh(geometry, mat);
    wall.position.set(x, y, z);
    wall.rotation.y = yaw;
    wall.receiveShadow = true;
    group.add(wall);
    return wall;
  }

  const pull = new THREE.TorusGeometry(1, 0.17, fine ? 8 : 4, fine ? 24 : 8);
  const stud = new THREE.SphereGeometry(1, 6, 3, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(Math.PI / 2);
  // A recessed gate with an iron portcullis, keystone arch and heavy oak doors.
  block(dark, 0, 2.4, -23.5, 4.6, 4.8, 0.13);
  const wall = arch(2.2, 2.48);
  wall.lineTo(5, 0);
  wall.lineTo(5, 6.38);
  wall.lineTo(-5, 6.38);
  wall.lineTo(-5, 0);
  yield;
  const gate = new THREE.ExtrudeGeometry(wall, { depth: 2.8, bevelEnabled: false });
  if (fine) {
    yield* towerWalls(group, details, finish, gate);
  } else {
    masonry(gate, 0, 0, -23.8, 1, 1);
    plainWalls(details, finish, masonry, new THREE.ShapeGeometry(arch(0.5, 1.5)));
  }
  block(trim, 0, 6.33, -22.4, 10, 0.34, 3.16);
  for (let i = -3; i <= 3; i++) block(trim, i * 1.41, 6.81, -21.18, 0.84, 0.71, 0.58);
  for (let i = 0; i < 17; i++) {
    const angle = (Math.PI * (i + 0.5)) / 17;
    block(
      trim,
      2.41 * Math.cos(angle),
      2.48 + 2.41 * Math.sin(angle),
      -20.93,
      0.43,
      i === 8 ? 0.66 : 0.45,
      0.46,
      0,
      cube,
      angle - Math.PI / 2
    );
  }
  for (const side of [-1, 1]) {
    for (let i = 0; i < 6; i++) block(trim, side * 2.41, 0.205 + i * 0.412, -20.93, 0.43, 0.408, 0.46);
    for (let i = 0; i < 8; i++) block(oak, side * (i + 0.5) * 0.28, 2.37, -23.31, 0.264, 4.74, 0.17);
    block(iron, side * 0.3, 1.5, -23.2, 0.2, 0.34, 0.05);
    block(iron, side * 0.3, 1.575, -23.15, 0.05, 0.05, 0.09);
    block(gold, side * 0.3, 1.46, -23.145, 0.105, 0.105, 0.105, 0, pull);
    for (const y of [0.63, 2.29, 3.6]) {
      block(iron, side * 1.1, y, -23.18, 2.18, 0.17, 0.12);
      for (let i = 0; fine && i < 5; i++)
        block(iron, side * (0.24 + i * 0.42), y, -23.12, 0.042, 0.042, 0.032, 0, stud);
    }
    for (let i = 0; fine && i < 8; i++)
      for (const y of [0.3, 1.02, 1.94, 2.64, 3.24, 3.94])
        block(iron, side * (i + 0.5) * 0.28, y, -23.226, 0.03, 0.03, 0.024, 0, stud);
  }
  for (let i = -5; i <= 5; i++) {
    const h = Math.sqrt(4.84 - (i * 0.4) ** 2);
    block(iron, i * 0.4, 2.48 + h * 0.5, -21.37, 0.089, h + 0.14, 0.13);
  }
  for (let i = 0; i <= 4; i++) block(iron, 0, 2.74 + i * 0.42, -21.35, 4.42, 0.083, 0.12);
  const nameplate = new THREE.Mesh(new THREE.PlaneGeometry(6.33, 0.79), new THREE.MeshBasicMaterial({ map: title }));
  nameplate.name = 'gate-name';
  nameplate.position.set(0, 5.64, -20.84);
  group.add(nameplate);

  // The bridge crosses the entire moat. The chains hang between pairs of stone piers.
  masonry(new THREE.PlaneGeometry(74, 2.45).rotateX(-Math.PI / 2), 0, 0.054, -6.23, 74, 2.45, paving);
  masonry(new THREE.PlaneGeometry(4.38, 17.8).rotateX(-Math.PI / 2), 0, 0.17, -14.4, 4.38, 17.8, paving);
  block(trim, 0, 0.1, -5.44, 4.7, 0.16, 0.2);
  const chain = fine ? linked(droop(1.3, 0.39)) : new THREE.TubeGeometry(droop(1.3, 0.39), 14, 0.045, 6, false);
  const quayChain = fine ? linked(droop(0.936, 0.281)) : chain;
  for (const side of [-1, 1]) {
    block(trim, side * 19.6, 0.12, EDGE, 34.8, 0.22, 0.46);
    for (let i = 0; fine && i <= POSTS; i++) {
      const x = side * (2.45 + i * 3.1);
      block(iron, x, 0.62, EDGE, 0.1, 0.8, 0.1, 0, round);
      block(iron, x, 1.02, EDGE, 0.17, 0.12, 0.17, 0, round);
      if (i < POSTS) block(iron, x, 0, EDGE, 1, 1, 1, (-side * Math.PI) / 2, quayChain);
    }
    block(trim, side * 1.98, 0.18, -14.15, 0.43, 0.42, 16.36);
    for (let i = 0; i <= 4; i++) {
      const z = -8 - i * 3.1;
      const x = side * 1.98;
      if (!fine) block(ashlar, x, 0.73, z, 0.59, 1.26, 0.59);
      block(trim, x, 1.36, z, 0.81, 0.15, 0.81);
      block(slate, x, 1.49, z, 0.63, 0.13, 0.63);
      if (i === 4) break;
      block(iron, x, 0, z, 1, 1, 1, 0, chain);
    }
    block(iron, side * 3.5, 2.31, -20.98, 0.26, 0.5, 0.06);
    block(iron, side * 3.5, 1.06, -20.98, 0.26, 0.3, 0.06);
    for (const y of [2.34, 1.06]) block(iron, side * 3.5, y, -20.38, 0.06, 0.07, 1.2);
    block(iron, side * 3.5, 1.7, -20.47, 1.54, 0.045, 0.05, Math.PI / 2, cube, -0.9);
    for (const [x, y, z] of [
      [side * 1.98, 2.53, -8],
      [side * 3.5, 3.03, -19.79],
    ]) {
      block(iron, x, y - 1.22, z, 0.108, 2.31, 0.108, 0, round);
      for (const height of [-0.95, -0.58, -0.38]) block(gold, x, y + height, z, 0.16, 0.095, 0.16, 0, round);
      block(iron, x, y - 0.23, z, 0.28, 0.21, 0.28, 0, round);
      block(amber, x, y - 0.04, z, 0.25, 0.19, 0.25, 0, round);
      for (let i = 0; i < 10; i++) {
        const a = (i * Math.PI) / 5;
        block(
          iron,
          x + Math.sin(a) * 0.31,
          y - 0.025,
          z + Math.cos(a) * 0.31,
          0.059,
          0.59,
          0.066,
          a + Math.PI / 2,
          cube,
          0.28
        );
      }
      night.torch(x, y, z);
    }
  }
  addTo(group);
  yield;
  if (fine) floodlights(group);
  return {
    group,
    tick(t: number) {
      if (!reduced) night.tick(t);
    },
    dispose() {
      disposeLandmark(group, [stone, banner, title]);
    },
  };
}
