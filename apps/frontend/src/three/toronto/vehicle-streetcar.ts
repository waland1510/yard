import * as THREE from 'three';
import { nodeDisplayName } from '../../core/map-data';
import { furnished } from '../interior';
import { mount, showPaints, showpiece } from '../panem-vehicles';
import { addLettering, type Chassis, hitBox } from '../vehicle-assembly';
import { lampsMat, letters, partsMat, swatch } from '../vehicle-atlas';
import { eveningLamp, makeHandle, type VehicleHandle } from '../vehicle-kit';
import { STREETCAR_ENTRANCE, STREETCAR_ROOM, saloonLight, streetcarInterior } from './room-streetcar';
import type { ArtName } from './vehicle-art';
import { Prints } from './vehicle-prints';
import { BLIND, streetcarBody, streetcarShut, TRUCKS } from './vehicle-streetcar-body';
import { foldingDoors } from './vehicle-streetcar-doors';
import { BACK_WINDOWS, SIDES, WINDOWS } from './vehicle-streetcar-plan';
import { alongAt, CAR, FLANK, onBody, sheet } from './vehicle-streetcar-shell';

const RIDERS: readonly ArtName[] = ['riderA', 'riderD', 'riderB', 'riderC'];
const ROUTE = '501';

const CHASSIS: Chassis = {
  width: 2.4,
  length: CAR.long * 2,
  wheels: TRUCKS.flatMap((z) => [-0.62, 0.62].flatMap((x) => [-0.52, 0.52].map((dz) => ({ x, z: z + dz })))),
  tail: { y: 0.95, z: -CAR.long - 0.1 },
  plate: { place: new THREE.Matrix4().makeRotationY(Math.PI).setPosition(0, 0.63, -CAR.long - 0.036), height: 0.12 },
};

export function printStrangers(prints: Prints, fine: boolean): Prints {
  [...WINDOWS, ...BACK_WINDOWS].forEach(({ from, to, low, high, curved }, i) => {
    const pane = sheet([from, to], [low, high], curved ? 0.016 : 0.004, [curved ? (fine ? 5 : 2) : 1, 1]);
    prints.fit(RIDERS[i % RIDERS.length], 'lit', pane);
  });
  return prints;
}

export function printPictures(prints: Prints, fine: boolean): Prints {
  const advert = (name: ArtName, side: number, z: number, wide: number, low: number, tall: number) => {
    const at = alongAt(side, z);
    prints.fit(name, 'paper', sheet([at - wide / 2, at + wide / 2], [low, low + tall], 0.014, [1, 1]));
  };
  for (const side of SIDES) {
    advert(side > 0 ? 'sorry' : 'mitten', side, -2.02, 2.5, 0.72, 0.4);
    advert(side > 0 ? 'mitten' : 'sorry', side, 1.3, 1.52, 0.8, 0.242);
  }
  const bent = [fine ? 6 : 2, 1] as const;
  prints.fit('behind', 'paper', sheet([FLANK.tail - 0.42, FLANK.tail + 0.42], [0.68, 1.2], 0.03, bent));
  prints.fit('eventually', 'lit', sheet([FLANK.tail - 0.55, FLANK.tail + 0.55], [2.27, 2.49], 0.036, bent));
  prints.fit('eventually', 'lit', sheet([-0.55, 0.55], [2.3, 2.5], 0.04, bent));
  prints.fit('short', 'paper', sheet([-0.8, -0.2], [1.43, 1.64], 0.03, bent));
  return prints;
}

const REACH = streetcarInterior.reach;

export function createStreetcar(targetNodeId: number, fine = true): VehicleHandle {
  const group = new THREE.Group();
  group.name = `streetcar-${targetNodeId}`;
  const paints = showPaints(0xffe2ac, 1.7, 0.7);
  mount(group, showpiece('streetcar', fine, streetcarBody), paints);
  const lit = printPictures(new Prints(), fine).mount(group);
  const shut = new THREE.Group();
  mount(shut, showpiece('streetcar-shut', fine, streetcarShut), paints);
  const strange = printStrangers(new Prints(), fine).mount(shut);
  const saloon = furnished(streetcarInterior, fine, shut);
  const doors = foldingDoors(REACH, fine, paints.lacquer, saloonLight);
  group.add(saloon.inside, doors.leaves);

  const plate = new THREE.Mesh(swatch(new THREE.BoxGeometry(0.62, 0.17, 0.03), 'gloss'), partsMat(fine));
  plate.name = 'parts';
  plate.position.set(0, 0.63, -CAR.long - 0.02);
  group.add(plate);

  const lamps = lampsMat(fine, 1.5, 0.45);
  const name = nodeDisplayName(targetNodeId, 'toronto').toUpperCase().replaceAll("'", '’');
  const board = new THREE.Mesh(new THREE.BufferGeometry(), lamps);
  for (const end of [-1, 1]) {
    const face = new THREE.Matrix4().makeRotationY(end < 0 ? Math.PI : 0).setPosition(0, BLIND.y, end * BLIND.face);
    const on = (x: number) => face.clone().multiply(new THREE.Matrix4().makeTranslation(x, 0, 0.012));
    addLettering(group, board, letters(ROUTE, 0.3, 'route'), on(-0.62));
    addLettering(group, board, letters(name, 0.21, 'stop', 1.12), on(0.26));
  }

  const nose = onBody(0, 1.02, 0.1);
  eveningLamp(group, { colour: 0xffe2ac, intensity: 0.12, reach: 6, size: 0.6 }, { x: 0, y: 1.0, z: nose.z + 0.9 });

  const handle = makeHandle(
    group,
    hitBox(group, [2.8, 3.6, 8.8], 1.8),
    'bus',
    targetNodeId,
    { tint: [paints.lacquer], tintColor: 0xffc070, glow: [paints.glow, lamps, ...lit, ...strange] },
    { rideOffsetY: 2, rideForwardLocal: new THREE.Vector3(0, 0, 1) }
  );
  handle.chassis = CHASSIS;
  handle.entrance = STREETCAR_ENTRANCE;
  handle.room = { ...STREETCAR_ROOM, doors: doors.drive, roll: saloon.roll };
  return handle;
}
