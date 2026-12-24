import type * as THREE from 'three';
import type { Direction, LandmarkScene } from '../core/map-data';
import { BAKER_YAW, buildBakerStreet } from './baker-street';
import { BANK_YAW, buildBank } from './bank';
import { buildBattersea } from './battersea';
import { BOND_YAW, buildBondStreet } from './bond-street';
import { buildBuckinghamPalace } from './buckingham-palace';
import { buildCamdenMarket } from './camden-market';
import { buildChinatown } from './chinatown';
import { buildCoventGarden } from './covent-garden';
import { buildHolborn } from './holborn';
import { buildHydePark } from './hyde-park';
import type { Quadrant } from './intersection';
import { buildKingsCross, KINGS_CROSS_YAW } from './kings-cross';
import { buildLeicesterSquare, LEICESTER_YAW } from './leicester-square';
import { buildLiverpoolStreet, LIVERPOOL_YAW } from './liverpool-street';
import { buildMarylebone } from './marylebone';
import { buildMileEnd, CANAL_YAW } from './mile-end';
import { buildNaturalHistoryMuseum } from './natural-history-museum';
import { buildNottingHill } from './notting-hill';
import { buildOxfordCircus, OXFORD_YAW } from './oxford-circus';
import { buildPiccadillyCircus, PICCADILLY_YAW } from './piccadilly-circus';
import type { QualityTier } from './post-processing';
import { buildRegentsPark } from './regents-park';
import { buildSomersetHouse } from './somerset-house';
import { buildStPauls, ST_PAULS_YAW } from './st-pauls';
import type { Corners } from './street-terraces';
import { BRIDGE_YAW, buildTowerBridge } from './tower-bridge';
import { buildTowerHill, TOWER_HILL_YAW } from './tower-hill';
import { buildTrafalgarSquare } from './trafalgar-square';
import { buildWaterloo, WATERLOO_YAW } from './waterloo';
import { buildWestminster, WESTMINSTER_YAW } from './westminster';

export interface LandmarkScenery {
  group: THREE.Group;
  tick: (t: number, visitSeconds?: number) => void;
  dispose: () => void;
}

export interface LandmarkStaging {
  build: (quality: QualityTier) => LandmarkScenery;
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
}

