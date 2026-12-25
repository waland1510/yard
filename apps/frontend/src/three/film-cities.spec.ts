import * as THREE from 'three';
import { allNodes, landmarkNames } from '../core/map-data';
import { ALL_EDGES } from '../game/london-coords';
import { installFakeCanvas } from '../test/fake-canvas';
import { roadMaterial } from './aerial-paint';
import { cityLook, hasCity, loadCity } from './film-cities';
import { buildNightCity } from './night-city';
import { RIVER, RIVER_HALF_WIDTH } from './night-river';
import { cityPosition } from './night-scale';
import { CAR_LINES, CONDOS, SITES } from './toronto/film-city-map';

function ranges(group: THREE.Group) {
  const found: number[] = [];
  group.traverse((part) => {
    const { material } = part as THREE.Mesh;
    for (const m of material ? [material].flat() : []) {
      if (!(m instanceof THREE.ShaderMaterial)) continue;
      for (const [name, uniform] of Object.entries(m.uniforms)) if (/range/i.test(name)) found.push(...uniform.value);
    }
  });
  return found;
}

beforeEach(() => installFakeCanvas());

it.each(['classic', 'harry-potter', 'barbie', 'hunger-games', 'toronto'])(
  'seeFurther_in%sCity_movesAllHazeAndPutsItBack',
  async (theme) => {
    await loadCity(theme);
    for (const fine of [true, false]) {
      const city = buildNightCity(cityLook(theme), fine);
      const near = ranges(city.group);
      expect(near.length).toBeGreaterThan(0);
      city.seeFurther(3);
      city.seeFurther(2.5);
      ranges(city.group).forEach((far, i) => {
        expect(far).toBeCloseTo(near[i] * 2.5);
      });
      city.seeFurther(1);
      expect(ranges(city.group)).toEqual(near);
      city.dispose();
    }
  }
);

it('cityLook_perWorld_hasItsOwnSkylineAndLondonStandsInElsewhere', async () => {
  const worlds = ['harry-potter', 'barbie', 'hunger-games', 'toronto'];
  await Promise.all(worlds.map(loadCity));
  const london = cityLook('classic');
  expect(hasCity('classic')).toBe(true);
  expect(london.without).toEqual([]);
  const looks = worlds.map(cityLook);
  expect(new Set([london, ...looks]).size).toBe(5);
  for (const look of looks) {
    expect(look.without).toContain('stPauls');
    expect(look.raise).toBeDefined();
  }
});

it('torontoCity_labels_areTorontosAndNotLondons', async () => {
  await loadCity('toronto');
  const { names } = cityLook('toronto');
  expect(names).toEqual(landmarkNames('toronto'));
  expect(names).not.toEqual(landmarkNames('classic'));
});

it('torontoCity_sights_standClearOfStopsRoadsAndRiver', () => {
  const stops = allNodes().map(({ id }) => cityPosition(id));
  const roads = ALL_EDGES.filter(({ kind }) => kind === 'taxi' || kind === 'bus').map(
    ({ a, b }) => new THREE.Line3(cityPosition(a), cityPosition(b))
  );
  const river = RIVER.getSpacedPoints(900);
  const near = new THREE.Vector3();
  for (const { x, z, radius } of [...Object.values(SITES), ...CONDOS]) {
    const at = new THREE.Vector3(x, 0, z);
    for (const stop of stops) expect(stop.distanceTo(at)).toBeGreaterThan(radius + 1);
    for (const road of roads)
      expect(road.closestPointToPoint(at, true, near).distanceTo(at)).toBeGreaterThan(radius + 0.14);
    for (const water of river) expect(Math.hypot(water.x - x, water.z - z)).toBeGreaterThan(radius + RIVER_HALF_WIDTH);
  }
});

it('torontoCity_traffic_keepsToTheRightAndLondonsToTheLeft', async () => {
  await loadCity('toronto');
  const lanes = (theme: string) =>
    /vRoad\.x \* way (.) 0\.066/.exec(roadMaterial(cityLook(theme).paint).fragmentShader)?.[1];
  expect([lanes('classic'), lanes('toronto')]).toEqual(['-', '+']);

  const city = buildNightCity(cityLook('toronto'), true);
  const cars = city.group.getObjectByName('streetcars') as THREE.InstancedMesh;
  const lines = CAR_LINES.flatMap((line) =>
    line.slice(1).map((stop, i) => new THREE.Line3(cityPosition(line[i], 0), cityPosition(stop, 0)))
  );
  const [pose, at, right, near] = [new THREE.Matrix4(), ...[0, 0, 0].map(() => new THREE.Vector3())] as const;
  let straight = 0;
  for (let t = 0; t < 40; t += 5) {
    city.tick(t);
    for (let car = 0; car < cars.count; car++) {
      cars.getMatrixAt(car, pose);
      at.setFromMatrixPosition(pose).setY(0);
      right.setFromMatrixColumn(pose, 0).negate();
      const beside = lines.some((line) => {
        const middle = line.closestPointToPoint(at, true, near);
        return Math.abs(at.clone().sub(middle).dot(right) - 0.066) < 0.004;
      });
      if (beside) straight++;
    }
  }
  expect(straight).toBeGreaterThan(cars.count * 8 * 0.8);
  city.dispose();
});

it('torontoCity_streetcars_runOnRealBusStreetsAndKeepMoving', async () => {
  const streets = new Set(
    ALL_EDGES.filter(({ kind }) => kind === 'bus').flatMap(({ a, b }) => [`${a}-${b}`, `${b}-${a}`])
  );
  for (const line of CAR_LINES)
    for (let i = 1; i < line.length; i++) expect(streets).toContain(`${line[i - 1]}-${line[i]}`);

  await loadCity('toronto');
  for (const fine of [true, false]) {
    const city = buildNightCity(cityLook('toronto'), fine);
    const cars = city.group.getObjectByName('streetcars') as THREE.InstancedMesh;
    city.tick(0);
    const before = [...cars.instanceMatrix.array];
    city.tick(3);
    const after = [...cars.instanceMatrix.array];
    expect(after.every(Number.isFinite)).toBe(true);
    for (let car = 0; car < cars.count; car++)
      expect(after.slice(car * 16, car * 16 + 16)).not.toEqual(before.slice(car * 16, car * 16 + 16));
    city.dispose();
  }
});
