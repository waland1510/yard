import * as THREE from 'three';
import { mount, showPaints, showpiece, whileDrawn } from '../panem-vehicles';
import { hitBox } from '../vehicle-assembly';
import { eveningLamp, makeHandle, type VehicleHandle } from '../vehicle-kit';
import { ferryBody, HOUSE, UPPER } from './vehicle-ferry-body';
import { Prints } from './vehicle-prints';

function pictures() {
  const prints = new Prints();
  for (const way of [-1, 1]) {
    const aside = (way * Math.PI) / 2;
    prints
      .hang('saloon', 'lit', [4.5, 0.66], [way * (HOUSE.half + 0.012), 1.57, 0], [0, aside, 0])
      .hang('ship', 'paper', [1.6, 0.32], [way * (UPPER.half + 0.012), UPPER.y + 0.28, 0], [0, aside, 0])
      .hang('berth', 'paper', [1.9, 0.38], [way * 1.4, 0.4, 0], [0.2, aside, 0]);
    const [z, turn] = [way * (HOUSE.long + 0.012), way > 0 ? 0 : Math.PI];
    for (const [x, name] of [
      [-0.56, way > 0 ? 'riderC' : 'riderB'],
      [0.56, way > 0 ? 'riderB' : 'riderD'],
    ] as const)
      prints.hang(name, 'lit', [0.72, 0.68], [x, 1.57, z], [0, turn, 0]);
  }
  return prints.hang('goose', 'paper', [1.0, 0.625], [0.62, UPPER.y + 0.22, -UPPER.long - 0.04], [0, Math.PI, 0]);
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
  whileDrawn(body, (seconds) => {
    const t = seconds + (targetNodeId % 6);
    afloat.position.y = Math.sin(t * 0.8) * 0.045;
    afloat.rotation.z = Math.sin(t * 0.65) * 0.016;
    afloat.rotation.x = Math.sin(t * 0.5 + 1) * 0.009;
  });
  eveningLamp(group, { colour: 0xffd9a0, intensity: 0.12, reach: 7, size: 0.8 }, { x: 0, y: 2.0, z: -3.3 });
  return makeHandle(
    group,
    hitBox(group, [3.6, 4.2, 8.4], 1.8),
    'river',
    targetNodeId,
    { tint: [paints.lacquer], tintColor: 0xffc070, glow: [paints.glow, ...lit] },
    { rideOffsetY: 1.8, rideForwardLocal: new THREE.Vector3(0, 0, 1) }
  );
}