export const LANDMARKS: Record<LandmarkScene, LandmarkStaging> = {
  'tower-bridge': {
    build: buildTowerBridge,
    view: { yaw: BRIDGE_YAW, pitch: 0.124, height: 6.42 },
    corners: ['NW', 'SW'],
    terracesFrom: null,
    wetRoads: true,
    hidesBeacons: true,
    riverfront: 'west',
    stopShift: { west: 8.45 },
    plate: 'SE1 • 118',
  },
  'somerset-house': {
    build: buildSomersetHouse,
    view: { yaw: Math.PI / 2, pitch: 0.124, height: 2.79 },
    corners: ['NW', 'SW'],
    terracesFrom: 34,
    hidesBeacons: true,
    stopShift: { north: 10, south: 10 },
    plate: 'WC2 • 104',
  },
  battersea: {
    build: buildBattersea,
    view: { yaw: 0, pitch: 0.105, height: 4.9 },
    corners: ['NW', 'NE'],
    terracesFrom: null,
    hidesBeacons: true,
    stopShift: { west: 11, east: 11 },
    wetRoads: true,
    plate: 'SW11 • 192',
  },
  'notting-hill': {
    build: buildNottingHill,
    view: { yaw: -Math.PI / 2, pitch: 0.173, height: 1.46 },
    corners: ['NE', 'SE'],
    terracesFrom: 42,
    turns: { along: 42, out: 48 },
    hidesBeacons: true,
    stopShift: { north: 10, south: 10 },
  },
  'natural-history-museum': {
    build: buildNaturalHistoryMuseum,
    view: { yaw: 0, pitch: 0.235, height: 1.83 },
    corners: ['NW', 'NE'],
    terracesFrom: 23.5,
    hidesBeacons: true,
    stopShift: { east: 12, west: 12 },
    stationSides: { west: 1 },
  },
  chinatown: {
    build: buildChinatown,
    view: { yaw: Math.PI / 2, pitch: 0.196, height: 1.55 },
    corners: ['NW', 'SW'],
    terracesFrom: 54,
    wetRoads: true,
    hidesBeacons: true,
    stopShift: { north: 10, south: 10 },
    plate: 'W1 • 70',
  },
  'hyde-park': {
    build: buildHydePark,
    view: { yaw: -Math.PI / 2, pitch: 0.021, height: 3.16 },
    corners: ['NE', 'SE'],
    terracesFrom: null,
    hidesBeacons: true,
    stopShift: { north: 10, south: 10 },
  },
  'buckingham-palace': {
    build: buildBuckinghamPalace,
    view: { yaw: Math.PI / 2, pitch: 0.192, height: 1.83 },
    corners: ['NW', 'SW'],
    terracesFrom: 46,
    turns: { along: 53, out: 38 },
    wetRoads: true,
    hidesBeacons: true,
    stopShift: { north: 11, south: 11 },
    plate: 'SW1 • 102',
  },
  'trafalgar-square': {
    build: buildTrafalgarSquare,
    view: { yaw: Math.PI, pitch: 0.254, height: 2.18 },
    corners: ['SW', 'SE'],
    terracesFrom: 42,
    turns: { along: 42, out: 41 },
    wetRoads: true,
    hidesBeacons: true,
    stopShift: { east: 12, west: 12 },
    plate: 'WC2 • 87',
  },
  'covent-garden': {
    build: buildCoventGarden,
    view: { yaw: 0, pitch: 0.165, height: 1.8 },
    corners: ['NW', 'NE'],
    terracesFrom: 29,
    turns: { along: 29, out: 29.5 },
    wetRoads: true,
    hidesBeacons: true,
    stopShift: { east: 9, west: 9 },
    plate: 'WC2 • 88',
  },
  'camden-market': {
    build: buildCamdenMarket,
    view: { yaw: 0, pitch: 0.12, height: 1.67 },
    corners: ['NW', 'NE'],
    terracesFrom: 25,
    turns: { along: 46, out: 48 },
    wetRoads: true,
    hidesBeacons: true,
    stopShift: { east: 9, west: 9 },
    plate: 'NW1 • 14',
  },
  westminster: {
    build: buildWestminster,
    view: { yaw: WESTMINSTER_YAW, pitch: 0.216, height: 5.25 },
    corners: ['NE', 'SE'],
    terracesFrom: null,
    wetRoads: true,
    hidesBeacons: true,
    riverfront: 'east',
    stopShift: { east: 8.45 },
    plate: 'SW1 • 115',
  },
  'mile-end': {
    build: buildMileEnd,
    view: { yaw: CANAL_YAW, pitch: 0.045, height: 5.4 },
    corners: ['NW'],
    terracesFrom: null,
    stationSides: { north: 1 },
    wetRoads: true,
    hidesBeacons: true,
    plate: 'E3 • 111',
  },
  marylebone: {
    build: buildMarylebone,
    view: { yaw: Math.PI / 2, pitch: 0.211, height: 1.88 },
    corners: ['NW', 'SW'],
    terracesFrom: 26,
    turns: { along: 28, out: 45 },
    wetRoads: true,
    hidesBeacons: true,
    plate: 'W1 • 3',
  },
  holborn: {
    build: buildHolborn,
    view: { yaw: Math.PI, pitch: 0.213, height: 2.12 },
    corners: ['SE', 'SW'],
    terracesFrom: 28,
    wetRoads: true,
    hidesBeacons: true,
    plate: 'WC • 199',
  },
  'bond-street': {
    build: buildBondStreet,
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
    build: buildWaterloo,
    view: { yaw: WATERLOO_YAW, pitch: 0.136, height: 5.42 },
    corners: ['SE'],
    terracesFrom: null,
    wetRoads: true,
    hidesBeacons: true,
    plate: 'SE • 165',
    stopShift: { south: 12 },
  },
  'liverpool-street': {
    build: buildLiverpoolStreet,
    view: { yaw: LIVERPOOL_YAW, pitch: 0.31 },
    corners: ['SE'],
    terracesFrom: 39,
    stopShift: { south: 7 },
    wetRoads: true,
    hidesBeacons: true,
    plate: 'EC • 159',
    swapLanes: 'east',
  },
  bank: {
    build: buildBank,
    view: { yaw: BANK_YAW, pitch: 0.222 },
    corners: ['NW'],
    terracesFrom: 36,
    wetRoads: true,
    hidesBeacons: true,
    plate: 'EC • 153',
    swapLanes: 'north',
  },
  'st-pauls': {
    build: buildStPauls,
    view: { yaw: ST_PAULS_YAW, pitch: 0.33 },
    corners: ['SW'],
    terracesFrom: 40,
    wetRoads: true,
    hidesBeacons: true,
    plate: 'SP • 140',
  },
  'tower-hill': {
    build: buildTowerHill,
    view: { yaw: TOWER_HILL_YAW, pitch: 0.267 },
    corners: ['NW', 'SW'],
    terracesFrom: 38,
    turns: { along: 47, out: 57 },
    wetRoads: true,
    hidesBeacons: true,
    plate: 'TH • 128',
  },
  'leicester-square': {
    build: buildLeicesterSquare,
    view: { yaw: LEICESTER_YAW, pitch: 0.17 },
    corners: ['SW'],
    terracesFrom: 29,
    wetRoads: true,
    hidesBeacons: true,
    plate: 'LS • 89',
  },
  'piccadilly-circus': {
    build: buildPiccadillyCircus,
    view: { yaw: PICCADILLY_YAW, pitch: 0.245 },
    corners: ['NW'],
    terracesFrom: 35,
    wetRoads: true,
    hidesBeacons: true,
    stopShift: { north: 6 },
    plate: 'PC • 79',
  },
  'oxford-circus': {
    build: buildOxfordCircus,
    view: { yaw: OXFORD_YAW, pitch: 0.225 },
    corners: ['SE'],
    wetRoads: true,
    hidesBeacons: true,
    stopShift: { south: 6 },
    plate: 'OC • 67',
    swapLanes: 'south',
  },
  'baker-street': {
    build: buildBakerStreet,
    view: { yaw: BAKER_YAW, pitch: 0.18 },
    corners: ['NE'],
    wetRoads: true,
    hidesBeacons: true,
    stopShift: { east: 2.1 },
    plate: 'BS • 13',
  },
  'regents-park': {
    build: buildRegentsPark,
    view: { yaw: Math.PI / 2, pitch: 0.11 },
    corners: ['NW', 'SW'],
    terracesFrom: null,
  },
  'kings-cross': {
    build: buildKingsCross,
    view: { yaw: KINGS_CROSS_YAW, pitch: 0.225 },
    corners: ['NW'],
    terracesFrom: 38,
    wetRoads: true,
    hidesBeacons: true,
    plate: 'KX • 46',
    swapLanes: 'west',
  },
};
