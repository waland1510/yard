import * as THREE from 'three';
import { balustrade } from './balustrade';
import { corinthian, portico } from './classical-order';
import { nodes, strut, truss } from './girders';
import { flutedShaft, OCTAGON, OGEE, PYRAMID, prism } from './masonry';
import { dome } from './rotunda';
import { StreetKit } from './street-kit';

const DRESS = { stone: 0xffffff, trim: 0xffffff };

function drawn(fine: boolean, draw: (kit: StreetKit) => void) {
  const kit = new StreetKit(fine);
  draw(kit);
  const box = new THREE.Box3();
  let triangles = 0;
  for (const batch of kit.layers.values()) {
    const geometry = batch.geometry();
    geometry.computeBoundingBox();
    if (geometry.boundingBox) box.union(geometry.boundingBox);
    triangles += (geometry.index?.count ?? 0) / 3;
  }
  return { box, triangles };
}

it.each([
  ['octagon', OCTAGON],
  ['ogee', OGEE],
  ['pyramid', PYRAMID],
  ['fluted shaft', flutedShaft(20, 3)],
  [
    'block',
    prism(
      [
        [1, 1],
        [1, -1],
        [-1, -1],
        [-1, 1],
      ].map(([x, z]) => [x, z] as const)
    ),
  ],
])('masonry_%s_facesOutwards', (_, { attributes: { position, normal } }) => {
  const [at, facing] = [new THREE.Vector3(), new THREE.Vector3()];
  for (let i = 0; i < position.count; i++) {
    facing.fromBufferAttribute(normal, i);
    at.fromBufferAttribute(position, i);
    if (Math.abs(facing.y) < 0.5) expect(at.x * facing.x + at.z * facing.z).toBeGreaterThan(0);
  }
});

it.each([true, false])('corinthian_fine_%s_standsBetweenItsFootAndWhatItCarries', (fine) => {
  const { box } = drawn(fine, (kit) => corinthian(kit, 0xffffff, [3, 2, -4], 0.5, 9));
  expect(box.min.y).toBeCloseTo(2);
  expect(box.max.y).toBeCloseTo(11);
  expect(box.getCenter(new THREE.Vector3()).x).toBeCloseTo(3);
});

it.each([
  [
    'portico',
    (kit: StreetKit) => portico(kit, DRESS, { columns: 6, spacing: 3, foot: 0, head: 9, out: 3, r: 0.5, rise: 2.5 }),
  ],
  ['balustrade', (kit: StreetKit) => balustrade(kit, DRESS, [-6, 6], 0, 1, [-6, -2, 2, 6])],
  [
    'dome',
    (kit: StreetKit) =>
      dome(kit, DRESS, 0, { r: 4, drum: 3, rise: 3, bays: 12, roof: 0xffffff, glass: () => 0xffffff }),
  ],
  [
    'truss',
    (kit: StreetKit) => {
      const bar = { colour: 0xffffff, thick: 0.1, deep: 0.1 };
      const line = (y: number) => nodes(8, (share) => [share * 10, y]);
      truss(kit, { chord: bar, web: bar }, line(1), line(0), 0);
    },
  ],
])('%s_onLow_keepsItsOutlineForFewerTriangles', (_, draw) => {
  const [fine, plain] = [drawn(true, draw), drawn(false, draw)];
  expect(plain.triangles).toBeLessThan(fine.triangles * 0.75);
  const [wide, narrow] = [fine.box, plain.box].map((box) => box.getSize(new THREE.Vector3()));
  expect(narrow.x / wide.x).toBeGreaterThan(0.85);
  expect(narrow.y / wide.y).toBeGreaterThan(0.85);
});

it('strut_betweenTwoNodes_reachesBoth', () => {
  const bar = { colour: 0xffffff, thick: 0.2, deep: 0.4 };
  const { box } = drawn(true, (kit) => strut(kit, bar, [1, 2], [5, 8], -3));
  expect(box.containsPoint(new THREE.Vector3(1, 2, -3))).toBe(true);
  expect(box.containsPoint(new THREE.Vector3(5, 8, -3))).toBe(true);
  expect(box.max.z - box.min.z).toBeCloseTo(0.4);
});
