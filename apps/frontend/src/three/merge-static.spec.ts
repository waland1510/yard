import * as THREE from 'three';
import { mergeStatic } from './merge-static';

function pair() {
  const root = new THREE.Group();
  const paint = new THREE.MeshStandardMaterial();
  const boxes = [-2, 3].map((x) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(), paint);
    mesh.position.x = x;
    root.add(mesh);
    return mesh;
  });
  return { root, paint, boxes };
}

it('mergeStatic_meshesSharingAMaterial_becomeOneInTheSamePlace', () => {
  const { root, boxes } = pair();
  const bounds = new THREE.Box3().setFromObject(root);
  const freed = boxes.map(({ geometry }) => vi.spyOn(geometry, 'dispose'));
  const merged = mergeStatic(root);
  expect(merged).toHaveLength(1);
  expect(root.children).toEqual(merged);
  expect(new THREE.Box3().setFromObject(root)).toEqual(bounds);
  for (const free of freed) expect(free).toHaveBeenCalledTimes(1);
});

it('mergeStatic_mirroredMesh_keepsItsFacesOutwards', () => {
  const { root, boxes } = pair();
  boxes[0].scale.x = -1;
  const [{ geometry }] = mergeStatic(root);
  const { position, normal } = geometry.attributes;
  const corner = (i: number) => new THREE.Vector3().fromBufferAttribute(position, geometry.index?.getX(i) ?? i);
  for (let i = 0; i < (geometry.index?.count ?? 0); i += 3) {
    const [a, b, c] = [corner(i), corner(i + 1), corner(i + 2)];
    const facing = b.sub(a).cross(c.sub(a)).normalize();
    const drawn = new THREE.Vector3().fromBufferAttribute(normal, geometry.index?.getX(i) ?? i);
    expect(facing.dot(drawn)).toBeCloseTo(1);
  }
});

it('mergeStatic_keptObjects_areLeftAlone', () => {
  const { root, boxes } = pair();
  mergeStatic(root, (object) => object === boxes[1]);
  expect(root.children).toContain(boxes[1]);
});

it('mergeStatic_meshesInADrawingOrder_keepTheirPlaceInIt', () => {
  const { root, boxes } = pair();
  boxes[1].renderOrder = 2;
  const orders = mergeStatic(root).map(({ renderOrder }) => renderOrder);
  expect(orders).toEqual([0, 2]);
});

it('mergeStatic_tintedMaterial_keepsVertexColours', () => {
  const { root, paint, boxes } = pair();
  paint.vertexColors = true;
  const count = boxes[0].geometry.attributes.position.count;
  boxes[0].geometry.setAttribute('color', new THREE.BufferAttribute(new Float32Array(count * 3).fill(0.5), 3));
  const plain = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshStandardMaterial());
  root.add(plain);
  const merged = mergeStatic(root);
  expect(merged).toHaveLength(2);
  expect(new Set(Array.from(merged[0].geometry.attributes.color.array))).toEqual(new Set([0.5, 1]));
});

it('mergeStatic_geometryWithAttributesOfItsOwn_isLeftAlone', () => {
  const { root, boxes } = pair();
  boxes[1].geometry.setAttribute('roomSize', new THREE.BufferAttribute(new Float32Array(96), 4));
  const merged = mergeStatic(root);
  expect(root.children).toEqual([boxes[1], ...merged]);
  expect(boxes[1].geometry.attributes.roomSize).toBeDefined();
});
