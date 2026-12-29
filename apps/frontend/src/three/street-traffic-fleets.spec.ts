import * as THREE from 'three';
import { StreetKit } from './street-kit';
import { FLEETS, type Fleet, LONDON_FLEET } from './street-traffic-fleets';
import { TrafficWorks } from './street-traffic-works';

const WORLDS: [string, Fleet][] = [['classic', LONDON_FLEET]];
for (const [world, fleet] of Object.entries(FLEETS)) if (fleet) WORLDS.push([world, fleet]);
const KINDS = ['cab', 'bus', 'van'] as const;

function built(fleet: Fleet, kind: (typeof KINDS)[number], fine: boolean) {
  const kit = new StreetKit();
  fleet[kind](new TrafficWorks(kit, fine));
  const box = new THREE.Box3();
  let triangles = 0;
  for (const [, batch] of kit.layers) {
    const geometry = batch.geometry();
    geometry.computeBoundingBox();
    if (geometry.boundingBox) box.union(geometry.boundingBox);
    triangles += (geometry.index?.count ?? geometry.attributes.position.count) / 3;
  }
  return { kit, box, triangles };
}

it('fleets_everyWorld_hasItsOwn', () => {
  expect(WORLDS.map(([world]) => world)).toEqual(['classic', 'harry-potter', 'barbie', 'hunger-games', 'toronto']);
});

describe.each(WORLDS)('%s', (world, fleet) => {
  it.each(KINDS)('traffic_%s_isDrawnOnTheTwoLayersThatPassBy', (kind) => {
    for (const fine of [true, false])
      expect(
        [...built(fleet, kind, fine).kit.layers.keys()].every((layer) => layer === 'solid' || layer === 'glow')
      ).toBe(true);
  });

  it.each(KINDS)('traffic_%s_standsOnTheRoadAndKeepsToItsLane', (kind) => {
    for (const fine of [true, false]) {
      const { min, max } = built(fleet, kind, fine).box;
      expect(min.y).toBeGreaterThan(-0.06);
      expect(min.y).toBeLessThan(world === 'hunger-games' && kind === 'bus' ? 0.75 : 0.02);
      expect(Math.max(max.x, -min.x)).toBeLessThan(1.75);
      expect(max.z - min.z).toBeLessThan(kind === 'bus' ? 16 : 6.4);
    }
  });

  it.each(KINDS)('traffic_%s_staysWithinItsBudget', (kind) => {
    expect(built(fleet, kind, true).triangles).toBeLessThan(3400);
    expect(built(fleet, kind, false).triangles).toBeLessThan(1200);
  });
});

it.each(KINDS)('fleets_%s_hasAnOutlineOfItsOwnInEveryWorld', (kind) => {
  const outlines = WORLDS.map(([, fleet]) => {
    const size = built(fleet, kind, true).box.getSize(new THREE.Vector3());
    return `${size.y.toFixed(1)} ${size.z.toFixed(1)}`;
  });
  expect(new Set(outlines).size).toBe(WORLDS.length);
});

it.each(WORLDS.flatMap(([world, fleet]) => (['cab', 'van'] as const).map((kind) => [world, kind, fleet] as const)))(
  'traffic_%s_%s_standsOnWheelsInFrontAndBehind',
  (_world, kind, fleet) => {
    for (const fine of [true, false]) {
      const { position } = built(fleet, kind, fine).kit.layer('solid').geometry().attributes;
      const touching: number[] = [];
      for (let i = 0; i < position.count; i++) if (position.getY(i) < 0.06) touching.push(position.getZ(i));
      expect(Math.min(...touching)).toBeLessThan(-0.6);
      expect(Math.max(...touching)).toBeGreaterThan(0.6);
    }
  }
);

class Glazier extends TrafficWorks {
  readonly panes: THREE.Vector3[][] = [];

  override lay(layer: 'solid' | 'glow', colour: Parameters<TrafficWorks['lay']>[1], geometry: THREE.BufferGeometry) {
    if (this.glazing) {
      const flat = geometry.index ? geometry.toNonIndexed() : geometry;
      const { position } = flat.attributes;
      for (let i = 0; i < position.count; i += 3)
        this.panes.push([0, 1, 2].map((k) => new THREE.Vector3().fromBufferAttribute(position, i + k)));
    }
    super.lay(layer, colour, geometry);
  }

  override glass(...args: Parameters<TrafficWorks['glass']>) {
    this.glazing = true;
    super.glass(...args);
    this.glazing = false;
  }

  private glazing = false;
}

it.each(WORLDS.flatMap(([world, fleet]) => KINDS.map((kind) => [world, kind, fleet] as const)))(
  'traffic_%s_%s_showsItsPanesWholeOnAPhone',
  (_world, kind, fleet) => {
    const kit = new StreetKit();
    const works = new Glazier(kit, false);
    fleet[kind](works);
    const body = new THREE.Mesh(kit.layer('solid').geometry());
    const ray = new THREE.Raycaster();
    const out = new THREE.Triangle();
    const normal = new THREE.Vector3();
    const covered: string[] = [];
    for (const corners of works.panes) {
      const middle = out.setFromPointsAndIndices(corners, 0, 1, 2).getMidpoint(new THREE.Vector3());
      out.getNormal(normal);
      for (const corner of corners) {
        const spot = middle.clone().lerp(corner, 0.7);
        ray.set(spot.clone().addScaledVector(normal, 0.15), normal.clone().negate());
        if ((ray.intersectObject(body)[0]?.distance ?? 1) < 0.148)
          covered.push(
            spot
              .toArray()
              .map((at) => at.toFixed(2))
              .join(' ')
          );
      }
    }
    expect(covered).toEqual([]);
  }
);
