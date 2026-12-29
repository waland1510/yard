import * as THREE from 'three';
import { Ashlar } from './ashlar';
import { raiseFronts } from './carved-front';
import { cutWall } from './classical-parts';
import type { Steps } from './in-turns';
import { markLamp } from './lamp-light';
import type { landmarkDetails } from './landmark-details';
import { lathed, type Profile } from './lathe';
import { makeRng } from './rng';
import { type Point, StreetKit, shade } from './street-kit';
import type { TowerFinish } from './tower-hill';

const RAGSTONE = 0x9f998c;
const CAEN = 0xc9c1af;
const DRESSED = 0xbab29f;
const LANTERN_GLOW = new THREE.Color(0.62, 0.27, 0.07);
const KEEP = { x: 0, z: -40, yaw: -0.38, width: 19, depth: 15, height: 16.8 } as const;

type Details = ReturnType<typeof landmarkDetails>;

interface Site {
  walls: Ashlar;
  details: Details;
  finish: TowerFinish;
  kit: StreetKit;
}

function loopedWall(width: number, height: number, depth: number, loops: readonly (readonly [x: number, y: number])[]) {
  const wall = new THREE.Shape();
  wall
    .moveTo(-width / 2, 0)
    .lineTo(width / 2, 0)
    .lineTo(width / 2, height)
    .lineTo(-width / 2, height)
    .closePath();
  for (const [x, y] of loops) {
    const loop = new THREE.Path();
    const [slit, arm, cross] = [0.08, 0.28, 0.09];
    const outline = [
      [slit, -0.8],
      [slit, -cross],
      [arm, -cross],
      [arm, cross],
      [slit, cross],
      [slit, 0.72],
      [-slit, 0.72],
      [-slit, cross],
      [-arm, cross],
      [-arm, -cross],
      [-slit, -cross],
      [-slit, -0.8],
    ];
    outline.forEach(([dx, dy], i) => {
      if (i) loop.lineTo(x + dx, y + dy);
      else loop.moveTo(x + dx, y + dy);
    });
    loop.closePath();
    wall.holes.push(loop);
  }
  return new THREE.ExtrudeGeometry(wall, { depth, bevelEnabled: false });
}

function merlon({ walls, details, finish }: Site, [x, y, z]: Point, width: number, yaw: number, colour = RAGSTONE) {
  walls.box(colour, [x, y + 0.42, z], [width, 0.84, 0.52], yaw);
  details.block(finish.trim, x, y + 0.88, z, width + 0.12, 0.1, 0.66, yaw);
}

function roundTower(
  site: Site,
  [x, z]: readonly [number, number],
  r: number,
  h: number,
  colour: number,
  loops: readonly number[]
) {
  const { walls, details, finish } = site;
  const sides = Math.round(r * 9);
  const width = 2 * r * Math.tan(Math.PI / sides) + 0.012;
  const reach = Math.ceil(sides * 0.31);
  for (let i = -reach; i <= reach; i++) {
    const a = (i * Math.PI * 2) / sides;
    const [dx, dz] = [Math.sin(a), Math.cos(a)];
    const looped = loops.some((at) => Math.abs(at - a) < Math.PI / sides);
    const panel = looped
      ? loopedWall(width, h, 0.6, [[0, h - 3.2]])
      : new THREE.BoxGeometry(width, h, 0.6).translate(0, h / 2, 0.3);
    walls.add(panel, colour, [x + dx * (r - 0.6), 0, z + dz * (r - 0.6)], a, i * width);
  }
  details.block(finish.dark, x, h / 2, z, r - 0.17, h - 0.2, r - 0.17, 0, details.round);
}

