import * as THREE from 'three';
import type { Footing } from './footing';
import type { Spot } from './tube-course';
import { WELL } from './tube-rig';
import { BELT_SPEED, beltAt } from './tube-shaft';

export interface Lead {
  to: Spot | null;
  pace: number;
  /** 0 looks along -z, and it grows to the left. */
  facing?: number;
  lift?: number;
}

/** `carrier` must not turn: the player slides along walls only on its axes. */
export interface Walker {
  readonly carrier: THREE.Object3D;
  readonly footing: Footing;
  /** In the frame of the train, unlike `footing`, which is in that of `carrier`. */
  readonly eye: THREE.Vector3;
  readonly facing: number;
  readonly idle: number;
  /** To be called before the `walkIn` of the stage takes the carrier. */
  begin: (floor: number, height?: number) => void;
  walkOn: (ground: Footing) => void;
  seize: (on: boolean) => void;
  stand: (at: Spot, floor: number, facing: number) => void;
  /** `eyes`, of somebody upright, and `facing` are in the frame of `owner`. */
  move: (owner: THREE.Object3D, eyes: THREE.Vector3, facing: number) => void;
  /** Once for every picture, before anything moves them, or their own steps cannot be told from the rest. */
  look: (dt: number) => void;
  carry: (dt: number, lead: Lead | null) => void;
  sway: (up: number, roll: number) => void;
}

const EYES = 1.7;
const LOOKED = 0.0016;
/** The idle seconds one starts with, so that one is led at once. */
const EAGER = 60;
const REACHES_DOWN = 0.8;
const TURN = { gain: 2.4, most: 1.9, calm: 0.7, blend: 6 };
const LIFT = 2.2;

const ALONG = new THREE.Vector3(0, 0, 1);
const wrapped = (angle: number) => THREE.MathUtils.euclideanModulo(angle + Math.PI, Math.PI * 2) - Math.PI;
const blend = (rate: number, dt: number) => 1 - Math.exp(-rate * dt);

