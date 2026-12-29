import * as THREE from 'three';
import { StreetKit } from './street-kit';
import { windowDummy } from './window-dummy';

const [CLOTH, TRIM, WOOD] = [0x223355, 0xccbb99, 0x996633];

function dressed(garment: 'gown' | 'skirt' | 'coat', fine: boolean) {
  const kit = new StreetKit(fine);
  windowDummy(kit, [0, 0, 0], { garment, cloth: CLOTH, trim: TRIM, wood: WOOD }, 0);
  const batch = kit.layers.get('solid');
  if (!batch) throw new Error('nothing was built');
  return new THREE.Mesh(batch.geometry(), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
}

const ray = new THREE.Raycaster();
function firstSeen(mesh: THREE.Mesh, from: THREE.Vector3, way: THREE.Vector3) {
  ray.set(from, way.normalize());
  const [hit] = ray.intersectObject(mesh);
  return hit;
}

it.each([
  ['gown', true],
  ['gown', false],
  ['skirt', true],
  ['skirt', false],
] as const)('windowDummy_beltOn%s_atFineness%s_liesOutsideTheDress', (garment, fine) => {
  const mesh = dressed(garment, fine);
  const { color } = mesh.geometry.attributes;
  const trim = new THREE.Color(TRIM);
  for (let i = 0; i < 24; i++) {
    const angle = ((i + 0.3) / 24) * Math.PI * 2;
    const way = new THREE.Vector3(-Math.sin(angle), 0, -Math.cos(angle));
    const hits = [1.105, 1.145].map((y) => firstSeen(mesh, way.clone().multiplyScalar(-0.165).setY(y), way));
    for (const hit of hits) {
      if (!hit?.face) throw new Error('nothing there');
      const seen = new THREE.Color().fromBufferAttribute(color as THREE.BufferAttribute, hit.face.a);
      const buckle = seen.r > seen.b * 2;
      if (!buckle) expect(seen.r / seen.b).toBeCloseTo(trim.r / trim.b, 1);
    }
  }
});

it.each(['gown', 'skirt', 'coat'] as const)('windowDummy_in%s_isAsTallAsAPerson', (garment) => {
  const { geometry } = dressed(garment, true);
  geometry.computeBoundingBox();
  expect(geometry.boundingBox?.min.y).toBeGreaterThanOrEqual(-0.001);
  expect(geometry.boundingBox?.max.y).toBeCloseTo(1.79, 1);
});

it.each(['gown', 'skirt', 'coat'] as const)('windowDummy_in%s_showsNoFaceFromBehind', (garment) => {
  const mesh = dressed(garment, true);
  const centre = new THREE.Vector3(0, 1.2, 0);
  let holes = 0;
  for (let i = 0; i < 40; i++)
    for (const height of [0.3, 1.2, 1.9]) {
      const angle = ((i + 0.37) / 40) * Math.PI * 2;
      const from = new THREE.Vector3(Math.sin(angle) * 2, height, Math.cos(angle) * 2);
      for (const lift of [-0.25, -0.1, 0, 0.12, 0.3]) {
        const way = centre
          .clone()
          .setY(centre.y + lift)
          .sub(from);
        const hit = firstSeen(mesh, from, way);
        if (hit?.face && hit.face.normal.dot(way) > 0) holes++;
      }
    }
  expect(holes).toBe(0);
});