function bastion(site: Site, x: number, z: number, r: number, h: number) {
  const { details, finish, walls } = site;
  const { block, round } = details;
  const { trim, silk, gold } = finish;
  roundTower(site, [x, z], r, h, RAGSTONE, [-1.53, -0.79, 0.79, 1.53]);
  for (const a of [-0.79, 0.79]) {
    const spot: Point = [x + Math.sin(a) * (r - 0.14), h - 3.2, z + Math.cos(a) * (r - 0.14)];
    site.kit.slab('glow', LANTERN_GLOW, spot, [0.62, 1.6, 0.02], [0, a, 0]);
  }
  for (const [y, w, d] of [
    [0.5, 0.42, 1],
    [1.06, 0.26, 0.12],
    [h * 0.52, 0.1, 0.16],
    [h - 1.16, 0.12, 0.14],
  ]) {
    block(trim, x, y, z, r + w, d, r + w, 0, round);
  }
  const corbels = Math.round(r * 7);
  for (let i = -Math.ceil(corbels * 0.3); i <= corbels * 0.3; i++) {
    const a = (i * Math.PI * 2) / corbels;
    const [dx, dz] = [Math.sin(a), Math.cos(a)];
    block(trim, x + dx * (r + 0.12), h - 0.62, z + dz * (r + 0.12), 0.24, 0.32, 0.3, a);
    block(trim, x + dx * (r + 0.2), h - 0.36, z + dz * (r + 0.2), 0.26, 0.22, 0.46, a);
  }
  block(trim, x, h - 0.17, z, r + 0.44, 0.18, r + 0.44, 0, round);
  const rim = r + 0.18;
  const teeth = Math.round(rim * 3.9);
  const step = (Math.PI * 2) / teeth;
  for (let i = -Math.ceil(teeth * 0.36); i <= teeth * 0.36; i++) {
    const a = i * step;
    const [px, pz] = [x + Math.sin(a) * rim, z + Math.cos(a) * rim];
    walls.box(RAGSTONE, [px, h + 0.12, pz], [rim * step * 1.02, 0.46, 0.5], a, i);
    merlon(site, [px, h + 0.3, pz], rim * step * 0.58, a);
  }
  const level = h - 3.6;
  block(silk, x, level - 0.9, z + r + 0.13, 1.48, 3.85, 0.05);
  block(gold, x, level + 1.1, z + r + 0.19, 1.86, 0.07, 0.07);
}

function curtain(site: Site, side: number) {
  const { walls, details, finish } = site;
  const [middle, length, face] = [side * 21, 32, -22];
  const loops = Array.from({ length: 6 }, (_, i) => [-10.4 + i * 4.3, 3.6] as const);
  walls.add(loopedWall(length, 6.1, 0.8, loops), RAGSTONE, [middle, 0, face - 0.8]);
  walls.box(RAGSTONE, [middle, 3, face - 2.4], [length, 6, 1.2]);
  details.block(finish.dark, middle, 3, face - 0.65, length - 0.1, 5.6, 1);
  walls.box(RAGSTONE, [middle, 0.45, face + 0.14], [length, 0.9, 0.3]);
  details.block(finish.trim, middle, 0.94, face + 0.12, length, 0.1, 0.34);
  details.block(finish.trim, middle, 5.72, face + 0.08, length, 0.2, 0.34);
  for (const x of [11.8, 17.2, 26.6, 31.6]) {
    walls.box(RAGSTONE, [side * x, 1.9, face + 0.36], [0.95, 3.8, 0.74]);
    details.block(finish.trim, side * x, 3.86, face + 0.32, 1.05, 0.14, 0.84);
    walls.box(RAGSTONE, [side * x, 4.4, face + 0.16], [0.72, 1.2, 0.4]);
  }
  walls.box(RAGSTONE, [middle, 6.24, face - 0.22], [length, 0.5, 0.48]);
  for (let i = 0; i < 22; i++) merlon(site, [side * (6 + i * 1.46), 6.42, face - 0.22], 0.86, 0);
}

const WINDOWS = [
  { y: 8.7, w: 0.62, h: 1.35 },
  { y: 12.1, w: 1.16, h: 2.4 },
] as const;

