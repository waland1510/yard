import * as THREE from 'three';
import { DOORS_SHUT, JOURNEY_TIMING } from '../core/journey-timing';
import type { Carriage } from './interior';
import type { LeafLook } from './tube-door';
import { buildEscalator } from './tube-escalator';
import { buildTubeLine } from './tube-line';
import type { StationStyle } from './tube-look';
import { plainEscalator, plainStation } from './tube-plain';
import type { TubePlan, TubeStage } from './tube-plan';
import { buildChute } from './tunnel-chute';
import { buildFlume } from './tunnel-flume';

export interface TunnelRig {
  group: THREE.Group;
  /** Puts the camera where it should be at `t`, from 0 at street level to 1 at the far end. */
  travel: (camera: THREE.PerspectiveCamera, t: number) => void;
  dispose: () => void;
}

export interface TunnelStyle {
  wall: number;
  floor: number;
  stripe: number;
  light: number;
  train: boolean;
  flue?: boolean;
  /** How far behind the way out there is room to stand. A booking hall's if left out. */
  room?: number;
  carriage?: Carriage;
  livery?: Livery;
  station?: StationStyle;
}

export interface Livery {
  body: number;
  roof: number;
  trim: number;
  doors: LeafLook;
}

export interface TunnelTrip {
  /** Top of the stairs, at eye height. */
  start: THREE.Vector3;
  forward: THREE.Vector3;
  destination: string;
  steady: boolean;
  fine?: boolean;
}

export const TUBE_TUNNEL: TunnelStyle = {
  wall: 0x1d1d20,
  floor: 0x2c2620,
  stripe: 0xaa6a1a,
  light: 0xfff5c8,
  train: true,
};

/** Sets the eye and what it looks at, and returns how far to tip the head. */
export type Place = (t: number, eye: THREE.Vector3, target: THREE.Vector3, camera: THREE.PerspectiveCamera) => number;

export function createTunnelRig(style: TunnelStyle, trip: TunnelTrip): TunnelRig {
  const group = new THREE.Group();
  group.name = 'tunnel-rig';
  group.position.copy(trip.start);
  // Deep enough that no cellar, pavement or river bed cuts through it.
  group.position.y -= DEPTH;
  group.rotation.y = Math.atan2(trip.forward.x, trip.forward.z);
  const chute = trip.fine ? buildFlume : buildChute;
  const place = style.train ? tubeJourney(group, trip) : chute(group, style, trip.steady);
  group.updateMatrixWorld(true);

  const eye = new THREE.Vector3();
  const target = new THREE.Vector3();
  return {
    group,
    travel: (camera, t) => {
      const roll = place(t, eye, target, camera);
      group.localToWorld(eye);
      group.localToWorld(target);
      camera.position.copy(eye);
      camera.lookAt(target);
      camera.rotateZ(roll);
    },
    dispose: () => {
      group.traverse((object) => {
        if (!(object instanceof THREE.Mesh)) return;
        object.geometry.dispose();
        object.material.map?.dispose();
        object.material.dispose();
        if (object instanceof THREE.InstancedMesh) object.dispose();
      });
    },
  };
}

const DEPTH = 60;
const SLOPE = Math.PI / 6;
const SHAFT_LENGTH = 17;
const SHAFT_RUN = 9.5;
const LINE_DEPTH = -30;
const LINE: TubePlan = { platform: 15, stop: 32, signs: 4.8, wall: 3.6 };
/** Middle of the door pane in cabin-tube.ts at 16:10, as a share of half the view. */
const WINDOW_CENTRE = 0.27;
const LINE_SECONDS = (JOURNEY_TIMING.underground.rideMs * (1 - DOORS_SHUT)) / 1000;
const SHUTTER = 0.014;

const plain = (group: THREE.Group): TubeStage => ({ group, see: () => undefined });

function tubeJourney(group: THREE.Group, { destination, steady, fine }: TunnelTrip): Place {
  const shaft = fine ? buildEscalator(SLOPE, SHAFT_LENGTH) : plain(plainEscalator(SHAFT_LENGTH));
  const line = fine ? buildTubeLine(LINE, destination) : plain(plainStation(LINE, destination));
  shaft.group.rotation.x = SLOPE;
  line.group.position.y = LINE_DEPTH;
  group.add(shaft.group, line.group);
  const inside = new THREE.Vector3();

  return (t, eye, target, camera) => {
    const riding = t >= DOORS_SHUT;
    shaft.group.visible = !riding;
    line.group.visible = riding;
    if (!riding) {
      const u = t / DOORS_SHUT;
      const down = SHAFT_RUN * (u * u * (3 - 2 * u) * 0.75 + u * 0.25);
      eye.set(0, -Math.sin(SLOPE) * down, Math.cos(SLOPE) * down);
      target.set(0, eye.y - Math.sin(SLOPE * 0.86) * 10, eye.z + Math.cos(SLOPE * 0.86) * 10);
      shaft.see(inside.set(0, 0, down), 0);
      return 0;
    }
    const u = (t - DOORS_SHUT) / (1 - DOORS_SHUT);
    const across = (LINE.wall - 0.04) * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.aspect;
    const stop = LINE.stop - across * WINDOW_CENTRE;
    const reached = (share: number) => stop * (1 - (1 - share) ** 2.1) * Math.min(1, 0.35 + share * 1.4);
    const along = reached(u);
    const rattle = steady ? 0 : Math.sin(along * 2.6) * 0.012 * (1 - u);
    eye.set(0, LINE_DEPTH + rattle, along);
    target.set(4, LINE_DEPTH + rattle, along);
    const speed = (reached(Math.min(1, u + 0.01)) - reached(u)) / (0.01 * LINE_SECONDS);
    line.see(inside.set(0, rattle, along), speed * SHUTTER);
    return steady ? 0 : Math.sin(along * 0.9) * 0.008 * (1 - u);
  };
}
