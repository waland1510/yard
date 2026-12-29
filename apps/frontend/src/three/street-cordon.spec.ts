// @vitest-environment jsdom
import * as THREE from 'three';
import type { LandmarkScene } from '../core/map-data';
import { getActiveDirections } from '../game/connections';
import { installFakeCanvas } from '../test/fake-canvas';
import { installMatchMedia } from '../test/match-media';
import { footingAround, wander } from '../test/on-foot';
import { survey } from '../test/set-contract';
import { PANEL } from './cordon-styles';
import { DIRECTION_FORWARD } from './directions';
import { buildIntersection } from './intersection';
import type { QualityTier } from './post-processing';
import { CORDON } from './street-cordon';
import { rotYForDirection } from './street-plan';
import { companyOf } from './throng';

const WORLDS = ['classic', 'harry-potter', 'barbie', 'hunger-games', 'toronto'] as const;
const FRONT_GARDENS = 5;
const CROSSROADS = 57;
const [NOTTING_HILL, PALACE] = [59, 102];
const UP = new THREE.Vector3(0, 1, 0);
const ON_FOOT = 1;

beforeAll(() => {
  installMatchMedia();
  installFakeCanvas();
});

function street(theme: string, id = CROSSROADS, quality: QualityTier = 'low', landmark: LandmarkScene | null = null) {
  const scene = new THREE.Scene();
  const built = buildIntersection(scene, id, getActiveDirections(id), undefined, {}, undefined, landmark, {
    theme,
    quality,
    life: true,
  });
  const { cordon } = built;
  if (!cordon) throw new Error('an open street');
  const named = (name: string) => {
    const part = scene.getObjectByName(name);
    if (!part) throw new Error(`no ${name}`);
    return part;
  };
  const roads = [...getActiveDirections(id)];
  const stand = (x: number, z: number) => {
    const camera = new THREE.PerspectiveCamera();
    camera.position.set(x, 1.7, z);
    camera.updateMatrixWorld();
    (named('cordon-lookout') as THREE.LOD).update(camera);
  };
  const afar = named('cordon-afar') as THREE.InstancedMesh;
  const panels = () =>
    Array.from({ length: afar.count }, (_, i) => {
      const matrix = new THREE.Matrix4();
      afar.getMatrixAt(i, matrix);
      return [0, PANEL].map((x) => new THREE.Vector3(x, 0, 0).applyMatrix4(matrix).setY(0));
    });
  const gap = (x: number, z: number) => {
    const spot = new THREE.Vector3(x, 0, z);
    return Math.min(
      ...panels().map(([from, to]) =>
        new THREE.Line3(from, to).closestPointToPoint(spot, true, new THREE.Vector3()).distanceTo(spot)
      )
    );
  };
  const on = (dir: (typeof roads)[number], beside: number, along: number) =>
    new THREE.Vector3(beside, 0, along).applyAxisAngle(UP, rotYForDirection(dir));
  return { ...built, group: scene, scene, cordon, roads, stand, afar, near: named('cordon-near'), gap, on };
}

describe.each([...WORLDS.map((theme) => [theme, CROSSROADS] as const), ['classic', FRONT_GARDENS] as const])(
  'the ends of the streets of %s at stop %i',
  (theme, id) => {
    it('cordon_somebodyWalkingOut_isAsFarAsTheyGet', () => {
      const { scene, cordon, roads, on, dispose } = street(theme, id);
      scene.add(...cordon.solids);
      const reached = wander(footingAround(scene, [], CORDON + 4), new THREE.Vector3(1, 0.02, 1));
      for (const dir of roads) {
        expect(reached(on(dir, 2, CORDON - 1)), dir).not.toBeNull();
        const beyond = Array.from({ length: 61 }, (_, i) => on(dir, (i - 30) * 0.4, CORDON + 0.6));
        expect(beyond.filter((spot) => reached(spot, 0.35) !== null)).toEqual([]);
      }
      dispose();
    });

    it('cordon_aMinuteOfStreetLife_isOpenWhereSomebodyGoesThrough', () => {
      const { scene, tick, gap, roads, dispose } = street(theme, id);
      const company = companyOf(scene);
      let [nearest, through] = [Number.POSITIVE_INFINITY, 0];
      for (let t = 0; t < 60; t += 1 / 15) {
        tick(t);
        company.each((x, z, feet) => {
          if (feet > ON_FOOT) return;
          const out = Math.max(...roads.map((dir) => DIRECTION_FORWARD[dir].x * x + DIRECTION_FORWARD[dir].z * z));
          if (Math.abs(out - CORDON) > 3) return;
          through++;
          nearest = Math.min(nearest, gap(x, z));
        });
      }
      expect(through).toBeGreaterThan(0);
      expect(nearest).toBeGreaterThan(0.3);
      dispose();
    });
  }
);

