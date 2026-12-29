import * as THREE from 'three';
import { Grove, growBush, growFir, growTree, type Species, treeInStreet } from './foliage';
import { growIn } from './foliage-season';
import { foliageSheet, LEAF_CUTOFF } from './foliage-sheet';
import { PixelSheet } from './pixel-sheet';
import { makeRng } from './rng';
import { StreetKit } from './street-kit';

const GREENS = [0x5f7d3f, 0x6f8c45];
const KINDS: readonly Species[] = ['plane', 'lime', 'cherry', 'willow', 'bare'];
const triangles = ({ index, attributes }: THREE.BufferGeometry) => (index?.count ?? attributes.position.count) / 3;
const points = ({ attributes }: THREE.BufferGeometry) => Array.from(attributes.position.array);

it.each(KINDS)('growTree_%s_growsTheSameWithinItsBudget', (species) => {
  const grow = () => growTree(makeRng(5), { species, height: 8, colours: GREENS });
  const [{ wood, leaves }, again] = [grow(), grow()];
  expect(triangles(wood) + triangles(leaves)).toBeLessThanOrEqual(4000);
  expect(points(again.wood)).toEqual(points(wood));
  expect(points(again.leaves)).toEqual(points(leaves));
  expect(points(wood).every(Number.isFinite) && points(leaves).every(Number.isFinite)).toBe(true);
});

