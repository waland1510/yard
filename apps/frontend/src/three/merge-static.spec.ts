import * as THREE from 'three';
import { mergeStatic, shareShadow } from './merge-static';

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

it('shareShadow_solidMeshes_castThroughOneAndGlassKeepsItsOwn', () => {
  const { root, boxes } = pair();
  boxes[1].material = new THREE.MeshStandardMaterial({ transparent: true });
  for (const box of boxes) box.castShadow = true;
  const merged = mergeStatic(root);
  const caster = shareShadow(merged);
  expect(caster?.castShadow).toBe(true);
  expect(merged.map(({ castShadow }) => castShadow)).toEqual([false, true]);
  expect(shareShadow(merged)).toBeNull();
});
