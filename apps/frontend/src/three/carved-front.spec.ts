import * as THREE from 'three';
import { installFakeCanvas } from '../test/fake-canvas';
import { type CarvedFront, carvedFront, raiseFronts, type Storey } from './carved-front';
import { makeRng } from './rng';
import { StreetKit } from './street-kit';

const UPSTAIRS: Storey = { height: 3, columns: 4, opening: { width: 1, height: 1.6, sill: 0.8, panes: [2, 2] } };
const HOUSE: CarvedFront = {
  width: 8,
  storeys: [{ height: 4, columns: 0 }, UPSTAIRS, { ...UPSTAIRS, blind: [1] }],
  wall: 0x8a5040,
  trim: 0xe8e0d0,
  frame: 0xffffff,
  home: 0.4,
};

function build(front: Partial<CarvedFront> = {}) {
  const kit = new StreetKit(true, makeRng(3));
  carvedFront(kit, { ...HOUSE, ...front }, makeRng(7));
  return kit;
}

const spots = (kit: StreetKit) => Array.from(kit.layer('wall').geometry().getAttribute('position').array);
const rooms = (kit: StreetKit) =>
  kit.glazing.meshes(1).reduce((sum, { geometry }) => sum + geometry.getAttribute('position').count / 4, 0);

function inside(kit: StreetKit, x: number, y: number): boolean {
  const wall = new THREE.Mesh(kit.layer('wall').geometry(), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
  const ray = new THREE.Raycaster(new THREE.Vector3(x, y, 5), new THREE.Vector3(0, 0, -1));
  return ray.intersectObject(wall).some(({ point }) => Math.abs(point.z) < 1e-3);
}

beforeEach(installFakeCanvas);

it('carvedFront_sameSeed_buildsTheSameFront', () => {
  expect(spots(build())).toEqual(spots(build()));
});

it('carvedFront_eachWindow_hasARoomBehindItAndABlindColumnHasNone', () => {
  expect(rooms(build())).toBe(7);
  expect(rooms(build({ storeys: [UPSTAIRS] }))).toBe(4);
});

it('carvedFront_wall_isOpenAtTheWindowsAndClosedBetweenThem', () => {
  const kit = build();
  expect(inside(kit, -3, 5.5)).toBe(false);
  expect(inside(kit, -2, 5.5)).toBe(true);
  expect(inside(kit, -1, 8.5)).toBe(true);
  expect(inside(kit, 1, 8.5)).toBe(false);
});

it('raiseFronts_oneHouse_joinsTheGroupWithoutAskingForMoreGrain', () => {
  const group = new THREE.Group();
  const meshes = raiseFronts(build(), { recipe: { kind: 'brick', seed: 4 }, shine: 1 }, group);
  expect(group.children).toEqual(expect.arrayContaining(meshes));
  for (const { material } of meshes) expect([material].flat()[0].userData.surface).toBe('none');
});
