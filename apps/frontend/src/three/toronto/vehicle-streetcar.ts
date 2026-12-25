import * as THREE from 'three';
import { nodeDisplayName } from '../../core/map-data';
import { mount, showPaints, showpiece } from '../panem-vehicles';
import { addLettering, type Chassis, hitBox } from '../vehicle-assembly';
import { lampsMat, letters, partsMat, swatch } from '../vehicle-atlas';
import { eveningLamp, makeHandle, type VehicleHandle } from '../vehicle-kit';
import type { ArtName } from './vehicle-art';
import { Prints } from './vehicle-prints';
import { BLIND, streetcarBody, TRUCKS, WINDOWS } from './vehicle-streetcar-body';
import { CAR, FLANK, onBody, sheet } from './vehicle-streetcar-shell';

const RIDERS: readonly ArtName[] = ['riderA', 'riderD', 'riderB', 'riderC'];
const ROUTE = '501';

const CHASSIS: Chassis = {
  width: 2.4,
  length: CAR.long * 2,
  wheels: TRUCKS.flatMap((z) => [-0.62, 0.62].flatMap((x) => [-0.52, 0.52].map((dz) => ({ x, z: z + dz })))),
  tail: { y: 0.95, z: -CAR.long - 0.1 },
  plate: { place: new THREE.Matrix4().makeRotationY(Math.PI).setPosition(0, 0.63, -CAR.long - 0.036), height: 0.12 },
};

function pictures(fine: boolean) {
  const prints = new Prints();
  const curve = fine ? 5 : 2;
  WINDOWS.forEach(({ at, wide, low, high, curved }, i) => {
    const spread = [curved ? curve : 1, 1] as const;
    const pane = sheet([at - wide / 2, at + wide / 2], [low, high], curved ? 0.036 : 0.012, spread);
    prints.fit(RIDERS[i % RIDERS.length], 'lit', pane);
  });
  const advert = (name: ArtName, at: number, wide: number, low: number, tall: number) =>
    prints.fit(name, 'paper', sheet([at - wide / 2, at + wide / 2], [low, low + tall], 0.014, [1, 1]));
  advert('sorry', FLANK.near - 1.62, 2.7, 0.76, 0.43);
  advert('mitten', FLANK.near + 1.62, 2.7, 0.76, 0.43);
  advert('mitten', FLANK.far - 1.86, 2.4, 0.78, 0.382);
  advert('sorry', FLANK.far + 1.16, 1.98, 0.8, 0.315);
  prints.fit('behind', 'paper', sheet([FLANK.tail - 0.42, FLANK.tail + 0.42], [0.76, 1.3], 0.03, [fine ? 6 : 2, 1]));
  prints.fit(
    'eventually',
    'lit',
    sheet([FLANK.tail - 0.55, FLANK.tail + 0.55], [2.27, 2.49], 0.036, [fine ? 6 : 2, 1])
  );
  prints.fit('eventually', 'lit', sheet([-0.55, 0.55], [2.3, 2.5], 0.04, [fine ? 6 : 2, 1]));
  prints.fit('short', 'paper', sheet([-1.02, -0.42], [1.52, 1.73], 0.05, [fine ? 5 : 2, 1]));
  return prints;
}

export function createStreetcar(targetNodeId: number, fine = true): VehicleHandle {
  const group = new THREE.Group();
  group.name = `streetcar-${targetNodeId}`;
  const paints = showPaints(0xffe2ac, 1.7, 0.7);
  mount(group, showpiece('streetcar', fine, streetcarBody), paints);
  const lit = pictures(fine).mount(group);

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
    { tint: [paints.lacquer], tintColor: 0xffc070, glow: [paints.glow, lamps, ...lit] },
    { rideOffsetY: 2, rideForwardLocal: new THREE.Vector3(0, 0, 1) }
  );
  handle.chassis = CHASSIS;
  return handle;
}