function whiteTower(group: THREE.Group, site: Site) {
  const { walls, details, finish, kit } = site;
  const { block, round } = details;
  const { trim, slate, gold } = finish;
  const { yaw, width, depth, height } = KEEP;
  const [cos, sin] = [Math.cos(yaw), Math.sin(yaw)];
  const at = (u: number, y: number, v: number): Point => [KEEP.x + u * cos + v * sin, y, KEEP.z - u * sin + v * cos];
  const core = new THREE.Mesh(new THREE.BoxGeometry(width - 2, height - 0.6, depth - 2), finish.dark);
  core.name = 'white-tower';
  core.position.set(...at(0, height / 2 - 0.3, 0));
  core.rotation.y = yaw;
  group.add(core);
  for (const turned of [false, true]) {
    const across = turned ? depth : width;
    const count = turned ? 4 : 6;
    const angle = yaw + (turned ? Math.PI / 2 : 0);
    const out = (turned ? width : depth) / 2;
    const on = (u: number, y: number, v: number) => (turned ? at(out + v, y, -u) : at(u, y, out + v));
    const holes = WINDOWS.flatMap(({ y, w, h }) =>
      Array.from({ length: count }, (_, i) => ({ x: (i - (count - 1) / 2) * 2.58, y, w, h, arched: true }))
    );
    walls.add(cutWall(across, height, 0.9, holes), CAEN, on(0, 0, -0.9), angle);
    for (let i = 0; i <= count; i++) {
      const u = (i - count / 2) * 2.58;
      walls.box(CAEN, on(u, 8, 0.16), [0.62, 16, 0.36], angle);
    }
    for (const [y, h, d] of [
      [1.2, 2.4, 0.5],
      [11.2, 0.2, 0.36],
      [16.1, 0.22, 0.5],
    ]) {
      if (y === 1.2) walls.box(CAEN, on(0, y, d / 2 - 0.1), [across + 0.6, h, d], angle);
      else block(trim, ...on(0, y, d / 2 - 0.1), across + 0.5, h, d, angle);
    }
    const frame = on(0, 0, 0);
    kit.at(frame[0], 0, frame[2], angle, () => {
      holes.forEach(({ x, y, w, h }, i) => {
        const lamp = i % 5 === 1 || i % 7 === 3;
        const outlook = { kind: 'home', room: [3.4, 4, 5, 1], panes: [2, 4], light: lamp ? 1 : 0, drapes: 0 } as const;
        kit.room({ ...outlook, bars: { colour: shade(0x2b2a2c), width: 0.05 } }, [x, y, -0.62], [w, h]);
        kit.box('trim', DRESSED, [x, y - 0.14, 0.06], [w + 0.4, 0.14, 0.3]);
        if (w < 1) return;
        for (const side of [-1, 1]) {
          kit.post('trim', DRESSED, [x + side * (w / 2 + 0.1), y, 0.06], 0.085, h - w / 2);
          kit.box('trim', DRESSED, [x + side * (w / 2 + 0.1), y + h - w / 2, 0.06], [0.24, 0.14, 0.24]);
        }
        for (let stone = 0; stone <= 8; stone++) {
          const a = (stone * Math.PI) / 8;
          const r = w / 2 + 0.13;
          const spot: Point = [x + Math.cos(a) * r, y + h - w / 2 + 0.12 + Math.sin(a) * r, 0.03];
          kit.slab('trim', DRESSED, spot, [0.22, 0.24, 0.16], [0, 0, a]);
        }
      });
    });
    const teeth = Math.floor(across / 1.5);
    walls.box(CAEN, on(0, 16.6, -0.3), [across, 0.8, 0.5], angle);
    for (let i = 0; i < teeth; i++)
      merlon(site, on(((i + 0.5) / teeth - 0.5) * (across - 4), 16.9, -0.3), 0.8, angle, CAEN);
  }

  const profile: Profile = [
    [2.02, 0],
    [1.9, 0.2],
    [1.34, 0.5],
    [1.16, 0.84],
    [1.3, 1.26],
    [1.33, 1.58],
    [1.2, 1.96],
    [0.82, 2.32],
    [0.4, 2.58],
    [0.17, 3.1],
    [0.05, 3.3],
  ];
  const cap = lathed([[0, 0], ...profile], 24);
  const rib = new THREE.TubeGeometry(
    new THREE.CatmullRomCurve3(profile.map(([r, h]) => new THREE.Vector3(r, h, 0))),
    18,
    0.045,
    4
  );
  for (const u of [-8.63, 8.63]) {
    for (const v of [-6.7, 6.7]) {
      const circular = u < 0 && v > 0;
      const top = circular ? 20.8 : 19.85;
      const [x, , z] = at(u, 0, v);
      if (circular) roundTower(site, [x, z], 1.72, top, CAEN, []);
      else walls.box(CAEN, [x, top / 2, z], [2.9, top, 2.9], yaw);
      const w = circular ? 1.86 : 3.15;
      for (const y of [top - 2.9, top - 0.2]) block(trim, x, y, z, w, 0.24, w, yaw, circular ? round : undefined);
      kit.at(x, 0, z, yaw, () => {
        const face = circular ? 1.74 : 1.47;
        const outlook = {
          kind: 'home',
          room: [2, 2.4, 2.4, 0.6],
          panes: [2, 3],
          light: v > 0 ? 1 : 0,
          drapes: 0,
        } as const;
        kit.room({ ...outlook, bars: { colour: shade(0x2b2a2c), width: 0.05 } }, [0, top - 2.3, face], [0.6, 1.35]);
        for (const side of [-1, 1]) kit.box('trim', DRESSED, [side * 0.38, top - 2.4, face], [0.18, 1.5, 0.24]);
        kit.box('trim', DRESSED, [0, top - 2.5, face + 0.04], [1, 0.16, 0.34]);
        kit.box('trim', DRESSED, [0, top - 0.95, face], [0.94, 0.2, 0.24]);
      });
      block(slate, x, top, z, 1, 1, 1, 0, cap);
      for (let i = 0; i < 8; i++) block(slate, x, top, z, 1, 1, 1, (i * Math.PI) / 4, rib);
      block(gold, x, top + 3.9, z, 0.045, 1.3, 0.045, 0, round);
      block(gold, x, top + 3.4, z, 0.16, 0.26, 0.16, 0, round);
      block(gold, x + 0.3, top + 4.2, z, 0.62, 0.3, 0.04, 0, undefined, 0.1);
    }
  }
}

