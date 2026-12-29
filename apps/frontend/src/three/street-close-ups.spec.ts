import * as THREE from 'three';
import { Mannequin } from './street-mannequin';
import { Puppets } from './street-puppets';
import { castAs, strike } from './street-stance';

const STANDING = { hands: [{ at: [0.25, 0.9, 0.04] }, { at: [-0.25, 0.9, 0.04] }] } as const;
const APART = 1.2;

function row(count: number, tier: 'near' | 'far' = 'near') {
  const puppets = new Puppets();
  const group = new THREE.Group();
  const people = Array.from(
    { length: count },
    (_, i) =>
      new Mannequin(puppets, castAs(i % 2 ? 'woman' : 'man', { cut: i % 3 ? 'coat' : 'jacket', coat: 0x405060 }))
  );
  puppets.raise(group, tier, { distant: true });
  const pictures = (stranger: { x: number; z: number } | null, count = 30) => {
    puppets.throng.stranger = stranger && { ...stranger, vx: 0, vz: 0 };
    for (let picture = 0; picture < count; picture++) {
      people.forEach((person, i) => {
        person.stand(i * APART, 0, 0, 0);
        strike(person, STANDING);
      });
      puppets.commit();
    }
  };
  pictures(null, 1);
  const crowd = group.children.filter((child) => child instanceof THREE.InstancedMesh);
  const copies = () => group.children.filter((child) => child instanceof THREE.InstancedMesh && !crowd.includes(child));
  return { puppets, crowd, pictures, copies: () => copies() as THREE.InstancedMesh[] };
}

function drawn(meshes: readonly THREE.InstancedMesh[], name: string) {
  const place = new THREE.Matrix4();
  return meshes
    .filter((mesh) => mesh.name === name && mesh.visible)
    .flatMap((mesh) =>
      Array.from({ length: mesh.count }, (_, i) => {
        mesh.getMatrixAt(i, place);
        return place.elements[0] || place.elements[2] ? Math.round(place.elements[12] / APART) : null;
      })
    )
    .filter((who) => who !== null)
    .sort((a, b) => a - b);
}

it('closeUps_withNobodyAmongTheCrowd_areNotEvenMade', () => {
  const { pictures, copies } = row(4);
  pictures(null);
  pictures({ x: 40, z: 0 });
  expect(copies()).toHaveLength(0);
});

it('closeUps_besideThePlayer_takeThePlaceOfTheCoarseOnes', () => {
  const { crowd, pictures, copies } = row(20);
  pictures({ x: 0, z: 1 });
  const [near, far] = [drawn(copies(), 'life-head'), drawn(crowd, 'life-head')];
  expect(near).toEqual([0, 1, 2, 3, 4]);
  expect([...near, ...far]).toEqual(Array.from({ length: 20 }, (_, i) => i));
});

it('closeUps_inAThickCrowd_areTheEightNearest', () => {
  const { pictures, copies } = row(20);
  pictures({ x: 10 * APART + 0.2, z: 0.5 });
  const near = drawn(copies(), 'life-head');
  expect(near).toEqual([7, 8, 9, 10, 11, 12, 13, 14]);
});

it('closeUps_whenThePlayerWalksUp_areMadeOneAPicture', () => {
  const { pictures, copies } = row(6);
  pictures({ x: 0, z: 1 }, 1);
  expect(copies()).toHaveLength(1);
  pictures({ x: 0, z: 1 }, 1);
  expect(copies()).toHaveLength(2);
});

it('closeUps_oncePassed_leaveTheCrowdWhole', () => {
  const { crowd, pictures, copies } = row(6);
  pictures({ x: 0, z: 1 });
  pictures(null, 1);
  expect(copies().filter(({ visible }) => visible)).toHaveLength(0);
  expect(drawn(crowd, 'life-head')).toEqual([0, 1, 2, 3, 4, 5]);
});

it('closeUps_onAPhone_areLeftOut', () => {
  const { pictures, copies } = row(6, 'far');
  pictures({ x: 0, z: 1 });
  expect(copies()).toHaveLength(0);
});

it('closeUps_dispose_freesTheCopiesToo', () => {
  const { puppets, pictures, copies } = row(6);
  pictures({ x: 0, z: 1 });
  const freed = new Set<unknown>();
  const shapes = copies().map(({ geometry }) => geometry);
  for (const shape of shapes) shape.addEventListener('dispose', () => freed.add(shape));
  puppets.dispose();
  expect(shapes.length).toBeGreaterThan(3);
  expect(freed.size).toBe(shapes.length);
});
