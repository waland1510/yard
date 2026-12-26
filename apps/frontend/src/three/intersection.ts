import * as THREE from 'three';
import type { LandmarkScene } from '../core/map-data';
import type { TimeOfYear } from '../core/seasons';
import { DIRECTION_FORWARD, type Direction } from './directions';
import type { DistrictLook } from './district-look';
import { LOOKS } from './district-looks';
import { buildDistrictStreet } from './district-street';
import { districtFor } from './districts';
import { growIn } from './foliage-season';
import { finishLandmark } from './landmark-finish';
import { buildStop, type StopKind } from './london-stops';
import { mergeStatic } from './merge-static';
import type { QualityTier } from './post-processing';
import { buildStreetLife, isThemedScene } from './street-life';
import { neighbourhoodLook, SOAKED } from './street-look';
import { reflectsStreet } from './street-mirror';
import { ALL_DIRS, quadrantAt, ROAD_HALF } from './street-plan';
import { landmarkLook, THEME_LOOKS } from './theme-looks';
import { wetLandmark, wetUniforms } from './wet-ground';
import { landmarkStaging, worldSky } from './worlds';

export interface IntersectionBuild {
  group: THREE.Group;
  exitAnchors: Record<Direction, THREE.Vector3>;
  tick: (t: number, visitSeconds?: number) => void;
  dispose: () => void;
}

export { DIRECTION_FORWARD, type Direction } from './directions';
export { BUILDING_LINE, type Quadrant, quadrantAt } from './street-plan';

export interface StreetOptions {
  theme?: string;
  quality?: QualityTier;
  /** How many vehicles are parked here: the fuller the road, the fewer people. */
  parked?: number;
  /** Fill the pavements. Left off for the cameras that stage a scene of their own. */
  life?: boolean;
  wet?: boolean;
  /** How the trees and the decorations look, in the worlds that have seasons. */
  time?: TimeOfYear | null;
}

function lookAt(
  nodeId: number,
  theme: string,
  landmark: LandmarkScene | null,
  wet: boolean
): { name: string; look: DistrictLook } {
  if (landmark)
    return { name: landmark, look: landmarkLook(theme, worldSky(landmark, theme)) ?? neighbourhoodLook(landmark, wet) };
  const district = districtFor(nodeId, theme);
  if (district) return { name: district, look: LOOKS[district] };
  return { name: theme, look: THEME_LOOKS[theme] ?? LOOKS.bloomsbury };
}

export function buildIntersection(
  scene: THREE.Scene,
  nodeId: number,
  activeDirections: ReadonlySet<Direction> = new Set(ALL_DIRS),
  riverDirections: ReadonlySet<Direction> = new Set(),
  stopsByDirection: Partial<Record<Direction, StopKind>> = {},
  stations: readonly { x: number; z: number }[] = [],
  landmark: LandmarkScene | null = null,
  { theme = 'classic', quality = 'high', life = false, parked = 0, wet: soaked, time = null }: StreetOptions = {}
): IntersectionBuild {
  const group = new THREE.Group();
  group.name = `intersection-${nodeId}`;

  const staging = landmark ? landmarkStaging(landmark, theme) : null;
  const rained = time?.season !== 'winter' && (soaked ?? staging?.wetRoads ?? false);
  const scenery = growIn(time, () => staging?.build(quality));
  if (scenery) {
    finishLandmark(scenery.group, quality);
    group.add(scenery.group);
    if (rained && quality === 'high') {
      const wet = wetUniforms(nodeId);
      wetLandmark(scenery.group, wet, SOAKED);
      reflectsStreet(scenery.group, wet);
    }
  }

  const roads = ALL_DIRS.filter((dir) => activeDirections.has(dir) && !riverDirections.has(dir));
  const rivers = new Set(ALL_DIRS.filter((dir) => activeDirections.has(dir) && riverDirections.has(dir)));
  const { name, look } = lookAt(nodeId, theme, landmark, rained);
  const street = growIn(time, () =>
    buildDistrictStreet({
      nodeId,
      look,
      name,
      roads,
      rivers,
      stations,
      quality,
      set: staging ?? undefined,
    })
  );
  group.add(street.group);

  const crowd =
    life && !landmark
      ? buildStreetLife({
          nodeId,
          scene: districtFor(nodeId, theme) ?? (isThemedScene(theme) ? theme : 'harry-potter'),
          plan: {
            roads,
            rivers,
            stations: new Set(stations.map(({ x, z }) => quadrantAt(x, z))),
            stops: stopsByDirection,
            sideStreets: true,
          },
          quality,
          parked,
        })
      : null;
  if (crowd) group.add(crowd.group);

  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];
  const addGeo = <T extends THREE.BufferGeometry>(geometry: T) => {
    geometries.push(geometry);
    return geometry;
  };
  const addMat = <T extends THREE.Material>(material: T) => {
    materials.push(material);
    return material;
  };
  for (const dir of ALL_DIRS) {
    const kind = stopsByDirection[dir];
    // The station house placed by game.tsx is the underground stop.
    if (!kind || kind === 'underground') continue;
    const stop = buildStop(kind, nodeId, dir, addGeo, addMat, textures, quality === 'high', theme);
    stop.position.addScaledVector(DIRECTION_FORWARD[dir], staging?.stopShift?.[dir] ?? 0);
    group.add(stop);
  }

  const exitAnchors: Record<Direction, THREE.Vector3> = {
    north: new THREE.Vector3(2.4, 0, -ROAD_HALF - 2),
    south: new THREE.Vector3(-2.4, 0, ROAD_HALF + 2),
    east: new THREE.Vector3(ROAD_HALF + 2, 0, 2.4),
    west: new THREE.Vector3(-ROAD_HALF - 2, 0, -2.4),
  };

  const kept: ReadonlySet<THREE.Object3D | undefined> = new Set([scenery?.group, street.group, crowd?.group]);
  const merged = mergeStatic(group, (part) => kept.has(part));
  geometries.push(...merged.map(({ geometry }) => geometry));
  scene.add(group);

  return {
    group,
    exitAnchors,
    tick: (t, visitSeconds) => {
      scenery?.tick(t, visitSeconds);
      street.tick(t);
      crowd?.tick(t);
    },
    dispose: () => {
      scene.remove(group);
      scenery?.dispose();
      street.dispose();
      crowd?.dispose();
      for (const each of [...geometries, ...materials, ...textures]) each.dispose();
    },
  };
}
