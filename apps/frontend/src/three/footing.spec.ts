import * as THREE from 'three';
import { createFooting, solidBlocks, surveyed as untilSurveyed } from './footing';
import { markRestless, markWater } from './mesh-flags';

const paint = new THREE.MeshBasicMaterial();
const box = (size: [number, number, number], at: [number, number, number], material: THREE.Material = paint) => {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), material);
  mesh.position.set(...at);
  return mesh;
};
const ground = () => new THREE.Mesh(new THREE.PlaneGeometry(60, 60).rotateX(-Math.PI / 2), paint);

function surveyed(parts: THREE.Object3D[], solids: THREE.Mesh[] = []) {
  const scene = new THREE.Scene();
  scene.add(...parts);
  for (const solid of solids) solid.updateMatrixWorld();
  const footing = createFooting(scene, solids, 12);
  while (!footing.ready) footing.survey(50);
  return footing;
}

describe('createFooting', () => {
  it('floorAt_inAStreetThatIsStillHidden_isKnownAlready', () => {
    const street = new THREE.Group();
    const cupboard = box([2, 3, 2], [4, 1.5, 0]);
    cupboard.visible = false;
    street.add(ground(), box([2, 3, 2], [-4, 1.5, 0]), cupboard);
    street.visible = false;
    street.updateMatrixWorld(true);
    const footing = createFooting(street, [], 12);
    while (!footing.ready) footing.survey(50);
    expect(footing.floorAt(0, 0, 0)).toBeCloseTo(0, 1);
    expect(footing.crowding(-3, 0, 0)).toBeGreaterThan(0);
    expect(footing.crowding(4, 0, 0)).toBe(0);
  });

  it('floorAt_openRoad_isTheRoad', () => {
    const footing = surveyed([ground()]);
    expect(footing.floorAt(3, -4, 0)).toBeCloseTo(0, 1);
    expect(footing.crowding(3, -4, 0)).toBe(0);
  });

  it('floorAt_beyondTheSurvey_isNowhere', () => {
    expect(surveyed([ground()]).floorAt(13, 0, 0)).toBeNull();
  });

  it('floorAt_aKerb_isSteppedOnto_andAWallIsNot', () => {
    const footing = surveyed([ground(), box([2, 0.2, 2], [4, 0.1, 0]), box([2, 3, 2], [-4, 1.5, 0])]);
    expect(footing.floorAt(4, 0, 0)).toBeCloseTo(0.2, 1);
    expect(footing.crowding(4, 0, 0.2)).toBe(0);
    expect(footing.crowding(-3, 0, 0)).toBeGreaterThan(0);
  });

  it.each([3, 3.1, 4.2, 5, 5.6, 7])('crowding_aThinWallAt%d_isNeverMissed', (x) => {
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(8, 3).rotateY(Math.PI / 2).translate(x, 1.5, 0), paint);
    const across = new THREE.Mesh(new THREE.PlaneGeometry(8, 3).translate(0, 1.5, -x), paint);
    const footing = surveyed([ground(), wall, across]);
    for (const along of [-3, 0, 1.7]) {
      expect(footing.crowding(x, along, 0)).toBeGreaterThan(0);
      expect(footing.crowding(along, -x, 0)).toBeGreaterThan(0);
    }
  });

  it('crowding_underABridge_isNone', () => {
    const footing = surveyed([ground(), box([4, 0.3, 4], [0, 2.3, 0])]);
    expect(footing.crowding(0, 0, 0)).toBe(0);
  });

  it('crowding_aFenceTurnedAside_isOnlyWhereItStands', () => {
    const fence = box([10, 1.1, 0.04], [0, 0.55, 0]);
    fence.rotation.y = Math.PI / 4;
    const footing = surveyed([ground(), fence]);
    expect(footing.crowding(2, -2, 0)).toBeGreaterThan(0);
    expect(footing.crowding(2, 2, 0)).toBe(0);
  });

  it('floorAt_waterOverTheRoad_isNowhere_butAQuayAboveItIsFine', () => {
    const water = box([6, 0.02, 6], [0, 0.1, 0]);
    markWater(water);
    const footing = surveyed([ground(), water, box([2, 0.3, 2], [0, 0.15, 0])]);
    expect(footing.floorAt(2.5, 0, 0)).toBeNull();
    expect(footing.floorAt(0, 0, 0.2)).toBeCloseTo(0.3, 1);
  });

  it('crowding_passersbyAndHaze_areNotInTheWay', () => {
    const walker = box([1, 2, 1], [2, 1, 0]);
    markRestless(walker);
    const haze = box([1, 2, 1], [-2, 1, 0], new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false }));
    const footing = surveyed([ground(), walker, haze]);
    expect(footing.crowding(2, 0, 0) + footing.crowding(-2, 0, 0)).toBe(0);
  });

  it('crowding_aGlassDoor_isInTheWay_butAMarkOnTheGroundIsNot', () => {
    const seeThrough = { transparent: true, opacity: 0.2, depthWrite: false };
    const door = box([2, 2.4, 0.02], [4, 1.2, 0], new THREE.MeshStandardMaterial({ ...seeThrough, roughness: 0.05 }));
    const puddle = box([2, 0.6, 2], [-4, 0.3, 0], new THREE.MeshStandardMaterial({ ...seeThrough, roughness: 0.6 }));
    const footing = surveyed([ground(), door, puddle]);
    expect(footing.crowding(4, 0, 0)).toBeGreaterThan(0);
    expect(footing.crowding(-4, 0, 0)).toBe(0);
  });

  it('crowding_everyCopyOfAnInstancedMesh_isSolid', () => {
    const posts = new THREE.InstancedMesh(new THREE.BoxGeometry(0.2, 1, 0.2), paint, 2);
    posts.setMatrixAt(0, new THREE.Matrix4().makeTranslation(5, 0.5, 5));
    posts.setMatrixAt(1, new THREE.Matrix4().makeTranslation(-5, 0.5, 5));
    const footing = surveyed([ground(), posts]);
    expect(footing.crowding(5, 5, 0)).toBeGreaterThan(0);
    expect(footing.crowding(-5, 5, 0)).toBeGreaterThan(0);
    expect(footing.crowding(0, 5, 0)).toBe(0);
  });

  it('floorAt_aRampWithRidges_isWalkedUp', () => {
    const slope = new THREE.Group();
    slope.add(box([4, 0.05, 1.2], [0, 0, 0]));
    for (const z of [-0.33, -0.11, 0.11, 0.33]) slope.add(box([4, 0.01, 0.009], [0, 0.03, z]));
    slope.position.set(0, 0.8, 0);
    slope.rotation.z = Math.atan2(1.6, 4);
    const footing = surveyed([ground(), slope]);
    let floor = 0;
    for (let x = -2; x <= 1.7; x += 0.1) {
      const next = footing.floorAt(x, 0, floor);
      expect(next, `at ${x.toFixed(1)}`).not.toBeNull();
      floor = next ?? 0;
      expect(footing.crowding(x, 0, floor), `at ${x.toFixed(1)}`).toBe(0);
    }
    expect(floor).toBeGreaterThan(1.2);
  });

  it('floorAt_insideAHollowVehicle_followsItsBlocksAndNotItsShapes', () => {
    const bus = new THREE.Group();
    bus.position.set(4, 0, 0);
    bus.add(box([2, 2.5, 5], [0, 1.25, 0]));
    const scene = new THREE.Scene();
    scene.add(ground(), bus);
    scene.updateMatrixWorld(true);
    const step = new THREE.Box3(new THREE.Vector3(-1, 0, -2.5), new THREE.Vector3(1, 0.3, 2.5));
    const footing = createFooting(scene, solidBlocks(bus, [step]), 12, [bus]);
    while (!footing.ready) footing.survey(50);
    expect(footing.floorAt(4, 0, 0)).toBeCloseTo(0.3, 1);
    expect(footing.crowding(4, 0, 0.3)).toBe(0);
  });

  it('floorAt_aWall_isItsTopAndNothingBelow', () => {
    const footing = surveyed([ground(), box([2, 3, 0.1], [4, 1.5, 0.1]), box([2, 1.2, 0.1], [-4, 0.6, 0.1])]);
    for (const feet of [0, 0.7, 1.5]) expect(footing.floorAt(4, 0.1, feet)).toBeNull();
    expect(footing.floorAt(-4, 0.1, 0.7)).toBeNull();
    expect(footing.floorAt(-4, 0.1, 1)).toBeCloseTo(1.2, 1);
  });

  it('crowding_anUnseenVehicleHull_isSolid', () => {
    const hull = box([2, 2, 5], [6, 1, 0], new THREE.MeshBasicMaterial({ visible: false }));
    expect(surveyed([ground()], [hull]).crowding(5, 0, 0)).toBeGreaterThan(0);
  });
});

