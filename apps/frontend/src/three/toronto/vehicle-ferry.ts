import * as THREE from 'three';
import { furnished } from '../interior';
import { mount, prefersStillness, showPaints, showpiece } from '../panem-vehicles';
import { hitBox } from '../vehicle-assembly';
import { eveningLamp, makeHandle, type VehicleHandle } from '../vehicle-kit';
import { FERRY_ENTRANCE, FERRY_ROOM } from './room-ferry';
import { ferrySaloon } from './room-ferry-saloon';
import { ferryBody, ferryShut } from './vehicle-ferry-body';
import { ferryGear } from './vehicle-ferry-gear';
import { END_WALLS, HOUSE, LIGHT, UPPER } from './vehicle-ferry-plan';
import { Prints } from './vehicle-prints';

function pictures() {
  const prints = new Prints();
  for (const way of [-1, 1]) {
    const aside = (way * Math.PI) / 2;
    prints
      .hang('ship', 'paper', [1.7, 0.34], [way * (UPPER.half + 0.012), UPPER.y + 0.47, 0], [0, aside, 0])
      .hang('berth', 'paper', [1.9, 0.38], [way * 1.4, 0.4, 0], [0.2, aside, 0]);
  }
  return prints.hang('goose', 'paper', [1.0, 0.625], [0.2, UPPER.y + 0.47, -HOUSE.end - 0.02], [0, Math.PI, 0]);
}

function strangers() {
  const prints = new Prints();
  const [tall, y] = [LIGHT[1] - LIGHT[0] + 0.06, (LIGHT[0] + LIGHT[1]) / 2];
  const x = HOUSE.half - 0.07;
  prints
    .hang('saloon', 'lit', [4.9, tall], [x, y, 0], [0, Math.PI / 2, 0])
    .hang('saloon', 'lit', [3.92, tall], [-x, y, 0.5], [0, -Math.PI / 2, 0]);
  const riders = ['riderC', 'riderB', 'riderD'] as const;
  END_WALLS.flatMap(({ end, panes }) => panes.map((pane) => ({ end, pane }))).forEach(({ end, pane: [x0, x1] }, i) => {
    prints.hang(
      riders[i % riders.length],
      'lit',
      [x1 - x0 + 0.04, tall],
      [(x0 + x1) / 2, y, end * (HOUSE.end - 0.07)],
      [0, end > 0 ? 0 : Math.PI, 0]
    );
  });
  return prints;
}

/** The eyes of somebody aboard do not rock along, so the deck must hardly move under them. */
const CALM = 0.15;

function rock(body: THREE.Object3D, afloat: THREE.Object3D, phase: number) {
  if (prefersStillness()) return;
  const eye = new THREE.Vector3();
  let share = 1;
  let before = 0;
  body.onBeforeRender = (_, __, camera) => {
    const now = performance.now() / 1000;
    const { x, y, z } = afloat.worldToLocal(eye.setFromMatrixPosition(camera.matrixWorld));
    const aboard = Math.abs(x) < 1.45 && Math.abs(z) < 4 && y > 1.2;
    share += ((aboard ? CALM : 1) - share) * Math.min(1, (now - before) * 2);
    before = now;
    const t = now + phase;
    afloat.position.y = Math.sin(t * 0.8) * 0.045 * share;
    afloat.rotation.z = Math.sin(t * 0.65) * 0.016 * share;
    afloat.rotation.x = Math.sin(t * 0.5 + 1) * 0.009 * share;
  };
}

export function createIslandFerry(targetNodeId: number, fine = true): VehicleHandle {
  const group = new THREE.Group();
  group.name = `island-ferry-${targetNodeId}`;
  const afloat = new THREE.Group();
  group.add(afloat);
  const paints = showPaints(0xffd9a0, 1.6, 0.7);
  mount(afloat, showpiece('island-ferry', fine, ferryBody), paints);
  const lit = pictures().mount(afloat);
  const [body] = afloat.children;
  rock(body, afloat, targetNodeId % 6);

  const shut = new THREE.Group();
  mount(shut, showpiece('island-ferry-shut', fine, ferryShut), paints);
  const strange = strangers().mount(shut);
  const saloon = furnished(ferrySaloon, fine, shut);
  const gear = ferryGear(fine, paints);
  afloat.add(saloon.inside, gear.things);

  eveningLamp(group, { colour: 0xffd9a0, intensity: 0.12, reach: 7, size: 0.8 }, { x: 0, y: 2.0, z: -3.3 });
  const handle = makeHandle(
    group,
    hitBox(group, [3.6, 5.2, 8.4], 2.3),
    'river',
    targetNodeId,
    { tint: [paints.lacquer], tintColor: 0xffc070, glow: [paints.glow, ...lit, ...strange] },
    { rideOffsetY: 1.8, rideForwardLocal: new THREE.Vector3(0, 0, 1) }
  );
  handle.entrance = FERRY_ENTRANCE;
  handle.room = { ...FERRY_ROOM, doors: gear.drive };
  return handle;
}
