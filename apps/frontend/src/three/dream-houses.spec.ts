// @vitest-environment jsdom
import * as THREE from 'three';
import { installFakeCanvas } from '../test/fake-canvas';
import { type DreamArt, type DreamShop, dreamHouse, VILLAS } from './dream-houses';
import { makeRng } from './rng';
import { StreetAtlas } from './street-atlas';
import { buildHouse } from './street-houses';
import { type Layer, StreetKit } from './street-kit';

const SEE_THROUGH: readonly Layer[] = ['glass', 'cutout'];
const NAMED = VILLAS.filter(({ ground }) => ground !== 'porch');

beforeEach(installFakeCanvas);
afterEach(() => vi.restoreAllMocks());

function raised(villa: (typeof VILLAS)[number]) {
  const atlas = new StreetAtlas();
  const [any, sign] = ['any', 'sign'].map((name) => atlas.cell(name, 200, 100, () => undefined));
  const shop: DreamShop = { treat: 'hats', room: 0xffffff, window: any, sign, paint: 0xffffff, stripe: [1, 2] };
  const art: DreamArt = {
    scallops: any,
    glaze: any,
    rail: any,
    balusters: any,
    valance: any,
    louvres: any,
    leaf: any,
    blossom: any,
    glass: [any, any, any, any],
    arched: [any, any],
    doors: [any, any, any, any],
    shops: [shop],
  };
  const kit = new StreetKit(true, makeRng(5));
  buildHouse(kit, dreamHouse(art, villa, shop, makeRng(3)), makeRng(1), true);
  const parts = [...kit.layers].filter(([layer]) => !SEE_THROUGH.includes(layer));
  const board = new THREE.Box3();
  const [middle, spot] = [(sign[0] + sign[2]) / 2, new THREE.Vector3()];
  const meshes = parts.map(([, batch]) => new THREE.Mesh(batch.geometry(), new THREE.MeshBasicMaterial()));
  for (const { geometry } of meshes) {
    const { position, uv } = geometry.attributes;
    for (let i = 0; uv && i < uv.count; i++) {
      const across = Math.abs(uv.getX(i) - middle) <= Math.abs(sign[2] - middle) + 1e-6;
      const up = uv.getY(i) >= Math.min(sign[1], sign[3]) - 1e-6 && uv.getY(i) <= Math.max(sign[1], sign[3]) + 1e-6;
      if (across && up) board.expandByPoint(spot.fromBufferAttribute(position, i));
    }
  }
  return { meshes, board };
}

it.each(NAMED.map((villa) => [villa.storeys[0], villa.ground, villa] as const))(
  'dreamHouse_%sOver_%s_leavesTheShopNameInSight',
  (_, __, villa) => {
    const { meshes, board } = raised(villa);
    expect(board.max.x - board.min.x).toBeGreaterThan(3);
    const ray = new THREE.Raycaster();
    const hidden: string[] = [];
    for (const from of [-2, 0, 2])
      for (const across of [0.04, 0.27, 0.5, 0.73, 0.96])
        for (const up of [0.1, 0.5, 0.9]) {
          const eye = new THREE.Vector3(from, 1.7, 8);
          const letter = new THREE.Vector3(across, up, 1).multiply(board.getSize(new THREE.Vector3())).add(board.min);
          const away = letter.distanceTo(eye);
          ray.set(eye, letter.sub(eye).normalize());
          const [first] = ray.intersectObjects(meshes);
          if (first && first.distance < away - 0.02) hidden.push(`${from} ${across} ${up}`);
        }
    expect(hidden).toEqual([]);
  }
);