export function createWalker(
  camera: THREE.Camera,
  root: THREE.Object3D,
  turnBy: (yaw: number, pitch?: number) => void,
  calm: boolean
): Walker {
  const carrier = new THREE.Object3D();
  carrier.name = 'passenger';
  root.add(carrier);
  const base = new THREE.Vector3();
  const own = { at: new THREE.Vector3(), yaw: 0, pitch: 0 };
  const led = { yaw: 0, pitch: 0 };
  const eye = new THREE.Vector3();
  const drift = { x: 0, z: 0, belt: 0, yaw: 0 };
  const head = { up: 0, roll: 0 };
  let ground: Footing | null = null;
  let floor = 0;
  let idle = 0;
  let fresh = true;
  let seized = false;

  function settle() {
    const { quaternion, position } = carrier;
    quaternion.setFromAxisAngle(ALONG, head.roll);
    position.copy(own.at).applyQuaternion(quaternion).negate().add(eye);
    position.y += head.up;
  }

  function turn(yaw: number, pitch = 0) {
    led.yaw += yaw;
    led.pitch += pitch;
    turnBy(yaw, pitch);
  }

  function move(dx: number, dz: number) {
    const next = ground?.floorAt(eye.x + dx, eye.z + dz, floor + 0.1, REACHES_DOWN) ?? floor;
    base.x += dx;
    base.z += dz;
    base.y += next - floor;
    eye.set(eye.x + dx, eye.y + next - floor, eye.z + dz);
    floor = next;
  }

  const inward = new THREE.Matrix4();
  const gaze = new THREE.Quaternion();
  const angles = new THREE.Euler(0, 0, 0, 'YXZ');
  function read() {
    inward.copy(carrier.matrixWorld).invert();
    own.at.copy(camera.position).applyMatrix4(inward);
    angles.setFromQuaternion(gaze.setFromRotationMatrix(inward).multiply(camera.quaternion));
    own.yaw = angles.y;
    own.pitch = angles.x;
  }

  const footing: Footing = {
    ready: true,
    survey: () => undefined,
    floorAt(x, z, feet, drop) {
      if (seized || !ground) return null;
      const found = ground.floorAt(base.x + x, base.z + z, base.y + feet, drop);
      return found === null ? null : found - base.y;
    },
    crowding: (x, z, feet, tall) => ground?.crowding(base.x + x, base.z + z, base.y + feet, tall) ?? 0,
    headroom: (x, z, feet, sits) =>
      ground?.headroom(base.x + x, base.z + z, base.y + feet, sits) ?? Number.POSITIVE_INFINITY,
    isIndoors: () => true,
    clear(point, girth) {
      if (!ground?.clear) return;
      ground.clear(point.add(base), girth);
      point.sub(base);
    },
  };

  return {
    carrier,
    footing,
    eye,
    get facing() {
      return own.yaw;
    },
    get idle() {
      return idle;
    },
    begin(under, height) {
      root.updateWorldMatrix(true, false);
      root.worldToLocal(eye.copy(camera.position));
      floor = under;
      base.set(eye.x, height === undefined ? under : eye.y - height, eye.z);
      carrier.position.copy(base);
      carrier.quaternion.identity();
      carrier.updateWorldMatrix(false, false);
      read();
      fresh = true;
      idle = EAGER;
    },
    walkOn(next) {
      ground = next;
    },
    seize(on) {
      seized = on;
    },
    stand([x, z], under, facing) {
      read();
      base.set(x - own.at.x, under, z - own.at.z);
      eye.set(x, under + own.at.y, z);
      floor = under;
      turn(wrapped(facing - own.yaw), -own.pitch);
      Object.assign(drift, { x: 0, z: 0, belt: 0, yaw: 0 });
      settle();
      fresh = true;
    },
    move(owner, eyes, facing) {
      read();
      owner.add(carrier);
      // Whoever walked the escalators has their feet far from the origin of the carrier.
      carrier.position.set(eyes.x - own.at.x, eyes.y - EYES - (floor - base.y), eyes.z - own.at.z);
      carrier.quaternion.identity();
      turn(wrapped(facing - own.yaw), -own.pitch);
      ground = null;
    },
    look(dt) {
      const [x, y, z, yaw, pitch] = [own.at.x, own.at.y, own.at.z, own.yaw, own.pitch];
      read();
      const turned = { yaw: wrapped(own.yaw - yaw), pitch: own.pitch - pitch };
      const waits = Math.abs(turned.yaw) + Math.abs(turned.pitch) < LOOKED;
      const looked = Math.abs(wrapped(turned.yaw - led.yaw)) + Math.abs(turned.pitch - led.pitch) > LOOKED;
      const walked = Math.abs(own.at.x - x) + Math.abs(own.at.y - y) + Math.abs(own.at.z - z) > LOOKED;
      idle = (walked || (looked && !waits)) && !fresh ? 0 : idle + dt;
      if (!waits || !looked) Object.assign(led, { yaw: 0, pitch: 0 });
      fresh = false;
      eye.copy(base).add(own.at);
      floor = ground?.floorAt(eye.x, eye.z, floor + 0.1, REACHES_DOWN) ?? floor;
    },
    carry(dt, lead) {
      const belt = beltAt(-eye.z, eye.x - WELL.x) * BELT_SPEED;
      drift.belt += (belt - drift.belt) * blend(9, dt);
      const [dx, dz] = lead?.to ? [lead.to[0] - eye.x, lead.to[1] - eye.z] : [0, 0];
      const far = Math.hypot(dx, dz);
      const pace = far > 1e-3 ? Math.min(lead?.pace ?? 0, far * 5) / far : 0;
      const quick = blend(lead ? 5 : 12, dt);
      drift.x += (dx * pace - drift.x) * quick;
      drift.z += (dz * pace - drift.z) * quick;
      move((drift.x + drift.belt) * dt, drift.z * dt);

      const off = lead?.facing === undefined ? 0 : wrapped(lead.facing - own.yaw - led.yaw);
      const most = calm ? TURN.calm : TURN.most;
      drift.yaw += (THREE.MathUtils.clamp(off * TURN.gain, -most, most) - drift.yaw) * blend(TURN.blend, dt);
      const lift = lead?.facing === undefined ? 0 : (lead.lift ?? 0) - own.pitch - led.pitch;
      if (lead) turn(drift.yaw * dt, lift * blend(LIFT, dt));
      settle();
    },
    sway(up, roll) {
      head.up = up;
      head.roll = roll;
    },
  };
}
