import * as THREE from 'three';
import { mount, type ShowKit, showPaints, showpiece } from '../panem-vehicles';
import type { Point } from '../street-kit';
import { type Chassis, hitBox } from '../vehicle-assembly';
import { eveningLamp, makeHandle, type VehicleHandle } from '../vehicle-kit';
import { type BikeLook, CREAM, cityBike, TEAL } from './vehicle-bike-frame';
import { Prints, placed } from './vehicle-prints';

const STEEL = 0x8b98a4;
const DARK = 0x23292e;
const SLATE = 0x3d474e;

const STANDS = [-0.18, 0.5, 1.18, 1.86];
const RACK = 0.62;
const TOTEM = { x: -0.78, z: -0.62 };
const READY: { at: Point; turn: Point } = { at: [0.12, 0.035, -1.66], turn: [0, 1.12, 0.05] };
const DOCKED: readonly BikeLook['pedals'][] = [1, 0, 1, 1];

function rack(kit: ShowKit) {
  const [from, to] = [STANDS[0] - 0.45, STANDS[STANDS.length - 1] + 0.45];
  kit.box('satin', SLATE, [1.0, 0.05, to - from], [RACK - 0.08, 0.045, (from + to) / 2], undefined, 0.02);
  STANDS.forEach((z, i) => {
    kit.box('lacquer', TEAL, [0.2, 0.74, 0.2], [RACK + 0.16, 0.42, z + 0.2], [0, 0, 0.12], 0.05);
    kit.box('lacquer', CREAM, [0.21, 0.08, 0.21], [RACK + 0.13, 0.73, z + 0.2], [0, 0, 0.12], 0.03);
    kit.ball('lacquer', i === 1 ? 0xe02a1c : 0x35c46a, [RACK + 0.02, 0.62, z + 0.2], [0.03, 0.035, 0.035]);
    placed(kit, [RACK - 0.62, 0.07, z - 0.16], [0, 1.02, 0], (own) => cityBike(own, { pedals: DOCKED[i] }));
  });
}

function terminal(kit: ShowKit) {
  const { x, z } = TOTEM;
  kit.box('satin', SLATE, [0.62, 0.06, 0.5], [x, 0.05, z]);
  kit.box('lacquer', TEAL, [0.46, 1.5, 0.2], [x, 0.82, z], undefined, 0.05);
  kit.box('satin', DARK, [0.4, 0.58, 0.03], [x, 1.18, z - 0.1], undefined, 0.012);
  kit.box('metal', STEEL, [0.24, 0.05, 0.05], [x, 0.76, z - 0.11]);
  kit.box('satin', DARK, [0.16, 0.012, 0.04], [x, 0.765, z - 0.137], undefined, 0);
  for (let i = 0; i < 6; i++)
    kit.box('satin', CREAM, [0.045, 0.035, 0.02], [x - 0.06 + (i % 3) * 0.06, 0.66 - (i > 2 ? 0.05 : 0), z - 0.1]);
  kit.rod('metal', STEEL, [x, 1.55, z], [x, 2.11, z], 0.032);
  kit.box('satin', DARK, [1.08, 0.4, 0.05], [x + 0.2, 2.3, z], undefined, 0.02);
}

function readyBike(kit: ShowKit) {
  placed(kit, READY.at, READY.turn, (own) => {
    cityBike(own, { pedals: 2, near: true });
    own.box('satin', 0xf2c9b0, [0.26, 0.1, 0.2], [0, 0.96, 0.68], [0, 0.2, 0], 0.02);
    own.rod('metal', STEEL, [0.05, 0.28, -0.12], [0.2, 0.0, -0.22], 0.012);
  });
}

const CHASSIS: Chassis = {
  width: 1.7,
  length: 4.2,
  wheels: [
    { x: READY.at[0] + 0.52, z: READY.at[2] + 0.25 },
    { x: READY.at[0] - 0.49, z: READY.at[2] - 0.24 },
    { x: TOTEM.x, z: TOTEM.z },
  ],
};

export function createCityBike(targetNodeId: number, fine = true): VehicleHandle {
  const group = new THREE.Group();
  group.name = `city-bike-${targetNodeId}`;
  const paints = showPaints(0xffe0a8, 1.6, 0.8);
  mount(
    group,
    showpiece('city-bike', fine, (kit) => {
      rack(kit);
      terminal(kit);
      readyBike(kit);
    }),
    paints
  );
  const { x, z } = TOTEM;
  const lit = new Prints()
    .hang('dock', 'lit', [0.36, 0.54], [x, 1.18, z - 0.118], [0, Math.PI, 0])
    .hang('bikes', 'lit', [1.02, 0.357], [x + 0.2, 2.3, z - 0.028], [0, Math.PI, 0])
    .hang('bikes', 'lit', [1.02, 0.357], [x + 0.2, 2.3, z + 0.028])
    .mount(group);
  eveningLamp(group, { colour: 0xbdf5e6, intensity: 0.06, reach: 3.4, size: 0.4 }, { x, y: 1.3, z: z - 0.6 });

  const handle = makeHandle(
    group,
    hitBox(group, [2.4, 2.4, 4.8], 1.2),
    'taxi',
    targetNodeId,
    { tint: [paints.lacquer], tintColor: 0x8ff0dc, glow: [paints.glow, ...lit] },
    { rideOffsetY: 1.55, rideForwardLocal: new THREE.Vector3(0, 0, 1) }
  );
  handle.chassis = CHASSIS;
  return handle;
}
