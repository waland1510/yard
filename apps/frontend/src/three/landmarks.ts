import type * as THREE from 'three';
import type { Direction, LandmarkScene } from '../core/map-data';
import { BAKER_YAW, raiseBakerStreet } from './baker-street';
import { BANK_YAW, raiseBank } from './bank';
import { raiseBattersea } from './battersea';
import { BOND_YAW, raiseBondStreet } from './bond-street';
import { raiseBuckinghamPalace } from './buckingham-palace';
import { raiseCamdenMarket } from './camden-market';
import { raiseChinatown } from './chinatown';
import { raiseCoventGarden } from './covent-garden';
import { raiseHolborn } from './holborn';
import { raiseHydePark } from './hyde-park';
import type { Steps } from './in-turns';
import type { Quadrant } from './intersection';
import { KINGS_CROSS_YAW, raiseKingsCross } from './kings-cross';
import { LEICESTER_YAW, raiseLeicesterSquare } from './leicester-square';
import { LIVERPOOL_YAW, raiseLiverpoolStreet, TRACK_BEDS } from './liverpool-street';
import { raiseMarylebone } from './marylebone';
import { CANAL_YAW, raiseMileEnd } from './mile-end';
import { raiseNaturalHistoryMuseum } from './natural-history-museum';
import { raiseNottingHill } from './notting-hill';
import { OXFORD_YAW, raiseOxfordCircus } from './oxford-circus';
import { bankHeight } from './park-bank';
import { PICCADILLY_YAW, raisePiccadillyCircus } from './piccadilly-circus';
import type { QualityTier } from './post-processing';
import { raiseRegentsPark } from './regents-park';
import { raiseSomersetHouse } from './somerset-house';
import { raiseStPauls, ST_PAULS_YAW } from './st-pauls';
import { type Limit, onBothSides, through } from './street-limits';
import type { Corners } from './street-terraces';
import { BRIDGE_YAW, raiseTowerBridge } from './tower-bridge';
import { raiseTowerHill, TOWER_HILL_YAW } from './tower-hill';
import { raiseTrafalgarSquare } from './trafalgar-square';
import { raiseWaterloo, WATERLOO_YAW } from './waterloo';
import { raiseWestminster, WESTMINSTER_YAW } from './westminster';

export interface LandmarkScenery {
  group: THREE.Group;
  tick: (t: number, visitSeconds?: number) => void;
  dispose: () => void;
}

export interface LandmarkStaging {
  raise: (quality: QualityTier) => Steps<LandmarkScenery>;
  view: { yaw: number; pitch: number; height?: number };
  corners: readonly Quadrant[];
  /** Where terraces resume along an arm beside the scene. `null` leaves that side open. */
  terracesFrom?: number | null;
  turns?: Corners;
  /** A landmark with its own waterfront supplies the water and quay for this ferry. */
  riverfront?: Direction;
  wetRoads?: boolean;
  hidesBeacons?: boolean;
  /** Keep station houses on one side of an arm to leave the opposite bank clear. */
  stationSides?: Partial<Record<Direction, 1 | -1>>;
  stopShift?: Partial<Record<Direction, number>>;
  /** Number plate for the evening traffic; daytime scenes leave the vehicles as they are. */
  plate?: string;
  /** The arm whose two vehicles trade lanes so the cab and the bus frame the scene. */
  swapLanes?: Direction;
  limits?: readonly Limit[];
  parapet?: number;
  reach?: number;
}

