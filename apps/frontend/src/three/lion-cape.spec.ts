import * as THREE from 'three';
import { installFakeCanvas } from '../test/fake-canvas';
import { watchBodies } from '../test/posed-bodies';
import { figureBody } from './figure-bodies';
import { CHEST, FINGERS, FORE, PELVIS, RIGHT, UPPER } from './figure-bones';
import { atOnce } from './in-turns';
import { lionDance } from './lion-dance';
import { SHAPES } from './street-puppet-shapes';

const TRUNK = [PELVIS, CHEST];
const ARMS = [UPPER, FORE, UPPER + RIGHT, FORE + RIGHT, FINGERS, FINGERS + 1];
const [FRONT, REAR] = [0, 1];
const MOMENTS = Array.from({ length: 32 }, (_, i) => i / 2 + 0.07);
const DOWN = new THREE.Vector3(0, -1, 0);

afterEach(() => vi.restoreAllMocks());

function dance() {
  installFakeCanvas();
  const corners = watchBodies();
  const group = new THREE.Group();
  const tick = atOnce(lionDance(group, 'high'));
  const cape = group.getObjectByName('lion-cape') as THREE.Mesh;
  const heads = group.getObjectByName('life-head') as THREE.InstancedMesh;
  const ray = new THREE.Raycaster();
  const cover = ({ x, y, z }: THREE.Vector3) => {
    ray.set(new THREE.Vector3(x, 5, z), DOWN);
    const cloth = ray.intersectObject(cape)[0];
    return cloth ? cloth.point.y - y : null;
  };
  return { group, tick, corners, cover, heads };
}

it('lionCape_throughTheWholeDance_liesOverTheRearDancer', () => {
  const { group, tick, corners, cover, heads } = dance();
  const body = figureBody('fringes', 'far');
  const { position } = SHAPES.crop('far').attributes;
  const upper = [...TRUNK, ...ARMS];
  let least = Number.POSITIVE_INFINITY;
  for (const t of MOMENTS) {
    tick(t);
    group.updateMatrixWorld(true);
    const place = new THREE.Matrix4();
    heads.getMatrixAt(REAR, place);
    const hair = Array.from({ length: position.count }, (_, i) =>
      new THREE.Vector3().fromBufferAttribute(position, i).applyMatrix4(place)
    );
    const back = corners(REAR, body).filter(({ bone }) => upper.includes(bone));
    for (const at of [...back.map((corner) => corner.at), ...hair]) least = Math.min(least, cover(at) ?? -1);
  }
  expect(least).toBeGreaterThan(0.02);
});

it('lionCape_inTheDeepestBow_hidesTheBackOfTheFrontDancer', () => {
  const { group, tick, corners, cover } = dance();
  const body = figureBody('fringes', 'far');
  const head = group.getObjectByName('festival-lion') as THREE.Group;
  const mask = new THREE.Box3();
  let least = Number.POSITIVE_INFINITY;
  for (const t of [2, 6, 10, 14]) {
    tick(t);
    group.updateMatrixWorld(true);
    mask.setFromObject(head);
    for (const { at, bone } of corners(FRONT, body)) {
      if (TRUNK.includes(bone) && !mask.containsPoint(at)) least = Math.min(least, cover(at) ?? -1);
    }
  }
  expect(least).toBeGreaterThan(0.02);
});