it.each(KINDS)('growTree_%s_neverShowsTheInsideOfItsTrunk', (species) => {
  for (const detail of [1, 0.4]) {
    const { wood } = growTree(makeRng(5), { species, height: 8, colours: GREENS, detail });
    const tree = new THREE.Mesh(wood, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
    const look = (eye: THREE.Vector3, heading: THREE.Vector3) =>
      new THREE.Raycaster(eye, heading).intersectObject(tree).map(({ face, point }) => ({
        leaving: Math.sign(face?.normal.dot(heading) ?? 0),
        atTheTrunk: Math.hypot(point.x, point.z) < 0.4,
      }));
    for (let i = 0; i < 480; i++) {
      const angle = i * 2.4;
      const eye = new THREE.Vector3(Math.cos(angle), 2 + i / 160, Math.sin(angle));
      const down = new THREE.Vector3(-Math.cos(angle), -1, -Math.sin(angle)).normalize();
      const buried = look(eye, down.clone().negate()).reduce((sum, { leaving }) => sum + leaving, 0) > 0;
      const [seen] = look(eye, down);
      if (seen?.atTheTrunk && !buried) expect(seen.leaving).toBe(-1);
    }
  }
});

it('growTree_plane_standsOnTheGroundAtItsHeight', () => {
  const { wood, leaves } = growTree(makeRng(5), { species: 'plane', height: 8, colours: GREENS });
  const reach = new THREE.Box3().setFromBufferAttribute(wood.attributes.position as THREE.BufferAttribute);
  reach.union(new THREE.Box3().setFromBufferAttribute(leaves.attributes.position as THREE.BufferAttribute));
  expect(reach.min.y).toBeCloseTo(0, 0);
  expect(reach.max.y).toBeGreaterThan(6.5);
  expect(reach.max.y).toBeLessThan(9.5);
});

it.each(['plane', 'lime', 'cherry'] as const)('growTree_%sInWinter_growsEveryTwigFromItsWood', (species) => {
  for (const detail of [1, 0.4]) {
    const { wood, leaves } = growIn({ season: 'winter', world: 'classic' }, () =>
      growTree(makeRng(5), { species, height: 8, colours: GREENS, detail })
    );
    expect(triangles(wood) + triangles(leaves)).toBeLessThanOrEqual(4000);
    const { position } = wood.attributes;
    const corners = Array.from({ length: position.count }, (_, i) =>
      new THREE.Vector3().fromBufferAttribute(position, i)
    );
    const { index } = wood;
    const bark = Array.from(
      { length: triangles(wood) },
      (_, i) =>
        new THREE.Triangle(
          ...([0, 1, 2].map((k) => corners[index?.getX(i * 3 + k) ?? 0]) as [
            THREE.Vector3,
            THREE.Vector3,
            THREE.Vector3,
          ])
        )
    );
    const [left, right, foot, spot] = Array.from({ length: 4 }, () => new THREE.Vector3());
    const twig = leaves.attributes.position;
    let far = 0;
    for (let card = 0; card < twig.count; card += 4 * 7) {
      foot.addVectors(left.fromBufferAttribute(twig, card), right.fromBufferAttribute(twig, card + 2)).divideScalar(2);
      far = Math.max(far, Math.min(...bark.map((side) => side.closestPointToPoint(foot, spot).distanceTo(foot))));
    }
    expect(far).toBeLessThan(0.06);
  }
});

it('growBush_leaves_faceAwayFromTheMiddle', () => {
  const { position, normal } = growBush(makeRng(2), { size: [1, 1, 1], colours: GREENS }).attributes;
  const [at, facing] = [new THREE.Vector3(), new THREE.Vector3()];
  let outward = 0;
  for (let i = 0; i < position.count; i++) {
    at.fromBufferAttribute(position, i);
    if (facing.fromBufferAttribute(normal, i).dot(at) > 0) outward += 1;
  }
  expect(outward / position.count).toBeGreaterThan(0.9);
});

it('grove_treesOfOneKind_shareTheirGeometry', () => {
  const grove = new Grove(makeRng(4), 2);
  for (let i = 0; i < 9; i++) grove.tree('plane', [i, 0, 0], 8, GREENS[0]);
  const leaves = growFir(makeRng(1), { foot: 0.4, height: 3, radius: 1, whorls: 5, colours: GREENS });
  grove.specimen({ leaves }, new THREE.Matrix4());
  const group = new THREE.Group();
  grove.addTo(group);
  const planted = group.children.filter((part) => part instanceof THREE.InstancedMesh);
  expect(planted).toHaveLength(4);
  expect(planted.reduce((sum, { count }) => sum + count, 0)).toBe(18);
});

it.each([8.4, 10.8])('grove_trunkOfATree%fHigh_runsUpTheMiddleOfItsWood', (height) => {
  const grove = new Grove(makeRng(4), 1);
  const trunk = grove.tree('plane', [3, 0, -2], height, GREENS[0], 0.6);
  const group = new THREE.Group();
  grove.addTo(group);
  const wood = group.getObjectByName('grove-wood') as THREE.InstancedMesh;
  const planted = new THREE.Matrix4();
  wood.getMatrixAt(0, planted);
  const { index, attributes } = wood.geometry.clone().applyMatrix4(planted);
  const corner = (i: number) => new THREE.Vector3().fromBufferAttribute(attributes.position, index?.getX(i) ?? i);
  for (const y of [0.9, 1.5, 2.1]) {
    const cut: THREE.Vector3[] = [];
    for (let i = 0; i < (index?.count ?? 0); i++) {
      const [a, b] = [corner(i), corner(i - (i % 3) + ((i + 1) % 3))];
      if (a.y < y !== b.y < y) cut.push(a.lerp(b, (y - a.y) / (b.y - a.y)));
    }
    const { x = 0, z = 0, radius = 0 } = trunk?.at(y) ?? {};
    const away = cut.map((spot) => Math.hypot(spot.x - x, spot.z - z));
    expect(Math.min(...away)).toBeGreaterThan(radius * 0.85);
    expect(Math.max(...away)).toBeLessThan(radius * 1.3);
  }
});

it('treeInStreet_wholeRow_drawsInTwoLayers', () => {
  const kit = new StreetKit(true);
  for (let i = 0; i < 4; i++)
    treeInStreet(kit, makeRng(i), { species: 'lime', height: 7, colours: GREENS }, [i * 9, 0, 0]);
  expect([...kit.layers.keys()].sort()).toEqual(['bark', 'leaf']);
});

it('foliageSheet_smallerPictures_keepTheirLeaves', () => {
  const { texture } = foliageSheet();
  expect(texture.image.width).toBe(1024);
  expect(texture.mipmaps).toHaveLength(11);
  const coverage = texture.mipmaps.slice(0, 5).map((level) => {
    const data = 'data' in level ? level.data : [];
    let solid = 0;
    for (let i = 3; i < data.length; i += 4) if (data[i] >= LEAF_CUTOFF * 255) solid += 1;
    return solid / (data.length / 4);
  });
  for (const share of coverage) expect(Math.abs(share - coverage[0])).toBeLessThan(0.06);
});

it('pixelSheet_colourPastWhite_staysWhite', () => {
  const sheet = new PixelSheet(4, 4, [0, 0, 0]);
  sheet.blend(1, 1, 400, 300, -20, 1);
  expect(Array.from(sheet.data.slice(20, 24))).toEqual([255, 255, 0, 255]);
});