export const LANDMARKS: Record<LandmarkScene, LandmarkStaging> = {
  'tower-bridge': {
    raise: raiseTowerBridge,
    view: { yaw: BRIDGE_YAW, pitch: 0.124, height: 6.42 },
    corners: ['NW', 'SW'],
    terracesFrom: null,
    wetRoads: true,
    hidesBeacons: true,
    riverfront: 'west',
    stopShift: { west: 8.45 },
    plate: 'SE1 • 118',
    limits: onBothSides('z', { line: through(-8.4, 39.4, -13.7, 39.4) }),
  },
  'somerset-house': {
    raise: raiseSomersetHouse,
    view: { yaw: Math.PI / 2, pitch: 0.124, height: 2.79 },
    corners: ['NW', 'SW'],
    terracesFrom: 34,
    hidesBeacons: true,
    stopShift: { north: 10, south: 10 },
    plate: 'WC2 • 104',
    limits: onBothSides('z', { line: through(-6.2, 25.9, -8.9, 34, -9.8, 34.2) }),
  },
  battersea: {
    raise: raiseBattersea,
    view: { yaw: 0, pitch: 0.105, height: 4.9 },
    corners: ['NW', 'NE'],
    terracesFrom: null,
    hidesBeacons: true,
    stopShift: { west: 11, east: 11 },
    wetRoads: true,
    plate: 'SW11 • 192',
    parapet: 6.78,
  },
  'notting-hill': {
    raise: raiseNottingHill,
    view: { yaw: -Math.PI / 2, pitch: 0.173, height: 1.46 },
    corners: ['NE', 'SE'],
    terracesFrom: 42,
    turns: { along: 42, out: 48, shut: { across: { north: 33.2, south: 33.2 }, from: 27.4, tall: 2.6 } },
    hidesBeacons: true,
    stopShift: { north: 10, south: 10 },
    limits: onBothSides('z', { line: through(8.4, 39.4, 19.5, 39.4, 19.5, 33.3) }),
  },
  'natural-history-museum': {
    raise: raiseNaturalHistoryMuseum,
    view: { yaw: 0, pitch: 0.235, height: 1.83 },
    corners: ['NW', 'NE'],
    terracesFrom: 23.5,
    hidesBeacons: true,
    stopShift: { east: 12, west: 12 },
    stationSides: { west: 1 },
    limits: onBothSides('x', { line: through(24, -6.4, 24, -10.2, 15.6, -10.2) }),
    reach: 46,
  },
  chinatown: {
    raise: raiseChinatown,
    view: { yaw: Math.PI / 2, pitch: 0.196, height: 1.55 },
    corners: ['NW', 'SW'],
    terracesFrom: 54,
    wetRoads: true,
    hidesBeacons: true,
    stopShift: { north: 10, south: 10 },
    plate: 'W1 • 70',
    limits: [...onBothSides('z', { line: through(-8.4, 39.4, -14, 39.4) }), { line: through(-39.4, -7.7, -39.4, 7.7) }],
  },
  'hyde-park': {
    raise: raiseHydePark,
    view: { yaw: -Math.PI / 2, pitch: 0.021, height: 3.16 },
    corners: ['NE', 'SE'],
    terracesFrom: null,
    hidesBeacons: true,
    stopShift: { north: 10, south: 10 },
    limits: onBothSides(
      'z',
      {
        line: through(6.4, 39.4, 41, 39.4, 41, 15.5),
        of: 'hedge',
        only: 'high',
        ground: (x, z) => bankHeight(z, -x),
      },
      { line: through(41, 28.3, 41, 15.5), of: 'hedge', only: 'low', ground: () => 0.5 }
    ),
    reach: 43,
  },
  'buckingham-palace': {
    raise: raiseBuckinghamPalace,
    view: { yaw: Math.PI / 2, pitch: 0.192, height: 1.83 },
    corners: ['NW', 'SW'],
    terracesFrom: 46,
    turns: { along: 53, out: 38 },
    wetRoads: true,
    hidesBeacons: true,
    stopShift: { north: 11, south: 11 },
    plate: 'SW1 • 102',
    limits: onBothSides('z', { line: through(-8.4, 39.4, -43.4, 39.4), of: 'hedge' }),
    reach: 47,
  },
  'trafalgar-square': {
    raise: raiseTrafalgarSquare,
    view: { yaw: Math.PI, pitch: 0.254, height: 2.18 },
    corners: ['SW', 'SE'],
    terracesFrom: 42,
    turns: { along: 42, out: 41 },
    wetRoads: true,
    hidesBeacons: true,
    stopShift: { east: 12, west: 12 },
    plate: 'WC2 • 87',
    limits: onBothSides(
      'x',
      { line: through(39.4, 8.4, 42.2, 8.8, 43, 9.8) },
      { line: through(41.9, 16.3, 45.1, 19.7), only: 'low' },
      { line: through(45, 42, 45, 43.4), only: 'low' }
    ),
    reach: 47,
  },
  'covent-garden': {
    raise: raiseCoventGarden,
    view: { yaw: 0, pitch: 0.165, height: 1.8 },
    corners: ['NW', 'NE'],
    terracesFrom: 29,
    turns: { along: 29, out: 29.5 },
    wetRoads: true,
    hidesBeacons: true,
    stopShift: { east: 9, west: 9 },
    plate: 'WC2 • 88',
    limits: onBothSides(
      'x',
      { line: through(22.8, -24.6, 29.2, -24.6) },
      { line: through(29.1, -17.2, 29.1, -31.1), only: 'low' },
      { line: through(29.7, -29.3, 29.7, -31.1), only: 'high' }
    ),
  },
  'camden-market': {
    raise: raiseCamdenMarket,
    view: { yaw: 0, pitch: 0.12, height: 1.67 },
    corners: ['NW', 'NE'],
    terracesFrom: 25,
    turns: { along: 46, out: 48 },
    wetRoads: true,
    hidesBeacons: true,
    stopShift: { east: 9, west: 9 },
    plate: 'NW1 • 14',
    limits: onBothSides('x', { line: through(25.9, -16.2, 25.9, -18.6) }),
  },
  westminster: {
    raise: raiseWestminster,
    view: { yaw: WESTMINSTER_YAW, pitch: 0.216, height: 5.25 },
    corners: ['NE', 'SE'],
    terracesFrom: null,
    wetRoads: true,
    hidesBeacons: true,
    riverfront: 'east',
    stopShift: { east: 8.45 },
    plate: 'SW1 • 115',
    limits: [{ line: through(8.4, -39.4, 13.7, -39.4) }, { line: through(8.4, 39.4, 13.7, 39.4), road: 'south' }],
  },
  'mile-end': {
    raise: raiseMileEnd,
    view: { yaw: CANAL_YAW, pitch: 0.045, height: 5.4 },
    corners: ['NW'],
    terracesFrom: null,
    stationSides: { north: 1 },
    wetRoads: true,
    hidesBeacons: true,
    plate: 'E3 • 111',
    limits: [
      { line: through(-7.4, -36.5, -7.4, -34.8), only: 'high' },
      { line: through(-36.5, -7.4, -34.8, -7.4), only: 'high' },
    ],
  },
  marylebone: {
    raise: raiseMarylebone,
    view: { yaw: Math.PI / 2, pitch: 0.211, height: 1.88 },
    corners: ['NW', 'SW'],
    terracesFrom: 26,
    turns: { along: 28, out: 45, shut: { across: { north: 23.3, south: 20.3 }, from: 15.4, tall: 7.4 } },
    wetRoads: true,
    hidesBeacons: true,
    plate: 'W1 • 3',
    limits: [{ line: through(-15.3, -23.3, -15.3, -26.3) }, { line: through(-15.3, 20.3, -15.3, 26.3) }],
  },
  holborn: {
    raise: raiseHolborn,
    view: { yaw: Math.PI, pitch: 0.213, height: 2.12 },
    corners: ['SE', 'SW'],
    terracesFrom: 28,
    wetRoads: true,
    hidesBeacons: true,
    plate: 'WC • 199',
    limits: onBothSides(
      'x',
      { line: through(28.2, 9.8, 18.7, 7.6) },
      { line: through(15.4, 24.2, 15.4, 43, 6.8, 43), of: 'hedge', only: 'high' }
    ),
    reach: 44,
  },
  'bond-street': {
    raise: raiseBondStreet,
    view: { yaw: BOND_YAW, pitch: 0.204 },
    corners: ['NE'],
    terracesFrom: 42,
    wetRoads: true,
    hidesBeacons: true,
    plate: 'W1 • 185',
    stopShift: { east: 12 },
    swapLanes: 'east',
  },
  waterloo: {
    raise: raiseWaterloo,
    view: { yaw: WATERLOO_YAW, pitch: 0.136, height: 5.42 },
    corners: ['SE'],
    terracesFrom: null,
    wetRoads: true,
    hidesBeacons: true,
    plate: 'SE • 165',
    stopShift: { south: 12 },
    parapet: 7.05,
  },
  'liverpool-street': {
    raise: raiseLiverpoolStreet,
    view: { yaw: LIVERPOOL_YAW, pitch: 0.31 },
    corners: ['SE'],
    terracesFrom: 39,
    stopShift: { south: 7 },
    wetRoads: true,
    hidesBeacons: true,
    plate: 'EC • 159',
    swapLanes: 'east',
    limits: [{ line: through(8.2, 30.7, 8.2, 39.4) }, { line: through(30.7, 8.2, 39.4, 8.2) }, ...TRACK_BEDS],
    reach: 47,
  },
  bank: {
    raise: raiseBank,
    view: { yaw: BANK_YAW, pitch: 0.222 },
    corners: ['NW'],
    terracesFrom: 36,
    wetRoads: true,
    hidesBeacons: true,
    plate: 'EC • 153',
    swapLanes: 'north',
  },
  'st-pauls': {
    raise: raiseStPauls,
    view: { yaw: ST_PAULS_YAW, pitch: 0.33 },
    corners: ['SW'],
    terracesFrom: 40,
    wetRoads: true,
    hidesBeacons: true,
    plate: 'SP • 140',
    limits: [{ line: through(-40.2, 14.3, -35.8, 14.3) }, { line: through(-14.3, 35.8, -14.3, 40.3) }],
  },
  'tower-hill': {
    raise: raiseTowerHill,
    view: { yaw: TOWER_HILL_YAW, pitch: 0.267 },
    corners: ['NW', 'SW'],
    terracesFrom: 38,
    turns: { along: 47, out: 57 },
    wetRoads: true,
    hidesBeacons: true,
    plate: 'TH • 128',
    limits: onBothSides('z', { line: through(-9.6, 36.7, -9.6, 38.4) }),
  },
  'leicester-square': {
    raise: raiseLeicesterSquare,
    view: { yaw: LEICESTER_YAW, pitch: 0.17 },
    corners: ['SW'],
    terracesFrom: 29,
    wetRoads: true,
    hidesBeacons: true,
    plate: 'LS • 89',
  },
  'piccadilly-circus': {
    raise: raisePiccadillyCircus,
    view: { yaw: PICCADILLY_YAW, pitch: 0.245 },
    corners: ['NW'],
    terracesFrom: 35,
    wetRoads: true,
    hidesBeacons: true,
    stopShift: { north: 6 },
    plate: 'PC • 79',
    limits: [
      { line: through(-8.2, -33.4, -8.2, -35.1, -9.8, -35.1), only: 'high' },
      { line: through(-33.4, -8.7, -35.1, -8.7, -35.1, -9.8), only: 'high' },
    ],
  },
  'oxford-circus': {
    raise: raiseOxfordCircus,
    view: { yaw: OXFORD_YAW, pitch: 0.225 },
    corners: ['SE'],
    wetRoads: true,
    hidesBeacons: true,
    stopShift: { south: 6 },
    plate: 'OC • 67',
    swapLanes: 'south',
    limits: [{ line: through(8, 22.7, 8, 24.3, 9.8, 24.3) }, { line: through(22.7, 8, 24.3, 8, 24.3, 9.8) }],
  },
  'baker-street': {
    raise: raiseBakerStreet,
    view: { yaw: BAKER_YAW, pitch: 0.18 },
    corners: ['NE'],
    wetRoads: true,
    hidesBeacons: true,
    stopShift: { east: 2.1 },
    plate: 'BS • 13',
  },
  'regents-park': {
    raise: raiseRegentsPark,
    view: { yaw: Math.PI / 2, pitch: 0.11 },
    corners: ['NW', 'SW'],
    terracesFrom: null,
    limits: [
      ...onBothSides('z', { line: through(-8.4, 39.4, -9.75, 39.4) }),
      { line: through(-10, -38.4, -38.4, -38.4, -38.4, 38.4, -10, 38.4), of: 'hedge', only: 'low' },
    ],
  },
  'kings-cross': {
    raise: raiseKingsCross,
    view: { yaw: KINGS_CROSS_YAW, pitch: 0.225 },
    corners: ['NW'],
    terracesFrom: 38,
    wetRoads: true,
    hidesBeacons: true,
    plate: 'KX • 46',
    swapLanes: 'west',
    limits: [{ line: through(-8.4, -31.4, -8.4, -39.4) }, { line: through(-31.4, -8.4, -39.4, -8.4) }],
  },
};
