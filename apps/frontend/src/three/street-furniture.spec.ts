import * as THREE from 'three';
import { palmTree } from './palm-tree';
import { timberPier } from './river-pier';
import { makeRng } from './rng';
import { cafeTable } from './street-cafe';
import {
  aBoard,
  belisha,
  bevelled,
  cabinet,
  castBin,
  castBollard,
  castLantern,
  castPhoneBox,
  castPillarBox,
  cycleStands,
  fingerPost,
  fishLamp,
  newsStand,
  parkingSign,
  plainCastLantern,
  planter,
  slattedBench,
  standalone,
} from './street-furniture';
import { StreetKit } from './street-kit';
import { bench, bin, lantern, phoneBox, pillarBox } from './street-props';

const PIECES: Record<string, { draw: (kit: StreetKit) => void; tall: readonly [number, number] }> = {
  lantern: { draw: (kit) => castLantern(kit, 0x222222, 0xffe0a0, 3.7), tall: [4, 5] },
  fishLamp: { draw: (kit) => fishLamp(kit, 0x222222), tall: [4, 4.6] },
  belisha: { draw: belisha, tall: [2.2, 2.7] },
  plainLantern: { draw: (kit) => plainCastLantern(kit, 0x222222, 0xffe0a0, 3.7), tall: [4, 5] },
  pillarBox: { draw: (kit) => castPillarBox(kit, 0, 0), tall: [1.4, 1.7] },
  phoneBox: { draw: (kit) => castPhoneBox(kit, 0, 0, 1.4), tall: [2.4, 2.7] },
  bench: { draw: (kit) => slattedBench(kit, 0, 0, 0x7a4f2e), tall: [0.8, 1] },
  bin: { draw: (kit) => castBin(kit, 0, 0), tall: [1, 1.3] },
  bollard: { draw: (kit) => castBollard(kit, 0, 0, 0xffffff), tall: [0.9, 1.1] },
  cycleStands: { draw: (kit) => cycleStands(kit, 2), tall: [0.75, 1.1] },
  cabinet: { draw: (kit) => cabinet(kit, 0, 0), tall: [1.1, 1.4] },
  planter: { draw: (kit) => planter(kit, 0, 0, [0xff8899]), tall: [0.7, 1.3] },
  aBoard: { draw: (kit) => aBoard(kit, 0, 0), tall: [0.85, 1.05] },
  newsStand: { draw: (kit) => newsStand(kit, 0, 0), tall: [0.75, 1] },
  parkingSign: { draw: (kit) => parkingSign(kit, 0, 0), tall: [2.4, 2.8] },
  fingerPost: { draw: (kit) => fingerPost(kit, 0, 0), tall: [2.8, 3.4] },
  cafeTable: { draw: (kit) => cafeTable(kit, 0, 0, 0xe9e2d2, 0x5a3a22), tall: [0.8, 1.1] },
};

function drawn(draw: (kit: StreetKit) => void, fine = true) {
  const kit = new StreetKit(fine, makeRng(7));
  draw(kit);
  return [...kit.layers].map(([layer, batch]) => ({ layer, geometry: batch.geometry() }));
}

const position = ({ attributes }: THREE.BufferGeometry) => attributes.position as THREE.BufferAttribute;

const triangles = (parts: ReturnType<typeof drawn>) =>
  parts.reduce((sum, { geometry }) => sum + (geometry.index?.count ?? geometry.attributes.position.count) / 3, 0);

it.each(Object.entries(PIECES))('%s_drawnTwice_standsAtItsRealHeightAndRepeats', (_, { draw, tall }) => {
  const parts = drawn(draw);
  const reach = new THREE.Box3();
  for (const { geometry } of parts) {
    geometry.computeBoundingBox();
    if (geometry.boundingBox) reach.union(geometry.boundingBox);
  }
  expect(reach.min.y).toBeGreaterThan(-0.08);
  expect(reach.min.y).toBeLessThan(0.08);
  expect(reach.max.y).toBeGreaterThan(tall[0]);
  expect(reach.max.y).toBeLessThan(tall[1]);
  expect(triangles(parts)).toBeLessThan(6000);
  const places = (made: typeof parts) => made.map(({ geometry }) => Array.from(geometry.attributes.position.array));
  expect(places(drawn(draw))).toEqual(places(parts));
});

it('streetProps_lowTier_useNoIronOrLeafLayer', () => {
  const parts = drawn((kit) => {
    lantern(kit, 0x222222, 0xffe0a0, true);
    pillarBox(kit, 0, 0);
    phoneBox(kit, 0, 0, 1.4);
    bench(kit, 0, 0);
    bin(kit, 0, 0);
  }, false);
  expect(parts.map(({ layer }) => layer).filter((layer) => ['iron', 'mark', 'leaf', 'bark'].includes(layer))).toEqual(
    []
  );
});

it('bevelled_everyFace_pointsOutwards', () => {
  const { attributes, index } = bevelled(0.4, 1, 0.3, 0.02);
  const corner = (i: number) => new THREE.Vector3().fromBufferAttribute(attributes.position, index?.getX(i) ?? i);
  expect(index?.count).toBe(44 * 3);
  for (let i = 0; i < (index?.count ?? 0); i += 3) {
    const [a, b, c] = [corner(i), corner(i + 1), corner(i + 2)];
    const facing = b.clone().sub(a).cross(c.clone().sub(a));
    expect(facing.dot(a.add(b).add(c))).toBeGreaterThan(0);
  }
});

it('standalone_beacon_handsEveryMaterialToTheCaller', () => {
  const kept: THREE.Material[] = [];
  const group = standalone(belisha, (made) => {
    kept.push(made);
    return made;
  });
  const used = group.children.map((part) => (part as THREE.Mesh).material);
  expect(used.length).toBeGreaterThan(0);
  expect(kept).toEqual(used);
});

it('palmTree_sameSeed_growsTheSameTreeWithHangingLeaves', () => {
  const grow = (seed: number) => drawn((kit) => palmTree(kit, makeRng(seed), 0, 0, 7));
  const places = (parts: ReturnType<typeof drawn>) =>
    parts.map(({ geometry }) => Array.from(position(geometry).array.slice(0, 9000)));
  const tree = grow(3);
  expect(places(grow(3))).toEqual(places(tree));
  expect(places(grow(4))).not.toEqual(places(tree));
  const crown = new THREE.Box3();
  for (const { geometry } of tree) crown.union(new THREE.Box3().setFromBufferAttribute(position(geometry)));
  expect(crown.max.y).toBeGreaterThan(6.5);
  expect(crown.max.y).toBeLessThan(9.5);
  expect(triangles(tree)).toBeLessThan(12000);
});

it('timberPier_planksAndRail_leaveTheLandingOpen', () => {
  const parts = drawn((kit) => timberPier(kit, { width: 2.6, from: 0.3, to: 8.3 }));
  const reach = new THREE.Box3();
  for (const { geometry } of parts) reach.union(new THREE.Box3().setFromBufferAttribute(position(geometry)));
  expect(reach.min.z).toBeLessThan(0.6);
  expect(reach.max.z).toBeGreaterThan(8);
  expect(Math.max(-reach.min.x, reach.max.x)).toBeLessThan(2.4);
  expect(triangles(parts)).toBeLessThan(30000);
});
