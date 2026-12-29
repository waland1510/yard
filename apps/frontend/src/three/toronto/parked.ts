import * as THREE from 'three';
import type { Steps } from '../in-turns';
import { mergeStatic } from '../merge-static';
import type { UvRect } from '../mesh-batch';
import { mount, type ShowPaints, showPaints, showpiece } from '../panem-vehicles';
import type { Point, StreetKit } from '../street-kit';
import { foodTruck } from './food-truck';
import { Prints } from './vehicle-prints';
import { printPictures, printStrangers } from './vehicle-streetcar';
import { BLIND, streetcarHull, streetcarShut, trolleyPole } from './vehicle-streetcar-body';

export interface Parked {
  kind: 'food-truck' | 'streetcar';
  at: Point;
  yaw?: number;
  pole?: boolean;
}

const WARM = 0xffe2ac;

function* streetcar(paints: ShowPaints, { pole = true }: Parked): Steps<THREE.Group> {
  const car = new THREE.Group();
  mount(car, showpiece('streetcar-hull', true, streetcarHull), paints);
  yield;
  mount(car, showpiece('streetcar-shut', true, streetcarShut), paints);
  if (pole) mount(car, showpiece('trolley-pole', true, trolleyPole), paints);
  const prints = new Prints();
  printPictures(prints, true);
  printStrangers(prints, true);
  prints.mount(car);
  yield;
  return car;
}

export function* park(group: THREE.Group, vehicles: readonly Parked[]): Steps<void> {
  const lot = new THREE.Group();
  lot.name = 'parked';
  const paints = showPaints(WARM, 1.7, 0.7);
  for (const vehicle of vehicles) {
    let made = new THREE.Group();
    if (vehicle.kind === 'streetcar') made = yield* streetcar(paints, vehicle);
    else mount(made, showpiece(vehicle.kind, true, foodTruck), paints);
    made.position.set(...vehicle.at);
    made.rotation.y = vehicle.yaw ?? 0;
    lot.add(made);
    yield;
  }
  mergeStatic(lot);
  group.add(lot);
}

export function hangBlinds(kit: StreetKit, words: UvRect, { at, yaw = 0 }: Parked) {
  for (const end of [0, Math.PI])
    kit.at(...at, yaw + end, () => kit.pane(words, 0, BLIND.y - 0.17, BLIND.face + 0.016, 1.8, 0.34));
}
