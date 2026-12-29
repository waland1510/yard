// @vitest-environment jsdom
import * as THREE from 'three';
import { allNodes, type LandmarkScene, landmarkScene } from '../core/map-data';
import { getActiveDirections } from '../game/connections';
import { installFakeCanvas } from '../test/fake-canvas';
import { installMatchMedia } from '../test/match-media';
import { survey } from '../test/set-contract';
import { atmosphereNamed } from './atmospheres';
import { DIRECTION_FORWARD } from './directions';
import { atOnce } from './in-turns';
import { LANDMARKS } from './landmarks';
import type { QualityTier } from './post-processing';
import { ROAD_HALF } from './street-plan';
import { hasWorld, landmarkStaging, loadWorld, worldSky } from './worlds';

const ALLOWANCE: Record<QualityTier, { draws: number; triangles: number }> = {
  high: { draws: 24, triangles: 70_000 },
  low: { draws: 14, triangles: 22_000 },
};
const EXTRAS = 'world-extras';
/** A coach with somebody waving from its roof still passes below this. */
const HEADROOM = 4.8;
const ELBOW_ROOM = 2.2;

const PLACES = allNodes().flatMap(({ id }) => {
  const landmark = landmarkScene(id);
  return landmark ? [[landmark, id] as const] : [];
});
const WORLDS = ['harry-potter', 'barbie', 'hunger-games', 'toronto'];
const EVERY = WORLDS.flatMap((theme) => PLACES.map(([landmark, id]) => [landmark, theme, id] as const));

const beforeAnyDownload = {
  sets: landmarkStaging('bank', 'barbie'),
  sky: worldSky('bank', 'barbie'),
  here: hasWorld('barbie'),
};
beforeAll(async () => {
  await Promise.all(WORLDS.map(loadWorld));
  installFakeCanvas();
  installMatchMedia(false);
  vi.spyOn(performance, 'now').mockReturnValue(0);
}, 60_000);
afterAll(() => vi.restoreAllMocks());

const visit = (landmark: LandmarkScene, theme: string, tier: QualityTier) =>
  survey(atOnce(landmarkStaging(landmark, theme).raise(tier)));

function once<T>(make: () => T): () => T {
  let made: { value: T } | null = null;
  return () => {
    made ??= { value: make() };
    return made.value;
  };
}

const LONDON = new Map(
  PLACES.flatMap(([landmark]) =>
    (['high', 'low'] as const).map((tier) => {
      const size = once(() => {
        const { draws, triangles } = visit(landmark, 'classic', tier);
        return { draws, triangles };
      });
      return [`${landmark} ${tier}`, size] as const;
    })
  )
);

function cornersOfExtras(group: THREE.Object3D): THREE.Vector3[] {
  group.updateMatrixWorld(true);
  const corners: THREE.Vector3[] = [];
  group.getObjectByName(EXTRAS)?.traverse((part) => {
    // A shader puts carried props into their owner's hands; their own points all lie at the origin.
    if (!(part instanceof THREE.Mesh) || part.name === 'life-oddments') return;
    const { position } = part.geometry.attributes;
    const copies = part instanceof THREE.InstancedMesh ? part.count : 1;
    const place = new THREE.Matrix4();
    for (let copy = 0; copy < copies; copy++) {
      if (part instanceof THREE.InstancedMesh) part.getMatrixAt(copy, place);
      for (let i = 0; i < position.count; i++) {
        corners.push(
          new THREE.Vector3().fromBufferAttribute(position, i).applyMatrix4(place).applyMatrix4(part.matrixWorld)
        );
      }
    }
  });
  return corners;
}

function ownPieces(group: THREE.Object3D, id: number) {
  const roads = [...getActiveDirections(id)].map((dir) => DIRECTION_FORWARD[dir]);
  const inTheWay = cornersOfExtras(group).filter(({ x, y, z }) => {
    if (y < 0.14 || y > HEADROOM) return false;
    if (Math.hypot(x, z) < ELBOW_ROOM) return true;
    return roads.some((way) => {
      const along = x * way.x + z * way.z;
      return along > 0 && along < 44 && Math.abs(x * way.z - z * way.x) < ROAD_HALF - 0.4;
    });
  });
  return { count: group.getObjectByName(EXTRAS)?.children.length ?? 0, inTheWay: inTheWay.slice(0, 3) };
}

describe.each(EVERY)('%s in %s', (landmark, theme, id) => {
  const first = {
    high: once(() => {
      const set = atOnce(landmarkStaging(landmark, theme).raise('high'));
      return { own: ownPieces(set.group, id), ...survey(set) };
    }),
    low: once(() => visit(landmark, theme, 'low')),
  };

  it.each(['high', 'low'] as const)('worldSet_on_%s_isTheSamePlaceTwiceAndLeavesNothingBehind', (tier) => {
    const seen = first[tier]();
    const london = LONDON.get(`${landmark} ${tier}`)?.() ?? { draws: 0, triangles: 0 };
    expect(seen.plan.join()).not.toContain('NaN');
    expect(visit(landmark, theme, tier).plan).toEqual(seen.plan);
    expect(seen.left).toEqual([]);
    expect(seen.lights).toBe(0);
    expect(seen.draws).toBeLessThanOrEqual(london.draws + ALLOWANCE[tier].draws);
    expect(seen.triangles).toBeLessThanOrEqual(london.triangles + ALLOWANCE[tier].triangles);
  });

  it('worldSet_ownPieces_keepOffTheRoadsAndAwayFromThePlayer', () => {
    expect(first.high().own.inTheWay).toEqual([]);
  });

  it('worldSky_overIt_isOneThatExists', () => {
    expect(atmosphereNamed(worldSky(landmark, theme))).not.toBe(atmosphereNamed('nowhere'));
  });

  it('worldSet_inItsWorld_hasSomethingLondonHasNot', () => {
    expect(first.high().own.count).toBeGreaterThan(0);
  });
});

it('landmarkStaging_classic_isLondonItself', () => {
  expect(landmarkStaging('bank', 'classic')).toBe(LANDMARKS.bank);
});

it('landmarkStaging_beforeItsWorldArrives_isLondonsUnderTheWorldsOwnSky', () => {
  expect(beforeAnyDownload).toEqual({ sets: LANDMARKS.bank, sky: 'barbie', here: false });
  expect(['classic', ...WORLDS].filter((theme) => !hasWorld(theme))).toEqual([]);
  expect(landmarkStaging('bank', 'barbie')).not.toBe(LANDMARKS.bank);
});

it('landmarkStaging_afterAThemedVisit_leavesLondonAsItWas', () => {
  const before = survey(atOnce(LANDMARKS['kings-cross'].raise('high'))).plan;
  for (const theme of WORLDS) visit('kings-cross', theme, 'high');
  expect(survey(atOnce(LANDMARKS['kings-cross'].raise('high'))).plan).toEqual(before);
});

it('worldSky_ordinaryStreet_isTheWorldsOwn', () => {
  expect(worldSky(null, 'barbie')).toBe('barbie');
  expect(worldSky(null, 'harry-potter')).toBe('harry-potter');
  expect(worldSky(null, 'hunger-games')).toBe('hunger-games');
  expect(worldSky(null, 'toronto')).toBe('toronto');
});

it('worldSky_overATorontoLandmark_isLondonsOwn', () => {
  expect(worldSky('bank', 'toronto')).toBe('bank');
});
