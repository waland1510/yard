// @vitest-environment jsdom
import * as THREE from 'three';
import { LIVERPOOL_STREET, landmarkScene } from '../core/map-data';
import { platformDistance, platformPhase } from '../core/rail-timing';
import { levelCuts } from '../test/level-cuts';
import { installMatchMedia } from '../test/match-media';
import { explore } from '../test/on-foot';
import { createFooting } from './footing';
import { trackBeds } from './liverpool-beds';
import { DECK } from './liverpool-hall';
import { buildLiverpoolStreet, LIVERPOOL_YAW, TRACK_BEDS } from './liverpool-street';
import { TRACK } from './liverpool-trains';
import { INDOORS } from './set-kit';
import { StreetKit } from './street-kit';
import { limitSolids } from './street-limits';
import { companyOf } from './throng';

vi.mock('./canvas-textures', async () => ({
  ...(await vi.importActual<typeof import('./canvas-textures')>('./canvas-textures')),
  makePavingTexture: () => null,
}));

beforeEach(() => {
  const draw = () => undefined;
  const gradient = () => ({ addColorStop: draw });
  const context: unknown = new Proxy(
    {},
    {
      get: (_, name) => {
        if (name === 'measureText') return () => ({ width: 220 });
        if (name === 'createLinearGradient' || name === 'createRadialGradient') return gradient;
        return draw;
      },
      set: () => true,
    }
  );
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(context as CanvasRenderingContext2D);
});
afterEach(() => vi.restoreAllMocks());

it('landmarkScene_liverpoolStreet_isFoundAtItsStop', () => {
  expect(landmarkScene(LIVERPOOL_STREET)).toBe('liverpool-street');
});

function holds(line: (typeof TRACK_BEDS)[number]['line'], x: number, z: number): boolean {
  const sides = line.map(([ax, az], i) => {
    const [bx, bz] = line[(i + 1) % line.length];
    return ((bx - ax) * (z - az) - (bz - az) * (x - ax)) / Math.hypot(bx - ax, bz - az);
  });
  return sides.every((side) => side > -0.01) || sides.every((side) => side < 0.01);
}

it('trackBeds_theirKerb_standsWithinTheLineThatKeepsPeopleOff', () => {
  const kit = new StreetKit(true);
  trackBeds(kit, null);
  const height = kit.layers.get('trim')?.geometry().attributes.position as THREE.BufferAttribute;
  const point = new THREE.Vector3();
  const turned = new THREE.Matrix4().makeRotationY(LIVERPOOL_YAW);
  let raised = 0;
  for (let i = 0; i < height.count; i++) {
    point.fromBufferAttribute(height, i);
    if (point.y < TRACK.y + 0.1) continue;
    raised++;
    point.applyMatrix4(turned);
    expect(TRACK_BEDS.some(({ line }) => holds(line, point.x, point.z))).toBe(true);
  }
  expect(raised).toBeGreaterThan(20);
});

it('platformDistance_rushHour_brakesAndAlternatesAtTheBuffers', () => {
  function distance(t: number, platform: 0 | 1) {
    return platformDistance(platformPhase(t, platform));
  }
  expect(distance(0, 0)).toBe(27);
  expect(distance(2.5, 0)).toBeCloseTo(6.75);
  expect(distance(5, 0)).toBe(0);
  expect(distance(10, 1)).toBe(27);
  for (let t = 0; t < 40; t += 0.25) {
    expect(Math.min(distance(t, 0), distance(t, 1))).toBe(0);
    expect(distance(t, 0)).toBeCloseTo(distance(t + 10, 1));
  }
});

it.each([true, false])('liverpoolStreet_reducedMotion_%s_controlsRushHour', (reduced) => {
  installMatchMedia(reduced);
  const scene = buildLiverpoolStreet();
  const train = scene.group.getObjectByName('stansted-express') as THREE.Group;
  const other = scene.group.getObjectByName('city-train') as THREE.Group;
  const suitcases = scene.group.getObjectByName('suitcases') as THREE.InstancedMesh;
  const fan = scene.group.getObjectByName('liverpool-fanlight') as THREE.Mesh;
  const start = suitcases.instanceMatrix.version;
  expect(train.position.z).toBeCloseTo(reduced ? 0 : -27);
  scene.tick(10);
  expect(train.position.z).toBeCloseTo(0);
  expect(other.position.z).toBeCloseTo(reduced ? 0 : -27);
  expect(suitcases.instanceMatrix.version === start).toBe(reduced);
  const release = vi.spyOn(fan.geometry, 'dispose');
  const dispose = vi.spyOn(suitcases, 'dispose');
  scene.dispose();
  expect(release).toHaveBeenCalledOnce();
  expect(dispose).toHaveBeenCalledOnce();
});

it('liverpoolStreet_trains_keepTheTimeOfTheVisitAndNotOfThePage', () => {
  installMatchMedia(false);
  const page = vi.spyOn(performance, 'now').mockReturnValue(123_456);
  const scene = buildLiverpoolStreet('low');
  const train = scene.group.getObjectByName('stansted-express') as THREE.Group;
  scene.tick(400, 2.5);
  expect(train.position.z).toBeCloseTo(-6.75);
  page.mockReturnValue(999_999);
  scene.tick(401, 2.5);
  expect(train.position.z).toBeCloseTo(-6.75);
  scene.dispose();
});

it.each(['stansted-express', 'city-train'])('liverpoolStreet_trackOf_%s_isClearOfPillars', (name) => {
  installMatchMedia(false);
  const { group, dispose } = buildLiverpoolStreet('low');
  const track = group.getObjectByName(name)?.parent as THREE.Object3D;
  const point = new THREE.Vector3();
  const indoors = levelCuts(group, [3], ({ name: part }) => part === `set-${INDOORS}`);
  expect(indoors.length).toBeGreaterThan(50);
  const beside = indoors.flatMap((cut) =>
    cut
      .map(([x, z]) => track.worldToLocal(point.set(x, 3, z)).clone())
      .filter(({ x, z }) => z < 0 && z > -22 && Math.abs(x) < 1.9)
  );
  expect(beside).toEqual([]);
  dispose();
});

it.each(['high', 'low'] as const)('liverpoolStreet_on_%s_trainsMeetNobodyOnFoot', (quality) => {
  installMatchMedia(false);
  const { group, tick, dispose } = buildLiverpoolStreet(quality);
  const scene = new THREE.Scene().add(group);
  scene.updateMatrixWorld(true);
  const footing = createFooting(scene, limitSolids(TRACK_BEDS, 0.12), 47);
  footing.survey(Number.POSITIVE_INFINITY);
  const places = explore(footing, group.localToWorld(new THREE.Vector3(0, DECK.y, DECK.front - 0.8)));
  const onTheIsland = group.localToWorld(new THREE.Vector3(0, 0, -36));
  expect(places.some(([x, z]) => Math.hypot(x - onTheIsland.x, z - onTheIsland.z) < 0.5)).toBe(true);
  const lines = ['stansted-express', 'city-train'].map((name) => group.getObjectByName(name)?.parent as THREE.Object3D);
  const trains = lines.map(companyOf);
  for (let t = 0; t < 20; t += 0.5) {
    tick(t, t);
    for (const train of trains)
      expect(
        places.filter(([x, z, y]) => {
          const push = train.clear(x, z, y);
          return push.x !== 0 || push.z !== 0;
        })
      ).toEqual([]);
  }
  dispose();
});
