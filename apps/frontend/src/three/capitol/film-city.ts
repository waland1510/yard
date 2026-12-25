import * as THREE from 'three';
import type { CityLook, CityStage } from '../city-look';
import { glowTexture } from '../night-sky';
import { buildFlights } from './film-flights';
import { buildGlobe, standGlobe } from './film-globe';
import { marbleHouses } from './film-houses';
import { CLEARINGS } from './film-map';
import { Mason, marblePaint } from './film-marble';
import { BLUE_HOUR, lastLight } from './film-paint';
import { buildFalls, buildPeaks } from './film-peaks';
import { hangHead, standResidence } from './film-regent';
import { crownBoxes } from './film-roofs';
import { buildShows } from './film-shows';
import { buildSparks } from './film-sparks';
import { buildTown } from './film-town';
import { buildTraffic, layRings } from './film-traffic';

function raise(stage: CityStage) {
  const { group, plan, keep } = stage;
  const fine = plan !== null;
  const mason = new Mason(fine);
  layRings(mason);
  buildTown(mason);
  standGlobe(mason);
  standResidence(mason);
  const sights = new THREE.Mesh(mason.finish(), marblePaint());
  sights.name = 'sights';
  group.add(sights);
  buildPeaks(group, fine);
  if (!fine) crownBoxes(group);
  const moving = [
    buildFalls(group),
    buildGlobe(group, fine),
    hangHead(group, fine),
    buildShows(stage),
    buildTraffic(group, fine),
    buildFlights(group, fine),
    buildSparks(group, fine, keep(glowTexture())),
  ];
  return (t: number) => {
    for (const move of moving) move(t);
  };
}

export const CAPITOL_CITY: CityLook = {
  paint: BLUE_HOUR,
  sky: lastLight,
  label: {
    font: '700 46px "Avenir Next Condensed", "Arial Narrow", sans-serif',
    colour: '#f4f1dd',
    shadow: 'rgba(3, 20, 26, 1)',
  },
  route: '#ff3d2e',
  without: ['stPauls', 'tower', 'palace', 'parliament', 'powerStation', 'wheel', 'bridge'],
  clearings: CLEARINGS,
  houses: marbleHouses,
  raise,
};
