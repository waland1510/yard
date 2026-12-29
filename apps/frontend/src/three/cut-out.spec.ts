import * as THREE from 'three';
import { cutOut, withHoles } from './cut-out';

const PANE = [
  [-0.5, 0.2],
  [0.5, 0.2],
  [0.5, 0.8],
  [-0.5, 0.8],
] as const;

function area({ index, attributes: { position } }: THREE.BufferGeometry): number {
  let sum = 0;
  const corners = new THREE.Triangle();
  for (let i = 0; i < (index?.count ?? 0); i += 3) {
    const [a, b, c] = [i, i + 1, i + 2].map((k) => index?.getX(k) ?? k);
    sum += corners.setFromAttributeAndIndices(position as THREE.BufferAttribute, a, b, c).getArea();
  }
  return sum;
}

const extent = (geometry: THREE.BufferGeometry) =>
  new THREE.Box3().setFromBufferAttribute(geometry.attributes.position as THREE.BufferAttribute);

const crate = () => new THREE.BoxGeometry(1, 1, 2, 1, 3, 3).translate(0, 0.5, 0);

describe('cutOut', () => {
  it('cutOut_ofOneFlank_takesExactlyThePane', () => {
    const cut = cutOut(crate(), PANE, { axis: 'x', side: 1, beyond: 0.4 });
    if (!cut) throw new Error('nothing was cut');
    expect(area(cut.piece)).toBeCloseTo(0.6);
    expect(area(cut.rest)).toBeCloseTo(area(crate()) - 0.6);
    const { min, max } = extent(cut.piece);
    expect(min.toArray().map((n) => +n.toFixed(4))).toEqual([0.5, 0.2, -0.5]);
    expect(max.toArray().map((n) => +n.toFixed(4))).toEqual([0.5, 0.8, 0.5]);
  });

  it('cutOut_alongZ_readsTheOutlineAcross', () => {
    const cut = cutOut(
      crate(),
      [
        [-0.3, 0.4],
        [0.3, 0.4],
        [0, 0.9],
      ],
      { axis: 'z', side: -1, beyond: 0.9 }
    );
    expect(area(cut?.piece ?? new THREE.BufferGeometry())).toBeCloseTo(0.15);
    expect(extent(cut?.piece ?? new THREE.BufferGeometry()).max.z).toBeCloseTo(-1);
  });

  it('cutOut_anyShape_keepsItsFacingAndPaint', () => {
    const whole = crate();
    const cut = cutOut(whole, PANE, { axis: 'x', side: -1, beyond: 0.4 });
    for (const geometry of [cut?.piece, cut?.rest]) {
      expect(Object.keys(geometry?.attributes ?? {}).sort()).toEqual(['normal', 'position', 'uv']);
      const { position, normal } = geometry?.attributes ?? whole.attributes;
      const corners = new THREE.Triangle();
      const [facing, meant] = [new THREE.Vector3(), new THREE.Vector3()];
      for (let i = 0; i < (geometry?.index?.count ?? 0); i += 3) {
        const [a, b, c] = [i, i + 1, i + 2].map((k) => geometry?.index?.getX(k) ?? k);
        corners.setFromAttributeAndIndices(position as THREE.BufferAttribute, a, b, c).getNormal(facing);
        expect(facing.dot(meant.fromBufferAttribute(normal, a))).toBeCloseTo(1);
      }
    }
  });

  it('cutOut_besideTheBody_isNull', () => {
    const far = PANE.map(([a, b]) => [a + 5, b] as const);
    expect(cutOut(crate(), far, { axis: 'x', side: 1, beyond: 0.4 })).toBeNull();
  });
});

const HATCH = [
  [-0.3, -0.5],
  [0.3, -0.5],
  [0.3, 0.5],
  [-0.3, 0.5],
] as const;

it('cutOut_alongY_opensTheTopOnly', () => {
  const cut = cutOut(crate(), HATCH, { axis: 'y', side: 1, beyond: 0.9 });
  if (!cut) throw new Error('nothing was cut');
  expect(area(cut.piece)).toBeCloseTo(0.6);
  const { min, max } = extent(cut.piece);
  expect(min.toArray().map((n) => +n.toFixed(4))).toEqual([-0.3, 1, -0.5]);
  expect(max.toArray().map((n) => +n.toFixed(4))).toEqual([0.3, 1, 0.5]);
});

it('withHoles_ofSeveralOutlines_opensEachAndIgnoresWhatMissesTheBody', () => {
  const body = withHoles(crate(), [
    [HATCH, { axis: 'y', side: 1, beyond: 0.9 }],
    [HATCH, { axis: 'y', side: -1, beyond: -0.1 }],
    [PANE, { axis: 'x', side: 1, beyond: 0.4 }],
    [PANE, { axis: 'x', side: 1, beyond: 7 }],
  ]);
  expect(area(body)).toBeCloseTo(area(crate()) - 1.8);
  const through = new THREE.Raycaster(new THREE.Vector3(0.1, 3, 0.2), new THREE.Vector3(0, -1, 0));
  expect(through.intersectObject(new THREE.Mesh(body, new THREE.MeshBasicMaterial()))).toHaveLength(0);
});