it.each([
  [CROSSROADS, null],
  [NOTTING_HILL, 'notting-hill'],
] as const)('cordon_aVehicleDrivingOutOfStop%i_opensTheRoadAndShutsItBehind', (id, landmark) => {
  const { cordon, gap, on, roads, dispose } = street('classic', id, 'low', landmark);
  const [dir] = roads;
  const vehicle = new THREE.Group();
  vehicle.position.copy(on(dir, -2.4, 14));
  cordon.watch([vehicle]);
  const shut = () => gap(...([on(dir, -2.4, CORDON).x, on(dir, -2.4, CORDON).z] as const));
  let t = 0;
  const run = (seconds: number, move: (dt: number) => void = () => undefined) => {
    for (const end = t + seconds; t < end; t += 1 / 30) {
      move(1 / 30);
      cordon.tick(t, null);
    }
  };
  run(1);
  expect(shut()).toBeLessThan(0.1);
  let along = 14;
  run(2, (dt) => {
    along += dt * 8;
    vehicle.position.copy(on(dir, -2.4, along));
  });
  expect(shut()).toBeGreaterThan(1.5);
  vehicle.position.copy(on(dir, -2.4, CORDON + 30));
  run(2);
  expect(shut()).toBeLessThan(0.1);
  dispose();
});

it.each(['low', 'high'] as const)('cordon_comingNearOnTheTier_%s_drawsThatEndInFull', (quality) => {
  const { stand, near, afar, roads, on, gap, dispose } = street('toronto', CROSSROADS, quality);
  const [dir, other] = roads;
  const at = on(dir, 0, CORDON);
  stand(0, 0);
  expect(near.children).toEqual([]);
  expect(gap(at.x, at.z)).toBeLessThan(0.2);
  const spot = on(dir, 0, CORDON - 6);
  stand(spot.x, spot.z);
  expect(near.visible).toBe(true);
  expect(near.children.length).toBeGreaterThan(1);
  expect(gap(at.x, at.z)).toBeGreaterThan(20);
  const away = on(other, 0, CORDON);
  expect(gap(away.x, away.z)).toBeLessThan(0.2);
  stand(0, 0);
  expect(near.visible).toBe(false);
  expect(gap(at.x, at.z)).toBeLessThan(0.2);
  expect(afar.count).toBe(near.children.length > 0 ? afar.count : 0);
  dispose();
});

it.each(['low', 'high'] as const)('cordon_besideALandmarkOnTheTier_%s_isDrawnInFullWhereOneComesNear', (quality) => {
  const { stand, near, gap, dispose } = street('classic', NOTTING_HILL, quality, 'notting-hill');
  const spot = [14, CORDON] as const;
  stand(0, 0);
  expect(gap(...spot)).toBeLessThan(0.2);
  stand(14, CORDON - 4);
  expect(near.visible).toBe(true);
  expect(gap(...spot)).toBeGreaterThan(5);
  expect(gap(14, -CORDON)).toBeLessThan(0.2);
  stand(0, 0);
  expect(gap(...spot)).toBeLessThan(0.2);
  dispose();
});

it.each([
  [NOTTING_HILL, 'notting-hill'],
  [PALACE, 'buckingham-palace'],
] as const)('cordon_besideTheLandmarkOfStop%i_leavesNothingAndLightsNothing', (id, landmark) => {
  const built = street('classic', id, 'high', landmark);
  built.stand(14, CORDON - 3);
  const { left, lights } = survey(built);
  expect(left).toEqual([]);
  expect(lights).toBe(0);
});

it.each(WORLDS)('cordon_seenInFullIn_%s_leavesNothing', (theme) => {
  const built = street(theme, CROSSROADS, 'high');
  const spot = built.on(built.roads[0], 0, CORDON - 3);
  built.stand(spot.x, spot.z);
  expect(built.near.children).not.toEqual([]);
  expect(survey(built).left).toEqual([]);
});

it.each(['low', 'high'] as const)(
  'cordon_seenFromAfarOnTheTier_%s_turnsEveryBoardAndNoticeToTheCrossing',
  (quality) => {
    for (const theme of WORLDS) {
      const { afar, scene, dispose } = street(theme, CROSSROADS, quality);
      const matrix = new THREE.Matrix4();
      const [middle, out] = [new THREE.Vector3(), new THREE.Vector3()];
      for (let i = 0; i < afar.count; i++) {
        afar.getMatrixAt(i, matrix);
        middle.set(PANEL / 2, 0, 0).applyMatrix4(matrix);
        expect(out.setFromMatrixColumn(matrix, 2).dot(middle), theme).toBeLessThan(0);
      }
      const seen: string[] = [];
      scene.traverseVisible(({ name }) => seen.push(name));
      expect(seen).toContain('cordon-notices');
      dispose();
    }
  }
);
