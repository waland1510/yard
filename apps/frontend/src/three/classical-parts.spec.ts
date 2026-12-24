import * as THREE from 'three';
import { Ashlar } from './ashlar';
import { archFrame, columnShaft, cutWall, leafCapital, stoneFigure, stoneHorse } from './classical-parts';

const boundsOf = (shape: THREE.BufferGeometry) =>
  new THREE.Box3().setFromBufferAttribute(shape.attributes.position as THREE.BufferAttribute);
const radiusAt = (shape: THREE.BufferGeometry, height: number) => {
  const { position } = shape.attributes;
  let widest = 0;
  for (let i = 0; i < position.count; i++) {
    if (Math.abs(position.getY(i) - height) < 1e-3)
      widest = Math.max(widest, Math.hypot(position.getX(i), position.getZ(i)));
  }
  return widest;
};

const facesAt = (shape: THREE.BufferGeometry, x: number, y: number) => {
  const mesh = new THREE.Mesh(shape, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
  return new THREE.Raycaster(new THREE.Vector3(x, y, 5), new THREE.Vector3(0, 0, -1)).intersectObject(mesh).length;
};

it('columnShaft_smoothOrFluted_narrowsTowardsTheTop', () => {
  for (const flutes of [0, 16]) {
    const shaft = columnShaft(flutes);
    expect(radiusAt(shaft, 0)).toBeCloseTo(1, 1);
    expect(radiusAt(shaft, 1)).toBeLessThan(0.9);
    expect(boundsOf(shaft).max.y).toBeCloseTo(1);
  }
});

it('cutWall_withAWindow_leavesItOpen', () => {
  const window = { x: 1, y: 1, w: 1, h: 2, arched: true };
  const wall = cutWall(6, 4, 0.5, [window]);
  const { min, max } = boundsOf(wall);
  expect([min.x, max.x, min.y, max.y, min.z, max.z].map((n) => Math.round(n * 10) / 10)).toEqual([-3, 3, 0, 4, 0, 0.5]);
  expect(facesAt(wall, 1, 2)).toBe(0);
  expect(facesAt(wall, -1, 2)).toBeGreaterThan(0);
});

it('archFrame_roundADoor_keepsTheDoorClear', () => {
  const frame = archFrame(2, 3, 0.3, 0.1);
  const { min, max } = boundsOf(frame);
  expect(min.x).toBeCloseTo(-1.3);
  expect(max.y).toBeCloseTo(3.3, 1);
  const door = [facesAt(frame, 0, 0.1), facesAt(frame, -0.95, 1.5), facesAt(frame, 0.95, 1.5), facesAt(frame, 0, 2.9)];
  const stones = [facesAt(frame, -1.15, 0.1), facesAt(frame, 1.15, 1.5), facesAt(frame, 0, 3.15)];
  expect(door).toEqual([0, 0, 0, 0]);
  expect(Math.min(...stones)).toBeGreaterThan(0);
});

it('sculpture_everyFigure_standsOnItsPlinthOneMetreTall', () => {
  for (const shape of [stoneFigure(-1), stoneFigure(0), stoneFigure(1), stoneHorse(), leafCapital()]) {
    const { min, max } = boundsOf(shape);
    expect(min.y).toBeGreaterThan(-0.06);
    expect(max.y).toBeGreaterThan(0.7);
    expect(max.y).toBeLessThan(1.4);
  }
});

it('ashlar_manyWalls_becomeOneMeshWithCoursesThatRunOn', () => {
  const walls = new Ashlar();
  const [low, high] = [new THREE.Group(), new THREE.Group()];
  walls.box(0xb0a898, [0, 1, 0], [4, 2, 1]);
  walls.box(0xb0a898, [4, 1, 0], [4, 2, 1]);
  const { geometry } = walls.raise({ kind: 'stone', seed: 3 }, low);
  expect(low.children).toHaveLength(1);
  const { position, normal, uv } = geometry.attributes;
  const seam = new Set<string>();
  for (let i = 0; i < position.count; i++) {
    if (normal.getZ(i) > 0.9 && Math.abs(position.getX(i) - 2) < 1e-4 && position.getY(i) > 1)
      seam.add(uv.getX(i).toFixed(4));
  }
  expect(seam.size).toBe(1);
  const tower = new Ashlar();
  tower.box(0xb0a898, [0, 1, 0], [1, 2, 1], 0, 1.5);
  const shifted = tower.raise({ kind: 'stone', seed: 3 }, high).geometry.attributes.uv;
  expect(Math.max(...Array.from({ length: shifted.count }, (_, i) => shifted.getX(i)))).toBeCloseTo(2 / 3);
});