export function* towerWalls(
  group: THREE.Group,
  details: Details,
  finish: TowerFinish,
  gate: THREE.BufferGeometry
): Steps<void> {
  const walls = new Ashlar();
  const kit = new StreetKit(true, makeRng(1078));
  const site: Site = { walls, details, finish, kit };
  finish.slate.color.set(0x6d7472);
  finish.slate.roughness = 0.62;
  finish.slate.userData.surface = 'metal';
  whiteTower(group, site);
  yield;
  for (const side of [-1, 1]) {
    bastion(site, side * 7.67, -21.7, 3.23, 9.07);
    bastion(site, side * 21.2, -27.7, 3.85, side === 1 ? 14.3 : 11.65);
    curtain(site, side);
    for (let i = 0; i <= 4; i++) walls.box(RAGSTONE, [side * 1.98, 0.73, -8 - i * 3.1], [0.59, 1.26, 0.59], 0, i * 0.7);
  }
  walls.add(gate, RAGSTONE, [0, 0, -23.8]);
  walls.raise({ kind: 'stone', seed: 1078, wear: 1 }, group);
  raiseFronts(kit, { recipe: { kind: 'stone', seed: 1078 }, shine: 1.3 }, group);
}

export function floodlights(group: THREE.Group) {
  for (const [x, y, z, intensity, reach] of [
    [-7.5, 6.9, -26.4, 5, 24],
    [7.5, 6.9, -27, 4, 22],
    [-13.5, 0.5, -17.6, 2.4, 15],
    [13.5, 0.5, -17.6, 2.4, 15],
  ]) {
    markLamp(group, { colour: 0xffd6a0, intensity, reach, size: 1.5 }, { x, y, z });
  }
}
