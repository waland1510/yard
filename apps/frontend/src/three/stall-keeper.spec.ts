import * as THREE from 'three';
import { lathed } from './lathe';
import { StallKeeper } from './stall-keeper';
import { type Layer, StreetKit } from './street-kit';

const JAR = lathed(
  [
    [0.4, 0],
    [0.5, 0.2],
    [0.5, 0.8],
    [0, 1],
  ],
  24
);
const paint = new THREE.MeshBasicMaterial();
const MATERIALS = new Proxy({} as Record<Layer, THREE.Material>, { get: () => paint });

const jars = (kit: StreetKit) => {
  for (let i = 0; i < 6; i++) kit.shape(JAR, 'ware', 0xffffff, [i * 0.4 + kit.extra() * 0.1, 0, 0], [0.3, 0.3, 0.3]);
  kit.slab('trim', 0xffffff, [1, 0, 0], [3, 0.1, 0.3]);
};

function street() {
  const kit = new StreetKit(true, () => 0.5, true);
  kit.slab('ware', 0xff0000, [0, 0, 0], [1, 1, 1]);
  for (const z of [-20, -40]) kit.at(0, 0, z, 0, () => kit.stall(jars));
  const meshes = new Map([...kit.layers].map(([layer, batch]) => [layer, new THREE.Mesh(batch.geometry(), paint)]));
  const keeper = new StallKeeper(kit.stalls, meshes, MATERIALS);
  const sketch = () => [...meshes].map(([layer, { geometry }]) => [layer, [...(geometry.index?.array ?? [])]]);
  const drawn = () =>
    [...meshes.values()].reduce((sum, { geometry }) => {
      const corners = [...(geometry.index?.array ?? [])];
      return sum + corners.filter((_, i) => i % 3 === 0 && new Set(corners.slice(i, i + 3)).size === 3).length;
    }, 0);
  const clock = vi.spyOn(performance, 'now').mockReturnValue(0);
  const from = (z: number) => {
    clock.mockReturnValue(performance.now() + 100);
    const camera = new THREE.PerspectiveCamera();
    camera.position.set(0, 1.7, z);
    camera.updateMatrixWorld(true);
    keeper.update(camera);
    return keeper.children.filter(({ visible }) => visible);
  };
  return { kit, keeper, sketch, drawn, from };
}

afterEach(() => vi.restoreAllMocks());

const cornersOf = (batches: ReadonlyMap<Layer, { size: number }>) =>
  [...batches.values()].reduce((sum, { size }) => sum + size, 0);

it('stall_inAStreet_isSketchedWithLessThanItHas', () => {
  const [{ sketch, build }] = street().kit.stalls;
  const sketchSize = [...sketch.values()].reduce((sum, [from, to]) => sum + to - from, 0);
  expect(sketchSize).toBeGreaterThan(0);
  expect(sketchSize).toBeLessThan(cornersOf(build()) / 2);
});

it('stall_builtTwice_isTheSame', () => {
  const [{ build }] = street().kit.stalls;
  const shape = () => [...build()].map(([layer, batch]) => [layer, [...batch.geometry().attributes.position.array]]);
  expect(shape()).toEqual(shape());
});

it('stall_whereNothingKeepsStalls_isDrawnInFull', () => {
  const kit = new StreetKit(true, () => 0.5);
  kit.stall(jars);
  expect(kit.stalls).toHaveLength(0);
  expect(cornersOf(kit.layers)).toBe(cornersOf(street().kit.stalls[0].build()));
});

it('stall_withALamp_stillLightsTheStreet', () => {
  const kit = new StreetKit(true, () => 0.5, true);
  kit.at(0, 0, -20, 0, () =>
    kit.stall((own) => own.light({ colour: 0xffffff, intensity: 1, reach: 4 }, [0, 2, 0]), { plain: true })
  );
  expect(kit.lamps.map(({ position }) => position.z)).toEqual([-20]);
});

it('seenFrom_inAStall_isBesideItOnlyInFull', () => {
  const seen: number[] = [];
  const kit = new StreetKit(true, () => 0.5, true);
  kit.at(0, 0, -20, 0, () => {
    expect(kit.seenFrom()).toBe(20);
    kit.stall((own) => seen.push(own.seenFrom()));
  });
  kit.stalls[0].build();
  expect(seen).toEqual([Number.POSITIVE_INFINITY, 0]);
});

it('stallKeeper_walkingPast_showsTheNearOneAndSketchesItAgainBehind', () => {
  const { from, sketch, drawn } = street();
  const [before, light] = [sketch(), drawn()];
  expect(from(0)).toHaveLength(0);
  expect(from(-12)).toHaveLength(1);
  expect(drawn()).toBeLessThan(light);
  expect(from(-34)).toHaveLength(2);
  expect(from(-36)).toHaveLength(1);
  expect(from(-60)).toHaveLength(0);
  expect(sketch()).toEqual(before);
});

it('stallKeeper_dispose_freesWhatItBuilt', () => {
  const { from, keeper } = street();
  const [full] = from(-20);
  const freed = vi.fn();
  for (const part of full.children) if (part instanceof THREE.Mesh) part.geometry.addEventListener('dispose', freed);
  keeper.dispose();
  expect(freed).toHaveBeenCalledTimes(2);
  expect(keeper.children).toHaveLength(0);
});
