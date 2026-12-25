import * as THREE from 'three';
import { type CityLook, type CityStage, LONDON_STREETS } from '../city-look';
import { CITY_HAZE_RANGE } from '../night-scale';
import { glowTexture } from '../night-sky';
import { makeRng } from '../rng';
import { raiseAir } from './film-air';
import { raiseCastle } from './film-castle';
import { raiseDeep } from './film-deep';
import { raiseForest } from './film-forest';
import { raiseGlow } from './film-glow';
import { duskSky, raiseHeavens } from './film-heavens';
import { crookedHouses } from './film-houses';
import { raiseHuts } from './film-huts';
import { layLanes } from './film-lanes';
import { raiseManors, raiseMill } from './film-manors';
import { raiseRailway, tunnelMouth } from './film-railway';
import { raiseRooftops } from './film-rooftops';
import { raiseLandmarks, raiseOrrery } from './film-sights';
import { CLEARINGS, GROUND } from './film-site';
import { Smoke } from './film-smoke';
import { Stonework, stoneMaterial } from './film-stonework';

const DUSK = 0x4a3668;

const MOONLIGHT = new THREE.Vector3(0.62, 0.55, 0.56).normalize();

function raise(stage: CityStage) {
  const { group, plan, keep } = stage;
  const stone = stoneMaterial(DUSK);
  const [works, smoke] = [new Stonework(makeRng(0x57)), new Smoke()];
  raiseCastle(works);
  tunnelMouth(works);
  raiseLandmarks(works, smoke);
  if (plan) raiseManors(works, smoke, plan.sights);
  const landmarks = new THREE.Mesh(works.finish(MOONLIGHT), stone);
  landmarks.name = 'stonework';
  const lanes = plan ? layLanes(plan.roads, WIZARDING_CITY.paint) : null;
  if (lanes) group.add(lanes);
  group.add(landmarks);
  raiseHeavens(stage, DUSK);
  raiseForest(stage, plan ? 21000 : 9000, plan ? 4 : 3);
  if (!plan) raiseRooftops(stage);
  const moving = [
    raiseDeep(stage, stone, MOONLIGHT, WIZARDING_CITY.paint),
    raiseOrrery(stage, stone, MOONLIGHT),
    raiseMill(stage, stone, MOONLIGHT, plan?.sights ?? []),
    raiseGlow(stage, DUSK),
    raiseHuts(stage, stone, MOONLIGHT),
    raiseRailway(stage, stone, MOONLIGHT, DUSK),
    raiseAir(stage, plan !== null),
  ];
  const plumes = smoke.finish(keep(glowTexture()));
  group.add(plumes);
  return (t: number) => {
    if (lanes) lanes.material.uniforms.time.value = t;
    plumes.material.uniforms.time.value = t;
    for (const move of moving) move?.(t);
  };
}

export const WIZARDING_CITY: CityLook = {
  paint: {
    haze: DUSK,
    hazeRange: CITY_HAZE_RANGE,
    ground: { fine: GROUND, plain: 0x141322 },
    shade: [
      [0.055, 0.048, 0.08],
      [0.19, 0.175, 0.28],
    ],
    moon: [0.56, 0.54, 0.78],
    bricks: [
      [0.17, 0.085, 0.085],
      [0.3, 0.24, 0.19],
      [0.18, 0.16, 0.2],
    ],
    slates: [
      [0.125, 0.125, 0.155],
      [0.18, 0.1, 0.11],
      [0.1, 0.155, 0.15],
    ],
    lamplight: { walls: [0.86, 0.36, 0.13], kerbs: [0.62, 0.27, 0.11], roads: [0.6, 0.27, 0.12] },
    streets: LONDON_STREETS,
    windows: [
      [0.95, 0.46, 0.16],
      [0.85, 0.55, 0.28],
      [0.4, 0.75, 0.62],
    ],
    shops: [
      [0.72, 0.36, 0.13],
      [0.62, 0.14, 0.32],
      [0.18, 0.55, 0.4],
      [0.46, 0.34, 0.85],
    ],
    glass: [
      [0.05, 0.05, 0.1],
      [0.9, 0.5, 0.2],
      [0.6, 0.45, 0.9],
    ],
    lawns: [
      [0.028, 0.058, 0.05],
      [0.05, 0.062, 0.05],
      [0.036, 0.075, 0.055],
    ],
    lamps: { main: [1.35, 0.55, 0.17], side: [0.95, 0.4, 0.13], pale: [0.34, 0.62, 0.72], bank: [0.2, 0.46, 0.5] },
    leaves: [0.022, 0.045, 0.042],
    grass: 0x101f1c,
    pond: 0x1b2a4a,
    embankment: 0x3c3850,
    bridges: { deck: 0x6e6880, rail: 0x8d84a0, pier: 0x746c88 },
    river: { deep: [0.01, 0.016, 0.04], sheen: [0.035, 0.05, 0.11], lamp: [0.09, 0.2, 0.23] },
    plain: {
      wall: '#241f42',
      dark: '#1a1736',
      warm: '#e8924a',
      cool: '#7fcdb8',
      roof: 0x2a2a52,
      road: 0x2c2033,
      lamp: [1.3, 0.56, 0.18],
      stop: 0x5c5070,
      skyline: [0.3, 0.26, 0.42],
    },
  },
  sky: () => duskSky(DUSK),
  label: { font: '700 50px Georgia, serif', colour: '#efe2ff', shadow: 'rgba(8,4,24,0.95)' },
  without: ['stPauls', 'tower', 'palace', 'parliament', 'powerStation', 'wheel', 'bridge'],
  clearings: CLEARINGS,
  houses: crookedHouses,
  raise,
};