describe('mayLand', () => {
  const yard = (high: number) =>
    [-1.5, 1.5].flatMap((off) => [
      box([3.1, high, 0.1], [6, high / 2, off]),
      box([0.1, high, 3.1], [6 + off, high / 2, 0]),
    ]);

  it('mayLand_outOfAYardWithAHighFence_isNo_butOffTheFenceItself', () => {
    const { mayLand } = surveyed([ground(), ...yard(1.2)]);
    expect(mayLand?.(6, 0, 0)).toBe(false);
    expect(mayLand?.(4.5, 0, 1.2)).toBe(true);
    expect(mayLand?.(4.3, 0, 0)).toBe(true);
    expect(mayLand?.(-6, 0, 0)).toBe(true);
  });

  it.each([
    ['aLowFence', yard(0.7)],
    ['aHighFenceWithABoxBesideIt', [...yard(1.2), box([0.8, 0.5, 0.8], [5.2, 0.25, 0])]],
  ])('mayLand_outOfAYardWith_%s_isYes', (_, parts) => {
    expect(surveyed([ground(), ...parts]).mayLand?.(6, 0, 0)).toBe(true);
  });

  it('mayLand_onLandWithoutAWayInOnFoot_isNo_norOnItsLowFenceWhichRunsOnOutOfSight', () => {
    const { mayLand } = surveyed([ground(), box([0.1, 0.7, 60], [4, 0.35, 0])]);
    expect(mayLand?.(8, 0, 0)).toBe(false);
    expect(mayLand?.(4.5, 0, 0)).toBe(false);
    expect(mayLand?.(4.05, 0, 0.7)).toBe(false);
    expect(mayLand?.(3.6, 0, 0)).toBe(true);
  });

  it('mayLand_onLandWithAGapInItsFence_isYes', () => {
    const fence = [-16, 16].map((z) => box([0.1, 0.7, 30], [4, 0.35, z]));
    expect(surveyed([ground(), ...fence]).mayLand?.(8, 6, 0)).toBe(true);
  });

  it('mayLand_offARoof_isYes_fromAnyHeight', () => {
    const footing = surveyed([ground(), box([2, 2.2, 2], [6, 1.1, 0])]);
    expect(footing.mayLand?.(6, 0, 2.2)).toBe(true);
  });

  it('mayLand_acrossWater_isNo', () => {
    const river = new THREE.Mesh(new THREE.PlaneGeometry(2, 60).rotateX(-Math.PI / 2).translate(4, 0.05, 0), paint);
    markWater(river);
    const { mayLand } = surveyed([ground(), river]);
    expect(mayLand?.(8, 0, 0)).toBe(false);
    expect(mayLand?.(1, 0, 0)).toBe(true);
  });

  it('mayLand_beforeItIsKnown_andWithoutAMiddle_isLeftOpen', () => {
    const scene = new THREE.Scene();
    scene.add(ground());
    expect(createFooting(scene, [], 12).mayLand?.(3, 0, 0)).toBeUndefined();
    expect(surveyed([ground(), box([0.3, 3, 0.3], [0, 1.5, 0])]).mayLand?.(6, 0, 0)).toBeUndefined();
  });
});

