// @vitest-environment jsdom
import * as THREE from 'three';
import type { LandmarkScene } from '../../core/map-data';
import { installFakeCanvas } from '../../test/fake-canvas';
import { installMatchMedia } from '../../test/match-media';
import { gather, newSoup, Panorama } from '../../test/see-through';
import { atOnce } from '../in-turns';
import { WIZARDING } from '../look-wizarding';
import { makeRng } from '../rng';
import { StreetAtlas } from '../street-atlas';
import { buildHouse } from '../street-houses';
import { StreetKit } from '../street-kit';
import { companyOf } from '../throng';
import { glassLantern, wallLantern } from '../wizard-props';
import { landmarkStaging, loadWorld } from '../worlds';

beforeAll(async () => {
  await loadWorld('harry-potter');
}, 60_000);
beforeEach(() => {
  installFakeCanvas();
  installMatchMedia(false);
});
afterEach(() => {
  vi.restoreAllMocks();
});

function raise(landmark: LandmarkScene) {
  const set = atOnce(landmarkStaging(landmark, 'harry-potter').raise('high'));
  set.tick(0, 0);
  set.group.updateMatrixWorld(true);
  return set;
}

function named(group: THREE.Object3D, name: string): THREE.Object3D {
  const found = group.getObjectByName(name);
  if (!found) throw new Error(`${name} is not there`);
  return found;
}

const push = ({ x, z }: { x: number; z: number }) => Math.hypot(x, z);

it.each([
  ['trafalgar-square', 'pawn', 1.3, 9.2, 0],
  ['trafalgar-square', 'notice', -4.57, 6.8, 0],
  ['liverpool-street', 'carpet', 15.1, 18.3, 0.92],
  ['covent-garden', 'hangingCarpet', -8.9, -12.3, 0],
  ['covent-garden', 'hoveringCarpet', -6.8, -10.5, 0],
] as const)('company_in_%s_whereThe_%s_is_pushesThePlayerAway', (landmark, _, x, z, feet) => {
  const set = raise(landmark);
  expect(push(companyOf(set.group).clear(x, z, feet))).toBeGreaterThan(0.05);
  set.dispose();
});

it.each([
  ['kings-cross', 'stuck-trolley'],
  ['liverpool-street', 'runaway-trunk'],
] as const)('company_in_%s_insideThe_%s_pushesThePlayerAway', (landmark, name) => {
  const set = raise(landmark);
  const { x, z } = new THREE.Box3().setFromObject(named(set.group, name)).getCenter(new THREE.Vector3());
  expect(push(companyOf(set.group).clear(x, z, 0))).toBeGreaterThan(0.05);
  set.dispose();
});

it('museumBanners_fromEitherSide_readFromLeftToRight', () => {
  const set = raise('natural-history-museum');
  const banners = named(set.group, 'museum-banners');
  if (!(banners instanceof THREE.Mesh)) throw new Error('No cloth');
  const { index, attributes }: THREE.BufferGeometry = banners.geometry;
  const { position, uv } = attributes;
  const [a, b, c] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  const ways = new Set<number>();
  for (let i = 0; index && i < index.count; i += 3) {
    const corners = [0, 1, 2].map((k) => index.getX(i + k));
    const spots = [a, b, c].map((spot, k) => spot.fromBufferAttribute(position, corners[k]));
    const facing = new THREE.Triangle(a, b, c).getNormal(new THREE.Vector3());
    const right = new THREE.Vector3(0, 1, 0).cross(facing);
    ways.add(Math.sign(facing.z));
    for (let k = 0; k < 3; k++) {
      const [from, to] = [corners[k], corners[(k + 1) % 3]];
      if (Math.abs(uv.getY(to) - uv.getY(from)) > 1e-6) continue;
      const along = spots[(k + 1) % 3].clone().sub(spots[k]).dot(right);
      expect(Math.sign(uv.getX(to) - uv.getX(from))).toBe(Math.sign(along));
    }
  }
  expect([...ways].sort()).toEqual([-1, 1]);
  set.dispose();
});

type Eye = readonly [x: number, y: number, z: number];

function openings(kit: StreetKit, eyes: readonly Eye[], matters: (at: THREE.Vector3) => boolean): string[] {
  const scene = new THREE.Group();
  const paint = new THREE.MeshBasicMaterial();
  const cloth = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });
  for (const [layer, batch] of kit.layers) {
    if (batch.empty) continue;
    const part = new THREE.Mesh(batch.geometry(), layer === 'cloth' ? cloth : paint);
    part.name = layer;
    scene.add(part);
  }
  scene.updateMatrixWorld(true);
  const soup = newSoup(200_000);
  gather(scene, soup);
  const view = new Panorama(192);
  const found = new Set<string>();
  for (const [x, y, z] of eyes) {
    const eye = new THREE.Vector3(x, y, z);
    view.look(soup, eye);
    view.holes(eye, 0.03, (triangle, at) => {
      if (matters(at))
        found.add(`${soup.things[soup.owners[triangle]].name} at ${at.toArray().map((metres) => metres.toFixed(1))}`);
    });
  }
  return [...found];
}

const inReach = ({ y }: THREE.Vector3) => y < 3.2;

it.each([0, 1, 2, 3])('cornerDoor_%i_seenFromEitherSide_isClosedAllRound', (turn) => {
  const rng = makeRng(turn + 5);
  const kit = new StreetKit(true, makeRng(11));
  WIZARDING.dress(new StreetAtlas(), rng).corner(rng, turn).face(kit, 3.6, 3.75);
  const eyes = [-1, 1].flatMap((side): Eye[] => [
    [side * 1.9, 1.6, 0.8],
    [side * 1.4, 1, 1.5],
  ]);
  expect(openings(kit, eyes, inReach)).toEqual([]);
});

it('houseFronts_seenAlongTheWall_showNoOpenSillsArchesOrJoists', () => {
  const rng = makeRng(5);
  const dressing = WIZARDING.dress(new StreetAtlas(), rng);
  for (let n = 0; n < 12; n++) {
    const kit = new StreetKit(true, makeRng(11 + n));
    const house = dressing.house(rng);
    buildHouse(kit, house, rng, true);
    const beyond = house.width / 2 + 0.3;
    const eyes: Eye[] = [
      [-beyond, 1.65, 0.7],
      [beyond, 1.65, 0.7],
    ];
    const ownFront = ({ x, y, z }: THREE.Vector3) => y < 3.6 && z > 0.02 && Math.abs(x) < house.width / 2 - 0.05;
    expect(openings(kit, eyes, ownFront)).toEqual([]);
  }
});

it.each([
  ['closeBy', (kit: StreetKit) => glassLantern(kit, [0, 3, 0], 0xffb566, 1, true)],
  ['farAway', (kit: StreetKit) => glassLantern(kit, [0, 3, 0], 0xffb566, 1, false)],
  ['onAWall', (kit: StreetKit) => wallLantern(kit, 0, 3, 0)],
] as const)('lantern_%s_lookedAtFromBelow_isClosed', (_, draw) => {
  const kit = new StreetKit(true, makeRng(3));
  draw(kit);
  const eyes: Eye[] = [
    [0.75, 2, 0.1],
    [-0.5, 2.05, 0.55],
    [0.1, 1.95, -0.75],
  ];
  expect(openings(kit, eyes, inReach)).toEqual([]);
});
