// @vitest-environment jsdom
import * as THREE from 'three';
import { outline } from '../test/set-contract';
import { type Bystander, bystanders } from './bystanders';
import { Person } from './street-person';
import { companyOf } from './throng';

const PEOPLE: readonly Bystander[] = [
  { at: [-3, -9], yaw: 0 },
  { at: [4, -12], yaw: 1.5, woman: true, act: 'chat' },
];

function company(people = PEOPLE) {
  const group = new THREE.Group();
  const tick = bystanders(group, { seed: 9, quality: 'high', wardrobe: 'soho', ground: 0.06, people });
  return { group, tick };
}

const parts = (group: THREE.Group) =>
  group.children.filter((part): part is THREE.InstancedMesh => part instanceof THREE.InstancedMesh);

it('bystanders_sameSeed_standAndDressTheSame', () => {
  const [one, two] = [company().group, company().group];
  expect(outline(two)).toEqual(outline(one));
  expect(parts(one).length).toBeGreaterThan(0);
});

it('bystanders_onAFloorOfTheirOwn_standOnThatAndTheOthersOnTheGround', () => {
  const { group } = company([...PEOPLE, { at: [0, -5], yaw: 0, y: 0.3 }]);
  const matrix = new THREE.Matrix4();
  const soles = parts(group)
    .filter(({ name }) => /^life-(coat|jacket|parka|dress|robe)$/.test(name))
    .flatMap((bodies) =>
      Array.from({ length: bodies.count }, (_, i) => {
        bodies.getMatrixAt(i, matrix);
        return matrix.elements[13].toFixed(3);
      })
    );
  expect(soles.sort()).toEqual(['0.060', '0.060', '0.300']);
});

it('bystanders_timePasses_nobodyWalksAway', () => {
  const { group, tick } = company();
  tick(40);
  const [spot, matrix] = [new THREE.Vector3(), new THREE.Matrix4()];
  for (const mesh of parts(group)) {
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, matrix);
      spot.setFromMatrixPosition(matrix);
      expect(Math.min(...PEOPLE.map(({ at: [x, z] }) => Math.hypot(spot.x - x, spot.z - z)))).toBeLessThan(1);
    }
  }
});

function metBy(people: readonly Bystander[]) {
  const pose = vi.spyOn(Person.prototype, 'pose');
  onTestFinished(() => pose.mockRestore());
  const { group, tick } = company(people);
  const street = companyOf(group);
  return (x: number, z: number) => {
    for (let t = 1; t < 3; t += 0.05) {
      street.meet(new THREE.Vector3(x, 1.7, z), 0.05);
      tick(t);
    }
    const [moment] = pose.mock.lastCall ?? [];
    if (!moment) throw new Error('nobody was posed');
    return moment;
  };
}

it('bystander_withThePlayerInFrontOfThem_looksAtThemAndStays', () => {
  const { x, z, yaw, regard, glance } = metBy([{ at: [2, 1], yaw: Math.PI / 2 }])(3.5, 0.2);
  expect({ x, z, yaw }).toEqual({ x: 2, z: 1, yaw: Math.PI / 2 });
  expect(regard).toBeGreaterThan(0.9);
  expect(glance).toBeCloseTo(Math.atan2(0.8, 1.5), 2);
});

it('bystander_withThePlayerFarOffOrBehindThem_mindsTheirOwnBusiness', () => {
  const seenFrom = metBy([{ at: [2, 1], yaw: Math.PI / 2 }]);
  expect(seenFrom(12, 1).regard).toBeLessThan(0.01);
  expect(seenFrom(0.4, 1).regard).toBeLessThan(0.01);
});