it('survey_manyShapesOutOfReach_looksAtTheClockMeanwhile', () => {
  const corners = [0, 0, 0, ...Array.from({ length: 30_000 }, (_, i) => [i % 3, 0, 40 + (i % 2)]).flat()];
  const far = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(corners, 3));
  const scene = new THREE.Scene();
  scene.add(new THREE.Mesh(far, paint));
  const clock = vi.spyOn(performance, 'now');
  createFooting(scene, [], 12).survey(60_000);
  expect(clock.mock.calls.length).toBeGreaterThan(6);
  clock.mockRestore();
});

describe('surveyed', () => {
  const street = () => {
    const scene = new THREE.Scene();
    scene.add(ground());
    return createFooting(scene, [], 12);
  };
  beforeEach(() => vi.stubGlobal('requestAnimationFrame', (next: () => void) => setTimeout(next, 0)));
  afterEach(() => vi.unstubAllGlobals());

  it('surveyed_aNewStreet_isKnownOnceItIsOver', async () => {
    const footing = street();
    await untilSurveyed(footing, new AbortController().signal);
    expect(footing.ready).toBe(true);
  });

  it('surveyed_nobodyNeedsItAnyMore_stops', async () => {
    const footing = street();
    const over = new AbortController();
    over.abort();
    await untilSurveyed(footing, over.signal);
    expect(footing.ready).toBe(false);
  });
});
