import * as THREE from 'three';
import { CloseUp } from '../close-up';
import { markRestless } from '../mesh-flags';
import { prefersStillness, showPaints, whileDrawn } from '../panem-vehicles';
import { type Chassis, hitBox } from '../vehicle-assembly';
import { makeHandle, nightLit, type VehicleHandle } from '../vehicle-kit';
import { BIKE_ENTRANCE, BIKE_ROOM, DOCKS, EYES_AT, PARKED, RIDER, TERMINAL } from './room-bike-plan';
import { bikePrints } from './room-bike-prints';
import { bikeRider } from './room-bike-rider';
import { bikeDock } from './vehicle-bike-dock';
import { bikeParts, RADIUS, STEERER } from './vehicle-bike-frame';
import { GEAR_PIVOTS, type GearJoint, gearParts, gearPrints } from './vehicle-bike-gear';
import { Jointed } from './vehicle-bike-rig';

const ROAD = 0.082;
const TYRES = 0.07;
const MIDDLE = 1.2;
const NOTICED = 7;
const METRES_A_TURN = 9;
const FOLDED = 1.75;
const GLANCE = { every: 5.2, from: 2.6, until: 4.1, turn: 2.5 } as const;

const SHADE_VERTEX = /* glsl */ `
  varying vec2 at;
  void main() {
    at = uv * 2.0 - 1.0;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;
const SHADE_FRAGMENT = /* glsl */ `
  varying vec2 at;
  void main() {
    float near = 1.0 - smoothstep(0.0, 1.0, length(at));
    gl_FragColor = vec4(0.0, 0.0, 0.0, 0.62 * near * near);
  }
`;

const CHASSIS: Chassis = {
  width: 1.7,
  length: 4.2,
  wheels: [...DOCKS.stands.map((z) => ({ x: DOCKS.x, z })), { x: TERMINAL.x, z: TERMINAL.z }],
};

function shade() {
  const spot = new THREE.Mesh(
    new THREE.PlaneGeometry(0.72, 2.3).rotateX(-Math.PI / 2),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexShader: SHADE_VERTEX,
      fragmentShader: SHADE_FRAGMENT,
    })
  );
  spot.name = 'bike-shade';
  spot.position.set(RIDER.x, ROAD + 0.002, RIDER.z - EYES_AT);
  spot.renderOrder = 2;
  return spot;
}

function freeBike(fine: boolean) {
  const paints = showPaints(0xffe0a8, 1.6, 0.8);
  const bike = new Jointed<GearJoint>(GEAR_PIVOTS);
  const { joints, root } = bike;
  const metal = bike.dress('city-bike-free', fine, bikeParts({ pedals: 2, near: true }), paints);
  root.position.set(0, TYRES - MIDDLE, -EYES_AT);
  root.add(...metal);

  const glances = (seconds: number) => {
    const { every, from, until, turn } = GLANCE;
    const now = seconds % every;
    const { smoothstep } = THREE.MathUtils;
    const back = smoothstep(now, from, from + 0.22) - smoothstep(now, until, until + 0.3);
    const bite = Math.max(0, Math.sin((now / from) * Math.PI * 3)) * (now < from ? 1 : 0);
    joints.thief.rotation.set(-0.12 * back + 0.14 * bite, turn * back, 0);
    joints.paw.rotation.set(-0.75 * bite - 0.12 * back, -0.3 * bite, 0);
  };
  root.add(
    new CloseUp(NOTICED, () => {
      const map = bikePrints.picture();
      const paper = nightLit(
        new THREE.MeshStandardMaterial({ map, emissive: 0xffffff, emissiveMap: map, roughness: 0.6 }),
        { night: 0.22, day: 0.04 }
      );
      const gear = [...bike.dress('city-bike-gear', fine, gearParts, paints), bike.hang(gearPrints(), paper)];
      for (const mesh of gear) markRestless(mesh);
      whileDrawn(gear[0], glances);
      return gear;
    })
  );
  const rider = bikeRider(fine);
  root.add(rider.body);

  const stand = new THREE.Group();
  stand.position.set(RIDER.x, MIDDLE, RIDER.z);
  stand.rotation.set(0, PARKED.yaw, PARKED.lean, 'YXZ');
  stand.add(root);
  const still = prefersStillness();

  return {
    stand,
    paints,
    metal,
    park(open: number) {
      const parked = THREE.MathUtils.smoothstep(open, 0, 1);
      stand.rotation.set(0, PARKED.yaw * parked, PARKED.lean * parked, 'YXZ');
      joints.prop.rotation.x = FOLDED * (1 - parked);
    },
    roll(metres: number) {
      const turn = (metres / METRES_A_TURN) * Math.PI * 2;
      const steer = still ? 0 : 0.016 * Math.sin(metres * 0.62) + 0.009 * Math.sin(metres * 1.47 + 1);
      for (const wheel of [joints.frontWheel, joints.rearWheel]) wheel.rotation.x = metres / RADIUS;
      joints.crank.rotation.x = turn;
      for (const pedal of [joints.leftPedal, joints.rightPedal]) pedal.rotation.x = -turn;
      joints.front.quaternion.setFromAxisAngle(STEERER, steer);
      rider.pedal(turn, steer);
    },
  };
}

export function createCityBike(targetNodeId: number, fine = true): VehicleHandle {
  const group = new THREE.Group();
  group.name = `city-bike-${targetNodeId}`;
  const dock = bikeDock(group, fine);
  const { stand, paints, metal, park, roll } = freeBike(fine);
  group.add(stand, shade());
  metal[0].geometry.addEventListener('dispose', dock.scrap);

  const handle = makeHandle(
    group,
    hitBox(group, [2.4, 2.4, 4.8], 1.2),
    'taxi',
    targetNodeId,
    { tint: [dock.tint, paints.lacquer], tintColor: 0x8ff0dc, glow: [...dock.glow, paints.glow] },
    { rideOffsetY: 1.55, rideForwardLocal: new THREE.Vector3(0, 0, 1) }
  );
  handle.chassis = CHASSIS;
  handle.entrance = BIKE_ENTRANCE;
  handle.room = {
    ...BIKE_ROOM,
    doors(open) {
      dock.leave(open < 1);
      park(open);
    },
    roll,
  };
  return handle;
}
